import { octokit, defaultRepo } from './client';
import { logger } from '../../utils';

export interface Issue {
  number: number;
  title: string;
  body: string | null;
  state: string;
  html_url: string;
  user: { login: string } | null;
  labels: Array<{ name: string }>;
  assignees: Array<{ login: string }>;
  created_at: string;
  updated_at: string;
}

export interface CreateIssueParams {
  title: string;
  body?: string;
  labels?: string[];
  assignees?: string[];
}

export interface UpdateIssueParams {
  title?: string;
  body?: string;
  state?: 'open' | 'closed';
  labels?: string[];
  assignees?: string[];
}

export interface ListIssuesParams {
  state?: 'open' | 'closed' | 'all';
  labels?: string;
  assignee?: string;
  sort?: 'created' | 'updated' | 'comments';
  direction?: 'asc' | 'desc';
  per_page?: number;
  page?: number;
}

export async function listIssues(params: ListIssuesParams = {}): Promise<Issue[]> {
  try {
    const response = await octokit.issues.listForRepo({
      ...defaultRepo,
      state: params.state || 'open',
      labels: params.labels,
      assignee: params.assignee,
      sort: params.sort || 'created',
      direction: params.direction || 'desc',
      per_page: params.per_page || 10,
      page: params.page || 1,
    });

    return response.data.filter((issue) => !issue.pull_request) as Issue[];
  } catch (error) {
    logger.error('Failed to list issues', error as Error);
    throw error;
  }
}

export async function getIssue(issueNumber: number): Promise<Issue> {
  try {
    const response = await octokit.issues.get({
      ...defaultRepo,
      issue_number: issueNumber,
    });

    return response.data as Issue;
  } catch (error) {
    logger.error(`Failed to get issue #${issueNumber}`, error as Error);
    throw error;
  }
}

export async function createIssue(params: CreateIssueParams): Promise<Issue> {
  try {
    const response = await octokit.issues.create({
      ...defaultRepo,
      title: params.title,
      body: params.body,
      labels: params.labels,
      assignees: params.assignees,
    });

    logger.info(`Created issue #${response.data.number}: ${params.title}`);
    return response.data as Issue;
  } catch (error) {
    logger.error('Failed to create issue', error as Error);
    throw error;
  }
}

export async function updateIssue(issueNumber: number, params: UpdateIssueParams): Promise<Issue> {
  try {
    const response = await octokit.issues.update({
      ...defaultRepo,
      issue_number: issueNumber,
      ...params,
    });

    logger.info(`Updated issue #${issueNumber}`);
    return response.data as Issue;
  } catch (error) {
    logger.error(`Failed to update issue #${issueNumber}`, error as Error);
    throw error;
  }
}

export async function closeIssue(issueNumber: number): Promise<Issue> {
  return updateIssue(issueNumber, { state: 'closed' });
}

export async function addIssueComment(issueNumber: number, body: string): Promise<void> {
  try {
    await octokit.issues.createComment({
      ...defaultRepo,
      issue_number: issueNumber,
      body,
    });

    logger.info(`Added comment to issue #${issueNumber}`);
  } catch (error) {
    logger.error(`Failed to add comment to issue #${issueNumber}`, error as Error);
    throw error;
  }
}

export function formatIssue(issue: Issue): string {
  const labels = issue.labels.map((l) => `\`${l.name}\``).join(', ') || 'None';
  const assignees = issue.assignees.map((a) => `@${a.login}`).join(', ') || 'None';

  return [
    `*#${issue.number}: ${issue.title}*`,
    `State: ${issue.state}`,
    `Labels: ${labels}`,
    `Assignees: ${assignees}`,
    `URL: ${issue.html_url}`,
  ].join('\n');
}

export function formatIssueList(issues: Issue[]): string {
  if (issues.length === 0) {
    return 'No issues found.';
  }

  return issues.map((issue) => `• #${issue.number}: ${issue.title} (${issue.state})`).join('\n');
}
