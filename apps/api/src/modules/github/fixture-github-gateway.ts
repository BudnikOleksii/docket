import type { z } from 'zod';

import { Injectable } from '@nestjs/common';
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { GitHubGateway, RepositoryMerges } from './github-gateway';

import {
  afkConfigSchema,
  commentListSchema,
  fileListSchema,
  pullSchema,
} from './github-response.schema';

const REPOSITORY = { owner: 'owner', name: 'supertool' };
const RECORDED_AT = '2026-12-24T13:00:00Z';
const REPOSITORY_DIRECTORY = join(__dirname, '../../../fixtures/github', REPOSITORY.name);
const ITEMS_DIRECTORY = join(REPOSITORY_DIRECTORY, 'items');
const PULL_FILE_NAME = 'pull.json';

const readJson = async <T>(path: string, schema: z.ZodType<T>): Promise<T> =>
  schema.parse(JSON.parse(await readFile(path, 'utf8')));

const readMergedPullRequest = async (
  itemName: string,
  mergedSince: Date,
): Promise<RepositoryMerges['pullRequestList']> => {
  const directory = join(ITEMS_DIRECTORY, itemName);
  const pull = await readJson(join(directory, PULL_FILE_NAME), pullSchema);

  if (pull.merged_at === null || new Date(pull.merged_at) < mergedSince) {
    return [];
  }

  const [fileList, commentList] = await Promise.all([
    readJson(join(directory, 'files.json'), fileListSchema),
    readJson(join(directory, 'comments.json'), commentListSchema),
  ]);

  return [
    {
      number: pull.number,
      title: pull.title,
      url: pull.html_url,
      body: pull.body,
      authorLogin: pull.user?.login ?? null,
      mergedAt: pull.merged_at,
      headSha: pull.head.sha,
      fileList: fileList.map((file) => ({
        path: file.filename,
        previousPath: file.previous_filename,
        status: file.status,
      })),
      commentList: commentList.map((comment) => ({
        id: comment.id,
        authorLogin: comment.user?.login ?? null,
        createdAt: comment.created_at,
        body: comment.body,
      })),
    },
  ];
};

@Injectable()
export class FixtureGitHubGateway implements GitHubGateway {
  getNow(): Date {
    return new Date(RECORDED_AT);
  }

  async fetchMergedList(mergedSince: Date): Promise<RepositoryMerges[]> {
    const itemNameList = await readdir(ITEMS_DIRECTORY);
    const pullNameList = itemNameList.filter((name) =>
      existsSync(join(ITEMS_DIRECTORY, name, PULL_FILE_NAME)),
    );
    const [{ humans }, pullRequestList] = await Promise.all([
      readJson(join(REPOSITORY_DIRECTORY, 'afk.config.json'), afkConfigSchema),
      Promise.all(pullNameList.map(async (name) => readMergedPullRequest(name, mergedSince))),
    ]);

    return [
      {
        repository: REPOSITORY,
        readAt: RECORDED_AT,
        humanLoginList: humans,
        pullRequestList: pullRequestList.flat(),
      },
    ];
  }
}
