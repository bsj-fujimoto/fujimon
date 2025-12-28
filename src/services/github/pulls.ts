import { octokit, defaultRepo } from './client';
import { logger } from '../../utils';

export interface PullRequest {
  number: number;
  title: string;
  body: string | null;
  state: string;
  html_url: string;
  user: { login: string } | null;
  head: { ref: string; sha: string };
  base: { ref: string };
  merged: boolean;
  mergeable: boolean | null;
  draft: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreatePullRequestParams {
  title: string;
  body?: string;
  head: string;
  base: string;
  draft?: boolean;
}

export interface ListPullRequestsParams {
  state?: 'open' | 'closed' | 'all';
  head?: string;
  base?: string;
  sort?: 'created' | 'updated' | 'popularity' | 'long-running';
  direction?: 'asc' | 'desc';
  per_page?: number;
  page?: number;
}

export async function listPullRequests(params: ListPullRequestsParams = {}): Promise<PullRequest[]> {
  try {
    const response = await octokit.pulls.list({
      ...defaultRepo,
      state: params.state || 'open',
      head: params.head,
      base: params.base,
      sort: params.sort || 'created',
      direction: params.direction || 'desc',
      per_page: params.per_page || 10,
      page: params.page || 1,
    });

    return response.data as PullRequest[];
  } catch (error) {
    logger.error('Failed to list pull requests', error as Error);
    throw error;
  }
}

export async function getPullRequest(prNumber: number): Promise<PullRequest> {
  try {
    const response = await octokit.pulls.get({
      ...defaultRepo,
      pull_number: prNumber,
    });

    return response.data as PullRequest;
  } catch (error) {
    logger.error(`Failed to get PR #${prNumber}`, error as Error);
    throw error;
  }
}

export async function createPullRequest(params: CreatePullRequestParams): Promise<PullRequest> {
  try {
    const response = await octokit.pulls.create({
      ...defaultRepo,
      title: params.title,
      body: params.body,
      head: params.head,
      base: params.base,
      draft: params.draft,
    });

    logger.info(`Created PR #${response.data.number}: ${params.title}`);
    return response.data as PullRequest;
  } catch (error) {
    logger.error('Failed to create pull request', error as Error);
    throw error;
  }
}

export async function mergePullRequest(
  prNumber: number,
  commitMessage?: string
): Promise<boolean> {
  try {
    await octokit.pulls.merge({
      ...defaultRepo,
      pull_number: prNumber,
      commit_message: commitMessage,
    });

    logger.info(`Merged PR #${prNumber}`);
    return true;
  } catch (error) {
    logger.error(`Failed to merge PR #${prNumber}`, error as Error);
    throw error;
  }
}

export async function closePullRequest(prNumber: number): Promise<PullRequest> {
  try {
    const response = await octokit.pulls.update({
      ...defaultRepo,
      pull_number: prNumber,
      state: 'closed',
    });

    logger.info(`Closed PR #${prNumber}`);
    return response.data as PullRequest;
  } catch (error) {
    logger.error(`Failed to close PR #${prNumber}`, error as Error);
    throw error;
  }
}

export async function addPullRequestComment(prNumber: number, body: string): Promise<void> {
  try {
    await octokit.issues.createComment({
      ...defaultRepo,
      issue_number: prNumber,
      body,
    });

    logger.info(`Added comment to PR #${prNumber}`);
  } catch (error) {
    logger.error(`Failed to add comment to PR #${prNumber}`, error as Error);
    throw error;
  }
}

export async function requestReviewers(
  prNumber: number,
  reviewers: string[]
): Promise<void> {
  try {
    await octokit.pulls.requestReviewers({
      ...defaultRepo,
      pull_number: prNumber,
      reviewers,
    });

    logger.info(`Requested reviewers for PR #${prNumber}: ${reviewers.join(', ')}`);
  } catch (error) {
    logger.error(`Failed to request reviewers for PR #${prNumber}`, error as Error);
    throw error;
  }
}

export function formatPullRequest(pr: PullRequest): string {
  const status = pr.merged ? 'merged' : pr.draft ? 'draft' : pr.state;

  return [
    `*#${pr.number}: ${pr.title}*`,
    `Status: ${status}`,
    `Branch: ${pr.head.ref} → ${pr.base.ref}`,
    `Author: @${pr.user?.login || 'unknown'}`,
    `URL: ${pr.html_url}`,
  ].join('\n');
}

export function formatPullRequestList(prs: PullRequest[]): string {
  if (prs.length === 0) {
    return 'No pull requests found.';
  }

  return prs
    .map((pr) => {
      const status = pr.merged ? '🟣' : pr.draft ? '⚪' : pr.state === 'open' ? '🟢' : '🔴';
      return `${status} #${pr.number}: ${pr.title}`;
    })
    .join('\n');
}
