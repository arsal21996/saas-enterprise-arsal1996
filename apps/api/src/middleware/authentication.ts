import type { RequestHandler } from 'express';
import { verifyAccessToken } from '../utils/access-token.js';
import { AppError } from '../utils/errors.js';

export const requireAuthentication: RequestHandler = async (request, _response, next) => {
  const authorization = request.header('authorization');
  if (!authorization?.startsWith('Bearer ')) return next(new AppError('Authentication required', 401, 'UNAUTHENTICATED'));
  try {
    request.auth = await verifyAccessToken(authorization.slice(7));
    next();
  } catch {
    next(new AppError('Invalid or expired access token', 401, 'INVALID_TOKEN'));
  }
};
