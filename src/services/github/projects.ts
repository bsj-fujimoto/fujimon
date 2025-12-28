import { octokit, defaultRepo } from './client';
import { logger } from '../../utils';

export interface Project {
  id: number;
  name: string;
  body: string | null;
  html_url: string;
  state: string;
  number: number;
}

export interface ProjectColumn {
  id: number;
  name: string;
  cards_url: string;
}

export interface ProjectCard {
  id: number;
  note: string | null;
  content_url: string | null;
  column_id: number;
}

export async function listProjects(): Promise<Project[]> {
  try {
    const response = await octokit.projects.listForRepo({
      ...defaultRepo,
      state: 'open',
    });

    return response.data as Project[];
  } catch (error) {
    logger.error('Failed to list projects', error as Error);
    throw error;
  }
}

export async function getProject(projectId: number): Promise<Project> {
  try {
    const response = await octokit.projects.get({
      project_id: projectId,
    });

    return response.data as Project;
  } catch (error) {
    logger.error(`Failed to get project #${projectId}`, error as Error);
    throw error;
  }
}

export async function listProjectColumns(projectId: number): Promise<ProjectColumn[]> {
  try {
    const response = await octokit.projects.listColumns({
      project_id: projectId,
    });

    return response.data as ProjectColumn[];
  } catch (error) {
    logger.error(`Failed to list columns for project #${projectId}`, error as Error);
    throw error;
  }
}

export async function createProjectColumn(
  projectId: number,
  name: string
): Promise<ProjectColumn> {
  try {
    const response = await octokit.projects.createColumn({
      project_id: projectId,
      name,
    });

    logger.info(`Created column "${name}" in project #${projectId}`);
    return response.data as ProjectColumn;
  } catch (error) {
    logger.error(`Failed to create column in project #${projectId}`, error as Error);
    throw error;
  }
}

export async function listColumnCards(columnId: number): Promise<ProjectCard[]> {
  try {
    const response = await octokit.projects.listCards({
      column_id: columnId,
    });

    return response.data as ProjectCard[];
  } catch (error) {
    logger.error(`Failed to list cards for column #${columnId}`, error as Error);
    throw error;
  }
}

export async function createCard(
  columnId: number,
  note?: string,
  contentId?: number,
  contentType?: 'Issue' | 'PullRequest'
): Promise<ProjectCard> {
  try {
    const params: {
      column_id: number;
      note?: string;
      content_id?: number;
      content_type?: string;
    } = {
      column_id: columnId,
    };

    if (note) {
      params.note = note;
    } else if (contentId && contentType) {
      params.content_id = contentId;
      params.content_type = contentType;
    }

    const response = await octokit.projects.createCard(params);

    logger.info(`Created card in column #${columnId}`);
    return response.data as ProjectCard;
  } catch (error) {
    logger.error(`Failed to create card in column #${columnId}`, error as Error);
    throw error;
  }
}

export async function moveCard(cardId: number, columnId: number, position?: string): Promise<void> {
  try {
    await octokit.projects.moveCard({
      card_id: cardId,
      column_id: columnId,
      position: position || 'top',
    });

    logger.info(`Moved card #${cardId} to column #${columnId}`);
  } catch (error) {
    logger.error(`Failed to move card #${cardId}`, error as Error);
    throw error;
  }
}

export function formatProject(project: Project): string {
  return [
    `*${project.name}*`,
    project.body ? `Description: ${project.body}` : '',
    `State: ${project.state}`,
    `URL: ${project.html_url}`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function formatProjectList(projects: Project[]): string {
  if (projects.length === 0) {
    return 'No projects found.';
  }

  return projects.map((p) => `• ${p.name} (${p.state})`).join('\n');
}

export function formatColumnWithCards(
  column: ProjectColumn,
  cards: ProjectCard[]
): string {
  const cardList =
    cards.length > 0
      ? cards.map((c) => `  - ${c.note || 'Linked item'}`).join('\n')
      : '  (empty)';

  return `*${column.name}*\n${cardList}`;
}
