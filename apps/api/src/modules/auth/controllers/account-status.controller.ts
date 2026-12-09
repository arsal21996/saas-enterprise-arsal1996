import type { RequestHandler } from 'express';
import { authRepository } from '../../auth/repositories/auth.repository.js';
import { accountStatusSchema } from '../../auth/validators/account-status.schema.js';
import { AppError } from '../../../utils/errors.js';

export const setAccountStatus: RequestHandler = async (request, response) => {
  const organizationId = request.params.organizationId;
  const userId = request.params.userId;
  const auth = request.auth;
  if (!organizationId || !userId || !auth) throw new AppError('Not found', 404, 'NOT_FOUND');
  const input = accountStatusSchema.parse(request.body);
  const membership = await authRepository.findMembership(organizationId, userId);
  if (!membership) throw new AppError('Member not found', 404, 'NOT_FOUND');
  if (membership.role === 'SUPER_ADMIN' && auth.role !== 'SUPER_ADMIN') throw new AppError('Insufficient permissions', 403, 'FORBIDDEN');
  const updated = await authRepository.setAccountStatus(userId, input.status);
  response.json({ user: { id: updated.id, email: updated.email, displayName: updated.displayName, status: updated.status } });
};
