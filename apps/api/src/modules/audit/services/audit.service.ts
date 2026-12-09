import { randomUUID } from 'node:crypto';
import { logger } from '../../../config/logger.js';
import { auditRepository } from '../repositories/audit.repository.js';
import { AUDIT_ACTIONS } from '../models/audit-event.model.js';
import type { AuditAction, AuditFilters, NewAuditEvent } from '../models/audit-event.model.js';

const secretKeyPattern = /password|passwd|token|secret|authorization|cookie|credential|private.?key/i;
const maxDepth = 5;

function sanitize(value: unknown, depth = 0): unknown {
  if (depth > maxDepth) return '[TRUNCATED]';
  if (value === null || typeof value === 'boolean' || typeof value === 'number') return value;
  if (typeof value === 'string') return value.slice(0, 1000);
  if (Array.isArray(value)) return value.slice(0, 50).map((item) => sanitize(item, depth + 1));
  if (typeof value === 'object') {
    const output: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value)) {
      if (secretKeyPattern.test(key)) continue;
      output[key.slice(0, 100)] = sanitize(nested, depth + 1);
    }
    return output;
  }
  return String(value).slice(0, 1000);
}

export interface AuditRecordInput {
  organizationId: string;
  actorUserId: string | null;
  action: AuditAction;
  resourceType: string;
  resourceId: string | null;
  requestId: string;
  metadata?: Record<string, unknown>;
}

export class AuditService {
  constructor(private readonly repository = auditRepository) {}

  async record(input: AuditRecordInput): Promise<void> {
    if (!AUDIT_ACTIONS.includes(input.action)) throw new Error('Unsupported audit action');
    const event: NewAuditEvent = {
      eventId: randomUUID(),
      organizationId: input.organizationId,
      actorUserId: input.actorUserId,
      action: input.action,
      resourceType: input.resourceType.slice(0, 80),
      resourceId: input.resourceId,
      occurredAt: new Date(),
      requestId: input.requestId.slice(0, 128),
      metadata: sanitize(input.metadata ?? {}) as Record<string, unknown>,
    };
    // Persist to PostgreSQL first. Mongo delivery is asynchronous and retryable.
    await this.repository.enqueue(event);
    void this.flush().catch((error: unknown) => logger.error({ err: error }, 'Audit outbox delivery failed'));
  }

  async list(organizationId: string, filters: AuditFilters) {
    return this.repository.list(organizationId, filters);
  }

  async flush(): Promise<void> {
    const pending = await this.repository.pending(50);
    for (const record of pending) {
      try {
        const event = record.payload as unknown as NewAuditEvent;
        await this.repository.deliverIdempotently(event);
        await this.repository.markDelivered(record.id);
      } catch (error) {
        const reason = error instanceof Error ? error.message : 'Unknown MongoDB delivery error';
        await this.repository.markFailed(record.id, reason);
        logger.warn({ eventId: record.eventId, error: reason }, 'Audit event remains queued for retry');
        break;
      }
    }
  }
}

export const auditService = new AuditService();
