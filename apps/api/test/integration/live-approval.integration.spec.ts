import { describe, expect, it } from 'vitest';

import type { LocalPull } from '../helpers/local-github';

import {
  fetchWaiting,
  NEW_HEAD,
  OLD_LABEL,
  PULL_NUMBER,
  pushNewHead,
  PUSHED_AT,
  setApprovablePull,
} from '../helpers/approval';
import { HEAD, prepareReview, setTime, useLiveQueue } from '../helpers/live-queue';
import { ADDITION, REMOVAL, useWritableGitHub } from '../helpers/local-github';

const SUCCESS = { status: 200, answer: { headSha: HEAD } };
const PULL = 'pulls/5';
const SHORT_HEAD = '98b3f4c';

const LAST_INDEX = -1;

const { github, start, queryRows } = useLiveQueue(useWritableGitHub());

const prepareRefusal = (code: string, refusal: object = {}) => ({
  status: 409,
  answer: { code, headSha: HEAD, labelState: 'NOT_SET', gitHubFailureCode: null, ...refusal },
});

const getLabelNameList = (): string[] | undefined => github.getPull(PULL_NUMBER).labelNameList;

describe('an approval of the commit that was read', () => {
  it('writes only the label, and the answer has the commit', async () => {
    setApprovablePull(github);
    const app = await start();

    expect(await app.approve({ headSha: HEAD })).toEqual(SUCCESS);
    expect(github.writeList).toEqual([ADDITION]);
    expect(getLabelNameList()).toEqual(['approved']);
  });

  it('reads no list of the repository', async () => {
    setApprovablePull(github);
    const app = await start();
    await app.approve({ headSha: HEAD });

    expect(github.pathList.filter((path) => path.includes('?state='))).toEqual([]);
  });

  it('repeats the ETags of what is stored, except for the pull request itself', async () => {
    setApprovablePull(github);
    const app = await start();
    await app.fetchQueue();
    github.requestList = [];
    await app.approve({ headSha: HEAD });
    const withoutEtagSet = new Set(
      github.requestList
        .slice(0, github.pathList.indexOf(ADDITION.path))
        .filter(({ headers }) => headers['if-none-match'] === undefined)
        .map(({ path }) => path),
    );

    expect(withoutEtagSet).toEqual(new Set(['/repos/owner/demo/pulls/5']));
  });

  it('writes nothing for another commit, whatever the stored data says', async () => {
    setApprovablePull(github);
    const app = await start();

    expect(await fetchWaiting(app)).toBe('5 APPROVAL_NEEDED');

    pushNewHead(github);

    expect(await app.approve({ headSha: HEAD })).toEqual(
      prepareRefusal('HEAD_MOVED', { headSha: NEW_HEAD }),
    );
    expect(github.writeList).toEqual([]);
  });

  it.each([undefined, SHORT_HEAD])('gets 400 with the commit %j', async (headSha) => {
    setApprovablePull(github);
    const app = await start();

    expect(await app.approve(headSha === undefined ? {} : { headSha })).toMatchObject({
      status: 400,
    });
    expect(github.requestList).toEqual([]);
    expect(await queryRows('select * from decision')).toEqual([]);
  });

  it('works for an address in another case', async () => {
    setApprovablePull(github);
    const app = await start();

    expect(await app.approve({ item: 'Owner/DEMO/5', headSha: HEAD })).toEqual(SUCCESS);
  });
});

describe('only what needs approval', () => {
  it.each<{ name: string; pull: Partial<LocalPull>; code: string; labelState?: string }>([
    {
      name: 'merged',
      pull: { isOpen: false, mergedAt: '2026-12-24T12:00:00Z' },
      code: 'CLOSED',
    },
    { name: 'closed without a merge', pull: { isOpen: false }, code: 'CLOSED' },
    { name: 'without a review', pull: { commentList: [] }, code: 'NOT_REVIEWED' },
    {
      name: 'with a review that asks for changes',
      pull: { commentList: [prepareReview({ verdict: 'changes' })] },
      code: 'NOT_REVIEWED',
    },
    {
      name: 'without a risky path',
      pull: { fileNameList: ['src/a.ts'] },
      code: 'NOTHING_TO_APPROVE',
    },
    { name: 'a draft', pull: { isDraft: true }, code: 'NOTHING_TO_APPROVE' },
    {
      name: 'from a fork',
      pull: { headRepository: 'stranger/demo' },
      code: 'NOTHING_TO_APPROVE',
    },
    {
      name: 'of another author',
      pull: { authorLogin: 'stranger' },
      code: 'NOTHING_TO_APPROVE',
    },
    {
      name: 'approved already',
      pull: {
        labelNameList: ['approved'],
        labelEventList: [{ labelName: 'approved', createdAt: '2026-12-24T12:00:00Z' }],
      },
      code: 'NOTHING_TO_APPROVE',
      labelState: 'SET',
    },
  ])('refuses one that is $name', async ({ pull, code, labelState = 'NOT_SET' }) => {
    setApprovablePull(github, pull);
    const app = await start();

    expect(await app.approve({ headSha: HEAD })).toEqual(prepareRefusal(code, { labelState }));
    expect(github.writeList).toEqual([]);
  });

  it('reads the comments for this request', async () => {
    setApprovablePull(github);
    const app = await start();

    expect(await fetchWaiting(app)).toBe('5 APPROVAL_NEEDED');

    // In the same second as the last change, so `updated_at` says nothing about it.
    github.getPull(PULL_NUMBER).commentList = [
      prepareReview({ verdict: 'pass' }),
      prepareReview({ verdict: 'changes', createdAt: '2026-12-24T11:00:00Z' }),
    ];

    expect(await app.approve({ headSha: HEAD })).toEqual(prepareRefusal('NOT_REVIEWED'));
    expect(github.writeList).toEqual([]);
  });

  it.each(['owner/demo/6', 'owner/demo/999', 'owner/demo/abc', 'owner/other/5'])(
    'does not know %s',
    async (item) => {
      github.repositoryByName.set('owner/demo', {
        pullList: [],
        issueList: [{ number: 6, updatedAt: '2026-12-24T11:00:00Z' }],
      });
      const app = await start();

      expect(await app.approve({ item, headSha: HEAD })).toEqual({
        status: 404,
        answer: {
          code: 'ITEM_NOT_KNOWN',
          headSha: null,
          labelState: 'NOT_KNOWN',
          gitHubFailureCode: null,
        },
      });
      expect(github.writeList).toEqual([]);
    },
  );

  it('writes once for two requests at the same time', async () => {
    setApprovablePull(github);
    const app = await start();
    const answerList = await Promise.all(
      ['first', 'second'].map(async () => app.approve({ headSha: HEAD })),
    );

    expect(answerList.toSorted((left, right) => (left.status ?? 0) - (right.status ?? 0))).toEqual([
      SUCCESS,
      prepareRefusal('NOTHING_TO_APPROVE', { labelState: 'SET' }),
    ]);
    expect(github.writeList).toEqual([ADDITION]);
  });
});

describe('a push during the approval', () => {
  it('needs a new event, so an old label is removed first', async () => {
    setApprovablePull(github, OLD_LABEL);
    const app = await start();

    expect(await app.approve({ headSha: HEAD })).toEqual(SUCCESS);
    expect(github.writeList).toEqual([REMOVAL, ADDITION]);

    const lastEvent = github.getPull(PULL_NUMBER).labelEventList?.at(LAST_INDEX);

    expect(lastEvent?.labelName).toBe('approved');
    expect(Date.parse(lastEvent?.createdAt ?? '')).toBeGreaterThan(Date.parse(PUSHED_AT));
  });

  it.each([
    {
      name: 'the first read of the head',
      request: { rest: PULL },
      labelState: 'SET',
      writeList: [],
    },
    {
      name: 'the check of the reason',
      request: { rest: 'activity' },
      labelState: 'NOT_SET',
      writeList: [REMOVAL, ADDITION, REMOVAL],
    },
    {
      name: 'the removal of the old label',
      request: { method: 'DELETE', rest: 'issues/5/labels/approved' },
      labelState: 'NOT_SET',
      writeList: [REMOVAL, ADDITION, REMOVAL],
    },
    {
      name: 'the label',
      request: { method: 'POST', rest: 'issues/5/labels' },
      labelState: 'NOT_SET',
      writeList: [REMOVAL, ADDITION, REMOVAL],
    },
    {
      name: 'the next read of the head',
      request: { rest: PULL, count: 3 },
      labelState: 'NOT_SET',
      writeList: [REMOVAL, ADDITION, REMOVAL],
    },
  ])('after $name refuses it', async ({ request, labelState, writeList }) => {
    setApprovablePull(github, OLD_LABEL);
    github.changeAfterRequest(request, () => {
      pushNewHead(github);
    });
    const app = await start();

    expect(await app.approve({ headSha: HEAD })).toEqual(
      prepareRefusal('HEAD_MOVED', { headSha: NEW_HEAD, labelState }),
    );
    expect(github.writeList).toEqual(writeList);
    expect(getLabelNameList()).toEqual(labelState === 'SET' ? ['approved'] : []);

    // The label that stays is the old one, and it does not count for the new head either.
    expect(github.getPull(PULL_NUMBER).labelEventList?.at(LAST_INDEX)?.createdAt).toBe(
      labelState === 'SET' ? OLD_LABEL.labelEventList[0]?.createdAt : '2026-12-24T13:00:00Z',
    );
  });

  it('after the last read of the head does not make the label count for the new one', async () => {
    const needsHuman = { labelName: 'needs human', createdAt: '2026-12-24T12:00:00Z' };
    setApprovablePull(github, {
      labelNameList: ['needs human'],
      labelEventList: [needsHuman],
    });
    // Two before the label and two after it.
    github.changeAfterRequest({ rest: PULL, count: 4 }, () => {
      pushNewHead(github, '2026-12-24T13:00:01Z');
    });
    const app = await start();

    expect(await app.approve({ headSha: HEAD })).toEqual(SUCCESS);
    expect(github.getPull(PULL_NUMBER).headSha).toBe(NEW_HEAD);
    expect(getLabelNameList()).toEqual(['needs human', 'approved']);

    setTime('13:02:00');

    // A label that counted would answer it.
    expect(await fetchWaiting(app)).toBe('5 AGENT_STOPPED');
  });
});

describe('the card after an approval', () => {
  it('is gone within the minute, without a request to GitHub', async () => {
    setApprovablePull(github);
    const app = await start();

    expect(await fetchWaiting(app)).toBe('5 APPROVAL_NEEDED');

    setTime('13:00:10');
    await app.approve({ headSha: HEAD });
    github.requestList = [];

    expect(await fetchWaiting(app)).toBe('');
    expect(github.requestList).toEqual([]);
  });

  it('is gone when GitHub stops answering', async () => {
    setApprovablePull(github);
    const app = await start();
    await app.fetchQueue();
    setTime('13:05:00');
    await app.approve({ headSha: HEAD });
    github.intercept = () => ({ isBroken: true });

    expect(await app.fetchQueue()).toMatchObject({
      waitingList: [],
      repositoryList: [{ failure: { code: 'GITHUB_NOT_ANSWERING' } }],
    });
  });

  it('does not come back with a reading that began before the approval', async () => {
    setApprovablePull(github);
    const app = await start();
    const { isReached, release } = github.holdAnswers('pulls?state=closed');
    const waitingAfterReading = fetchWaiting(app);
    await isReached;
    setTime('13:00:01');
    const approval = await app.approve({ headSha: HEAD });
    release();

    expect({ approval, waiting: await waitingAfterReading }).toEqual({
      approval: SUCCESS,
      waiting: '',
    });
  });

  it('is gone also when the agent has set its label', async () => {
    setApprovablePull(github, {
      labelNameList: ['needs human'],
      labelEventList: [{ labelName: 'needs human', createdAt: '2026-12-24T12:00:00Z' }],
    });
    const app = await start();

    expect(await fetchWaiting(app)).toBe('5 APPROVAL_NEEDED');

    await app.approve({ headSha: HEAD });

    expect(await fetchWaiting(app)).toBe('');
  });
});
