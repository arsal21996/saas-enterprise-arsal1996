import { Prisma } from '@prisma/client';

export class AppError extends Error {
  constructor(message: string, public readonly statusCode = 500, public readonly code = 'INTERNAL_ERROR') { super(message); this.name = 'AppError'; }
}

export function mapPrismaError(error: unknown): AppError | undefined {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return undefined;
  if (error.code === 'P2002') return new AppError('A record with these values already exists', 409, 'CONFLICT');
  if (error.code === 'P2025') return new AppError('Requested record was not found', 404, 'NOT_FOUND');
  return undefined;
}
