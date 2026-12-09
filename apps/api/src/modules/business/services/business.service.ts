import type { BusinessResource, Row } from '../repositories/business.repository.js';
import { businessRepository } from '../repositories/business.repository.js';
import { AppError } from '../../../utils/errors.js';
import type { ListQuery } from '../validators/business.schema.js';

const sorts: Record<BusinessResource, string[]> = {
  organizations: ['name', 'slug', 'createdAt'], employees: ['createdAt'], vendors: ['name', 'createdAt'], applications: ['name', 'category', 'status', 'createdAt'], subscriptions: ['planName', 'costMinor', 'startDate', 'renewalDate', 'status'], licenses: ['name', 'totalSeats', 'createdAt'], assignments: ['assignedAt'],
};

export class BusinessService {
  constructor(private readonly repository = businessRepository) {}

  async list(resource: BusinessResource, organizationId: string, query: ListQuery) {
    const sortBy = query.sortBy ?? sorts[resource][0] ?? 'createdAt';
    if (!sorts[resource].includes(sortBy)) throw new AppError('Unsupported sort field', 400, 'INVALID_SORT');
    return this.repository.list(resource, organizationId, { ...query, sortBy, sortOrder: query.sortOrder });
  }

  async get(resource: BusinessResource, organizationId: string, id: string) {
    const record = await this.repository.find(resource, organizationId, id);
    if (!record) throw new AppError('Resource not found', 404, 'NOT_FOUND');
    return record;
  }

  async create(resource: BusinessResource, organizationId: string, data: Row) {
    await this.validateRelations(resource, organizationId, data);
    try { return await this.repository.create(resource, organizationId, data); }
    catch (error) { throw error; }
  }

  async update(resource: BusinessResource, organizationId: string, id: string, data: Row) {
    await this.get(resource, organizationId, id);
    await this.validateRelations(resource, organizationId, data);
    const updated = await this.repository.update(resource, organizationId, id, data);
    if (!updated) throw new AppError('Resource not found', 404, 'NOT_FOUND');
    return updated;
  }

  async remove(resource: BusinessResource, organizationId: string, id: string): Promise<void> {
    const removed = await this.repository.remove(resource, organizationId, id);
    if (!removed) throw new AppError('Resource not found', 404, 'NOT_FOUND');
  }

  async createEmployee(organizationId: string, data: Row) {
    const email = String(data.email).toLowerCase();
    const user = await this.repository.findUserByEmail(email);
    if (!user || user.status !== 'ACTIVE') throw new AppError('An active registered account is required before adding a member', 404, 'USER_NOT_FOUND');
    try { return await this.repository.addEmployee(organizationId, String(user.id), String(data.role)); }
    catch (error) { throw error; }
  }

  async createAssignment(organizationId: string, licenseId: string, membershipId: string) {
    if (!(await this.repository.belongsTo('license', organizationId, licenseId))) throw new AppError('License not found', 404, 'NOT_FOUND');
    if (!(await this.repository.belongsTo('membership', organizationId, membershipId))) throw new AppError('Active organization member not found', 404, 'NOT_FOUND');
    try { return await this.repository.createAssignment(organizationId, licenseId, membershipId); }
    catch (error) {
      if (error instanceof Error && error.message === 'LICENSE_NOT_FOUND') throw new AppError('License not found', 404, 'NOT_FOUND');
      if (error instanceof Error && error.message === 'LICENSE_CAPACITY') throw new AppError('No unassigned seats remain', 409, 'LICENSE_CAPACITY');
      if (error instanceof Error && error.message === 'ASSIGNMENT_EXISTS') throw new AppError('Member already has this license', 409, 'ASSIGNMENT_EXISTS');
      throw error;
    }
  }

  async releaseAssignment(organizationId: string, licenseId: string, assignmentId: string): Promise<void> {
    if (!(await this.repository.releaseAssignment(organizationId, licenseId, assignmentId))) throw new AppError('Assignment not found', 404, 'NOT_FOUND');
  }

  private async validateRelations(resource: BusinessResource, organizationId: string, data: Row): Promise<void> {
    if (resource === 'applications' && typeof data.vendorId === 'string' && !(await this.repository.belongsTo('vendor', organizationId, data.vendorId))) throw new AppError('Vendor not found in this organization', 422, 'INVALID_RELATIONSHIP');
    if ((resource === 'subscriptions' || resource === 'licenses') && typeof data.applicationId === 'string' && !(await this.repository.belongsTo('application', organizationId, data.applicationId))) throw new AppError('Application not found in this organization', 422, 'INVALID_RELATIONSHIP');
  }
}

export const businessService = new BusinessService();
