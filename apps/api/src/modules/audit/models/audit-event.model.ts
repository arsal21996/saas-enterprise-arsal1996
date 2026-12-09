import type { Collection, ObjectId } from 'mongodb';

export interface AuditEvent {
  _id?: ObjectId;
  eventId: string;
  organizationId: string;
  actorUserId: string | null;
  action: string;
  resourceType: string;
  resourceId: string | null;
  occurredAt: Date;
  requestId: string;
  changes: Record<string, unknown>;
}

export type NewAuditEvent = Omit<AuditEvent, '_id'>;
export type AuditEventCollection = Collection<AuditEvent>;
