import type { Request, Response } from 'express';
import type { AccessClaims } from '../utils/access-token.js';

declare global {
  namespace Express {
    interface Request {
      id: string;
      auth?: AccessClaims;
    }
  }
}

export function requestContext(request: Request): { requestId: string } {
  return { requestId: request.id };
}
