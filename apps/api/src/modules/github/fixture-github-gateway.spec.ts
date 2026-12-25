import { describe, expect, it } from 'vitest';

import { FixtureGitHubGateway } from './fixture-github-gateway';

const LONG_AGO = new Date('2026-01-01T00:00:00Z');
const MERGED_NUMBERS = '131 165 190 195 196 201 203 204 219 222 224 226 228';

const fetchRepository = async (mergedSince: Date) => {
  const [repository] = await new FixtureGitHubGateway().fetchMergedList(mergedSince);

  if (repository === undefined) {
    throw new Error('The recorded repository is missing');
  }

  return repository;
};

const formatNumbers = (pullRequestList: readonly { number: number }[]): string =>
  pullRequestList
    .map(({ number }) => number)
    .toSorted((left, right) => left - right)
    .join(' ');

describe('FixtureGitHubGateway', () => {
  it('has the time of the recording as the current time', () => {
    expect(new FixtureGitHubGateway().getNow()).toEqual(new Date('2026-12-24T13:00:00Z'));
  });

  it('says that the data was read when it was recorded', async () => {
    const { readAt } = await fetchRepository(LONG_AGO);

    expect(readAt).toBe('2026-12-24T13:00:00Z');
  });

  it('returns the merged pull requests and leaves out the open ones and the issue', async () => {
    const { repository, pullRequestList } = await fetchRepository(LONG_AGO);

    expect(repository).toEqual({ owner: 'owner', name: 'supertool' });
    expect(formatNumbers(pullRequestList)).toBe(MERGED_NUMBERS);
  });

  it('leaves out what was merged before the given time', async () => {
    const { pullRequestList } = await fetchRepository(new Date('2026-12-24T07:50:03Z'));

    expect(formatNumbers(pullRequestList)).toBe('224 226 228');
  });

  it('returns the humans of the recorded afk.config.json', async () => {
    const { humanLoginList } = await fetchRepository(LONG_AGO);

    expect(humanLoginList).toEqual(['owner']);
  });

  it('returns what the rules read of a pull request', async () => {
    const { pullRequestList } = await fetchRepository(LONG_AGO);
    const pullRequest = pullRequestList.find(({ url }) => url.endsWith('/190'));

    expect(pullRequest).toMatchObject({
      number: 190,
      title: 'refactor(features): move the dashboard analytics to its slice (ARCH-08)',
      url: 'https://github.com/owner/supertool/pull/190',
      authorLogin: 'owner',
      mergedAt: '2026-12-23T02:37:45Z',
      headSha: '98b3f4cbbbeb24f8336597e57186ec8e37f265f7',
      fileList: { length: 93 },
    });
    expect(pullRequest?.body).toContain('- [ ] Clearing one date resets only that date.');
    expect(pullRequest?.fileList).toContainEqual({
      path: 'docs/specs/dashboard/spec.md',
      previousPath: undefined,
      status: 'modified',
    });
    expect(pullRequest?.commentList).toContainEqual({
      id: 7_976_652_723,
      authorLogin: 'owner',
      createdAt: '2026-12-23T02:37:17Z',
      body: expect.stringContaining('kind=review'),
    });
  });
});
