import { App, SayFn } from '@slack/bolt';
import { logger } from '../utils';
import * as github from '../services/github';

interface ParsedIntent {
  action: string;
  entity: string;
  params: Record<string, string | number>;
}

function parseMessage(text: string): ParsedIntent | null {
  const lowerText = text.toLowerCase();

  // Issue patterns
  if (lowerText.includes('issue')) {
    if (lowerText.includes('list') || lowerText.includes('show') || lowerText.includes('見せて') || lowerText.includes('一覧')) {
      const state = lowerText.includes('closed') || lowerText.includes('クローズ') ? 'closed' : 'open';
      return { action: 'list', entity: 'issues', params: { state } };
    }
    if (lowerText.includes('create') || lowerText.includes('作成') || lowerText.includes('作って')) {
      const titleMatch = text.match(/[「「](.+?)[」」]/);
      return { action: 'create', entity: 'issue', params: { title: titleMatch?.[1] || '' } };
    }
    const viewMatch = lowerText.match(/issue\s*#?(\d+)/i) || lowerText.match(/#(\d+)/);
    if (viewMatch) {
      return { action: 'view', entity: 'issue', params: { number: parseInt(viewMatch[1], 10) } };
    }
  }

  // PR patterns
  if (lowerText.includes('pr') || lowerText.includes('pull request') || lowerText.includes('プルリク')) {
    if (lowerText.includes('list') || lowerText.includes('show') || lowerText.includes('見せて') || lowerText.includes('一覧')) {
      const state = lowerText.includes('closed') || lowerText.includes('merged') ? 'closed' : 'open';
      return { action: 'list', entity: 'prs', params: { state } };
    }
    const viewMatch = lowerText.match(/pr\s*#?(\d+)/i) || lowerText.match(/pull\s*request\s*#?(\d+)/i);
    if (viewMatch) {
      return { action: 'view', entity: 'pr', params: { number: parseInt(viewMatch[1], 10) } };
    }
  }

  // Actions patterns
  if (lowerText.includes('action') || lowerText.includes('workflow') || lowerText.includes('ワークフロー') || lowerText.includes('ビルド')) {
    if (lowerText.includes('status') || lowerText.includes('状態') || lowerText.includes('ステータス')) {
      return { action: 'runs', entity: 'actions', params: {} };
    }
    if (lowerText.includes('list') || lowerText.includes('一覧')) {
      return { action: 'workflows', entity: 'actions', params: {} };
    }
    return { action: 'runs', entity: 'actions', params: {} };
  }

  // Project patterns
  if (lowerText.includes('project') || lowerText.includes('プロジェクト')) {
    return { action: 'list', entity: 'projects', params: {} };
  }

  // Wiki patterns
  if (lowerText.includes('wiki') || lowerText.includes('ウィキ')) {
    return { action: 'info', entity: 'wiki', params: {} };
  }

  // Help patterns
  if (lowerText.includes('help') || lowerText.includes('ヘルプ') || lowerText.includes('使い方') || lowerText.includes('できること')) {
    return { action: 'help', entity: 'bot', params: {} };
  }

  return null;
}

async function handleIntent(intent: ParsedIntent, say: SayFn): Promise<void> {
  switch (intent.entity) {
    case 'issues':
      if (intent.action === 'list') {
        const issues = await github.listIssues({
          state: intent.params.state as 'open' | 'closed',
        });
        await say(`*Issues (${intent.params.state}):*\n${github.formatIssueList(issues)}`);
      }
      break;

    case 'issue':
      if (intent.action === 'view') {
        const issue = await github.getIssue(intent.params.number as number);
        await say(github.formatIssue(issue));
      } else if (intent.action === 'create') {
        if (intent.params.title) {
          const issue = await github.createIssue({ title: intent.params.title as string });
          await say(`Created:\n${github.formatIssue(issue)}`);
        } else {
          await say('Issue title is required. Example: `Create issue 「Bug fix for login」`');
        }
      }
      break;

    case 'prs':
      if (intent.action === 'list') {
        const prs = await github.listPullRequests({
          state: intent.params.state as 'open' | 'closed',
        });
        await say(`*Pull Requests (${intent.params.state}):*\n${github.formatPullRequestList(prs)}`);
      }
      break;

    case 'pr':
      if (intent.action === 'view') {
        const pr = await github.getPullRequest(intent.params.number as number);
        await say(github.formatPullRequest(pr));
      }
      break;

    case 'actions':
      if (intent.action === 'runs') {
        const runs = await github.listWorkflowRuns();
        await say(`*Recent Workflow Runs:*\n${github.formatWorkflowRunList(runs)}`);
      } else if (intent.action === 'workflows') {
        const workflows = await github.listWorkflows();
        await say(`*Workflows:*\n${github.formatWorkflowList(workflows)}`);
      }
      break;

    case 'projects':
      if (intent.action === 'list') {
        const projects = await github.listProjects();
        await say(`*Projects:*\n${github.formatProjectList(projects)}`);
      }
      break;

    case 'wiki':
      await say(github.formatWikiInfo());
      break;

    case 'bot':
      if (intent.action === 'help') {
        await say(getHelpMessage());
      }
      break;
  }
}

function getHelpMessage(): string {
  return [
    '*Fujimon - GitHub Project Management Bot*',
    '',
    'Talk to me naturally! Here are some examples:',
    '',
    '*Issues:*',
    '• "Show me open issues" / "Issue一覧を見せて"',
    '• "View issue #123"',
    '• "Create issue 「New feature」"',
    '',
    '*Pull Requests:*',
    '• "List PRs" / "PRの一覧"',
    '• "Show PR #45"',
    '',
    '*Actions:*',
    '• "What\'s the build status?" / "ビルドのステータスは？"',
    '• "Show workflow runs"',
    '',
    '*Projects:*',
    '• "List projects" / "プロジェクト一覧"',
    '',
    '*Wiki:*',
    '• "Show wiki" / "Wikiを見せて"',
    '',
    '_Or use slash commands: `/fuji-help`_',
  ].join('\n');
}

export function registerMessageHandlers(app: App): void {
  // Handle app mentions
  app.event('app_mention', async ({ event, say }) => {
    logger.info('Received app mention', { user: event.user, text: event.text });

    try {
      // Remove bot mention from text
      const text = event.text.replace(/<@[A-Z0-9]+>/g, '').trim();

      if (!text) {
        await say(getHelpMessage());
        return;
      }

      const intent = parseMessage(text);

      if (intent) {
        await handleIntent(intent, say);
      } else {
        await say(
          "I'm not sure what you're asking. Try asking about issues, PRs, actions, projects, or wiki. Type `help` to see examples!"
        );
      }
    } catch (error) {
      logger.error('Error handling app mention', error as Error);
      await say(`Sorry, something went wrong: ${(error as Error).message}`);
    }
  });

  // Handle direct messages
  app.message(async ({ message, say }) => {
    // Only handle actual messages (not edits, etc.)
    if (message.subtype) return;

    const msg = message as { text?: string; user?: string; channel_type?: string };

    // Only respond to DMs
    if (msg.channel_type !== 'im') return;

    logger.info('Received DM', { user: msg.user, text: msg.text });

    try {
      const text = msg.text || '';

      if (!text.trim()) {
        await say(getHelpMessage());
        return;
      }

      const intent = parseMessage(text);

      if (intent) {
        await handleIntent(intent, say);
      } else {
        await say(
          "I'm not sure what you're asking. Try asking about issues, PRs, actions, projects, or wiki. Type `help` to see examples!"
        );
      }
    } catch (error) {
      logger.error('Error handling DM', error as Error);
      await say(`Sorry, something went wrong: ${(error as Error).message}`);
    }
  });

  logger.info('Message handlers registered');
}
