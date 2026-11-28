import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from '../task/domain/entities/task.entity';
import { OPEN_TASK_STATUSES, TaskStatus } from '../common/enums/task-status.enum';
import { DashboardDto } from './dashboard.dto';
import { PAYABLE_PKR, RECEIVABLE_PKR } from '../task/domain/task-money.sql';

const num = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));
const MONTHS = 6;

@Injectable()
export class DashboardService {
  constructor(@InjectRepository(Task) private readonly taskRepo: Repository<Task>) {}

  async get(): Promise<DashboardDto> {
    const params = { open: OPEN_TASK_STATUSES, cancelled: TaskStatus.CANCELLED, pending: TaskStatus.PENDING };

    const cards = await this.taskRepo
      .createQueryBuilder('t')
      .select(
        `COUNT(*) FILTER (WHERE t.status IN (:...open) AND t.deadline_date BETWEEN CURRENT_DATE AND CURRENT_DATE + 7)`,
        'dueThisWeek',
      )
      .addSelect(`COUNT(*) FILTER (WHERE t.status IN (:...open) AND t.deadline_date < CURRENT_DATE)`, 'overdue')
      .addSelect(`COUNT(*) FILTER (WHERE t.status = :pending)`, 'unassigned')
      .addSelect(
        `COALESCE(SUM(${RECEIVABLE_PKR}) FILTER (WHERE t.status <> :cancelled), 0)`,
        'receivablePkr',
      )
      .addSelect(
        `COALESCE(SUM(${PAYABLE_PKR}) FILTER (WHERE t.status <> :cancelled AND t.worker_id IS NOT NULL), 0)`,
        'payablePkr',
      )
      .setParameters(params)
      .getRawOne();

    const upcoming = await this.taskRepo
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.client', 'client')
      .leftJoinAndSelect('task.worker', 'worker')
      .where('task.status IN (:...open)', params)
      .andWhere('task.deadlineDate BETWEEN CURRENT_DATE AND CURRENT_DATE + 7')
      .orderBy('task.deadlineDate', 'ASC')
      .addOrderBy('task.deadlineTime', 'ASC', 'NULLS LAST')
      .take(10)
      .getMany();

    // One row per month for the last 6 months, including empty months.
    const monthlyRows: { month: string; revenue: string; budget: string; count: string }[] =
      await this.taskRepo.query(
        `
        SELECT to_char(m.month, 'YYYY-MM') AS month,
               COALESCE(SUM(t.amount_pkr), 0)    AS revenue,
               COALESCE(SUM(t.worker_budget_pkr), 0) AS budget,
               COUNT(t.id)                       AS count
        FROM generate_series(
               date_trunc('month', CURRENT_DATE) - ($1::int - 1) * interval '1 month',
               date_trunc('month', CURRENT_DATE),
               interval '1 month'
             ) AS m(month)
        LEFT JOIN task t
               ON date_trunc('month', t.deadline_date) = m.month
              AND t.status <> $2
        GROUP BY m.month
        ORDER BY m.month`,
        [MONTHS, TaskStatus.CANCELLED],
      );

    return {
      cards: {
        dueThisWeek: num(cards.dueThisWeek),
        overdue: num(cards.overdue),
        unassigned: num(cards.unassigned),
        receivablePkr: num(cards.receivablePkr),
        payablePkr: num(cards.payablePkr),
      },
      upcoming,
      monthly: monthlyRows.map((r) => ({
        month: r.month,
        revenuePkr: num(r.revenue),
        profitPkr: num(r.revenue) - num(r.budget),
        taskCount: num(r.count),
      })),
    };
  }
}
