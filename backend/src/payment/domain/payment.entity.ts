import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Task } from '../../task/domain/entities/task.entity';
import { Currency } from '../../common/enums/currency.enum';
import { decimalTransformer } from '../../common/transformers/decimal.transformer';

export enum PaymentDirection {
  /** Money received from the client */
  IN = 'in',
  /** Money paid to the worker */
  OUT = 'out',
}

/**
 * One payment against a task. Supports partial payments; the task's
 * clientPaid / workerPaid flags are kept in step with the ledger totals.
 */
@Entity('payment')
export class Payment {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ name: 'task_id', type: 'int' })
  taskId: number;

  @ManyToOne(() => Task, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'task_id' })
  task?: Task;

  @Index()
  @Column({ type: 'enum', enum: PaymentDirection })
  direction: PaymentDirection;

  @Column({ type: 'decimal', precision: 12, scale: 2, transformer: decimalTransformer })
  amount: number;

  @Column({ type: 'enum', enum: Currency })
  currency: Currency;

  @Column({ name: 'amount_pkr', type: 'decimal', precision: 12, scale: 2, transformer: decimalTransformer })
  amountPkr: number;

  @Index()
  @Column({ name: 'paid_on', type: 'date' })
  paidOn: string;

  /** e.g. Bank transfer, Easypaisa, Cash */
  @Column({ type: 'varchar', length: 50, nullable: true })
  method?: string | null;

  @Column({ type: 'text', nullable: true })
  note?: string | null;

  @Column({ name: 'created_by', type: 'int', nullable: true })
  createdBy?: number | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
