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
import { Exclude, Expose } from 'class-transformer';
import { Country } from '../../../common/enums/country.enum';
import { Currency } from '../../../common/enums/currency.enum';
import { Institute } from '../../../institutes/domain/entities/institute.entity';
import { encryptedTransformer } from '../../../common/crypto/encryption';

@Entity('client')
@Index('IDX_client_name_trgm', { synchronize: false }) // GIN pg_trgm, created in migration
export class Client {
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

  /** Default currency used when creating a task for this client. */
  @Column({ type: 'enum', enum: Currency, nullable: true, default: Currency.AUD })
  currency?: Currency;

  @Index()
  @Column({ name: 'institute_id', type: 'int', nullable: true })
  instituteId?: number;

  @ManyToOne(() => Institute, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'institute_id' })
  institute?: Institute;

  /** Student portal login. Encrypted at rest, only returned by GET /client/:id/credentials. */
  @Exclude()
  @Column({ name: 'portal_username', type: 'text', nullable: true, transformer: encryptedTransformer })
  portalUsername?: string;

  @Exclude()
  @Column({ name: 'portal_password', type: 'text', nullable: true, transformer: encryptedTransformer })
  portalPassword?: string;

  @Column({ name: 'portal_url', type: 'varchar', length: 255, nullable: true })
  portalUrl?: string;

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
  get hasPortalCredentials(): boolean {
    return !!(this.portalUsername || this.portalPassword);
  }
}
