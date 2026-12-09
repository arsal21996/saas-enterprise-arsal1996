import { z } from 'zod';
import { AUDIT_ACTIONS } from '../models/audit-event.model.js';

export const auditQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  actorUserId: z.string().uuid().optional(),
  action: z.enum(AUDIT_ACTIONS).optional(),
  resourceType: z.string().trim().min(1).max(80).optional(),
  resourceId: z.string().trim().min(1).max(128).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
}).refine((value) => !value.from || !value.to || value.from <= value.to, {
  message: 'from must be earlier than or equal to to', path: ['from'],
});
