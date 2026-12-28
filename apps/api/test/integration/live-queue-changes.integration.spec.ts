import { describe, expect, it } from 'vitest';

import type { LocalPull } from '../helpers/local-github';

import {
  fetchSummary,
  formatTime,
  preparePull,
  prepareReview,
  prepareTextList,
  setTime,
  useLiveQueue,
} from '../helpers/live-queue';

const PAGE_SIZE = 100;
const IDENTITY_PATH = '/repos/owner/demo';
const PAST_REVIEW = 'MERGED_PAST_REVIEW';
const JUST_CHANGED = '2026-12-24T12:59:30Z';
const CHANGED_LATER = '2026-12-24T13:00:30Z';

const { github, start, setPullList } = useLiveQueue();

/** The first answer has `pullList`, the second one, two minutes later, has `nextPullList`. */
const readTwice = async ({
  pullList,
  nextPullList = pullList,
}: {
  pullList: LocalPull[];
  nextPullList?: LocalPull[];
}) => {
  setPullList(...pullList);
  const app = await start();
  const first = await fetchSummary(app);
  const firstPathList = github.pathList.toSorted();
  github.requestList = [];
  setPullList(...nextPullList);
  setTime('13:02:00');

  return { app, first, firstPathList, second: await fetchSummary(app) };
};

describe('a second reading', () => {
  it('repeats every ETag and keeps everything when every answer is 304', async () => {
    const pullList = [preparePull({ number: 1, updatedAt: JUST_CHANGED })];
    const { app, first, firstPathList, second } = await readTwice({ pullList });

    // Only the first reading asks which repository it is.
    expect([IDENTITY_PATH, ...github.pathList].toSorted()).toEqual(firstPathList);
    expect(github.requestList.every(({ headers }) => 'if-none-match' in headers)).toBe(true);
    expect(second).toEqual({
      ...first,
      repositoryByName: { demo: { readAt: formatTime('13:02:00'), failure: null } },
    });

    github.requestList = [];
    setTime('13:03:00');
    await app.fetchQueue();

    expect(github.requestList).toEqual([]);
  });

  it('asks only for the pull request that changed', async () => {
    const unchanged = preparePull({ number: 1 });
    const commentList = [
      prepareReview({ verdict: 'pass' }),
      prepareReview({ verdict: 'changes', createdAt: CHANGED_LATER }),
    ];
    const { first, second } = await readTwice({
      pullList: [unchanged, preparePull({ number: 2 })],
      nextPullList: [unchanged, preparePull({ number: 2, updatedAt: CHANGED_LATER, commentList })],
    });

    expect(first.reasonsByNumber).toEqual({ 1: '', 2: '' });
    expect(second.reasonsByNumber).toEqual({ 1: '', 2: PAST_REVIEW });
    expect(github.pathList.filter((path) => /\/\d+\//u.test(path)).toSorted()).toEqual([
      '/repos/owner/demo/issues/2/comments?per_page=100&page=1',
      '/repos/owner/demo/pulls/2/files?per_page=100&page=1',
    ]);
  });
});

describe('more than one page', () => {
  it('is read to the end, also when every page is 304', async () => {
    const commentList = [...prepareTextList(PAGE_SIZE), prepareReview({ verdict: 'pass' })];
    const { first, second } = await readTwice({
      pullList: [preparePull({ number: 1, updatedAt: JUST_CHANGED, commentList })],
    });

    expect(first.reasonsByNumber).toEqual({ 1: '' });
    expect(second.reasonsByNumber).toEqual({ 1: '' });
    expect(github.pathList).toContain('/repos/owner/demo/issues/1/comments?per_page=100&page=2');
  });

  it('is found behind a full page that did not change', async () => {
    const commentList = prepareTextList(PAGE_SIZE);
    const nextCommentList = [...commentList, prepareReview({ verdict: 'pass' })];
    const { first, second } = await readTwice({
      pullList: [preparePull({ number: 1, commentList })],
      nextPullList: [
        preparePull({ number: 1, updatedAt: CHANGED_LATER, commentList: nextCommentList }),
      ],
    });

    expect(first.reasonsByNumber).toEqual({ 1: PAST_REVIEW });
    expect(second.reasonsByNumber).toEqual({ 1: '' });
  });

  it('is read of the list of pull requests until a page is older than the window', async () => {
    const recentList = Array.from({ length: 150 }, (_value, index) =>
      preparePull({ number: index, mergedAt: index === 0 ? '2026-12-24T11:00:00Z' : null }),
    );
    const oldList = Array.from({ length: 150 }, (_value, index) =>
      preparePull({
        number: recentList.length + index,
        updatedAt: '2026-12-01T11:00:00Z',
        mergedAt: '2026-12-01T11:00:00Z',
      }),
    );
    setPullList(...recentList, ...oldList);
    const app = await start();

    expect(await fetchSummary(app)).toMatchObject({ numbers: '0' });
    expect(github.pathList.filter((path) => path.includes('/pulls?state=closed'))).toEqual(
      ['1', '2'].map(
        (page) =>
          `/repos/owner/demo/pulls?state=closed&sort=updated&direction=desc&per_page=100&page=${page}`,
      ),
    );
  });
});
