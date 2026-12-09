import { Router } from 'express';
import { requireAuthentication } from '../../../middleware/authentication.js';
import { requireOrganizationScope, requireRoles } from '../../../middleware/authorization.js';
import { setAccountStatus } from '../../auth/controllers/account-status.controller.js';

export const adminRouter = Router();
adminRouter.patch('/organizations/:organizationId/members/:userId/status', requireAuthentication, requireOrganizationScope, requireRoles('SUPER_ADMIN', 'ORGANIZATION_ADMIN'), setAccountStatus);
