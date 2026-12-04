import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { closeDatabase, initializeDatabase } from './database/prismaClient.js';

async function startServer() {
  await initializeDatabase();
  const app = createApp();

  const server = app.listen(env.port, env.host, () => {
    logger.info('ANVIKSHA backend server listening', {
      port: env.port,
      host: env.host,
      apiPrefix: env.apiPrefix,
      llmProvider: env.llmProvider,
      llmModel: env.llmModel,
    });
  });

  const shutdown = async (signal: string) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await closeDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch(async (err) => {
  logger.error('Failed to start server', {
    error: err instanceof Error ? err.message : String(err),
  });
  await closeDatabase();
  process.exit(1);
});
