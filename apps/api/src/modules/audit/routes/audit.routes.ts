import { Router } from 'express';
import { requireAuthentication } from '../../../middleware/authentication.js';
import { requireOrganizationScope, requireRoles } from '../../../middleware/authorization.js';
import { listAuditEvents } from '../controllers/audit.controller.js';

export const auditRouter = Router();
auditRouter.get('/organizations/:organizationId/audit-events', requireAuthentication, requireOrganizationScope, requireRoles('SUPER_ADMIN', 'ORGANIZATION_ADMIN'), listAuditEvents);
