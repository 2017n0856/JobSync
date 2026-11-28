import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { Task } from '../domain/entities/task.entity';
import { GetTaskQueryDto, TaskSortField } from '../domain/dtos/get-tasks-query.dto';
import { OPEN_TASK_STATUSES } from '../../common/enums/task-status.enum';

const SORT_COLUMNS: Record<TaskSortField, string> = {
  deadlineDate: 'task.deadlineDate',
  createdAt: 'task.createdAt',
  amountPkr: 'task.amountPkr',
  name: 'task.name',
};

@Injectable()
export class TaskRepository {
  constructor(
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
  ) {}

  async create(data: Partial<Task>): Promise<Task> {
    const task = await this.taskRepository.save(this.taskRepository.create(data));
    return this.findById(task.id);
  }

  async findById(id: number): Promise<Task | null> {
    return this.taskRepository.findOne({
      where: { id },
      relations: ['client', 'client.institute', 'worker'],
    });
  }

  /** Filters + sorting shared by the list and the CSV export. */
  private buildQuery(filters: GetTaskQueryDto) {
    const qb = this.taskRepository
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.client', 'client')
      .leftJoinAndSelect('task.worker', 'worker');

    if (filters.search) {
      qb.andWhere(
        new Brackets((w) =>
          w
            .where('task.name ILIKE :search')
            .orWhere('client.name ILIKE :search')
            .orWhere('worker.name ILIKE :search'),
        ),
        { search: `%${filters.search}%` },
      );
    }
    if (filters.name) {
      qb.andWhere('task.name ILIKE :name', { name: `%${filters.name}%` });
    }
    if (filters.clientId) {
      qb.andWhere('task.clientId = :clientId', { clientId: filters.clientId });
    }
    if (filters.workerId) {
      qb.andWhere('task.workerId = :workerId', { workerId: filters.workerId });
    }
    if (filters.instituteId) {
      qb.andWhere('client.instituteId = :instituteId', { instituteId: filters.instituteId });
    }
    if (filters.currency) {
      qb.andWhere('task.currency = :currency', { currency: filters.currency });
    }
    if (filters.dueWithinDays !== undefined) {
      qb.andWhere('task.status IN (:...openStatuses)', { openStatuses: OPEN_TASK_STATUSES })
        .andWhere('task.deadlineDate >= CURRENT_DATE')
        .andWhere("task.deadlineDate <= CURRENT_DATE + make_interval(days => :dueDays)", {
          dueDays: filters.dueWithinDays,
        });
    }
    if (filters.overdue === 'true') {
      qb.andWhere('task.status IN (:...openStatuses)', { openStatuses: OPEN_TASK_STATUSES })
        .andWhere('task.deadlineDate < CURRENT_DATE');
    } else if (filters.overdue === 'false') {
      qb.andWhere(
        new Brackets((w) =>
          w
            .where('task.status NOT IN (:...openStatuses)', { openStatuses: OPEN_TASK_STATUSES })
            .orWhere('task.deadlineDate IS NULL')
            .orWhere('task.deadlineDate >= CURRENT_DATE'),
        ),
      );
    }
    if (filters.deadlineDateFrom) {
      qb.andWhere('task.deadlineDate >= :from', { from: filters.deadlineDateFrom });
    }
    if (filters.deadlineDateTo) {
      qb.andWhere('task.deadlineDate <= :to', { to: filters.deadlineDateTo });
    }
    if (filters.clientName) {
      qb.andWhere('client.name ILIKE :clientName', { clientName: `%${filters.clientName}%` });
    }
    if (filters.workerName) {
      qb.andWhere('worker.name ILIKE :workerName', { workerName: `%${filters.workerName}%` });
    }
    if (filters.status) {
      qb.andWhere('task.status = :status', { status: filters.status });
    }
    if (filters.taskType) {
      qb.andWhere('task.taskType = :taskType', { taskType: filters.taskType });
    }
    if (filters.clientPaid) {
      qb.andWhere('task.clientPaid = :clientPaid', { clientPaid: filters.clientPaid === 'true' });
    }
    if (filters.workerPaid) {
      qb.andWhere('task.workerId IS NOT NULL')
        .andWhere('task.workerPaid = :workerPaid', { workerPaid: filters.workerPaid === 'true' });
    }

    const sortColumn = SORT_COLUMNS[filters.sortBy ?? 'deadlineDate'];
    const sortOrder = filters.sortOrder ?? 'DESC';
    qb.orderBy(sortColumn, sortOrder, sortOrder === 'ASC' ? 'NULLS LAST' : 'NULLS FIRST')
      .addOrderBy('task.id', 'DESC');
    return qb;
  }

  async findAll(filters: GetTaskQueryDto = {}) {
    const qb = this.buildQuery(filters);
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;
    const [tasks, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { tasks, total, page, limit };
  }

  /** All matching tasks (no paging), capped for safety. */
  async findForExport(filters: GetTaskQueryDto, max = 10000): Promise<Task[]> {
    return this.buildQuery(filters).take(max).getMany();
  }

  async update(id: number, data: Partial<Task>): Promise<Task | null> {
    const existing = await this.taskRepository.findOne({ where: { id } });
    if (!existing) return null;
    // Drop loaded relations so changing clientId/workerId isn't overridden by them.
    const merged = this.taskRepository.merge(existing, data);
    delete merged.client;
    delete merged.worker;
    await this.taskRepository.save(merged);
    return this.findById(id);
  }

  /** remove() (not delete()) so the audit log records the deletion. */
  async delete(id: number): Promise<boolean> {
    const existing = await this.taskRepository.findOne({ where: { id } });
    if (!existing) return false;
    await this.taskRepository.remove(existing);
    return true;
  }
}
