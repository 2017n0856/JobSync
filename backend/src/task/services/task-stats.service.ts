import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Task } from '../domain/entities/task.entity';
import { Client } from '../../client/domain/entities/client.entity';
import { TaskStatus, OPEN_TASK_STATUSES } from '../../common/enums/task-status.enum';
import { TaskSummaryDto } from '../domain/dtos/task-summary.dto';
import { RECEIVED_PKR, WORKER_PAID_PKR } from '../domain/task-money.sql';

export type TaskScope = { clientId: number } | { workerId: number } | { instituteId: number };

const num = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));
const round2 = (v: number) => Math.round(v * 100) / 100;

/** Aggregates used by the client / worker / institute history pages. */
@Injectable()
export class TaskStatsService {
  constructor(
    @InjectRepository(Task) private readonly taskRepo: Repository<Task>,
    @InjectRepository(Client) private readonly clientRepo: Repository<Client>,
  ) {}

  private scoped(scope: TaskScope): SelectQueryBuilder<Task> {
    const qb = this.taskRepo.createQueryBuilder('t').leftJoin('t.client', 'c');
    if ('clientId' in scope) qb.where('t.client_id = :id', { id: scope.clientId });
    else if ('workerId' in scope) qb.where('t.worker_id = :id', { id: scope.workerId });
    else qb.where('c.institute_id = :id', { id: scope.instituteId });
    return qb;
  }

  async summary(scope: TaskScope): Promise<TaskSummaryDto> {
    const params = {
      cancelled: TaskStatus.CANCELLED,
      submitted: TaskStatus.SUBMITTED,
      open: OPEN_TASK_STATUSES,
    };

    const totals = await this.scoped(scope)
      .select('COUNT(*)', 'taskCount')
      .addSelect(
        `COUNT(*) FILTER (WHERE t.status IN (:...open) AND t.deadline_date < CURRENT_DATE)`,
        'overdueCount',
      )
      .addSelect(
        `COUNT(*) FILTER (WHERE t.status IN (:...open) AND t.deadline_date BETWEEN CURRENT_DATE AND CURRENT_DATE + 7)`,
        'dueSoonCount',
      )
      .addSelect(`SUM(t.amount_pkr) FILTER (WHERE t.status <> :cancelled)`, 'billedPkr')
      .addSelect(`SUM(${RECEIVED_PKR}) FILTER (WHERE t.status <> :cancelled)`, 'receivedPkr')
      .addSelect(
        `SUM(t.worker_budget_pkr) FILTER (WHERE t.status <> :cancelled AND t.worker_id IS NOT NULL)`,
        'workerBudgetPkr',
      )
      .addSelect(
        `SUM(${WORKER_PAID_PKR}) FILTER (WHERE t.status <> :cancelled AND t.worker_id IS NOT NULL)`,
        'workerPaidPkr',
      )
      .addSelect(
        `COUNT(*) FILTER (WHERE t.status = :submitted AND t.submitted_on_date IS NOT NULL AND t.deadline_date IS NOT NULL)`,
        'submittedWithDates',
      )
      .addSelect(
        `COUNT(*) FILTER (WHERE t.status = :submitted AND t.submitted_on_date <= t.deadline_date)`,
        'onTimeCount',
      )
      .addSelect(`MIN(t.deadline_date)::text`, 'firstDeadline')
      .addSelect(`MAX(t.deadline_date)::text`, 'lastDeadline')
      .setParameters(params)
      .getRawOne();

    const statusRows = await this.scoped(scope)
      .select('t.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('t.status')
      .getRawMany();

    const currencyRows = await this.scoped(scope)
      .select(`COALESCE(t.currency::text, 'N/A')`, 'currency')
      .addSelect('SUM(t.amount)', 'amount')
      .andWhere('t.status <> :cancelled', params)
      .groupBy('t.currency')
      .orderBy('amount', 'DESC')
      .getRawMany();

    const typeRows = await this.scoped(scope)
      .select('t.task_type', 'taskType')
      .addSelect('COUNT(*)', 'count')
      .groupBy('t.task_type')
      .orderBy('count', 'DESC')
      .getRawMany();

    const byStatus = Object.fromEntries(
      Object.values(TaskStatus).map((s) => [s, 0]),
    ) as Record<TaskStatus, number>;
    for (const row of statusRows) byStatus[row.status as TaskStatus] = num(row.count);

    const billed = num(totals.billedPkr);
    const received = num(totals.receivedPkr);
    const budget = num(totals.workerBudgetPkr);
    const workerPaid = num(totals.workerPaidPkr);
    const withDates = num(totals.submittedWithDates);

    const summary: TaskSummaryDto = {
      taskCount: num(totals.taskCount),
      byStatus,
      overdueCount: num(totals.overdueCount),
      dueSoonCount: num(totals.dueSoonCount),
      billedPkr: round2(billed),
      receivedPkr: round2(received),
      outstandingPkr: round2(billed - received),
      workerBudgetPkr: round2(budget),
      workerPaidPkr: round2(workerPaid),
      workerUnpaidPkr: round2(budget - workerPaid),
      profitPkr: round2(billed - budget),
      billedByCurrency: currencyRows
        .map((r) => ({ currency: r.currency, amount: round2(num(r.amount)) }))
        .filter((r) => r.amount > 0),
      byType: typeRows.map((r) => ({ taskType: r.taskType, count: num(r.count) })),
      onTimeRate: withDates > 0 ? round2(num(totals.onTimeCount) / withDates) : null,
      firstDeadline: totals.firstDeadline ?? null,
      lastDeadline: totals.lastDeadline ?? null,
    };

    if ('instituteId' in scope) {
      summary.clientCount = await this.clientRepo.count({ where: { instituteId: scope.instituteId } });
    }
    return summary;
  }
}
