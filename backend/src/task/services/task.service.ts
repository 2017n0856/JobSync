import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TaskRepository } from '../repositories/task.repository';
import { CreateTaskDto } from '../domain/dtos/create-task.dto';
import { UpdateTaskDto } from '../domain/dtos/update-task.dto';
import { GetTaskQueryDto } from '../domain/dtos/get-tasks-query.dto';
import { Task } from '../domain/entities/task.entity';
import { TaskStatus } from '../../common/enums/task-status.enum';
import { Client } from '../../client/domain/entities/client.entity';
import { Worker } from '../../worker/domain/entities/worker.entity';
import { SettingsService } from '../../settings/services/settings.service';
import { FxService } from '../../settings/services/fx.service';
import { Currency } from '../../common/enums/currency.enum';
import { applyTaskMoney } from '../domain/task-money';

@Injectable()
export class TaskService {
  constructor(
    private readonly taskRepository: TaskRepository,
    @InjectRepository(Client) private readonly clientRepo: Repository<Client>,
    @InjectRepository(Worker) private readonly workerRepo: Repository<Worker>,
    private readonly settings: SettingsService,
    private readonly fx: FxService,
  ) {}

  async create(dto: CreateTaskDto): Promise<Task> {
    await this.assertRelationsExist(dto.clientId, dto.workerId);
    await this.assertTaskType(dto.taskType);

    const payload: Partial<Task> = { ...dto, receivedAmount: dto.receivedAmount ?? 0, workerPaidAmount: dto.workerPaidAmount ?? 0 };
    if (!payload.status) {
      payload.status = dto.submittedOnDate
        ? TaskStatus.SUBMITTED
        : dto.workerId
          ? TaskStatus.ASSIGNED
          : TaskStatus.PENDING;
    }
    await this.setClientSide(payload, dto.clientId ?? null);
    await this.setWorkerSide(payload, dto.workerId ?? null);
    return this.taskRepository.create(applyTaskMoney(payload));
  }

  /** Client currency + today's rate (frozen on the task). */
  private async setClientSide(t: Partial<Task>, clientId: number | null) {
    const client = clientId ? await this.clientRepo.findOne({ where: { id: clientId } }) : null;
    t.currency = client?.currency ?? Currency.PKR;
    t.exchangeRate = await this.rateOrNull(t.currency, Number(t.amount ?? 0) > 0);
  }

  /** Worker currency + today's rate (frozen on the task). */
  private async setWorkerSide(t: Partial<Task>, workerId: number | null) {
    if (!workerId) {
      t.workerCurrency = null;
      t.workerExchangeRate = null;
      t.workerBudgetPkr = 0;
      return;
    }
    const worker = await this.workerRepo.findOne({ where: { id: workerId } });
    t.workerCurrency = worker?.currency ?? Currency.PKR;
    t.workerExchangeRate = await this.rateOrNull(t.workerCurrency, Number(t.workerBudget ?? 0) > 0);
  }

  /** A rate is only required when there's money to convert. */
  private async rateOrNull(currency: Currency, required: boolean): Promise<number | null> {
    try {
      return (await this.fx.rateFor(currency)).rate;
    } catch (err) {
      if (required) throw err;
      return null;
    }
  }

  async findAll(filters?: GetTaskQueryDto) {
    return this.taskRepository.findAll(filters);
  }

  /** CSV (Excel-friendly: UTF-8 BOM, CRLF) of all tasks matching the filters. */
  async exportCsv(filters: GetTaskQueryDto): Promise<string> {
    const tasks = await this.taskRepository.findForExport(filters);
    const header = [
      'ID', 'Client', 'Institute', 'Task', 'Type', 'Status', 'Deadline', 'Time', 'Submitted on',
      'Charge', 'Currency', 'Rate (PKR)', 'Charge (PKR)', 'Received', 'Fully received',
      'Worker', 'Budget', 'Worker currency', 'Worker rate (PKR)', 'Budget (PKR)', 'Paid to worker', 'Fully paid', 'Profit (PKR)',
    ];
    const rows = tasks.map((t) => [
      t.id, t.client?.name, t.client?.institute?.name, t.name, t.taskType, t.status,
      t.deadlineDate, t.deadlineTime?.slice(0, 5), t.submittedOnDate,
      t.amount, t.currency, t.exchangeRate, t.amountPkr, t.receivedAmount, t.clientPaid ? 'yes' : 'no',
      t.worker?.name,
      t.worker ? t.workerBudget : '', t.worker ? t.workerCurrency : '', t.worker ? t.workerExchangeRate : '',
      t.worker ? t.workerBudgetPkr : '', t.worker ? t.workerPaidAmount : '', t.worker ? (t.workerPaid ? 'yes' : 'no') : '',
      t.profit,
    ]);
    const cell = (v: unknown) => {
      if (v === null || v === undefined) return '';
      let s = String(v);
      // Stop spreadsheet formula injection from names typed by users.
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const BOM = String.fromCharCode(0xfeff) // lets Excel detect UTF-8
    return BOM + [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
  }

  async findById(id: number): Promise<Task> {
    const task = await this.taskRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }
    return task;
  }

  async update(id: number, dto: UpdateTaskDto): Promise<Task> {
    const existing = await this.findById(id);
    await this.assertRelationsExist(dto.clientId, dto.workerId);
    if (dto.taskType && dto.taskType !== existing.taskType) await this.assertTaskType(dto.taskType);

    const merged: Partial<Task> = { ...existing, ...dto };
    delete merged.client;
    delete merged.worker;

    // Keep status in step with worker assignment unless it was set explicitly.
    if (!dto.status && existing.status === TaskStatus.PENDING && dto.workerId) {
      merged.status = TaskStatus.ASSIGNED;
    }
    if (!dto.status && dto.submittedOnDate && existing.status !== TaskStatus.CANCELLED) {
      merged.status = TaskStatus.SUBMITTED;
    }

    // Rates are frozen per task: only refreshed when the client/worker changes,
    // or when money is added to a side that never had a rate.
    const clientChanged = dto.clientId !== undefined && dto.clientId !== existing.clientId;
    const workerChanged = dto.workerId !== undefined && dto.workerId !== existing.workerId;
    if (clientChanged || (merged.exchangeRate == null && Number(merged.amount) > 0)) {
      await this.setClientSide(merged, merged.clientId ?? null);
    }
    if (workerChanged || (merged.workerId && merged.workerExchangeRate == null && Number(merged.workerBudget) > 0)) {
      await this.setWorkerSide(merged, merged.workerId ?? null);
    }

    applyTaskMoney(merged);
    const patch: Partial<Task> = {};
    for (const key of [
      ...Object.keys(dto),
      'status', 'currency', 'exchangeRate', 'amountPkr', 'clientPaid',
      'workerCurrency', 'workerExchangeRate', 'workerBudgetPkr', 'workerPaid',
    ] as (keyof Task)[]) {
      (patch as Record<string, unknown>)[key] = merged[key];
    }
    return this.taskRepository.update(id, patch);
  }

  async delete(id: number): Promise<void> {
    const deleted = await this.taskRepository.delete(id);
    if (!deleted) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }
  }

  /** Existing tasks keep their type even if it's later removed from Settings. */
  private async assertTaskType(taskType: string) {
    const types = await this.settings.getTaskTypes();
    if (!types.includes(taskType)) {
      throw new BadRequestException(
        `Unknown task type '${taskType}'. Add it in Settings first.`,
      );
    }
  }

  private async assertRelationsExist(clientId?: number | null, workerId?: number | null) {
    if (clientId && !(await this.clientRepo.exist({ where: { id: clientId } }))) {
      throw new BadRequestException(`Client with ID ${clientId} does not exist`);
    }
    if (workerId && !(await this.workerRepo.exist({ where: { id: workerId } }))) {
      throw new BadRequestException(`Worker with ID ${workerId} does not exist`);
    }
  }
}
