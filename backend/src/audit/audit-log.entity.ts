import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export type AuditAction = 'create' | 'update' | 'delete';

/** Who changed what, when. Written by AuditSubscriber; secrets are never stored. */
@Entity('audit_log')
@Index(['entity', 'entityId'])
export class AuditLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'int', nullable: true })
  userId?: number | null;

  @Column({ type: 'varchar', length: 10 })
  action: AuditAction;

  /** task | client | worker | institute | payment | setting */
  @Column({ type: 'varchar', length: 30 })
  entity: string;

  @Column({ name: 'entity_id', type: 'varchar', length: 50 })
  entityId: string;

  /** For updates: { field: [before, after] }. For create/delete: a snapshot. */
  @Column({ type: 'jsonb', nullable: true })
  changes?: Record<string, unknown> | null;

  @Index()
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
