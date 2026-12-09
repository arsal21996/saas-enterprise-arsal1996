import { Router } from 'express';
import { requireAuthentication } from '../../../middleware/authentication.js';
import { requireOrganizationScope, requireRoles } from '../../../middleware/authorization.js';
import { getOrganization, listOrganizationMembers } from '../controllers/organization.controller.js';

export const organizationRouter = Router();
organizationRouter.use(requireAuthentication);
organizationRouter.get('/:organizationId', requireOrganizationScope, getOrganization);
organizationRouter.get('/:organizationId/members', requireOrganizationScope, requireRoles('SUPER_ADMIN', 'ORGANIZATION_ADMIN'), listOrganizationMembers);
