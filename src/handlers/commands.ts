import { App } from '@slack/bolt';
import { logger } from '../utils';
import * as github from '../services/github';

export function registerCommands(app: App): void {
  // /fuji-issues - List or create issues
  app.command('/fuji-issues', async ({ command, ack, respond }) => {
    await ack();
    logger.info('Received /fuji-issues command', { text: command.text });

    try {
      const args = command.text.trim().split(/\s+/);
      const action = args[0] || 'list';

      if (action === 'list') {
        const state = (args[1] as 'open' | 'closed' | 'all') || 'open';
        const issues = await github.listIssues({ state });
        await respond({
          response_type: 'ephemeral',
          text: `*Issues (${state}):*\n${github.formatIssueList(issues)}`,
        });
      } else if (action === 'create') {
        const title = args.slice(1).join(' ');
        if (!title) {
          await respond({
            response_type: 'ephemeral',
            text: 'Usage: `/fuji-issues create <title>`',
          });
          return;
        }
        const issue = await github.createIssue({ title });
        await respond({
          response_type: 'in_channel',
          text: `Created new issue:\n${github.formatIssue(issue)}`,
        });
      } else if (action === 'view') {
        const issueNumber = parseInt(args[1] || '', 10);
        if (isNaN(issueNumber)) {
          await respond({
            response_type: 'ephemeral',
            text: 'Usage: `/fuji-issues view <number>`',
          });
          return;
        }
        const issue = await github.getIssue(issueNumber);
        await respond({
          response_type: 'ephemeral',
          text: github.formatIssue(issue),
        });
      } else if (action === 'close') {
        const issueNumber = parseInt(args[1] || '', 10);
        if (isNaN(issueNumber)) {
          await respond({
            response_type: 'ephemeral',
            text: 'Usage: `/fuji-issues close <number>`',
          });
          return;
        }
        const issue = await github.closeIssue(issueNumber);
        await respond({
          response_type: 'in_channel',
          text: `Closed issue:\n${github.formatIssue(issue)}`,
        });
      } else {
        await respond({
          response_type: 'ephemeral',
          text: 'Available actions: `list [state]`, `create <title>`, `view <number>`, `close <number>`',
        });
      }
    } catch (error) {
      logger.error('Error handling /fuji-issues', error as Error);
      await respond({
        response_type: 'ephemeral',
        text: `Error: ${(error as Error).message}`,
      });
    }
  });

  // /fuji-prs - List or manage pull requests
  app.command('/fuji-prs', async ({ command, ack, respond }) => {
    await ack();
    logger.info('Received /fuji-prs command', { text: command.text });

    try {
      const args = command.text.trim().split(/\s+/);
      const action = args[0] || 'list';

      if (action === 'list') {
        const state = (args[1] as 'open' | 'closed' | 'all') || 'open';
        const prs = await github.listPullRequests({ state });
        await respond({
          response_type: 'ephemeral',
          text: `*Pull Requests (${state}):*\n${github.formatPullRequestList(prs)}`,
        });
      } else if (action === 'view') {
        const prNumber = parseInt(args[1] || '', 10);
        if (isNaN(prNumber)) {
          await respond({
            response_type: 'ephemeral',
            text: 'Usage: `/fuji-prs view <number>`',
          });
          return;
        }
        const pr = await github.getPullRequest(prNumber);
        await respond({
          response_type: 'ephemeral',
          text: github.formatPullRequest(pr),
        });
      } else if (action === 'merge') {
        const prNumber = parseInt(args[1] || '', 10);
        if (isNaN(prNumber)) {
          await respond({
            response_type: 'ephemeral',
            text: 'Usage: `/fuji-prs merge <number>`',
          });
          return;
        }
        await github.mergePullRequest(prNumber);
        await respond({
          response_type: 'in_channel',
          text: `Merged PR #${prNumber}`,
        });
      } else {
        await respond({
          response_type: 'ephemeral',
          text: 'Available actions: `list [state]`, `view <number>`, `merge <number>`',
        });
      }
    } catch (error) {
      logger.error('Error handling /fuji-prs', error as Error);
      await respond({
        response_type: 'ephemeral',
        text: `Error: ${(error as Error).message}`,
      });
    }
  });

  // /fuji-actions - List or manage GitHub Actions
  app.command('/fuji-actions', async ({ command, ack, respond }) => {
    await ack();
    logger.info('Received /fuji-actions command', { text: command.text });

    try {
      const args = command.text.trim().split(/\s+/);
      const action = args[0] || 'runs';

      if (action === 'runs') {
        const runs = await github.listWorkflowRuns();
        await respond({
          response_type: 'ephemeral',
          text: `*Recent Workflow Runs:*\n${github.formatWorkflowRunList(runs)}`,
        });
      } else if (action === 'workflows') {
        const workflows = await github.listWorkflows();
        await respond({
          response_type: 'ephemeral',
          text: `*Workflows:*\n${github.formatWorkflowList(workflows)}`,
        });
      } else if (action === 'view') {
        const runId = parseInt(args[1] || '', 10);
        if (isNaN(runId)) {
          await respond({
            response_type: 'ephemeral',
            text: 'Usage: `/fuji-actions view <run_id>`',
          });
          return;
        }
        const run = await github.getWorkflowRun(runId);
        await respond({
          response_type: 'ephemeral',
          text: github.formatWorkflowRun(run),
        });
      } else if (action === 'rerun') {
        const runId = parseInt(args[1] || '', 10);
        if (isNaN(runId)) {
          await respond({
            response_type: 'ephemeral',
            text: 'Usage: `/fuji-actions rerun <run_id>`',
          });
          return;
        }
        await github.rerunWorkflow(runId);
        await respond({
          response_type: 'in_channel',
          text: `Re-running workflow #${runId}`,
        });
      } else if (action === 'cancel') {
        const runId = parseInt(args[1] || '', 10);
        if (isNaN(runId)) {
          await respond({
            response_type: 'ephemeral',
            text: 'Usage: `/fuji-actions cancel <run_id>`',
          });
          return;
        }
        await github.cancelWorkflowRun(runId);
        await respond({
          response_type: 'in_channel',
          text: `Cancelled workflow #${runId}`,
        });
      } else {
        await respond({
          response_type: 'ephemeral',
          text: 'Available actions: `runs`, `workflows`, `view <run_id>`, `rerun <run_id>`, `cancel <run_id>`',
        });
      }
    } catch (error) {
      logger.error('Error handling /fuji-actions', error as Error);
      await respond({
        response_type: 'ephemeral',
        text: `Error: ${(error as Error).message}`,
      });
    }
  });

  // /fuji-projects - List projects
  app.command('/fuji-projects', async ({ command, ack, respond }) => {
    await ack();
    logger.info('Received /fuji-projects command', { text: command.text });

    try {
      const args = command.text.trim().split(/\s+/);
      const action = args[0] || 'list';

      if (action === 'list') {
        const projects = await github.listProjects();
        await respond({
          response_type: 'ephemeral',
          text: `*Projects:*\n${github.formatProjectList(projects)}`,
        });
      } else if (action === 'view') {
        const projectId = parseInt(args[1] || '', 10);
        if (isNaN(projectId)) {
          await respond({
            response_type: 'ephemeral',
            text: 'Usage: `/fuji-projects view <project_id>`',
          });
          return;
        }
        const project = await github.getProject(projectId);
        await respond({
          response_type: 'ephemeral',
          text: github.formatProject(project),
        });
      } else {
        await respond({
          response_type: 'ephemeral',
          text: 'Available actions: `list`, `view <project_id>`',
        });
      }
    } catch (error) {
      logger.error('Error handling /fuji-projects', error as Error);
      await respond({
        response_type: 'ephemeral',
        text: `Error: ${(error as Error).message}`,
      });
    }
  });

  // /fuji-wiki - Get wiki information
  app.command('/fuji-wiki', async ({ ack, respond }) => {
    await ack();
    logger.info('Received /fuji-wiki command');

    try {
      await respond({
        response_type: 'ephemeral',
        text: github.formatWikiInfo(),
      });
    } catch (error) {
      logger.error('Error handling /fuji-wiki', error as Error);
      await respond({
        response_type: 'ephemeral',
        text: `Error: ${(error as Error).message}`,
      });
    }
  });

  // /fuji-help - Show help
  app.command('/fuji-help', async ({ ack, respond }) => {
    await ack();
    logger.info('Received /fuji-help command');

    const helpText = [
      '*Fujimon - GitHub Project Management Bot*',
      '',
      '*Available Commands:*',
      '',
      '`/fuji-issues` - Manage GitHub Issues',
      '  • `list [open|closed|all]` - List issues',
      '  • `create <title>` - Create a new issue',
      '  • `view <number>` - View issue details',
      '  • `close <number>` - Close an issue',
      '',
      '`/fuji-prs` - Manage Pull Requests',
      '  • `list [open|closed|all]` - List PRs',
      '  • `view <number>` - View PR details',
      '  • `merge <number>` - Merge a PR',
      '',
      '`/fuji-actions` - Manage GitHub Actions',
      '  • `runs` - List recent workflow runs',
      '  • `workflows` - List available workflows',
      '  • `view <run_id>` - View run details',
      '  • `rerun <run_id>` - Re-run a workflow',
      '  • `cancel <run_id>` - Cancel a running workflow',
      '',
      '`/fuji-projects` - Manage GitHub Projects',
      '  • `list` - List projects',
      '  • `view <project_id>` - View project details',
      '',
      '`/fuji-wiki` - Get wiki links',
      '',
      '*Mention me to chat naturally about your project!*',
    ].join('\n');

    await respond({
      response_type: 'ephemeral',
      text: helpText,
    });
  });

  logger.info('Slash commands registered');
}
