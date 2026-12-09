import { Router } from 'express';
import { requireAuthentication } from '../../../middleware/authentication.js';
import { requireOrganizationScope, requireRoles } from '../../../middleware/authorization.js';
import { createAssignment, createResource, deleteAssignment, deleteResource, getResource, listResources, updateResource } from '../controllers/business.controller.js';

export const businessRouter = Router({ mergeParams: true });
businessRouter.use(requireAuthentication, requireOrganizationScope);

const admin = requireRoles('SUPER_ADMIN', 'ORGANIZATION_ADMIN');
const managers = requireRoles('SUPER_ADMIN', 'ORGANIZATION_ADMIN', 'MANAGER');
const members = requireRoles('SUPER_ADMIN', 'ORGANIZATION_ADMIN', 'MANAGER', 'EMPLOYEE');

for (const resource of ['organizations', 'employees', 'vendors', 'applications', 'subscriptions', 'licenses'] as const) {
  const route = Router({ mergeParams: true });
  const readRoles = resource === 'employees' ? requireRoles('SUPER_ADMIN', 'ORGANIZATION_ADMIN', 'MANAGER') : members;
  const writeRoles = resource === 'organizations' || resource === 'employees' || resource === 'vendors' ? admin : managers;
  route.get('/', readRoles, listResources);
  route.post('/', writeRoles, createResource);
  route.get('/:id', readRoles, getResource);
  route.patch('/:id', writeRoles, updateResource);
  route.delete('/:id', writeRoles, deleteResource);
  businessRouter.use(`/${resource}`, route);
}

businessRouter.post('/licenses/:id/assignments', managers, createAssignment);
businessRouter.delete('/licenses/:id/assignments/:assignmentId', managers, deleteAssignment);
