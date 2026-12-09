import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '../../../config/postgres.js';
import { getMongoDatabase } from '../../../config/mongo.js';
import type { AuditEvent, AuditFilters, NewAuditEvent } from '../models/audit-event.model.js';

const COLLECTION = 'audit_events';

export const auditRepository = {
  async enqueue(event: NewAuditEvent): Promise<void> {
    const payload = { ...event, eventId: event.eventId || randomUUID() };
    await prisma.auditOutbox.create({
      data: { eventId: payload.eventId, payload: payload as Prisma.InputJsonValue },
    });
  },

  async pending(limit = 50) {
    return prisma.auditOutbox.findMany({
      where: { deliveredAt: null }, orderBy: { createdAt: 'asc' }, take: limit,
    });
  },

  async markDelivered(id: string): Promise<void> {
    await prisma.auditOutbox.update({ where: { id }, data: { deliveredAt: new Date(), lastError: null } });
  },

  async markFailed(id: string, reason: string): Promise<void> {
    await prisma.auditOutbox.update({
      where: { id }, data: { attempts: { increment: 1 }, lastError: reason.slice(0, 500) },
    });
  },

  async deliverIdempotently(event: NewAuditEvent): Promise<void> {
    await getMongoDatabase().collection<AuditEvent>(COLLECTION).updateOne(
      { eventId: event.eventId }, { $setOnInsert: event }, { upsert: true },
    );
  },

  async list(organizationId: string, filters: AuditFilters) {
    const filter: Record<string, unknown> = { organizationId };
    if (filters.actorUserId) filter.actorUserId = filters.actorUserId;
    if (filters.action) filter.action = filters.action;
    if (filters.resourceType) filter.resourceType = filters.resourceType;
    if (filters.resourceId) filter.resourceId = filters.resourceId;
    if (filters.from || filters.to) {
      const occurredAt: Record<string, Date> = {};
      if (filters.from) occurredAt.$gte = filters.from;
      if (filters.to) occurredAt.$lte = filters.to;
      filter.occurredAt = occurredAt;
    }
    const collection = getMongoDatabase().collection<AuditEvent>(COLLECTION);
    const [data, total] = await Promise.all([
      collection.find(filter).sort({ occurredAt: -1, eventId: -1 }).skip((filters.page - 1) * filters.pageSize).limit(filters.pageSize).toArray(),
      collection.countDocuments(filter),
    ]);
    return {
      data: data.map(({ _id: _ignored, ...event }) => event),
      pagination: { page: filters.page, pageSize: filters.pageSize, total, pages: Math.ceil(total / filters.pageSize) },
    };
  },

  async ensureIndexes(): Promise<void> {
    const collection = getMongoDatabase().collection<AuditEvent>(COLLECTION);
    await collection.createIndex({ eventId: 1 }, { unique: true });
    await collection.createIndex({ organizationId: 1, occurredAt: -1 });
    await collection.createIndex({ organizationId: 1, actorUserId: 1, occurredAt: -1 });
    await collection.createIndex({ organizationId: 1, action: 1, occurredAt: -1 });
    await collection.createIndex({ organizationId: 1, resourceType: 1, resourceId: 1, occurredAt: -1 });
  },
};
