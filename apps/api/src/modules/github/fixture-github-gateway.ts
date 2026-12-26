import { Injectable } from '@nestjs/common';
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';

import type { ChangedLabels } from './fixture-pull-request-change';
import type {
  FetchRepositoryOptions,
  GitHubGateway,
  PullRequestChange,
  PullRequestKey,
  RepositoryItems,
} from './github-gateway';

import { checkIsSameRepository } from './check-is-same-repository';
import { FixturePullRequestChange } from './fixture-pull-request-change';
import {
  activityListSchema,
  afkConfigSchema,
  commentListSchema,
  eventListSchema,
  issueSchema,
  openFileListSchema,
  openPullSchema,
} from './github-response.schema';
import { prepareMergedPullRequest } from './prepare-merged-pull-request';
import { prepareOpenIssue, prepareOpenPullRequest } from './prepare-open-item';
import { prepareRepositoryRules } from './repository-rules';
import { TaskQueue } from './task-queue';

type RecordedItems = Pick<
  RepositoryItems,
  'openIssueList' | 'openPullRequestList' | 'pullRequestList'
>;

const REPOSITORY = { owner: 'owner', name: 'supertool' };
// That day the scripts of afk held it; the key `project.branchPrefix` came later.
const BRANCH_PREFIX = 'TOOLS-';
const RECORDED_AT = '2026-12-24T13:00:00Z';
const REPOSITORY_DIRECTORY = join(__dirname, '../../../fixtures/github', REPOSITORY.name);
const ITEMS_DIRECTORY = join(REPOSITORY_DIRECTORY, 'items');
const LONG_AGO = new Date(0);
const PULL_FILE_NAME = 'pull.json';
const OPEN_STATE = 'open';
const NO_ITEMS: RecordedItems = { pullRequestList: [], openPullRequestList: [], openIssueList: [] };

const recordedPullSchema = openPullSchema.extend({ state: z.string() });
const recordedIssueSchema = issueSchema.extend({ state: z.string() });

const readJson = async <T>(path: string, schema: z.ZodType<T>): Promise<T> =>
  schema.parse(JSON.parse(await readFile(path, 'utf8')));

const readPull = async (directory: string, mergedSince: Date): Promise<RecordedItems> => {
  const pull = await readJson(join(directory, PULL_FILE_NAME), recordedPullSchema);
  const mergedAt = pull.merged_at;
  const [fileList, commentList, eventList, activityList] = await Promise.all([
    readJson(join(directory, 'files.json'), openFileListSchema),
    readJson(join(directory, 'comments.json'), commentListSchema),
    readJson(join(directory, 'events.json'), eventListSchema),
    readJson(join(REPOSITORY_DIRECTORY, 'activity.json'), activityListSchema),
  ]);

  if (pull.state === OPEN_STATE) {
    const openPullRequest = prepareOpenPullRequest({
      pull,
      fileList,
      commentList,
      eventList,
      activityList,
    });

    return { ...NO_ITEMS, openPullRequestList: [openPullRequest] };
  }

  return mergedAt === null || new Date(mergedAt) < mergedSince
    ? NO_ITEMS
    : {
        ...NO_ITEMS,
        pullRequestList: [prepareMergedPullRequest({ pull, mergedAt, fileList, commentList })],
      };
};

const readRecordedHead = async (number: number) => {
  const path = join(ITEMS_DIRECTORY, `${number}`, PULL_FILE_NAME);

  if (!existsSync(path)) {
    return undefined;
  }

  const { head, state, labels } = await readJson(path, recordedPullSchema);

  return {
    headSha: head.sha,
    isOpen: state === OPEN_STATE,
    labelNameList: labels.map(({ name }) => name),
  };
};

const readIssue = async (directory: string): Promise<RecordedItems> => {
  const [issue, commentList, eventList] = await Promise.all([
    readJson(join(directory, 'issue.json'), recordedIssueSchema),
    readJson(join(directory, 'comments.json'), commentListSchema),
    readJson(join(directory, 'events.json'), eventListSchema),
  ]);

  return issue.state === OPEN_STATE
    ? { ...NO_ITEMS, openIssueList: [prepareOpenIssue({ issue, commentList, eventList })] }
    : NO_ITEMS;
};

const readItem = async (itemName: string, mergedSince: Date): Promise<RecordedItems> => {
  const directory = join(ITEMS_DIRECTORY, itemName);

  return existsSync(join(directory, PULL_FILE_NAME))
    ? readPull(directory, mergedSince)
    : readIssue(directory);
};

@Injectable()
export class FixtureGitHubGateway implements GitHubGateway {
  /** By the number of the pull request; gone after a restart. */
  private readonly changedLabelsByNumber = new Map<number, ChangedLabels>();

  private readonly changeQueue = new TaskQueue();

  getNow(): Date {
    return new Date(RECORDED_AT);
  }

  async fetchRepositoryList(mergedSince: Date): Promise<RepositoryItems[]> {
    return [await this.readRepository(mergedSince)];
  }

  async fetchRepository({
    mergedSince,
    ...key
  }: FetchRepositoryOptions): Promise<RepositoryItems | undefined> {
    return checkIsSameRepository(key, REPOSITORY) ? this.readRepository(mergedSince) : undefined;
  }

  async changePullRequest<T>(
    { number, ...key }: PullRequestKey,
    change: (pullRequest: PullRequestChange) => Promise<T>,
  ): Promise<T | undefined> {
    if (!checkIsSameRepository(key, REPOSITORY)) {
      return undefined;
    }

    return this.changeQueue.run(`${number}`, async () =>
      change(
        new FixturePullRequestChange({
          repository: REPOSITORY,
          number,
          now: this.getNow(),
          readItems: async () => this.readRepository(LONG_AGO),
          readRecordedHead: async () => readRecordedHead(number),
          saveLabels: (labels) => {
            this.changedLabelsByNumber.set(number, labels);
          },
        }),
      ),
    );
  }

  private async readRepository(mergedSince: Date): Promise<RepositoryItems> {
    const itemNameList = await readdir(ITEMS_DIRECTORY);
    const [config, itemsList] = await Promise.all([
      readJson(join(REPOSITORY_DIRECTORY, 'afk.config.json'), afkConfigSchema),
      Promise.all(itemNameList.map(async (name) => readItem(name, mergedSince))),
    ]);

    return {
      repository: REPOSITORY,
      readAt: RECORDED_AT,
      failure: null,
      ...prepareRepositoryRules(config),
      branchPrefix: BRANCH_PREFIX,
      pullRequestList: itemsList.flatMap(({ pullRequestList }) => pullRequestList),
      openPullRequestList: itemsList
        .flatMap(({ openPullRequestList }) => openPullRequestList)
        .map((pullRequest) =>
          Object.assign(pullRequest, this.changedLabelsByNumber.get(pullRequest.number)),
        ),
      openIssueList: itemsList.flatMap(({ openIssueList }) => openIssueList),
    };
  }
}
