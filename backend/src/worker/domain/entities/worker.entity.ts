import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { Exclude, Expose } from 'class-transformer';
import { Country } from '../../../common/enums/country.enum';
import { Currency } from '../../../common/enums/currency.enum';
import { encryptedTransformer } from '../../../common/crypto/encryption';

@Entity('worker')
@Index('IDX_worker_name_trgm', { synchronize: false }) // GIN pg_trgm, created in migration
export class Worker {
  @PrimaryGeneratedColumn()
  id: number;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'enum', enum: Country, nullable: true })
  country?: Country;

  @Column({ name: 'phone_number', type: 'varchar', length: 20, nullable: true })
  phoneNumber?: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  email?: string;

  @Column({ type: 'enum', enum: Currency, nullable: true, default: Currency.PKR })
  currency?: Currency;

  /** e.g. "PhD Accounting & Finance", "ACCA" */
  @Column({ type: 'varchar', length: 255, nullable: true })
  qualification?: string;

  /** e.g. ["Accounting", "Finance"] */
  @Column({ type: 'text', array: true, default: () => "'{}'" })
  domains: string[];

  @Column({ type: 'text', array: true, default: () => "'{}'" })
  specialties: string[];

  /** Encrypted at rest, only returned by GET /worker/:id/bank-details. */
  @Exclude()
  @Column({ name: 'bank_details', type: 'text', nullable: true, transformer: encryptedTransformer })
  bankDetails?: string;

  /** True for the in-house worker ("Me" in the Excel sheet). */
  @Column({ name: 'is_self', type: 'boolean', default: false })
  isSelf: boolean;

  /** false = archived (no longer working with us). Hidden from lists by default. */
  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'json', nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Expose()
  get hasBankDetails(): boolean {
    return !!this.bankDetails;
  }
}
