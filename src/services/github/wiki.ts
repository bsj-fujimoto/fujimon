import { defaultRepo } from './client';
import { logger } from '../../utils';

export interface WikiPage {
  title: string;
  url: string;
}

export function getWikiUrl(): string {
  return `https://github.com/${defaultRepo.owner}/${defaultRepo.repo}/wiki`;
}

export function getWikiPageUrl(pageName: string): string {
  const encodedName = encodeURIComponent(pageName.replace(/ /g, '-'));
  return `${getWikiUrl()}/${encodedName}`;
}

export function getWikiEditUrl(pageName?: string): string {
  if (pageName) {
    const encodedName = encodeURIComponent(pageName.replace(/ /g, '-'));
    return `${getWikiUrl()}/${encodedName}/_edit`;
  }
  return `${getWikiUrl()}/_new`;
}

export function formatWikiInfo(): string {
  logger.info('Generated wiki info');

  return [
    '*GitHub Wiki*',
    `Repository: ${defaultRepo.owner}/${defaultRepo.repo}`,
    `Wiki URL: ${getWikiUrl()}`,
    `Create new page: ${getWikiEditUrl()}`,
    '',
    '_Note: GitHub Wiki content must be edited directly on GitHub._',
  ].join('\n');
}

export function formatWikiPageLink(pageName: string): string {
  return [
    `*Wiki Page: ${pageName}*`,
    `View: ${getWikiPageUrl(pageName)}`,
    `Edit: ${getWikiEditUrl(pageName)}`,
  ].join('\n');
}
