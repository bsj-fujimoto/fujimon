import { App, LogLevel } from '@slack/bolt';
import { config } from './config';
import { logger } from './utils';

function getSlackLogLevel(): LogLevel {
  const levelMap: Record<string, LogLevel> = {
    debug: LogLevel.DEBUG,
    info: LogLevel.INFO,
    warn: LogLevel.WARN,
    error: LogLevel.ERROR,
  };
  return levelMap[config.app.logLevel] || LogLevel.INFO;
}

export const app = new App({
  token: config.slack.botToken,
  signingSecret: config.slack.signingSecret,
  socketMode: true,
  appToken: config.slack.appToken,
  logLevel: getSlackLogLevel(),
});

export async function startApp(): Promise<void> {
  try {
    await app.start(config.app.port);
    logger.info(`Fujimon bot is running on port ${config.app.port}`);
  } catch (error) {
    logger.error('Failed to start the app', error as Error);
    throw error;
  }
}
