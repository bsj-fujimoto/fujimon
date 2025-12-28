import { App } from '@slack/bolt';
import { registerCommands } from './commands';
import { registerMessageHandlers } from './messages';
import { logger } from '../utils';

export function registerAllHandlers(app: App): void {
  registerCommands(app);
  registerMessageHandlers(app);
  logger.info('All handlers registered');
}

export { registerCommands } from './commands';
export { registerMessageHandlers } from './messages';
