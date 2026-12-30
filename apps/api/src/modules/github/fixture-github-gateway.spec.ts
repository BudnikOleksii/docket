import { describe, expect, it } from 'vitest';

import type { ItemAnswer, PullRequestChange } from './github-gateway';

import { FixtureGitHubGateway } from './fixture-github-gateway';

const LONG_AGO = new Date('2026-01-01T00:00:00Z');
const MERGED_NUMBERS = '131 165 190 195 196 201 203 204 219 222 224 226 228';

const readState = async (pullRequest: PullRequestChange) => {
  const head = await pullRequest.readHead();

  return { isOpen: head?.isOpen, labelState: pullRequest.labelState };
};

const readItem = async (item: ItemAnswer) => ({
  head: await item.readHead(),
  labelState: item.labelState,
});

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

describe('the list of FixtureGitHubGateway', () => {
  it('has a list with the recorded repository, which cannot be changed', async () => {
    const gateway = new FixtureGitHubGateway();
    const refusal = { code: 'RECORDED_DATA', repository: null, gitHubFailureCode: null };

    expect(gateway.isRecorded).toBe(true);
    expect(await gateway.addRepository()).toEqual({ refusal });
    expect(await gateway.removeRepository()).toEqual(refusal);
    expect(await gateway.findCheckedList()).toEqual([
      { owner: 'owner', name: 'supertool', readAt: '2026-12-24T13:00:00Z', failure: null },
    ]);
  });
});

describe('the connection of FixtureGitHubGateway', () => {
  it('has nothing, because there is no token', async () => {
    expect(await new FixtureGitHubGateway().fetchConnection()).toEqual({
      login: null,
      failureCode: null,
      repositoryList: [],
    });
  });
});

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

  it('has the same data without a reading', async () => {
    const gateway = new FixtureGitHubGateway();
    const options = { owner: 'Owner', name: 'SuperTool', mergedSince: LONG_AGO };

    expect(await gateway.findStoredRepository(options)).toEqual(
      await gateway.fetchRepository(options),
    );
    expect(await gateway.findStoredRepository({ ...options, name: 'other' })).toBeUndefined();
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

  describe('changes', () => {
    const KEY = { owner: 'Owner', name: 'supertool' };
    const HEAD_SHA = '0bf46d3116ff4eeddbb121e3c4e491e8f0200156';
    const EVENT = {
      labelName: 'approved',
      actorLogin: 'owner',
      createdAt: '2026-12-24T13:00:00.000Z',
    };

    const change229 = async <T>(
      gateway: FixtureGitHubGateway,
      change: (pullRequest: PullRequestChange) => Promise<T>,
    ) => gateway.changePullRequest({ ...KEY, number: 229 }, change);

    const fetchLabels = async (gateway: FixtureGitHubGateway) => {
      const items = await gateway.fetchRepository({ ...KEY, mergedSince: LONG_AGO });
      const pullRequest = items?.openPullRequestList.find(({ url }) => url.endsWith('/229'));

      return {
        nameList: pullRequest?.labelNameList,
        eventList: pullRequest?.labelEventList.filter(
          ({ labelName }) => labelName === EVENT.labelName,
        ),
      };
    };

    it('the labels of a pull request in memory, with an event that is newer than its push', async () => {
      const gateway = new FixtureGitHubGateway();

      await change229(gateway, async (pullRequest) => {
        expect(pullRequest).toMatchObject({
          repository: { owner: 'owner', name: 'supertool' },
          headSha: null,
          labelState: 'NOT_KNOWN',
        });
        expect(await pullRequest.readHead()).toEqual({ headSha: HEAD_SHA, isOpen: true });
        expect(pullRequest).toMatchObject({ headSha: HEAD_SHA, labelState: 'NOT_SET' });

        await pullRequest.addApproved();

        expect(pullRequest.labelState).toBe('SET');

        const reading = await pullRequest.read();

        expect(reading).toMatchObject({
          pullRequest: { headSha: HEAD_SHA, labelNameList: ['approved'] },
          rules: { humanLoginList: ['owner'], labelNames: { approved: 'approved' } },
        });
        expect(Date.parse(reading.pullRequest.headPushedAt ?? '')).toBeLessThan(
          Date.parse(EVENT.createdAt),
        );

        await pullRequest.store();
      });

      expect(await fetchLabels(gateway)).toEqual({ nameList: ['approved'], eventList: [EVENT] });

      await change229(gateway, async (pullRequest) => {
        await pullRequest.readHead();

        expect(pullRequest.labelState).toBe('SET');

        await pullRequest.removeApproved();

        expect(pullRequest.labelState).toBe('NOT_SET');
      });

      expect(await fetchLabels(gateway)).toEqual({ nameList: [], eventList: [EVENT] });
    });

    it('nothing that another gateway sees', async () => {
      await change229(new FixtureGitHubGateway(), async (pullRequest) => pullRequest.addApproved());

      expect(await fetchLabels(new FixtureGitHubGateway())).toEqual({
        nameList: [],
        eventList: [],
      });
    });

    it('one after the other', async () => {
      const gateway = new FixtureGitHubGateway();
      const stateList = await Promise.all(
        ['first', 'second'].map(async () =>
          change229(gateway, async (pullRequest) => {
            await pullRequest.readHead();
            const { labelState } = pullRequest;
            await pullRequest.addApproved();

            return labelState;
          }),
        ),
      );

      expect(stateList).toEqual(['NOT_SET', 'SET']);
    });

    it.each([
      { number: 226, isOpen: false, labelState: 'NOT_SET' },
      { number: 219, isOpen: false, labelState: 'SET' },
      { number: 229, isOpen: true, labelState: 'NOT_SET' },
      { number: 230, isOpen: undefined, labelState: 'NOT_KNOWN' },
      { number: 999, isOpen: undefined, labelState: 'NOT_KNOWN' },
    ])('knows whether #$number is an open pull request', async ({ number, ...expected }) => {
      expect(
        await new FixtureGitHubGateway().changePullRequest({ ...KEY, number }, readState),
      ).toEqual(expected);
    });

    it('nothing of another repository', async () => {
      expect(
        await new FixtureGitHubGateway().changePullRequest(
          { owner: 'owner', name: 'other', number: 229 },
          async () => 'changed',
        ),
      ).toBeUndefined();
    });
  });
});

describe('an answer on recorded data', () => {
  const KEY = { owner: 'Owner', name: 'supertool', number: 230 };
  const REQUEST = { body: ' Yes. ', isResuming: true };

  const fetchItem = async (gateway: FixtureGitHubGateway, number = KEY.number) => {
    const items = await gateway.fetchRepository({ ...KEY, mergedSince: LONG_AGO });

    return [...(items?.openIssueList ?? []), ...(items?.openPullRequestList ?? [])].find(
      (item) => item.number === number,
    );
  };

  it('writes the comment first and then takes the label off', async () => {
    const stateList = await new FixtureGitHubGateway().answerItem(KEY, REQUEST, async (item) => {
      const getState = () => `${item.commentState} ${item.labelState}`;
      const before = getState();
      await item.readHead();
      const read = getState();
      await item.postComment();
      const posted = getState();
      await item.removeNeedsHuman();

      return [before, read, posted, getState()];
    });

    expect(stateList).toEqual([
      'NOT_POSTED NOT_KNOWN',
      'NOT_POSTED SET',
      'POSTED SET',
      'POSTED NOT_SET',
    ]);
  });

  it('changes the comments and the labels of the issue in memory', async () => {
    const gateway = new FixtureGitHubGateway();
    const before = await fetchItem(gateway);
    const commentList = before?.commentList ?? [];
    const lastId = Math.max(...commentList.map(({ id }) => id));
    const comment = {
      id: lastId + 1,
      authorLogin: 'owner',
      createdAt: '2026-12-24T13:00:00.000Z',
      body: REQUEST.body,
    };

    await gateway.answerItem(KEY, REQUEST, async (item) => {
      expect(await item.read()).toMatchObject({
        item: before,
        rules: { humanLoginList: ['owner'] },
      });
      expect(await item.postComment()).toEqual({ authorLogin: 'owner' });

      await item.removeNeedsHuman();
      await item.store();
    });

    expect(await fetchItem(gateway)).toEqual({
      ...before,
      labelNameList: ['story', 'ready'],
      commentList: [...commentList, comment],
    });
    expect(await fetchItem(new FixtureGitHubGateway())).toEqual(before);
  });

  it.each(['approval', 'answer'])(
    'stays together with an approval of the same pull request, the %s first',
    async (first) => {
      const gateway = new FixtureGitHubGateway();
      const key = { ...KEY, number: 229 };
      const approve = async () =>
        gateway.changePullRequest(key, async (pullRequest) => pullRequest.addApproved());
      const answer = async () =>
        gateway.answerItem(key, REQUEST, async (item) => item.postComment());
      const taskList = first === 'approval' ? [approve, answer] : [answer, approve];
      await Promise.all(taskList.map(async (task) => task()));
      const item = await fetchItem(gateway, key.number);

      expect(item?.labelNameList).toEqual(['approved']);
      expect(item?.commentList.filter(({ body }) => body === REQUEST.body)).toHaveLength(1);
    },
  );

  it.each([
    { number: 226, head: { isPullRequest: true, isOpen: false }, labelState: 'NOT_SET' },
    { number: 229, head: { isPullRequest: true, isOpen: true }, labelState: 'NOT_SET' },
    { number: 230, head: { isPullRequest: false, isOpen: true }, labelState: 'SET' },
    { number: 999, head: undefined, labelState: 'NOT_KNOWN' },
  ])('knows what #$number is', async ({ number, head, labelState }) => {
    expect(
      await new FixtureGitHubGateway().answerItem({ ...KEY, number }, REQUEST, readItem),
    ).toEqual({ head, labelState });
  });

  it('is nothing in another repository', async () => {
    expect(
      await new FixtureGitHubGateway().answerItem(
        { ...KEY, name: 'other' },
        REQUEST,
        async () => 'answered',
      ),
    ).toBeUndefined();
  });
});

describe('the creation of an issue on recorded data', () => {
  const KEY = { owner: 'Owner', name: 'supertool', number: 131 };
  const REQUEST = { title: 'Fix it', body: 'Broken.' };
  const OTHER_NUMBER = 196;
  // The highest one that is recorded is 231.
  const FIRST_NUMBER = 232;

  const createIssue = async (gateway: FixtureGitHubGateway, number = KEY.number) =>
    gateway.createIssue({ ...KEY, number }, REQUEST, async (creation) => {
      const before = creation.issueState;
      const issueNumber = await creation.create();

      return { before, issueNumber, after: creation.issueState, repository: creation.repository };
    });

  it('counts on from the highest recorded number, also for two at the same time', async () => {
    const gateway = new FixtureGitHubGateway();
    const first = await createIssue(gateway);
    const nextList = await Promise.all([createIssue(gateway), createIssue(gateway, OTHER_NUMBER)]);

    expect(first).toEqual({
      before: 'NOT_CREATED',
      issueNumber: FIRST_NUMBER,
      after: 'CREATED',
      repository: { owner: 'owner', name: 'supertool' },
    });
    expect(nextList).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ issueNumber: 233 }),
        expect.objectContaining({ issueNumber: 234 }),
      ]),
    );
  });

  it('begins again after a restart and changes no recorded item', async () => {
    const gateway = new FixtureGitHubGateway();
    const before = await gateway.fetchRepositoryList(LONG_AGO);
    await createIssue(gateway);

    expect(await gateway.fetchRepositoryList(LONG_AGO)).toEqual(before);
    expect(await createIssue(new FixtureGitHubGateway())).toMatchObject({
      issueNumber: FIRST_NUMBER,
    });
  });

  it('is nothing in another repository', async () => {
    expect(
      await new FixtureGitHubGateway().createIssue(
        { ...KEY, name: 'other' },
        REQUEST,
        async () => 'created',
      ),
    ).toBeUndefined();
  });
});
