import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import type { PullRequestComment } from './queue-input.types';

import {
  getLastCommentUntil,
  getLastReport,
  getOpenDeviationIdList,
  getReportSentence,
  prepareDeviationList,
} from './agent-comments';

const HUMAN_LIST = ['owner'];
const STORY_URL = 'https://github.com/owner/demo/issues/4';
const PULL_URL = 'https://github.com/owner/demo/pull/5';
const HASH_LENGTH = 12;

const formatTime = (time: string): string => `2026-12-24T${time}:00Z`;

const prepareComment = (time: string, body: string): PullRequestComment => ({
  id: Number(time.replace(':', '')),
  authorLogin: 'Owner',
  createdAt: formatTime(time),
  body,
});

const prepareMarked = (time: string, entries: string, text = 'Text.') =>
  prepareComment(time, `<!-- afk:role=team-lead agent=team-lead-1 ${entries} -->\n${text}`);

const convertToForeign = (comment: PullRequestComment): PullRequestComment => ({
  ...comment,
  authorLogin: 'stranger',
});

const hash = (text: string): string =>
  createHash('sha256').update(text).digest('hex').slice(0, HASH_LENGTH);

const prepareDeviation = (time: string, item: string, text: string) =>
  prepareMarked(time, `kind=deviation item=${item} of=${hash(text)}`, `Reason of ${time}.\n`);

const prepareBody = (...criterionList: string[]): string =>
  ['## Acceptance criteria', ...criterionList.map((text) => `- [ ] ${text}`)].join('\n');

const listDeviations = (
  commentList: PullRequestComment[],
  body: string | null = prepareBody('first', 'second'),
  pullRequestCommentList: PullRequestComment[] = [],
) => {
  const options = { storyCommentList: commentList, pullRequestCommentList };
  const deviationList = prepareDeviationList({ ...options, body, humanLoginList: HUMAN_LIST });

  expect(getOpenDeviationIdList({ ...options, humanLoginList: HUMAN_LIST })).toEqual(
    deviationList.map(({ id }) => id),
  );

  return deviationList;
};

const getReport = (...commentList: PullRequestComment[]) => {
  const sourceList = [{ url: STORY_URL, commentList }];

  return {
    report: getLastReport(sourceList, HUMAN_LIST),
    sentence: getReportSentence(sourceList, HUMAN_LIST),
  };
};

const getComment = (...commentList: PullRequestComment[]) =>
  getLastCommentUntil({
    source: { url: STORY_URL, commentList },
    humanLoginList: HUMAN_LIST,
    until: formatTime('10:00'),
  });

describe('the open deviations', () => {
  it('have the text of the requirement and the reason without the marker line', () => {
    expect(listDeviations([prepareDeviation('10:00', 'A2', 'second')])).toEqual([
      { id: 'A2', text: 'second', reason: 'Reason of 10:00.\n' },
    ]);
  });

  it('have no text when the requirement was reworded', () => {
    expect(listDeviations([prepareDeviation('10:00', 'A1', 'old words')])).toEqual([
      { id: 'A1', text: null, reason: 'Reason of 10:00.\n' },
    ]);
  });

  it('keep their text when the requirement moved', () => {
    expect(
      listDeviations(
        [prepareDeviation('10:00', 'A2', 'second')],
        prepareBody('first', 'new', 'second'),
      ),
    ).toMatchObject([{ id: 'A2', text: 'second' }]);
  });

  it('have no text without the hash in the marker', () => {
    expect(listDeviations([prepareMarked('10:00', 'kind=deviation item=A2')])).toEqual([
      { id: 'A2', text: null, reason: 'Text.' },
    ]);
  });

  it('have no text when the text of the issue is not known', () => {
    expect(listDeviations([prepareDeviation('10:00', 'A2', 'second')], null)).toMatchObject([
      { id: 'A2', text: null },
    ]);
  });

  it('have the latest reason of an id at the place of its first one', () => {
    expect(
      listDeviations([
        prepareDeviation('10:00', 'A2', 'old words'),
        prepareDeviation('10:01', 'A1', 'first'),
        prepareDeviation('10:02', 'A2', 'second'),
      ]),
    ).toEqual([
      { id: 'A2', text: 'second', reason: 'Reason of 10:02.\n' },
      { id: 'A1', text: 'first', reason: 'Reason of 10:01.\n' },
    ]);
  });

  it('are only the ones after the last comment of the owner', () => {
    const commentList = [
      prepareDeviation('10:00', 'A2', 'second'),
      prepareDeviation('10:02', 'A1', 'first'),
    ];
    const answer = prepareComment('10:01', 'Fine.');

    expect(listDeviations([...commentList, answer])).toMatchObject([{ id: 'A1' }]);
    expect(listDeviations(commentList, null, [answer])).toMatchObject([{ id: 'A1' }]);
  });

  it('are not the ones of a stranger', () => {
    const deviation = prepareDeviation('10:00', 'A2', 'second');

    expect(listDeviations([convertToForeign(deviation)])).toEqual([]);
  });
});

describe('the last report', () => {
  const REPORT = prepareMarked('10:00', 'kind=report', 'First. Second.\n\nMore.\n');
  it('comes as a whole, with its time and its address', () => {
    expect(getReport(prepareMarked('09:00', 'kind=report'), REPORT)).toEqual({
      report: {
        text: 'First. Second.\n\nMore.\n',
        createdAt: formatTime('10:00'),
        url: `${STORY_URL}#issuecomment-1000`,
      },
      sentence: 'First.',
    });
  });

  it('is the newest one of all pages, with the address of its own', () => {
    const newer = prepareMarked('11:00', 'kind=report', 'Newer.');
    const story = { url: STORY_URL, commentList: [REPORT] };
    const pullRequest = { url: PULL_URL, commentList: [newer] };

    expect(getLastReport([pullRequest, story], HUMAN_LIST)).toMatchObject({
      text: 'Newer.',
      url: `${PULL_URL}#issuecomment-1100`,
    });
  });

  it.each([
    { name: 'a stranger', comment: convertToForeign(prepareMarked('11:00', 'kind=report', 'No.')) },
    { name: 'the owner', comment: prepareComment('11:00', 'No.') },
    { name: 'a released claim', comment: prepareMarked('11:00', 'kind=report at=x', 'No.') },
    { name: 'another kind', comment: prepareMarked('11:00', 'kind=status', 'No.') },
  ])('is not the comment of $name', ({ comment }) => {
    expect(getReport(REPORT, comment).sentence).toBe('First.');
    expect(getReport(comment)).toEqual({ report: null, sentence: null });
  });
});

describe('the last comment of an agent until a time', () => {
  it('is of any kind, and one of the same second counts', () => {
    expect(
      getComment(
        prepareMarked('09:00', 'kind=status'),
        prepareMarked('10:00', 'kind=status', 'A question?'),
        prepareMarked('10:01', 'kind=status'),
      ),
    ).toEqual({
      text: 'A question?',
      createdAt: formatTime('10:00'),
      url: `${STORY_URL}#issuecomment-1000`,
    });
  });

  it('is never one of the owner or of a stranger', () => {
    const foreign = convertToForeign(prepareMarked('09:30', 'kind=status', 'No.'));

    expect(getComment(prepareComment('09:00', 'Mine.'), foreign)).toBeNull();
  });
});
