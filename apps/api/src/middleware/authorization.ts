import type { RequestHandler } from 'express';
import type { AccessClaims } from '../utils/access-token.js';
import { AppError } from '../utils/errors.js';

export function requireRoles(...roles: AccessClaims['role'][]): RequestHandler {
  return (request, _response, next) => {
    if (!request.auth) return next(new AppError('Authentication required', 401, 'UNAUTHENTICATED'));
    if (!roles.includes(request.auth.role)) return next(new AppError('Insufficient permissions', 403, 'FORBIDDEN'));
    next();
  };
}

export const requireOrganizationScope: RequestHandler = (request, _response, next) => {
  const auth = request.auth;
  const requestedOrganizationId = request.params.organizationId;
  if (!auth) return next(new AppError('Authentication required', 401, 'UNAUTHENTICATED'));
  if (auth.role !== 'SUPER_ADMIN' && requestedOrganizationId !== auth.organizationId) {
    return next(new AppError('Organization not found', 404, 'NOT_FOUND'));
  }
  next();
};
