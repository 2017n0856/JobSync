import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

/** Key/value app settings (task types, exchange rates, rate card). */
@Entity('setting')
export class Setting {
  @PrimaryColumn({ type: 'varchar', length: 50 })
  key: string;

  @Column({ type: 'jsonb' })
  value: unknown;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
