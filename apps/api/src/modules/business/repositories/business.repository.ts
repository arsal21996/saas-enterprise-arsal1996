import { PrismaClient } from '@prisma/client';
import { prisma } from '../../../config/postgres.js';

export type Row = Record<string, unknown>;
export interface CrudDelegate {
  findMany(args: { where: Row; skip: number; take: number; orderBy: Row; include?: Row; select?: Row }): Promise<Row[]>;
  findFirst(args: { where: Row; include?: Row; select?: Row }): Promise<Row | null>;
  count(args: { where: Row }): Promise<number>;
  create(args: { data: Row; include?: Row }): Promise<Row>;
  updateMany(args: { where: Row; data: Row }): Promise<{ count: number }>;
  deleteMany(args: { where: Row }): Promise<{ count: number }>;
}

export type BusinessResource = 'organizations' | 'employees' | 'vendors' | 'applications' | 'subscriptions' | 'licenses' | 'assignments';
const client = prisma as unknown as Record<string, unknown>;
const delegateNames: Record<BusinessResource, string> = {
  organizations: 'organization', employees: 'membership', vendors: 'vendor', applications: 'saaSApplication', subscriptions: 'subscription', licenses: 'license', assignments: 'licenseAssignment',
};
function delegate(resource: BusinessResource): CrudDelegate {
  const value = client[delegateNames[resource]];
  if (!value) throw new Error(`Unknown repository resource ${resource}`);
  return value as CrudDelegate;
}

const employeeInclude: Row = { user: { select: { id: true, email: true, displayName: true, status: true } } };
const licenseInclude: Row = { _count: { select: { assignments: true } }, application: { select: { id: true, name: true } } };
const assignmentInclude: Row = { membership: { include: employeeInclude }, license: { select: { id: true, name: true } } };

export const businessRepository = {
  async list(resource: BusinessResource, organizationId: string, query: { page: number; pageSize: number; sortBy: string; sortOrder: 'asc' | 'desc'; search?: string; status?: string; category?: string }) {
    const where: Row = resource === 'organizations' ? { id: organizationId } : { organizationId };
    if (query.status && resource !== 'employees') where.status = query.status;
    if (query.category && resource === 'applications') where.category = query.category;
    if (query.search) {
      if (['organizations', 'vendors', 'applications', 'subscriptions', 'licenses'].includes(resource)) {
        const field = resource === 'subscriptions' ? 'planName' : 'name';
        where[field] = { contains: query.search, mode: 'insensitive' };
      } else if (resource === 'employees') {
        where.user = { OR: [{ email: { contains: query.search, mode: 'insensitive' } }, { displayName: { contains: query.search, mode: 'insensitive' } }] };
      }
    }
    const include = resource === 'employees' ? employeeInclude : resource === 'licenses' ? licenseInclude : resource === 'assignments' ? assignmentInclude : undefined;
    const [data, total] = await Promise.all([
      delegate(resource).findMany({ where, skip: (query.page - 1) * query.pageSize, take: query.pageSize, orderBy: { [query.sortBy]: query.sortOrder }, ...(include ? { include } : {}) }),
      delegate(resource).count({ where }),
    ]);
    return { data, pagination: { page: query.page, pageSize: query.pageSize, total, pages: Math.ceil(total / query.pageSize) } };
  },
  find(resource: BusinessResource, organizationId: string, id: string): Promise<Row | null> {
    const where = resource === 'organizations' ? { id: organizationId, ...(id === organizationId ? {} : { id: '__not_found__' }) } : resource === 'employees' ? { organizationId, userId: id } : { organizationId, id };
    const include = resource === 'employees' ? employeeInclude : resource === 'licenses' ? licenseInclude : resource === 'assignments' ? assignmentInclude : undefined;
    return delegate(resource).findFirst({ where, ...(include ? { include } : {}) });
  },
  create(resource: BusinessResource, organizationId: string, data: Row): Promise<Row> {
    return delegate(resource).create({ data: resource === 'organizations' ? data : { ...data, organizationId }, ...(resource === 'employees' ? { include: employeeInclude } : {}) });
  },
  async update(resource: BusinessResource, organizationId: string, id: string, data: Row): Promise<Row | null> {
    const where = resource === 'organizations' ? { id: organizationId } : resource === 'employees' ? { organizationId, userId: id } : { organizationId, id };
    const result = await delegate(resource).updateMany({ where, data: resource === 'employees' && typeof data.displayName === 'string' ? { role: data.role, status: data.status, user: { update: { displayName: data.displayName } } } : data });
    if (result.count !== 1) return null;
    return this.find(resource, organizationId, id);
  },
  async remove(resource: BusinessResource, organizationId: string, id: string): Promise<boolean> {
    const where = resource === 'organizations' ? { id: organizationId } : resource === 'employees' ? { organizationId, userId: id } : { organizationId, id };
    if (resource === 'employees') return (await delegate(resource).updateMany({ where, data: { status: 'SUSPENDED' } })).count === 1;
    return (await delegate(resource).deleteMany({ where })).count === 1;
  },
  async findUserByEmail(email: string): Promise<Row | null> {
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true, displayName: true, status: true } });
    return user as Row | null;
  },
  async addEmployee(organizationId: string, userId: string, role: string): Promise<Row> {
    const created = await prisma.membership.create({ data: { organizationId, userId, role: role as 'EMPLOYEE' | 'MANAGER' | 'ORGANIZATION_ADMIN' }, include: { user: { select: { id: true, email: true, displayName: true, status: true } } } });
    return created as unknown as Row;
  },
  async belongsTo(resource: 'vendor' | 'application' | 'membership' | 'license', organizationId: string, id: string): Promise<boolean> {
    if (resource === 'vendor') return (await prisma.vendor.count({ where: { organizationId, id } })) === 1;
    if (resource === 'application') return (await prisma.saaSApplication.count({ where: { organizationId, id } })) === 1;
    if (resource === 'membership') return (await prisma.membership.count({ where: { organizationId, id, status: 'ACTIVE' } })) === 1;
    return (await prisma.license.count({ where: { organizationId, id } })) === 1;
  },
  async getAssignmentCapacity(organizationId: string, licenseId: string): Promise<{ totalSeats: number; assigned: number } | null> {
    const license = await prisma.license.findFirst({ where: { organizationId, id: licenseId }, select: { totalSeats: true, _count: { select: { assignments: { where: { releasedAt: null } } } } } });
    return license ? { totalSeats: license.totalSeats, assigned: license._count.assignments } : null;
  },
  async createAssignment(organizationId: string, licenseId: string, membershipId: string): Promise<Row> {
    return prisma.$transaction(async (transaction) => {
      const license = await transaction.license.findFirst({ where: { organizationId, id: licenseId }, select: { totalSeats: true, _count: { select: { assignments: { where: { releasedAt: null } } } } } });
      if (!license) return Promise.reject(new Error('LICENSE_NOT_FOUND'));
      if (license._count.assignments >= license.totalSeats) return Promise.reject(new Error('LICENSE_CAPACITY'));
      const existing = await transaction.licenseAssignment.findFirst({ where: { organizationId, licenseId, membershipId, releasedAt: null } });
      if (existing) return Promise.reject(new Error('ASSIGNMENT_EXISTS'));
      const created = await transaction.licenseAssignment.create({ data: { organizationId, licenseId, membershipId }, include: assignmentInclude as never });
      return created as unknown as Row;
    }, { isolationLevel: 'Serializable' });
  },
  async releaseAssignment(organizationId: string, licenseId: string, assignmentId: string): Promise<boolean> {
    const result = await prisma.licenseAssignment.updateMany({ where: { organizationId, licenseId, id: assignmentId, releasedAt: null }, data: { releasedAt: new Date() } });
    return result.count === 1;
  },
};
void (null as unknown as PrismaClient);
