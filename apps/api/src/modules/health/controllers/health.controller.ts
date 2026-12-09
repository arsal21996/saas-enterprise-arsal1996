import type { RequestHandler } from 'express';
import { HealthService } from '../services/health.service.js';

const defaultService = new HealthService();

export function createHealthController(service: HealthService = defaultService): RequestHandler {
  return async (_request, response) => {
    const result = await service.check();
    response.status(result.status === 'ok' ? 200 : 503).json(result);
  };
}

export const healthController = createHealthController();
