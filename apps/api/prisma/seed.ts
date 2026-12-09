import { PrismaClient } from '@prisma/client';
import { env } from '../src/config/env.js';

const prisma = new PrismaClient();

async function seed(): Promise<void> {
  await prisma.organization.upsert({
    where: { slug: env.SEED_ORGANIZATION_SLUG },
    update: { name: env.SEED_ORGANIZATION_NAME },
    create: {
      name: env.SEED_ORGANIZATION_NAME,
      slug: env.SEED_ORGANIZATION_SLUG,
    },
  });
  console.info(`Seeded organization '${env.SEED_ORGANIZATION_SLUG}'.`);
}

seed()
  .catch((error: unknown) => {
    console.error('Database seed failed.', error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
