import type { Request, RequestHandler } from 'express';
import { z } from 'zod';
import { AppError } from '../../../utils/errors.js';
import { businessService } from '../services/business.service.js';
import { assignmentCreate, applicationCreate, applicationUpdate, employeeCreate, employeeUpdate, licenseCreate, licenseUpdate, listQuery, organizationCreate, organizationUpdate, subscriptionCreate, subscriptionUpdate, vendorCreate, vendorUpdate } from '../validators/business.schema.js';
import type { BusinessResource, Row } from '../repositories/business.repository.js';

const schemas: Record<Exclude<BusinessResource, 'assignments'>, { create: z.ZodType; update: z.ZodType }> = {
  organizations: { create: organizationCreate, update: organizationUpdate }, employees: { create: employeeCreate, update: employeeUpdate }, vendors: { create: vendorCreate, update: vendorUpdate }, applications: { create: applicationCreate, update: applicationUpdate }, subscriptions: { create: subscriptionCreate, update: subscriptionUpdate }, licenses: { create: licenseCreate, update: licenseUpdate },
};
function organizationId(request: Request): string {
  const id = request.params.organizationId;
  if (!id) throw new AppError('Organization not found', 404, 'NOT_FOUND');
  return id;
}
function resource(request: Request): Exclude<BusinessResource, 'assignments'> {
  const value = request.params.resource;
  if (value === 'organizations' || value === 'employees' || value === 'vendors' || value === 'applications' || value === 'subscriptions' || value === 'licenses') return value;
  throw new AppError('Resource not found', 404, 'NOT_FOUND');
}
function resourceId(request: Request): string {
  const id = request.params.id;
  if (!id) throw new AppError('Resource not found', 404, 'NOT_FOUND');
  return id;
}
function validateBody(request: Request, mode: 'create' | 'update'): Row {
  const type = resource(request);
  return schemas[type][mode].parse(request.body) as Row;
}

export const listResources: RequestHandler = async (request, response) => {
  const type = resource(request);
  const query = listQuery.parse(request.query);
  response.json(await businessService.list(type, organizationId(request), query));
};
export const getResource: RequestHandler = async (request, response) => {
  response.json({ data: await businessService.get(resource(request), organizationId(request), resourceId(request)) });
};
export const createResource: RequestHandler = async (request, response) => {
  const type = resource(request);
  const data = validateBody(request, 'create');
  const created = type === 'employees' ? await businessService.createEmployee(organizationId(request), data) : await businessService.create(type, organizationId(request), data);
  response.status(201).json({ data: created });
};
export const updateResource: RequestHandler = async (request, response) => {
  const updated = await businessService.update(resource(request), organizationId(request), resourceId(request), validateBody(request, 'update'));
  response.json({ data: updated });
};
export const deleteResource: RequestHandler = async (request, response) => {
  await businessService.remove(resource(request), organizationId(request), resourceId(request));
  response.status(204).end();
};
export const createAssignment: RequestHandler = async (request, response) => {
  const input = assignmentCreate.parse(request.body);
  response.status(201).json({ data: await businessService.createAssignment(organizationId(request), resourceId(request), input.membershipId) });
};
export const deleteAssignment: RequestHandler = async (request, response) => {
  await businessService.releaseAssignment(organizationId(request), resourceId(request), request.params.assignmentId ?? '');
  response.status(204).end();
};
