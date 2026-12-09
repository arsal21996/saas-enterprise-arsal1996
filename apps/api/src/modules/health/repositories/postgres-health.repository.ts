import { prisma } from '../../../config/postgres.js';

export const postgresHealthRepository = {
  async check(): Promise<boolean> {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  },
};
