import type { Collection, ObjectId } from 'mongodb';

export const AUDIT_ACTIONS = [
  'user.login', 'user.logout', 'user.registered', 'user.password_changed',
  'employee.created', 'employee.updated', 'employee.deactivated', 'membership.role_changed',
  'application.created', 'application.updated', 'application.deleted',
  'subscription.created', 'subscription.updated', 'subscription.deleted',
  'license.created', 'license.updated', 'license.deleted', 'license.assignment.created', 'license.assignment.released',
  'organization.updated', 'organization.status_changed', 'admin.account_status_changed',
] as const;
export type AuditAction = typeof AUDIT_ACTIONS[number];

export interface AuditEvent {
  _id?: ObjectId;
  eventId: string;
  organizationId: string;
  actorUserId: string | null;
  action: AuditAction;
  resourceType: string;
  resourceId: string | null;
  occurredAt: Date;
  requestId: string;
  metadata: Record<string, unknown>;
}

export type NewAuditEvent = Omit<AuditEvent, '_id'>;
export type AuditEventCollection = Collection<AuditEvent>;

export interface AuditFilters {
  from?: Date;
  to?: Date;
  actorUserId?: string;
  action?: AuditAction;
  resourceType?: string;
  resourceId?: string;
  page: number;
  pageSize: number;
}
