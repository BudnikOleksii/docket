import { setTimeout as wait } from 'node:timers/promises';
import { describe, expect, it } from 'vitest';

import type { GitHubClient } from './github-client';
import type { GitHubRepository } from './github.repository';

import { LiveGitHubGateway } from './live-github-gateway';

const KEY = { owner: 'owner', name: 'demo', number: 5 };

const REQUEST = { body: 'Yes.', isResuming: true };

const CHANGE_MS = 20;

const createGateway = (): LiveGitHubGateway =>
  new LiveGitHubGateway({
    client: {} as unknown as GitHubClient,
    gitHubRepository: {} as unknown as GitHubRepository,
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
});
