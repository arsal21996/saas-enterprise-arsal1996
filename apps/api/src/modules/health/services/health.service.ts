import { mongoHealthRepository } from '../repositories/mongo-health.repository.js';
import { postgresHealthRepository } from '../repositories/postgres-health.repository.js';

export interface HealthResult {
  status: 'ok' | 'degraded';
  dependencies: { postgres: 'up' | 'down'; mongodb: 'up' | 'down' };
}

export class HealthService {
  async check(): Promise<HealthResult> {
    const [postgres, mongodb] = await Promise.all([
      postgresHealthRepository.check(),
      mongoHealthRepository.check(),
    ]);
    const dependencies = {
      postgres: postgres ? 'up' as const : 'down' as const,
      mongodb: mongodb ? 'up' as const : 'down' as const,
    };
    return {
      status: postgres && mongodb ? 'ok' : 'degraded',
      dependencies,
    };
  }
}
