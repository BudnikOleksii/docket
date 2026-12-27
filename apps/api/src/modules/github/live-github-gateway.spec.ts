import { setTimeout as wait } from 'node:timers/promises';
import { describe, expect, it, vi } from 'vitest';

import type { GitHubClient } from './github-client';
import type { GitHubRepository } from './github.repository';

import { LiveGitHubGateway } from './live-github-gateway';

const KEY = { owner: 'owner', name: 'demo', number: 5 };

const REQUEST = { body: 'Yes.', isResuming: true };

const CHANGE_MS = 20;

const CONFIG = {
  humans: ['owner'],
  labels: { approved: 'approved', needsHuman: 'needs human', needsInput: 'needs input' },
  riskyPaths: [],
};

const createGateway = (gitHubRepository: object = {}): LiveGitHubGateway =>
  new LiveGitHubGateway({
    client: {} as unknown as GitHubClient,
    gitHubRepository: gitHubRepository as unknown as GitHubRepository,
    repositoryList: [{ owner: 'owner', name: 'demo' }],
    maxWaitMs: 0,
  });

describe('LiveGitHubGateway', () => {
  it('does not shut down before a change of a pull request ends, also when nobody waits for its answer', async () => {
    const gateway = createGateway();
    const stepList: string[] = [];
    const change = gateway.changePullRequest(KEY, async () => {
      await wait(CHANGE_MS);
      stepList.push('the change ends');
    });
    await gateway.beforeApplicationShutdown();
    stepList.push('the shutdown goes on');
    await change;

    expect(stepList).toEqual(['the change ends', 'the shutdown goes on']);
  });

  it('runs an answer after an approval of the same item, and the shutdown waits for both', async () => {
    const gateway = createGateway();
    const stepList: string[] = [];
    const approval = gateway.changePullRequest(KEY, async () => {
      await wait(CHANGE_MS);
      stepList.push('the approval ends');
    });
    const answer = gateway.answerItem(KEY, REQUEST, async () => {
      stepList.push('the answer begins');
      await wait(CHANGE_MS);
      stepList.push('the answer ends');
    });
    await gateway.beforeApplicationShutdown();
    stepList.push('the shutdown goes on');
    await Promise.all([approval, answer]);

    expect(stepList).toEqual([
      'the approval ends',
      'the answer begins',
      'the answer ends',
      'the shutdown goes on',
    ]);
  });

  it('changes nothing in a repository that it does not read', async () => {
    expect(
      await createGateway().changePullRequest({ ...KEY, name: 'other' }, async () => 'changed'),
    ).toBeUndefined();
    expect(
      await createGateway().answerItem({ ...KEY, name: 'other' }, REQUEST, async () => 'answered'),
    ).toBeUndefined();
  });
  it('gives the stored data of a repository, however old it is, and asks GitHub for nothing', async () => {
    const readAt = new Date('2026-01-01T00:00:00Z');
    const config = Buffer.from(JSON.stringify(CONFIG)).toString('base64');
    const findOrCreate = vi.fn(async () => ({
      id: 1,
      readAt,
      failure: null,
      answers: { config: { data: { content: config, encoding: 'base64' } } },
      itemList: [],
    }));
    const gateway = createGateway({ findOrCreate });
    const options = { owner: 'Owner', name: 'DEMO', mergedSince: readAt };

    expect(await gateway.findStoredRepository(options)).toMatchObject({
      repository: { owner: 'owner', name: 'demo' },
      readAt: readAt.toISOString(),
      failure: null,
      pullRequestList: [],
    });
    expect(findOrCreate).toHaveBeenCalledTimes(1);
    expect(await gateway.findStoredRepository({ ...options, name: 'other' })).toBeUndefined();
  });
});
