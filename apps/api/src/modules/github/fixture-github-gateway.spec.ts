import { describe, expect, it } from 'vitest';

import { FixtureGitHubGateway } from './fixture-github-gateway';

const LONG_AGO = new Date('2026-01-01T00:00:00Z');
const MERGED_NUMBERS = '131 165 190 195 196 201 203 204 219 222 224 226 228';

const fetchRepository = async (mergedSince: Date) => {
  const [repository] = await new FixtureGitHubGateway().fetchRepositoryList(mergedSince);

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

  it('returns the rules of the recorded afk.config.json, and the branch prefix of that day', async () => {
    const { humanLoginList, labelNames, riskyPathList, branchPrefix } =
      await fetchRepository(LONG_AGO);

    expect(humanLoginList).toEqual(['owner']);
    expect(labelNames).toEqual({
      approved: 'approved',
      needsHuman: 'needs human',
      needsInput: 'needs input',
    });
    expect(riskyPathList).toContain('scripts/afk/**');
    expect(branchPrefix).toBe('TOOLS-');
  });

  it('returns what is open, whenever it was changed', async () => {
    const { openPullRequestList, openIssueList } = await fetchRepository(
      new Date('2026-12-24T13:00:00Z'),
    );

    expect(formatNumbers(openPullRequestList)).toBe('229 231');
    expect(openPullRequestList.find(({ url }) => url.endsWith('/231'))).toMatchObject({
      title: 'fix(features): make the import screen read well on a phone',
      createdAt: '2026-12-24T12:38:46Z',
      labelNameList: [],
      authorLogin: 'owner',
      isDraft: false,
      isFromFork: false,
      branch: 'TOOLS-230/import-screen-reads-well',
      headPushedAt: '2026-12-24T12:31:21Z',
    });
    expect(
      openPullRequestList
        .find(({ url }) => url.endsWith('/229'))
        ?.fileList.find(({ path }) => path === 'scripts/afk/gh.mjs'),
    ).toEqual({
      path: 'scripts/afk/gh.mjs',
      previousPath: undefined,
      status: 'modified',
      lineCount: 2,
      addedCount: 2,
      deletedCount: 0,
      patch: expect.stringMatching(/^@@ -\d+/u),
    });
    expect(openIssueList).toMatchObject([
      {
        number: 230,
        url: 'https://github.com/owner/supertool/issues/230',
        body: expect.stringContaining('3. A size and its unit stay on one line'),
        labelNameList: ['story', 'ready', 'needs human'],
        labelEventList: { length: 4 },
        commentList: { length: 9 },
      },
    ]);
    expect(openIssueList[0]?.labelEventList).toContainEqual({
      labelName: 'needs human',
      actorLogin: 'owner',
      createdAt: '2026-12-24T12:41:38Z',
    });
  });

  it('returns one repository by its name, whatever the case is, and no other one', async () => {
    const gateway = new FixtureGitHubGateway();
    const mergedSince = new Date('2026-12-24T07:50:03Z');

    expect(
      await gateway.fetchRepository({ owner: 'Owner', name: 'SuperTool', mergedSince }),
    ).toEqual(await fetchRepository(mergedSince));
    expect(
      await gateway.fetchRepository({ owner: 'owner', name: 'other', mergedSince }),
    ).toBeUndefined();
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
      lineCount: 181,
    });
    expect(pullRequest?.commentList).toContainEqual({
      id: 7_976_652_723,
      authorLogin: 'owner',
      createdAt: '2026-12-23T02:37:17Z',
      body: expect.stringContaining('kind=review'),
    });
  });
});
