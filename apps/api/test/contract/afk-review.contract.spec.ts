import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';

import {
  parseReview,
  parseReviewMarker,
  REVIEW_ITEM_STATUS,
  reviewDataSchema,
  reviewItemSchema,
  reviewMustFixSchema,
} from '../../src/modules/queue/afk-review';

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

describe('a review written by the scripts of afk', () => {
  let [comment, passComment, waitingComment] = ['', '', ''];
  let statusList: unknown[] = [];

  beforeAll(async () => {
    const { formatMarker } = await importScript('markers.mjs');
    const { buildStoryReview, REVIEW_KIND } = await importScript('review.mjs');
    const { ITEM_STATUS } = await importScript('story-review.mjs');

    // The keys and the values of the marker come from afk, so a rename there fails here.
    const writeComment = (requirements: object, review: object): string => {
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
      deviatedItemIdList: [],
    });
  });

  it('gives the commit, the verdict and the deviated item', () => {
    expect(parseReview(comment)).toEqual({
      sha: SHA,
      verdict: 'changes',
      isReadable: true,
      isWaitingForHuman: false,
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
