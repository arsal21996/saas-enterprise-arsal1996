import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';

export type MembershipRole = 'SUPER_ADMIN' | 'ORGANIZATION_ADMIN' | 'MANAGER' | 'EMPLOYEE';
export type UserStatus = 'ACTIVE' | 'SUSPENDED';

export class AppError extends Error {
  constructor(message: string, public readonly statusCode = 500, public readonly code = 'INTERNAL_ERROR') { super(message); this.name = 'AppError'; }
}

export function normalizeError(error: unknown): { statusCode: number; code: string; message: string } {
  if (error instanceof AppError) return { statusCode: error.statusCode, code: error.code, message: error.message };
  if (error instanceof ZodError) return { statusCode: 400, code: 'VALIDATION_ERROR', message: 'Request validation failed' };
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') return { statusCode: 409, code: 'CONFLICT', message: 'A record with these values already exists' };
    if (error.code === 'P2025') return { statusCode: 404, code: 'NOT_FOUND', message: 'Requested record was not found' };
  }
  return { statusCode: 500, code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' };
}
