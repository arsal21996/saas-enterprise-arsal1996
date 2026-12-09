import { randomUUID } from 'node:crypto';
import type { Collection, Db, ObjectId } from 'mongodb';
import { describe, expect, it, vi } from 'vitest';
import { AuditService } from '../src/modules/audit/services/audit.service.js';
import type { AuditAction, AuditEvent, AuditFilters, NewAuditEvent } from '../src/modules/audit/models/audit-event.model.js';

function repositoryMock() {
  return {
    enqueue: vi.fn(async (_event: NewAuditEvent) => undefined),
    pending: vi.fn(async () => [] as Array<{ id: string; eventId: string; payload: unknown }>),
    deliverIdempotently: vi.fn(async (_event: NewAuditEvent) => undefined),
    markDelivered: vi.fn(async (_id: string) => undefined),
    markFailed: vi.fn(async (_id: string, _reason: string) => undefined),
    list: vi.fn(async (_organizationId: string, _filters: AuditFilters) => ({ data: [] as AuditEvent[], pagination: { page: 1, pageSize: 25, total: 0, pages: 0 } })),
  };
}
const eventInput = { organizationId: '11111111-1111-4111-8111-111111111111', actorUserId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', action: 'application.updated' as AuditAction, resourceType: 'application', resourceId: 'app-1', requestId: randomUUID() };
describe('audit event service', () => {
  it('queues a consistent event and strips sensitive metadata', async () => {
    const repository = repositoryMock(); const service = new AuditService(repository);
    await service.record({ ...eventInput, metadata: { changedFields: ['name'], password: 'never-store', nested: { accessToken: 'secret', safe: 'value' } } });
    const queued = repository.enqueue.mock.calls[0]?.[0];
    expect(queued).toMatchObject({ ...eventInput, metadata: { changedFields: ['name'], nested: { safe: 'value' } } });
    expect(JSON.stringify(queued)).not.toContain('never-store'); expect(JSON.stringify(queued)).not.toContain('secret');
  });
  it('lists filtered history under the requested organization scope', async () => {
    const repository = repositoryMock(); const service = new AuditService(repository);
    const filters: AuditFilters = { page: 2, pageSize: 10, actorUserId: eventInput.actorUserId, action: 'application.updated', from: new Date('2026-01-01T00:00:00Z') };
    await service.list(eventInput.organizationId, filters); expect(repository.list).toHaveBeenCalledWith(eventInput.organizationId, filters);
  });
  it('retains an event in PostgreSQL outbox if Mongo delivery fails', async () => {
    const repository = repositoryMock(); repository.pending.mockResolvedValueOnce([{ id: 'outbox-1', eventId: 'evt-1', payload: eventInput }]); repository.deliverIdempotently.mockRejectedValueOnce(new Error('Mongo unavailable'));
    await new AuditService(repository).flush(); expect(repository.markFailed).toHaveBeenCalledWith('outbox-1', 'Mongo unavailable'); expect(repository.markDelivered).not.toHaveBeenCalled();
  });
});
void (null as unknown as Collection<AuditEvent> | Db | ObjectId);
