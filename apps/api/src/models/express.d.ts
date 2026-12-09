import type { Request } from 'express';

declare global {
  namespace Express {
    interface Request {
      id: string;
    }
  }
}

export function requestContext(request: Request): { requestId: string } {
  return { requestId: request.id };
}
