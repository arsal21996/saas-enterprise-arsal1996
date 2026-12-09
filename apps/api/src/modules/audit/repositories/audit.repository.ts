import { randomUUID } from 'node:crypto';
import { getMongoDatabase } from '../../../config/mongo.js';
import type { AuditEvent, NewAuditEvent } from '../models/audit-event.model.js';

const COLLECTION = 'audit_events';

export const auditRepository = {
  async append(event: NewAuditEvent): Promise<void> {
    await getMongoDatabase().collection<AuditEvent>(COLLECTION).insertOne({
      ...event,
      eventId: event.eventId || randomUUID(),
      occurredAt: event.occurredAt ?? new Date(),
    });
  },

  async ensureIndexes(): Promise<void> {
    const collection = getMongoDatabase().collection<AuditEvent>(COLLECTION);
    await collection.createIndex({ eventId: 1 }, { unique: true });
    await collection.createIndex({ organizationId: 1, occurredAt: -1 });
  },
};
