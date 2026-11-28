import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Payment, PaymentDirection } from './domain/payment.entity';
import { CreatePaymentDto, GetPaymentsQueryDto, OutstandingDto } from './domain/payment.dto';
import { Task } from '../task/domain/entities/task.entity';
import { TaskStatus } from '../common/enums/task-status.enum';
import { Currency } from '../common/enums/currency.enum';
import { applyTaskMoney } from '../task/domain/task-money';

const num = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));
const round2 = (v: number) => Math.round(v * 100) / 100;

/**
 * Dated payment records. Each payment is in the task's own currency for that side
 * (client currency for "in", worker currency for "out") and is converted to PKR at
 * the task's frozen rate. Recording/deleting a payment adds to/subtracts from the
 * task's receivedAmount / workerPaidAmount, which drive the paid flags and balances.
 */
@Injectable()
export class PaymentService {
  constructor(
    @InjectRepository(Payment) private readonly repo: Repository<Payment>,
    @InjectRepository(Task) private readonly taskRepo: Repository<Task>,
    private readonly dataSource: DataSource,
  ) {}

  async listForTask(taskId: number): Promise<Payment[]> {
    await this.getTask(taskId);
    return this.repo.find({ where: { taskId }, order: { paidOn: 'DESC', id: 'DESC' } });
  }

  async create(taskId: number, dto: CreatePaymentDto, userId?: number): Promise<Payment> {
    const task = await this.getTask(taskId);
    const isIn = dto.direction === PaymentDirection.IN;
    if (!isIn && !task.workerId) {
      throw new BadRequestException('Assign a worker before recording a payment to them');
    }
    const currency = (isIn ? task.currency : task.workerCurrency) ?? Currency.PKR;
    const rate = isIn ? task.exchangeRate : task.workerExchangeRate;
    const amountPkr = round2(dto.amount * (rate ?? (currency === Currency.PKR ? 1 : 0)));

    return this.dataSource.transaction(async (em) => {
      const payment = await em.save(
        em.create(Payment, { ...dto, currency, amountPkr, taskId, createdBy: userId ?? null }),
      );
      await this.adjustTask(em, taskId, dto.direction, dto.amount);
      return payment;
    });
  }

  async remove(id: number): Promise<void> {
    const payment = await this.repo.findOne({ where: { id } });
    if (!payment) throw new NotFoundException(`Payment ${id} not found`);
    await this.dataSource.transaction(async (em) => {
      const { taskId, direction, amount } = payment;
      await em.remove(payment);
      await this.adjustTask(em, taskId, direction, -amount);
    });
  }

  async list(q: GetPaymentsQueryDto) {
    const qb = this.repo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.task', 'task')
      .leftJoinAndSelect('task.client', 'client')
      .leftJoinAndSelect('task.worker', 'worker');
    if (q.direction) qb.andWhere('p.direction = :direction', { direction: q.direction });
    if (q.clientId) qb.andWhere('task.clientId = :clientId', { clientId: q.clientId });
    if (q.workerId) qb.andWhere('task.workerId = :workerId', { workerId: q.workerId });
    if (q.from) qb.andWhere('p.paidOn >= :from', { from: q.from });
    if (q.to) qb.andWhere('p.paidOn <= :to', { to: q.to });

    const page = q.page ?? 1;
    const limit = q.limit ?? 20;
    const [payments, total] = await qb
      .orderBy('p.paidOn', 'DESC')
      .addOrderBy('p.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return { payments, total, page, limit };
  }

  /**
   * Who owes what (PKR at each task's own rate), from the task amounts:
   * clients: (amount - received) x rate; workers: (budget - paid) x worker rate.
   */
  async outstanding(): Promise<OutstandingDto> {
    const query = (side: 'client' | 'worker') => {
      const isClient = side === 'client';
      const due = isClient
        ? `GREATEST(t.amount - t.received_amount, 0) * COALESCE(t.exchange_rate, CASE WHEN t.amount > 0 THEN t.amount_pkr / t.amount ELSE 0 END)`
        : `GREATEST(t.worker_budget - t.worker_paid_amount, 0) * COALESCE(t.worker_exchange_rate, CASE WHEN t.worker_budget > 0 THEN t.worker_budget_pkr / t.worker_budget ELSE 0 END)`;
      const fk = isClient ? 't.client_id' : 't.worker_id';
      return this.dataSource.query(
        `
        SELECT e.id, e.name,
               COUNT(*) AS "taskCount",
               SUM(${due}) AS "outstandingPkr",
               MIN(t.deadline_date)::text AS "oldestDeadline"
        FROM task t
        JOIN ${side} e ON e.id = ${fk}
        WHERE t.status <> $1 AND ${due} > 0
        GROUP BY e.id, e.name
        ORDER BY "outstandingPkr" DESC`,
        [TaskStatus.CANCELLED],
      );
    };
    const [clients, workers] = await Promise.all([query('client'), query('worker')]);
    const map = (rows: any[]) =>
      rows.map((r) => ({
        id: r.id,
        name: r.name,
        taskCount: num(r.taskCount),
        outstandingPkr: round2(num(r.outstandingPkr)),
        oldestDeadline: r.oldestDeadline ?? null,
      }));
    return { clients: map(clients), workers: map(workers) };
  }

  private async getTask(id: number): Promise<Task> {
    const task = await this.taskRepo.findOne({ where: { id } });
    if (!task) throw new NotFoundException(`Task with ID ${id} not found`);
    return task;
  }

  /** Add `delta` (task currency for that side) to received / paid, then refresh flags. */
  private async adjustTask(em: EntityManager, taskId: number, direction: PaymentDirection, delta: number) {
    const task = await em.findOne(Task, { where: { id: taskId } });
    if (!task) return;
    if (direction === PaymentDirection.IN) {
      task.receivedAmount = Math.max(round2(num(task.receivedAmount) + delta), 0);
    } else {
      task.workerPaidAmount = Math.max(round2(num(task.workerPaidAmount) + delta), 0);
    }
    applyTaskMoney(task);
    await em.save(Task, task);
  }
}
