import { auditService } from './audit.service.js';
import { logger } from '../../../config/logger.js';

const intervalMilliseconds = 5_000;
let timer: ReturnType<typeof setInterval> | undefined;

export function startAuditOutboxWorker(): void {
  if (timer) return;
  timer = setInterval(() => {
    void auditService.flush().catch((error: unknown) => logger.error({ err: error }, 'Audit outbox poll failed'));
  }, intervalMilliseconds);
  timer.unref();
}

export function stopAuditOutboxWorker(): void {
  if (timer) clearInterval(timer);
  timer = undefined;
}
