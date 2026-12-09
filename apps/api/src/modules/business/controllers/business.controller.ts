import type { Request, RequestHandler } from 'express';
import { z } from 'zod';
import { AppError } from '../../../utils/errors.js';
import { businessService } from '../services/business.service.js';
import { assignmentCreate, applicationCreate, applicationUpdate, employeeCreate, employeeUpdate, licenseCreate, licenseUpdate, listQuery, organizationCreate, organizationUpdate, subscriptionCreate, subscriptionUpdate, vendorCreate, vendorUpdate } from '../validators/business.schema.js';
import { auditService } from '../../audit/services/audit.service.js';
import type { AuditAction } from '../../audit/models/audit-event.model.js';
import type { BusinessResource, Row } from '../repositories/business.repository.js';

const schemas: Record<Exclude<BusinessResource, 'assignments'>, { create: z.ZodType; update: z.ZodType }> = {
  organizations: { create: organizationCreate, update: organizationUpdate }, employees: { create: employeeCreate, update: employeeUpdate }, vendors: { create: vendorCreate, update: vendorUpdate }, applications: { create: applicationCreate, update: applicationUpdate }, subscriptions: { create: subscriptionCreate, update: subscriptionUpdate }, licenses: { create: licenseCreate, update: licenseUpdate },
};
function organizationId(request: Request): string { const id = request.params.organizationId; if (!id) throw new AppError('Organization not found', 404, 'NOT_FOUND'); return id; }
function resource(request: Request): Exclude<BusinessResource, 'assignments'> {
  const value = request.params.resource;
  if (value === 'organizations' || value === 'employees' || value === 'vendors' || value === 'applications' || value === 'subscriptions' || value === 'licenses') return value;
  throw new AppError('Resource not found', 404, 'NOT_FOUND');
}
function resourceId(request: Request): string { const id = request.params.id; if (!id) throw new AppError('Resource not found', 404, 'NOT_FOUND'); return id; }
function validateBody(request: Request, mode: 'create' | 'update'): Row { const type = resource(request); return schemas[type][mode].parse(request.body) as Row; }
function eventAction(type: Exclude<BusinessResource, 'assignments'>, operation: 'created' | 'updated' | 'deleted'): AuditAction {
  if (type === 'employees' && operation === 'deleted') return 'employee.deactivated';
  if (type === 'employees' && operation === 'created') return 'employee.created';
  if (type === 'employees' && operation === 'updated') return 'employee.updated';
  if (type === 'applications') return `application.${operation}` as AuditAction;
  if (type === 'subscriptions') return `subscription.${operation}` as AuditAction;
  if (type === 'licenses') return `license.${operation}` as AuditAction;
  return 'organization.updated';
}
function actor(request: Request) { if (!request.auth) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED'); return request.auth; }
function safeMetadata(data: Row): Record<string, unknown> { return { changedFields: Object.keys(data).filter((key) => !/password|token|secret|cookie|authorization/i.test(key)) }; }

export const listResources: RequestHandler = async (request, response) => { const type = resource(request); response.json(await businessService.list(type, organizationId(request), listQuery.parse(request.query))); };
export const getResource: RequestHandler = async (request, response) => { response.json({ data: await businessService.get(resource(request), organizationId(request), resourceId(request)) }); };
export const createResource: RequestHandler = async (request, response) => {
  const type = resource(request); const data = validateBody(request, 'create');
  const created = type === 'employees' ? await businessService.createEmployee(organizationId(request), data) : await businessService.create(type, organizationId(request), data);
  const identity = actor(request); const id = typeof created.id === 'string' ? created.id : null;
  await auditService.record({ organizationId: organizationId(request), actorUserId: identity.sub, action: eventAction(type, 'created'), resourceType: type, resourceId: id, requestId: request.id, metadata: safeMetadata(data) });
  response.status(201).json({ data: created });
};
export const updateResource: RequestHandler = async (request, response) => {
  const type = resource(request); const data = validateBody(request, 'update'); const id = resourceId(request);
  const updated = await businessService.update(type, organizationId(request), id, data); const identity = actor(request);
  const action: AuditAction = type === 'employees' && typeof data.role === 'string' ? 'membership.role_changed' : eventAction(type, 'updated');
  await auditService.record({ organizationId: organizationId(request), actorUserId: identity.sub, action, resourceType: type, resourceId: id, requestId: request.id, metadata: safeMetadata(data) });
  response.json({ data: updated });
};
export const deleteResource: RequestHandler = async (request, response) => {
  const type = resource(request); const id = resourceId(request); await businessService.remove(type, organizationId(request), id); const identity = actor(request);
  await auditService.record({ organizationId: organizationId(request), actorUserId: identity.sub, action: eventAction(type, 'deleted'), resourceType: type, resourceId: id, requestId: request.id });
  response.status(204).end();
};
export const createAssignment: RequestHandler = async (request, response) => {
  const input = assignmentCreate.parse(request.body); const organization = organizationId(request); const licenseId = resourceId(request);
  const created = await businessService.createAssignment(organization, licenseId, input.membershipId); const identity = actor(request);
  await auditService.record({ organizationId: organization, actorUserId: identity.sub, action: 'license.assignment.created', resourceType: 'license_assignment', resourceId: typeof created.id === 'string' ? created.id : null, requestId: request.id, metadata: { licenseId, membershipId: input.membershipId } });
  response.status(201).json({ data: created });
};
export const deleteAssignment: RequestHandler = async (request, response) => {
  const organization = organizationId(request); const licenseId = resourceId(request); const assignmentId = request.params.assignmentId ?? '';
  await businessService.releaseAssignment(organization, licenseId, assignmentId); const identity = actor(request);
  await auditService.record({ organizationId: organization, actorUserId: identity.sub, action: 'license.assignment.released', resourceType: 'license_assignment', resourceId: assignmentId, requestId: request.id, metadata: { licenseId } });
  response.status(204).end();
};
