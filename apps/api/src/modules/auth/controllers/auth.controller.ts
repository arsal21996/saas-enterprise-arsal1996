import type { RequestHandler } from 'express';
import { auditService } from '../../audit/services/audit.service.js';
import type { AuditAction } from '../../audit/models/audit-event.model.js';
import { authService } from '../services/auth.instance.js';
import { clearRefreshCookie, readRefreshCookie, setRefreshCookie } from '../../../utils/refresh-cookie.js';
import { registerSchema, loginSchema, passwordChangeSchema } from '../validators/auth.schema.js';
import { AppError } from '../../../utils/errors.js';

export const register: RequestHandler = async (request, response) => {
  const input = registerSchema.parse(request.body);
  const result = await authService.register(input);
  await auditService.record({ organizationId: result.organization.id, actorUserId: result.user.id, action: 'user.registered', resourceType: 'user', resourceId: result.user.id, requestId: request.id, metadata: { role: result.role } });
  setRefreshCookie(response, result.refreshToken);
  response.status(201).json({ user: result.user, organization: result.organization, role: result.role, accessToken: result.accessToken, expiresIn: result.expiresIn });
};

export const login: RequestHandler = async (request, response) => {
  const input = loginSchema.parse(request.body);
  const result = await authService.login(input);
  await auditService.record({ organizationId: result.organization.id, actorUserId: result.user.id, action: 'user.login', resourceType: 'session', resourceId: null, requestId: request.id });
  setRefreshCookie(response, result.refreshToken);
  response.json({ user: result.user, organization: result.organization, role: result.role, accessToken: result.accessToken, expiresIn: result.expiresIn });
};

export const refresh: RequestHandler = async (request, response) => {
  const token = readRefreshCookie(request);
  if (!token) throw new AppError('Refresh token is required', 401, 'INVALID_REFRESH_TOKEN');
  const result = await authService.refresh(token);
  setRefreshCookie(response, result.refreshToken);
  response.json({ user: result.user, organization: result.organization, role: result.role, accessToken: result.accessToken, expiresIn: result.expiresIn });
};

export const logout: RequestHandler = async (request, response) => {
  const auth = request.auth;
  await authService.logout(readRefreshCookie(request));
  if (auth) await auditService.record({ organizationId: auth.organizationId, actorUserId: auth.sub, action: 'user.logout', resourceType: 'session', resourceId: null, requestId: request.id });
  clearRefreshCookie(response);
  response.status(204).end();
};

export const currentUser: RequestHandler = async (request, response) => {
  if (!request.auth) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
  response.json(await authService.me(request.auth.sub, request.auth.organizationId));
};

export const changePassword: RequestHandler = async (request, response) => {
  if (!request.auth) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
  const input = passwordChangeSchema.parse(request.body);
  await authService.changePassword(request.auth.sub, input.currentPassword, input.newPassword);
  await auditService.record({ organizationId: request.auth.organizationId, actorUserId: request.auth.sub, action: 'user.password_changed', resourceType: 'user', resourceId: request.auth.sub, requestId: request.id, metadata: { changed: true } });
  clearRefreshCookie(response);
  response.status(204).end();
};

export function auditActionForAuth(action: AuditAction): AuditAction { return action; }
