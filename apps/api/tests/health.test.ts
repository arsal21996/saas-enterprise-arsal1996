import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { HealthService } from '../src/modules/health/services/health.service.js';

vi.mock('../src/modules/health/repositories/postgres-health.repository.js', () => ({
  postgresHealthRepository: { check: vi.fn().mockResolvedValue(true) },
}));
vi.mock('../src/modules/health/repositories/mongo-health.repository.js', () => ({
  mongoHealthRepository: { check: vi.fn().mockResolvedValue(true) },
}));

import { mongoHealthRepository } from '../src/modules/health/repositories/mongo-health.repository.js';
import { postgresHealthRepository } from '../src/modules/health/repositories/postgres-health.repository.js';

describe('GET /api/v1/health', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 200 when both configured databases respond', async () => {
    const response = await request(createApp()).get('/api/v1/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: 'ok',
      dependencies: { postgres: 'up', mongodb: 'up' },
    });
  });

  it('returns 503 and dependency state when a database is unavailable', async () => {
    vi.mocked(postgresHealthRepository.check).mockResolvedValueOnce(false);
    const response = await request(createApp()).get('/api/v1/health');
    expect(response.status).toBe(503);
    expect(response.body.dependencies.postgres).toBe('down');
    expect(response.body.dependencies.mongodb).toBe('up');
  });
});
