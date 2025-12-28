import { octokit, defaultRepo } from './client';
import { logger } from '../../utils';

export interface WorkflowRun {
  id: number;
  name: string | null;
  head_branch: string | null;
  head_sha: string;
  status: string | null;
  conclusion: string | null;
  html_url: string;
  created_at: string;
  updated_at: string;
  run_number: number;
}

export interface Workflow {
  id: number;
  name: string;
  path: string;
  state: string;
  html_url: string;
}

export interface ListWorkflowRunsParams {
  workflow_id?: number | string;
  branch?: string;
  event?: string;
  status?: 'queued' | 'in_progress' | 'completed';
  per_page?: number;
  page?: number;
}

export async function listWorkflows(): Promise<Workflow[]> {
  try {
    const response = await octokit.actions.listRepoWorkflows({
      ...defaultRepo,
    });

    return response.data.workflows as Workflow[];
  } catch (error) {
    logger.error('Failed to list workflows', error as Error);
    throw error;
  }
}

export async function listWorkflowRuns(params: ListWorkflowRunsParams = {}): Promise<WorkflowRun[]> {
  try {
    const response = await octokit.actions.listWorkflowRunsForRepo({
      ...defaultRepo,
      branch: params.branch,
      event: params.event,
      status: params.status,
      per_page: params.per_page || 10,
      page: params.page || 1,
    });

    return response.data.workflow_runs as WorkflowRun[];
  } catch (error) {
    logger.error('Failed to list workflow runs', error as Error);
    throw error;
  }
}

export async function getWorkflowRun(runId: number): Promise<WorkflowRun> {
  try {
    const response = await octokit.actions.getWorkflowRun({
      ...defaultRepo,
      run_id: runId,
    });

    return response.data as WorkflowRun;
  } catch (error) {
    logger.error(`Failed to get workflow run #${runId}`, error as Error);
    throw error;
  }
}

export async function rerunWorkflow(runId: number): Promise<void> {
  try {
    await octokit.actions.reRunWorkflow({
      ...defaultRepo,
      run_id: runId,
    });

    logger.info(`Re-ran workflow run #${runId}`);
  } catch (error) {
    logger.error(`Failed to re-run workflow #${runId}`, error as Error);
    throw error;
  }
}

export async function cancelWorkflowRun(runId: number): Promise<void> {
  try {
    await octokit.actions.cancelWorkflowRun({
      ...defaultRepo,
      run_id: runId,
    });

    logger.info(`Cancelled workflow run #${runId}`);
  } catch (error) {
    logger.error(`Failed to cancel workflow run #${runId}`, error as Error);
    throw error;
  }
}

export async function triggerWorkflow(
  workflowId: number | string,
  ref: string,
  inputs?: Record<string, string>
): Promise<void> {
  try {
    await octokit.actions.createWorkflowDispatch({
      ...defaultRepo,
      workflow_id: workflowId,
      ref,
      inputs,
    });

    logger.info(`Triggered workflow ${workflowId} on ${ref}`);
  } catch (error) {
    logger.error(`Failed to trigger workflow ${workflowId}`, error as Error);
    throw error;
  }
}

function getStatusEmoji(status: string | null, conclusion: string | null): string {
  if (status === 'queued') return '⏳';
  if (status === 'in_progress') return '🔄';
  if (conclusion === 'success') return '✅';
  if (conclusion === 'failure') return '❌';
  if (conclusion === 'cancelled') return '⚪';
  return '❓';
}

export function formatWorkflowRun(run: WorkflowRun): string {
  const emoji = getStatusEmoji(run.status, run.conclusion);

  return [
    `${emoji} *${run.name || 'Workflow'} #${run.run_number}*`,
    `Branch: ${run.head_branch || 'N/A'}`,
    `Status: ${run.status || 'unknown'}`,
    `Conclusion: ${run.conclusion || 'pending'}`,
    `URL: ${run.html_url}`,
  ].join('\n');
}

export function formatWorkflowRunList(runs: WorkflowRun[]): string {
  if (runs.length === 0) {
    return 'No workflow runs found.';
  }

  return runs
    .map((run) => {
      const emoji = getStatusEmoji(run.status, run.conclusion);
      return `${emoji} #${run.run_number}: ${run.name || 'Workflow'} (${run.head_branch || 'N/A'})`;
    })
    .join('\n');
}

export function formatWorkflowList(workflows: Workflow[]): string {
  if (workflows.length === 0) {
    return 'No workflows found.';
  }

  return workflows
    .map((wf) => `• ${wf.name} (${wf.state})`)
    .join('\n');
}
