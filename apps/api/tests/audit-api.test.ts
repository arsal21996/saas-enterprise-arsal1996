import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { signAccessToken } from '../src/utils/access-token.js';

vi.mock('../src/modules/audit/services/audit.service.js', () => ({
  auditService: { record: vi.fn(async () => undefined), list: vi.fn(async (organizationId: string, filters: unknown) => ({ data: [{ organizationId, action: 'user.login' }], pagination: { page: 1, pageSize: 25, total: 1, pages: 1 }, filters })) },
}));
import { auditService } from '../src/modules/audit/services/audit.service.js';

const orgA = '11111111-1111-4111-8111-111111111111'; const orgB = '22222222-2222-4222-8222-222222222222';
async function token(role: 'SUPER_ADMIN' | 'ORGANIZATION_ADMIN' | 'MANAGER' | 'EMPLOYEE', organizationId = orgA) { return `Bearer ${await signAccessToken({ sub: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', organizationId, role })}`; }

describe('audit history API', () => {
  beforeEach(() => vi.clearAllMocks());
  it('allows an organization admin to read filtered audit history', async () => {
    const response = await request(createApp()).get(`/api/v1/audit/organizations/${orgA}/audit-events?action=user.login&page=1`).set('Authorization', await token('ORGANIZATION_ADMIN'));
    expect(response.status).toBe(200); expect(auditService.list).toHaveBeenCalledWith(orgA, expect.objectContaining({ action: 'user.login', page: 1 }));
  });
  it('denies ordinary users and refuses cross-organization reads', async () => {
    const app = createApp(); const employee = await token('EMPLOYEE');
    expect((await request(app).get(`/api/v1/audit/organizations/${orgA}/audit-events`).set('Authorization', employee)).status).toBe(403);
    const foreign = await request(app).get(`/api/v1/audit/organizations/${orgB}/audit-events`).set('Authorization', await token('ORGANIZATION_ADMIN'));
    expect(foreign.status).toBe(404); expect(auditService.list).not.toHaveBeenCalled();
  });
  it('offers no endpoint for modifying audit events', async () => {
    const response = await request(createApp()).delete(`/api/v1/audit/organizations/${orgA}/audit-events`).set('Authorization', await token('ORGANIZATION_ADMIN'));
    expect(response.status).toBe(404);
  });
});
