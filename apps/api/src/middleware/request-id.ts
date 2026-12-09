import type { RequestHandler } from 'express';
import { randomUUID } from 'node:crypto';

export const requestId: RequestHandler = (request, response, next) => {
  const incoming = request.header('x-request-id');
  const id = incoming && /^[a-zA-Z0-9._-]{1,128}$/.test(incoming) ? incoming : randomUUID();
  response.setHeader('x-request-id', id);
  request.id = id;
  next();
};
