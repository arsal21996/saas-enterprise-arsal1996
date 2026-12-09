import type { ErrorRequestHandler } from 'express';
import { logger } from '../config/logger.js';
import { normalizeError } from '../utils/errors.js';

export const errorHandler: ErrorRequestHandler = (error: unknown, request, response, _next) => {
  const normalized = normalizeError(error);
  if (normalized.statusCode >= 500) {
    logger.error({ err: error, requestId: request.id }, 'Request failed');
  } else {
    logger.warn({ code: normalized.code, requestId: request.id }, normalized.message);
  }
  response.status(normalized.statusCode).json({
    error: {
      code: normalized.code,
      message: normalized.message,
      requestId: request.id,
    },
  });
};
