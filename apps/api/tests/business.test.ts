import { describe, expect, it, vi } from 'vitest';
import { BusinessService } from '../src/modules/business/services/business.service.js';
import type { BusinessResource, Row } from '../src/modules/business/repositories/business.repository.js';
import type { ListQuery } from '../src/modules/business/validators/business.schema.js';

function fakeRepository(overrides: Partial<{
  list: (resource: BusinessResource, organizationId: string, query: { page: number; pageSize: number; sortBy: string; sortOrder: 'asc' | 'desc'; search?: string; status?: string; category?: string }) => Promise<{ data: Row[]; pagination: { page: number; pageSize: number; total: number; pages: number } }>;
  find: (resource: BusinessResource, organizationId: string, id: string) => Promise<Row | null>;
  create: (resource: BusinessResource, organizationId: string, data: Row) => Promise<Row>;
  update: (resource: BusinessResource, organizationId: string, id: string, data: Row) => Promise<Row | null>;
  remove: (resource: BusinessResource, organizationId: string, id: string) => Promise<boolean>;
  belongsTo: (resource: 'vendor' | 'application' | 'membership' | 'license', organizationId: string, id: string) => Promise<boolean>;
}> = {}) {
  return {
    list: vi.fn(async () => ({ data: [], pagination: { page: 1, pageSize: 25, total: 0, pages: 0 } })),
    find: vi.fn(async () => ({ id: 'resource-1' })),
    create: vi.fn(async (_resource: BusinessResource, _organizationId: string, data: Row) => data),
    update: vi.fn(async (_resource: BusinessResource, _organizationId: string, _id: string, data: Row) => data),
    remove: vi.fn(async () => true),
    findUserByEmail: vi.fn(async () => null),
    addEmployee: vi.fn(async () => ({})),
    belongsTo: vi.fn(async () => true),
    createAssignment: vi.fn(async () => ({})),
    releaseAssignment: vi.fn(async () => true),
    ...overrides,
  };
}

const query: ListQuery = { page: 2, pageSize: 10, sortOrder: 'desc' };

describe('business module tenancy and domain rules', () => {
  it('passes organization scope into lists and rejects unsupported sort fields', async () => {
    const repository = fakeRepository();
    const service = new BusinessService(repository);
    await service.list('vendors', 'org-a', query);
    expect(repository.list).toHaveBeenCalledWith('vendors', 'org-a', expect.objectContaining({ page: 2, pageSize: 10, sortBy: 'name' }));
    await expect(service.list('vendors', 'org-a', { ...query, sortBy: 'passwordHash' })).rejects.toMatchObject({ code: 'INVALID_SORT' });
  });

  it('does not return a resource outside the scoped organization', async () => {
    const repository = fakeRepository({ find: async (_resource, _organizationId, _id) => null });
    await expect(new BusinessService(repository).get('applications', 'org-a', 'app-org-b')).rejects.toMatchObject({ statusCode: 404 });
    expect(repository.find).toHaveBeenCalledWith('applications', 'org-a', 'app-org-b');
  });

  it('rejects cross-organization vendor relationships', async () => {
    const repository = fakeRepository({ belongsTo: async () => false });
    await expect(new BusinessService(repository).create('applications', 'org-a', { name: 'App', category: 'Productivity', vendorId: 'vendor-org-b' })).rejects.toMatchObject({ code: 'INVALID_RELATIONSHIP' });
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('deactivates membership instead of deleting user identity', async () => {
    const repository = fakeRepository();
    await new BusinessService(repository).remove('employees', 'org-a', 'user-1');
    expect(repository.remove).toHaveBeenCalledWith('employees', 'org-a', 'user-1');
  });
});
