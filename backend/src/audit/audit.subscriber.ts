import { Injectable } from '@nestjs/common';
import {
  DataSource,
  EntitySubscriberInterface,
  InsertEvent,
  RemoveEvent,
  UpdateEvent,
} from 'typeorm';
import { AuditAction, AuditLog } from './audit-log.entity';
import { currentUserId } from '../common/request-context';

/** Table name -> entity label in the log. Anything else is not audited. */
const AUDITED: Record<string, string> = {
  task: 'task',
  client: 'client',
  worker: 'worker',
  institute: 'institute',
  payment: 'payment',
  setting: 'setting',
};

/** Values never written to the log; only the fact that they changed. */
const SECRET = new Set(['portalUsername', 'portalPassword', 'bankDetails']);
const SKIP = new Set(['updatedAt', 'createdAt', 'client', 'worker', 'task', 'institute']);

function clean(entity: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(entity)) {
    if (SKIP.has(k) || typeof v === 'function') continue;
    out[k] = SECRET.has(k) ? (v ? '(set)' : null) : v;
  }
  return out;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

@Injectable()
export class AuditSubscriber implements EntitySubscriberInterface {
  constructor(dataSource: DataSource) {
    dataSource.subscribers.push(this);
  }

  private label(tableName: string) {
    return AUDITED[tableName];
  }

  private async write(
    manager: InsertEvent<any>['manager'],
    action: AuditAction,
    entity: string,
    entityId: unknown,
    changes: Record<string, unknown> | null,
  ) {
    if (entityId === undefined || entityId === null) return;
    await manager.insert(AuditLog, {
      userId: currentUserId() ?? null,
      action,
      entity,
      entityId: String(entityId),
      changes,
    });
  }

  async afterInsert(event: InsertEvent<any>) {
    const entity = this.label(event.metadata.tableName);
    if (!entity || !event.entity) return;
    const id = event.metadata.getEntityIdMixedMap(event.entity);
    await this.write(event.manager, 'create', entity, typeof id === 'object' ? Object.values(id)[0] : id, clean(event.entity));
  }

  async afterUpdate(event: UpdateEvent<any>) {
    const entity = this.label(event.metadata.tableName);
    // Bulk QueryBuilder updates carry no entity; the change that caused them is logged elsewhere.
    if (!entity || !event.entity || !event.databaseEntity) return;
    const before = clean(event.databaseEntity);
    const after = clean(event.entity as Record<string, unknown>);
    const changes: Record<string, unknown> = {};
    for (const key of Object.keys(after)) {
      if (key in before && !same(before[key], after[key])) changes[key] = [before[key], after[key]];
    }
    if (!Object.keys(changes).length) return;
    const id = event.metadata.getEntityIdMixedMap(event.databaseEntity);
    await this.write(event.manager, 'update', entity, typeof id === 'object' ? Object.values(id)[0] : id, changes);
  }

  async afterRemove(event: RemoveEvent<any>) {
    const entity = this.label(event.metadata.tableName);
    const snapshot = event.databaseEntity ?? event.entity;
    if (!entity || !snapshot) return;
    const id = event.entityId ?? event.metadata.getEntityIdMixedMap(snapshot);
    await this.write(event.manager, 'delete', entity, typeof id === 'object' ? Object.values(id)[0] : id, clean(snapshot));
  }
}
