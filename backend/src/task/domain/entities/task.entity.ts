import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { Expose } from 'class-transformer';
import { TaskStatus } from '../../../common/enums/task-status.enum';
import { Currency } from '../../../common/enums/currency.enum';
import { decimalTransformer } from '../../../common/transformers/decimal.transformer';
import { Client } from '../../../client/domain/entities/client.entity';
import { Worker } from '../../../worker/domain/entities/worker.entity';

const money = {
  type: 'decimal' as const,
  precision: 12,
  scale: 2,
  default: 0,
  transformer: decimalTransformer,
};

const rate = {
  type: 'decimal' as const,
  precision: 14,
  scale: 6,
  nullable: true,
  transformer: decimalTransformer,
};

@Entity('task')
@Index('IDX_task_name_trgm', { synchronize: false }) // GIN pg_trgm, created in migration
export class Task {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  /** One of the task types in Settings (was a fixed enum; now editable). */
  @Index()
  @Column({ name: 'task_type', type: 'varchar', length: 50, default: 'Assignment' })
  taskType: string;

  @Index()
  @Column({ type: 'enum', enum: TaskStatus, default: TaskStatus.PENDING })
  status: TaskStatus;

  @Index()
  @Column({ name: 'deadline_date', type: 'date', nullable: true })
  deadlineDate?: string;

  @Column({ name: 'deadline_time', type: 'time', nullable: true, default: '23:59:00' })
  deadlineTime?: string;

  @Column({ name: 'submitted_on_date', type: 'date', nullable: true })
  submittedOnDate?: string;

  // --- Money ---------------------------------------------------------------
  // Client side is in the client's currency, worker side in the worker's currency.
  // Each side stores the exchange rate (PKR per 1 unit) taken when it was set,
  // so a 20 USD task at 280 and a later one at 290 each keep their own rate.

  /** Charge to the client, in `currency`. */
  @Column({ ...money })
  amount: number;

  /** The client's currency when the task was created. */
  @Column({ type: 'enum', enum: Currency, nullable: true })
  currency?: Currency;

  /** PKR for 1 unit of `currency`, frozen when the task (or its client) was set. */
  @Column({ name: 'exchange_rate', ...rate })
  exchangeRate?: number | null;

  /** amount x exchangeRate. Server-computed. */
  @Column({ name: 'amount_pkr', ...money })
  amountPkr: number;

  /** Received from the client so far, in `currency`. 0 = nothing yet. */
  @Column({ name: 'received_amount', ...money })
  receivedAmount: number;

  /** receivedAmount >= amount. Server-computed, kept for fast filtering. */
  @Column({ name: 'client_paid', type: 'boolean', default: false })
  clientPaid: boolean;

  /** What the worker gets, in `workerCurrency`. */
  @Column({ name: 'worker_budget', ...money })
  workerBudget: number;

  /** The worker's currency when they were assigned. */
  @Column({ name: 'worker_currency', type: 'enum', enum: Currency, nullable: true })
  workerCurrency?: Currency | null;

  /** PKR for 1 unit of `workerCurrency`, frozen when the worker was assigned. */
  @Column({ name: 'worker_exchange_rate', ...rate })
  workerExchangeRate?: number | null;

  /** workerBudget x workerExchangeRate. Server-computed. */
  @Column({ name: 'worker_budget_pkr', ...money })
  workerBudgetPkr: number;

  /** Paid to the worker so far, in `workerCurrency`. 0 = nothing yet. */
  @Column({ name: 'worker_paid_amount', ...money })
  workerPaidAmount: number;

  /** workerPaidAmount >= workerBudget. Server-computed. */
  @Column({ name: 'worker_paid', type: 'boolean', default: false })
  workerPaid: boolean;

  // --- Relations ---

  @Index()
  @Column({ name: 'client_id', type: 'int', nullable: true })
  clientId?: number;

  @ManyToOne(() => Client, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'client_id' })
  client?: Client;

  @Index()
  @Column({ name: 'worker_id', type: 'int', nullable: true })
  workerId?: number;

  @ManyToOne(() => Worker, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'worker_id' })
  worker?: Worker;

  @Column({ type: 'json', nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  /** Profit in PKR. Not stored. */
  @Expose()
  get profit(): number {
    return Math.round(((this.amountPkr ?? 0) - (this.workerBudgetPkr ?? 0)) * 100) / 100;
  }

  /** Received so far, in PKR (at the task's rate). */
  @Expose()
  get receivedPkr(): number {
    return Math.round((this.receivedAmount ?? 0) * (this.exchangeRate ?? 0) * 100) / 100;
  }

  /** Paid to the worker so far, in PKR (at the worker rate). */
  @Expose()
  get workerPaidPkr(): number {
    return Math.round((this.workerPaidAmount ?? 0) * (this.workerExchangeRate ?? 0) * 100) / 100;
  }
}
