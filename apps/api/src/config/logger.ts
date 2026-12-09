import pino from 'pino';
import { env } from './env.js';

export const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: ['req.headers.authorization', 'req.headers.cookie', 'password', 'refreshToken', 'token'],
    censor: '[REDACTED]',
  },
  base: { service: 'saas-platform-api', environment: env.NODE_ENV },
});
