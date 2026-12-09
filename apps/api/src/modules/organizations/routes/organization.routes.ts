import { Router } from 'express';
import { requireAuthentication } from '../../../middleware/authentication.js';
import { requireOrganizationScope, requireRoles } from '../../../middleware/authorization.js';
import { getOrganization, listOrganizationMembers } from '../controllers/organization.controller.js';
import { businessRouter } from '../../business/routes/business.routes.js';
import { organizationCreate, organizationUpdate } from '../../business/validators/business.schema.js';
import { businessService } from '../../business/services/business.service.js';
import type { RequestHandler } from 'express';
import { AppError } from '../../../utils/errors.js';

const createOrganization: RequestHandler = async (request, response) => {
  const data = organizationCreate.parse(request.body);
  response.status(201).json({ data: await businessService.create('organizations', request.auth?.organizationId ?? '', data) });
};
const updateOrganization: RequestHandler = async (request, response) => {
  const organizationId = request.params.organizationId;
  if (!organizationId) throw new AppError('Organization not found', 404, 'NOT_FOUND');
  const data = organizationUpdate.parse(request.body);
  response.json({ data: await businessService.update('organizations', organizationId, organizationId, data) });
};
const deleteOrganization: RequestHandler = async (request, response) => {
  const organizationId = request.params.organizationId;
  if (!organizationId) throw new AppError('Organization not found', 404, 'NOT_FOUND');
  await businessService.update('organizations', organizationId, organizationId, { status: 'SUSPENDED' });
  response.status(204).end();
};

export const organizationRouter = Router();
organizationRouter.use(requireAuthentication);
organizationRouter.post('/', requireRoles('SUPER_ADMIN'), createOrganization);
organizationRouter.get('/:organizationId', requireOrganizationScope, getOrganization);
organizationRouter.patch('/:organizationId', requireOrganizationScope, requireRoles('SUPER_ADMIN', 'ORGANIZATION_ADMIN'), updateOrganization);
organizationRouter.delete('/:organizationId', requireOrganizationScope, requireRoles('SUPER_ADMIN', 'ORGANIZATION_ADMIN'), deleteOrganization);
organizationRouter.get('/:organizationId/members', requireOrganizationScope, requireRoles('SUPER_ADMIN', 'ORGANIZATION_ADMIN'), listOrganizationMembers);
organizationRouter.use('/:organizationId', businessRouter);
void listOrganizationMembers;
