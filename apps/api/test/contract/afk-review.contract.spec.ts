import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';

import { REVIEW_ITEM_STATUS } from '@docket/config/src/item/review-item-status';

import { NAMED_PROOF_KIND_LIST } from '../../src/modules/item/prepare-proof';
import { prepareReviewItemList } from '../../src/modules/item/prepare-review-item-list';
import {
  parseReview,
  parseReviewMarker,
  reviewDataSchema,
  reviewItemSchema,
  reviewMustFixSchema,
} from '../../src/modules/queue/afk-review';
import { getStoryReview } from '../../src/modules/queue/story-review';

const AFK_DIRECTORY = resolve(process.cwd(), '../../scripts/afk');
const SHA = '98b3f4cbbbeb24f8336597e57186ec8e37f265f7';
const DATA_LINE_PATTERN = /^<!-- afk-data:(?<json>.*) -->$/mu;

const REQUIREMENTS = {
  story: 4,
  version: 'abc123',
  hasCriteria: true,
  itemList: [
    { id: 'B1', text: 'It works' },
    { id: 'A1', text: 'It has <b>tests</b> -->' },
    { id: 'C1', text: 'One more thing' },
  ],
  deviationList: [{ item: 'A1', isCurrent: true }],
};
const REVIEW = {
  requirementVersion: 'abc123',
  itemList: [
    {
      id: 'B1',
      status: 'done',
      evidenceList: ['src/index.ts:1'],
      testList: ['src/index.test.ts:1'],
      amendedBy: 'C1',
    },
    { id: 'A1', status: 'deviated', note: 'The reason holds' },
    { id: 'C1', status: 'not-a-requirement' },
  ],
  mustFixList: [{ title: 'A finding', detail: 'What is wrong', location: 'src/index.ts:1' }],
};

const PASS_REQUIREMENTS = { ...REQUIREMENTS, deviationList: [] };
const PASS_REVIEW = {
  requirementVersion: 'abc123',
  itemList: [
    {
      id: 'B1',
      status: 'done',
      evidenceList: ['src/index.ts:1'],
      testList: ['src/index.test.ts:1'],
    },
    { id: 'A1', status: 'done', evidenceList: ['src/index.ts:1'] },
    { id: 'C1', status: 'not-a-requirement' },
  ],
  mustFixList: [],
};
const WAITING_REQUIREMENTS = {
  ...REQUIREMENTS,
  deviationList: [{ item: 'B1', isCurrent: true }],
};
const WAITING_REVIEW = {
  ...PASS_REVIEW,
  itemList: [
    { id: 'B1', status: 'deviated', note: 'The owner decides' },
    ...PASS_REVIEW.itemList.slice(1),
  ],
};
const MIXED_REQUIREMENTS = {
  ...REQUIREMENTS,
  itemList: ['B1', 'B2', 'A1', 'A2', 'A3'].map((id) => ({ id, text: `Text of ${id}` })),
  deviationList: [{ item: 'A3', isCurrent: true }],
};
const MIXED_REVIEW = {
  requirementVersion: 'abc123',
  itemList: [
    {
      id: 'B1',
      status: 'done',
      evidenceList: ['src/index.ts:1', 'DIFF'],
      testList: ['src/index.test.ts:1'],
      note: 'What the diff shows',
    },
    { id: 'B2', status: 'unclear', evidenceList: ['REPORT'], note: 'No test shows it' },
    { id: 'A1', status: 'done', evidenceList: ['REPORT'], note: 'Reported only' },
    { id: 'A2', status: 'done', evidenceList: ['src/index.ts:1', 'REPORT'], note: 'Both' },
    { id: 'A3', status: 'deviated', note: 'The reason holds' },
  ],
  mustFixList: [],
};
const REVIEW_CONTEXT = {
  git: { readFile: () => 'one line\n' },
  config: { project: { storyTestPattern: '**/*.stories.tsx' } },
};

const parseRawData = (comment: string) =>
  JSON.parse(DATA_LINE_PATTERN.exec(comment)?.groups?.['json'] ?? '');

const importScript = async (name: string) =>
  import(pathToFileURL(resolve(AFK_DIRECTORY, name)).href);

const getKeyList = (list: readonly object[]): string[] =>
  [...new Set(list.flatMap((value) => Object.keys(value)))].toSorted();

const getSchemaKeyList = ({ shape }: { shape: object }): string[] => getKeyList([shape]);

/** The keys and the values of the marker come from afk, so a rename there fails here. */
const createCommentWriter = async () => {
  const { formatMarker } = await importScript('markers.mjs');
  const { buildStoryReview, REVIEW_KIND } = await importScript('review.mjs');

  return (requirements: object, review: object): string => {
    const { body, markerFieldMap } = buildStoryReview(REVIEW_CONTEXT, {
      requirements,
      sha: SHA,
      body: 'Text',
      review,
    });
    const marker = formatMarker({
      role: 'code-reviewer',
      agent: 'code-reviewer-1',
      kind: REVIEW_KIND,
      sha: SHA,
      ...markerFieldMap,
    });

    return `${marker}\n${body}`;
  };
};

describe('a review written by the scripts of afk', () => {
  let [comment, passComment, waitingComment] = ['', '', ''];
  let statusList: unknown[] = [];

  beforeAll(async () => {
    const { ITEM_STATUS } = await importScript('story-review.mjs');
    const writeComment = await createCommentWriter();

    comment = writeComment(REQUIREMENTS, REVIEW);
    passComment = writeComment(PASS_REQUIREMENTS, PASS_REVIEW);
    waitingComment = writeComment(WAITING_REQUIREMENTS, WAITING_REVIEW);
    statusList = Object.values(ITEM_STATUS);
  });

  it('has a marker with the verdict and the story', () => {
    expect(parseReviewMarker(comment)).toEqual({
      sha: SHA,
      verdict: 'changes',
      story: '4',
      wait: undefined,
    });
    expect(parseReviewMarker(passComment)).toEqual({
      sha: SHA,
      verdict: 'pass',
      story: '4',
      wait: undefined,
    });
  });

  it('is readable when it passes', () => {
    expect(parseReview(passComment)).toEqual({
      sha: SHA,
      verdict: 'pass',
      isReadable: true,
      isWaitingForHuman: false,
      story: '4',
      itemList: expect.any(Array),
      deviatedItemIdList: [],
    });
  });

  it('gives the commit, the verdict and the deviated item', () => {
    expect(parseReview(comment)).toEqual({
      sha: SHA,
      verdict: 'changes',
      isReadable: true,
      isWaitingForHuman: false,
      story: '4',
      itemList: expect.any(Array),
      deviatedItemIdList: ['A1'],
    });
  });

  it('waits for the owner when only a deviated behaviour is open', () => {
    expect(parseReviewMarker(waitingComment)).toMatchObject({ verdict: 'changes', wait: 'human' });
    expect(parseReview(waitingComment)).toMatchObject({
      isWaitingForHuman: true,
      deviatedItemIdList: ['B1'],
    });
  });

  it('has the status of each item', () => {
    const data = reviewDataSchema.parse(parseRawData(comment));

    expect(data.itemList.map(({ id, status }) => [id, status])).toEqual([
      ['B1', 'done'],
      ['A1', 'deviated'],
      ['C1', 'not-a-requirement'],
    ]);
  });

  it('has exactly the keys and the statuses that Docket knows', () => {
    const data = parseRawData(comment);

    expect(getKeyList([data])).toEqual(getSchemaKeyList(reviewDataSchema));
    expect(getKeyList(data.itemList)).toEqual(getSchemaKeyList(reviewItemSchema));
    expect(getKeyList(data.mustFixList)).toEqual(getSchemaKeyList(reviewMustFixSchema));
    expect(Object.values(REVIEW_ITEM_STATUS)).toEqual(statusList);
  });
});

describe('the items of a review written by the scripts of afk', () => {
  it('come out in the right order, with their groups, claims and proofs', async () => {
    const writeComment = await createCommentWriter();
    const body = writeComment(MIXED_REQUIREMENTS, MIXED_REVIEW);
    const { state, itemList } = getStoryReview(
      {
        url: 'https://github.com/owner/demo/pull/5',
        headSha: SHA,
        commentList: [{ id: 1, authorLogin: 'owner', createdAt: '2026-12-24T10:00:00Z', body }],
      },
      ['owner'],
    );
    const preparedList = prepareReviewItemList({
      itemList,
      repository: { owner: 'owner', name: 'demo' },
      sha: SHA,
    });

    expect(state).toBe('LISTED');
    expect(
      preparedList.map(({ id, group, isClaim, proofList }) => ({
        id,
        group,
        isClaim,
        kindList: proofList.map(({ kind }) => kind),
      })),
    ).toEqual([
      { id: 'A3', group: 'DEVIATED', isClaim: false, kindList: [] },
      { id: 'B2', group: 'OPEN', isClaim: true, kindList: ['REPORT'] },
      { id: 'A1', group: 'CLAIM', isClaim: true, kindList: ['REPORT'] },
      { id: 'B1', group: 'REST', isClaim: false, kindList: ['FILE', 'DIFF', 'FILE'] },
      { id: 'A2', group: 'REST', isClaim: false, kindList: ['FILE', 'REPORT'] },
    ]);
  });

  it('have exactly the evidence without a line that Docket knows', async () => {
    const { EVIDENCE } = await importScript('story-review.mjs');

    expect(NAMED_PROOF_KIND_LIST).toEqual(Object.values(EVIDENCE));
  });
});
