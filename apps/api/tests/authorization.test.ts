import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { signAccessToken } from '../src/utils/access-token.js';

vi.mock('../src/modules/health/repositories/postgres-health.repository.js', () => ({ postgresHealthRepository: { check: vi.fn().mockResolvedValue(true) } }));
vi.mock('../src/modules/health/repositories/mongo-health.repository.js', () => ({ mongoHealthRepository: { check: vi.fn().mockResolvedValue(true) } }));
vi.mock('../src/modules/organizations/repositories/organization.repository.js', () => ({
  organizationRepository: {
    findMemberOrganization: vi.fn(async (organizationId: string, userId: string) => organizationId === '11111111-1111-4111-8111-111111111111' && userId === 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' ? { id: organizationId, name: 'Org A', slug: 'org-a', createdAt: new Date().toISOString() } : null),
    listOrganizationMembers: vi.fn(async () => [{ user: { id: 'a', email: 'member@example.test', displayName: 'Member', status: 'ACTIVE' }, role: 'EMPLOYEE', status: 'ACTIVE' }]),
  },
}));

const orgA = '11111111-1111-4111-8111-111111111111';
const orgB = '22222222-2222-4222-8222-222222222222';
const employeeId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

async function bearer(role: 'SUPER_ADMIN' | 'ORGANIZATION_ADMIN' | 'MANAGER' | 'EMPLOYEE', organizationId = orgA, sub = employeeId): Promise<string> {
  return `Bearer ${await signAccessToken({ sub, organizationId, role })}`;
}

describe('authentication and tenant authorization', () => {
  beforeEach(() => vi.clearAllMocks());

  it('rejects unauthenticated access to organization endpoints', async () => {
    const response = await request(createApp()).get(`/api/v1/organizations/${orgA}`);
    expect(response.status).toBe(401);
  });

  it('allows an employee to access own organization profile but blocks administrator-only member listing', async () => {
    const app = createApp();
    const token = await bearer('EMPLOYEE');
    expect((await request(app).get(`/api/v1/organizations/${orgA}`).set('Authorization', token)).status).toBe(200);
    const adminOnly = await request(app).get(`/api/v1/organizations/${orgA}/members`).set('Authorization', token);
    expect(adminOnly.status).toBe(403);
    expect(adminOnly.body.error.code).toBe('FORBIDDEN');
  });

  it('does not disclose another organization even when its ID is requested', async () => {
    const response = await request(createApp()).get(`/api/v1/organizations/${orgB}`).set('Authorization', await bearer('EMPLOYEE'));
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('allows organization administrators to read member records only in their own organization', async () => {
    const response = await request(createApp()).get(`/api/v1/organizations/${orgA}/members`).set('Authorization', await bearer('ORGANIZATION_ADMIN'));
    expect(response.status).toBe(200);
    expect(response.body.members).toHaveLength(1);
    const foreign = await request(createApp()).get(`/api/v1/organizations/${orgB}/members`).set('Authorization', await bearer('ORGANIZATION_ADMIN'));
    expect(foreign.status).toBe(404);
  });
});
