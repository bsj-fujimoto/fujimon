import { Octokit } from '@octokit/rest';
import { config } from '../../config';

export const octokit = new Octokit({
  auth: config.github.token,
});

export const defaultRepo = {
  owner: config.github.owner,
  repo: config.github.repo,
};
