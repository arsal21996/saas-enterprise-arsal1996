import { createServer } from 'node:http';
import { createApp } from './app.js';
import { connectMongo, disconnectMongo } from './config/mongo.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { connectPostgres, disconnectPostgres } from './config/postgres.js';

async function main(): Promise<void> {
  await Promise.all([connectPostgres(), connectMongo()]);
  const server = createServer(createApp());
  server.listen(env.API_PORT, env.API_HOST, () => {
    logger.info({ host: env.API_HOST, port: env.API_PORT }, 'API server listening');
  });

  let closing = false;
  const shutdown = (signal: string): void => {
    if (closing) return;
    closing = true;
    logger.info({ signal }, 'Graceful shutdown started');
    server.close((error) => {
      if (error) logger.error({ err: error }, 'HTTP server close failed');
      void Promise.allSettled([disconnectPostgres(), disconnectMongo()]).then(() => {
        process.exitCode = error ? 1 : 0;
      });
    });
  };
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((error: unknown) => {
  logger.fatal({ err: error }, 'API startup failed');
  process.exitCode = 1;
});
