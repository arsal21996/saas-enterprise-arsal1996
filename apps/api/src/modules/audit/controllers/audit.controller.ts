import type { RequestHandler } from 'express';
import { AppError } from '../../../utils/errors.js';
import { auditService } from '../services/audit.service.js';
import { auditQuerySchema } from '../validators/audit.schema.js';

export const listAuditEvents: RequestHandler = async (request, response) => {
  const organizationId = request.params.organizationId;
  if (!organizationId) throw new AppError('Organization not found', 404, 'NOT_FOUND');
  const filters = auditQuerySchema.parse(request.query);
  response.json(await auditService.list(organizationId, filters));
};
