import { app, startApp } from './app';
import { registerAllHandlers } from './handlers';
import { logger } from './utils';
import { config } from './config';

async function main(): Promise<void> {
  logger.info('Starting Fujimon bot...');
  logger.info(`Environment: ${config.app.nodeEnv}`);
  logger.info(`GitHub repo: ${config.github.owner}/${config.github.repo}`);

  // Register all handlers
  registerAllHandlers(app);

  // Start the app
  await startApp();

  logger.info('Fujimon bot is ready!');
}

main().catch((error) => {
  logger.error('Fatal error', error as Error);
  process.exit(1);
});
