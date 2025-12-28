# Fujimon

Devin-like autonomous agent for GitHub project management via Slack.

## Features

- **Issue Management**: List, create, view, and close GitHub Issues
- **Pull Request Management**: List, view, and merge Pull Requests
- **GitHub Actions**: Monitor workflow runs, re-run or cancel workflows
- **Projects**: View and manage GitHub Projects
- **Wiki**: Quick access to repository wiki
- **Natural Language**: Talk to the bot naturally in English or Japanese

## Setup

### Prerequisites

- Node.js 18+
- Slack workspace with admin access
- GitHub repository with admin access

### 1. Create Slack App

1. Go to [Slack API](https://api.slack.com/apps) and create a new app
2. Enable **Socket Mode** (Settings > Socket Mode)
3. Add the following **Bot Token Scopes** (OAuth & Permissions):
   - `app_mentions:read`
   - `chat:write`
   - `commands`
   - `im:history`
   - `im:read`
   - `im:write`
4. Enable **Events** (Event Subscriptions) and subscribe to:
   - `app_mention`
   - `message.im`
5. Create **Slash Commands**:
   - `/fuji-issues` - Manage GitHub Issues
   - `/fuji-prs` - Manage Pull Requests
   - `/fuji-actions` - Manage GitHub Actions
   - `/fuji-projects` - Manage Projects
   - `/fuji-wiki` - Get wiki links
   - `/fuji-help` - Show help
6. Install the app to your workspace

### 2. Create GitHub Token

1. Go to [GitHub Settings > Developer settings > Personal access tokens](https://github.com/settings/tokens)
2. Generate a new token with the following scopes:
   - `repo` (full repository access)
   - `project` (project access)
   - `workflow` (workflow access)

### 3. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
# Slack
SLACK_BOT_TOKEN=xoxb-your-bot-token
SLACK_SIGNING_SECRET=your-signing-secret
SLACK_APP_TOKEN=xapp-your-app-token

# GitHub
GITHUB_TOKEN=ghp_your-token
GITHUB_OWNER=your-org-or-username
GITHUB_REPO=your-repo-name

# App
PORT=3000
NODE_ENV=development
LOG_LEVEL=info
```

### 4. Install and Run

```bash
# Install dependencies
npm install

# Development mode
npm run dev

# Production build
npm run build
npm start
```

## Usage

### Slash Commands

```
/fuji-issues list [open|closed|all]  - List issues
/fuji-issues create <title>          - Create a new issue
/fuji-issues view <number>           - View issue details
/fuji-issues close <number>          - Close an issue

/fuji-prs list [open|closed|all]     - List pull requests
/fuji-prs view <number>              - View PR details
/fuji-prs merge <number>             - Merge a PR

/fuji-actions runs                   - List recent workflow runs
/fuji-actions workflows              - List available workflows
/fuji-actions view <run_id>          - View run details
/fuji-actions rerun <run_id>         - Re-run a workflow
/fuji-actions cancel <run_id>        - Cancel a running workflow

/fuji-projects list                  - List projects
/fuji-projects view <project_id>     - View project details

/fuji-wiki                           - Get wiki links
/fuji-help                           - Show help
```

### Natural Language

Mention the bot or send a DM:

```
@fujimon Show me open issues
@fujimon Issue一覧を見せて
@fujimon View PR #123
@fujimon What's the build status?
@fujimon ビルドのステータスは？
```

## Project Structure

```
fujimon/
├── src/
│   ├── index.ts              # Entry point
│   ├── app.ts                # Slack app initialization
│   ├── config/
│   │   └── index.ts          # Configuration management
│   ├── handlers/
│   │   ├── index.ts          # Handler exports
│   │   ├── commands.ts       # Slash command handlers
│   │   └── messages.ts       # Message handlers
│   ├── services/
│   │   └── github/
│   │       ├── index.ts      # GitHub service exports
│   │       ├── client.ts     # Octokit client
│   │       ├── issues.ts     # Issue operations
│   │       ├── pulls.ts      # PR operations
│   │       ├── actions.ts    # Actions operations
│   │       ├── projects.ts   # Projects operations
│   │       └── wiki.ts       # Wiki helpers
│   └── utils/
│       ├── index.ts          # Utility exports
│       └── logger.ts         # Logger
├── package.json
├── tsconfig.json
├── .eslintrc.json
├── .prettierrc
├── .env.example
└── .gitignore
```

## Development

```bash
# Run in development mode with hot reload
npm run dev

# Type check
npm run typecheck

# Lint
npm run lint
npm run lint:fix

# Format
npm run format
```

## License

MIT
