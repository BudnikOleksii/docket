import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';

import {
  parseReview,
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

const parseRawData = (comment: string) =>
  JSON.parse(DATA_LINE_PATTERN.exec(comment)?.groups?.['json'] ?? '');

const importScript = async (name: string) =>
  import(pathToFileURL(resolve(AFK_DIRECTORY, name)).href);

const getKeyList = (list: readonly object[]): string[] =>
  [...new Set(list.flatMap((value) => Object.keys(value)))].toSorted();

const getSchemaKeyList = ({ shape }: { shape: object }): string[] => getKeyList([shape]);

describe('a review written by the scripts of afk', () => {
  let comment = '';
  let statusList: unknown[] = [];

  beforeAll(async () => {
    const { formatMarker } = await importScript('markers.mjs');
    const { evaluateStoryReview, renderStoryReview, ITEM_STATUS } =
      await importScript('story-review.mjs');
    const evaluation = evaluateStoryReview({
      review: REVIEW,
      requirements: REQUIREMENTS,
      sha: SHA,
      readFile: () => 'one line\n',
      storyTestPathPattern: /\.stories\.tsx$/u,
    });
    const marker = formatMarker({
      role: 'code-reviewer',
      agent: 'code-reviewer-1',
      kind: 'review',
      sha: SHA,
      verdict: evaluation.isPass ? 'pass' : 'changes',
      mustfix: evaluation.mustFixCount,
      story: REQUIREMENTS.story,
      req: REQUIREMENTS.version,
    });

    comment = `${marker}\n${renderStoryReview({ body: 'Text', requirements: REQUIREMENTS, evaluation })}`;
    statusList = Object.values(ITEM_STATUS);
  });

  it('gives the commit, the verdict and the deviated item', () => {
    expect(parseReview(comment)).toEqual({
      sha: SHA,
      verdict: 'changes',
      isReadable: true,
      deviatedItemIdList: ['A1'],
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
