import type { RequestHandler } from 'express';
import { authService } from '../services/auth.instance.js';
import { clearRefreshCookie, readRefreshCookie, setRefreshCookie } from '../../../utils/refresh-cookie.js';
import { registerSchema, loginSchema, passwordChangeSchema } from '../validators/auth.schema.js';
import { AppError } from '../../../utils/errors.js';

export const register: RequestHandler = async (request, response) => {
  const input = registerSchema.parse(request.body);
  const result = await authService.register(input);
  setRefreshCookie(response, result.refreshToken);
  response.status(201).json({ user: result.user, organization: result.organization, role: result.role, accessToken: result.accessToken, expiresIn: result.expiresIn });
};

export const login: RequestHandler = async (request, response) => {
  const input = loginSchema.parse(request.body);
  const result = await authService.login(input);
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
  await authService.logout(readRefreshCookie(request));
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
  clearRefreshCookie(response);
  response.status(204).end();
};
