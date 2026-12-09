import { describe, expect, it, vi } from 'vitest';
import { startAuditOutboxWorker, stopAuditOutboxWorker } from '../src/modules/audit/services/audit-outbox.worker.js';

describe('audit outbox worker lifecycle', () => {
  it('can be started and stopped without duplicate timer errors', () => {
    vi.useFakeTimers(); startAuditOutboxWorker(); startAuditOutboxWorker(); stopAuditOutboxWorker(); stopAuditOutboxWorker(); vi.useRealTimers();
    expect(true).toBe(true);
  });
});
