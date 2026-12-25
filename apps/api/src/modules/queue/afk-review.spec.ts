import { describe, expect, it } from 'vitest';

import { parseReview, parseReviewMarker } from './afk-review';

const SHA = '98b3f4cbbbeb24f8336597e57186ec8e37f265f7';
const MARKER = `<!-- afk:role=code-reviewer agent=code-reviewer-1 kind=review sha=${SHA} verdict=pass mustfix=0 -->`;
const STORY_MARKER = MARKER.replace(' -->', ' story=4 req=abc -->');
const ITEM = { id: 'B1', status: 'done', evidenceList: [], testList: [], text: 'It works' };
const DATA = {
  version: 1,
  story: 4,
  requirementVersion: 'abc',
  itemList: [ITEM, { ...ITEM, id: 'A2', status: 'deviated', note: 'why' }],
  mustFixList: [],
};

const formatBody = (data: unknown, marker = STORY_MARKER): string =>
  `${marker}\n## Code review: pass\n\n<!-- afk-data:${JSON.stringify(data)} -->`;

describe('parseReviewMarker', () => {
  it('reads the commit, the verdict and the story', () => {
    expect(parseReviewMarker(`${STORY_MARKER}\ntext`)).toEqual({
      sha: SHA,
      verdict: 'pass',
      story: '4',
      wait: undefined,
    });
  });

  it('reads that the review waits for the owner', () => {
    const marker = STORY_MARKER.replace(' -->', ' wait=human -->');

    expect(parseReviewMarker(marker)).toMatchObject({ wait: 'human' });
    expect(parseReview(marker)).toMatchObject({ isWaitingForHuman: true, isReadable: false });
  });

  it.each([
    ['no marker', '## Code review: pass'],
    ['a marker that is not in the first line', `Look:\n${MARKER}`],
    ['a marker with a space before it', ` ${MARKER}`],
    ['text after the marker in the same line', `${MARKER} text`],
    ['another kind', MARKER.replace('kind=review', 'kind=status')],
    ['no role', MARKER.replace('role=code-reviewer ', '')],
    ['no commit', MARKER.replace(`sha=${SHA} `, '')],
  ])('finds no review in a comment with %s', (_name, body) => {
    expect(parseReviewMarker(body)).toBeUndefined();
  });
});

describe('parseReview', () => {
  it('reads the verdict and the items of a story review', () => {
    expect(parseReview(formatBody(DATA))).toEqual({
      sha: SHA,
      verdict: 'pass',
      isReadable: true,
      isWaitingForHuman: false,
      story: '4',
      itemList: DATA.itemList,
      deviatedItemIdList: ['A2'],
    });
  });

  it('takes the last line with data, because the reviewer can quote one before it', () => {
    const quoted = `${STORY_MARKER}\n<!-- afk-data:{"version":7} -->\n\n<!-- afk-data:${JSON.stringify(DATA)} -->\n`;

    expect(parseReview(quoted)).toMatchObject({ isReadable: true, deviatedItemIdList: ['A2'] });
  });

  it('needs no data outside a story', () => {
    expect(parseReview(`${MARKER}\n## Code review: pass`)).toEqual({
      sha: SHA,
      verdict: 'pass',
      isReadable: true,
      isWaitingForHuman: false,
      story: undefined,
      itemList: [],
      deviatedItemIdList: [],
    });
  });

  it('accepts a key it does not know', () => {
    const itemList = [{ ...ITEM, effort: 1 }];

    expect(parseReview(formatBody({ ...DATA, itemList, model: 'x' }))).toMatchObject({
      isReadable: true,
      isWaitingForHuman: false,
    });
  });

  it.each([
    ['another version', formatBody({ ...DATA, version: 2 })],
    ['broken JSON', formatBody(DATA).replace(/.{40}$/u, '')],
    ['a missing key', formatBody({ ...DATA, itemList: undefined })],
    ['a missing key of an item', formatBody({ ...DATA, itemList: [{ id: 'B1' }] })],
    ['an unknown status', formatBody({ ...DATA, itemList: [{ ...ITEM, status: 'almost' }] })],
    ['a story and no data', `${STORY_MARKER}\n## Code review: pass`],
    ['an unknown verdict', formatBody(DATA).replace('verdict=pass', 'verdict=maybe')],
    ['no verdict', formatBody(DATA).replace('verdict=pass ', '')],
    ['broken data outside a story', formatBody({ version: 2 }, MARKER)],
  ])('cannot read a review with %s', (_name, body) => {
    expect(parseReview(body)).toMatchObject({
      sha: SHA,
      isReadable: false,
      isWaitingForHuman: false,
      itemList: [],
      deviatedItemIdList: [],
    });
  });

  it('keeps the verdict of a review whose data cannot be read', () => {
    const body = formatBody({ version: 2 }).replace('verdict=pass', 'verdict=changes');

    expect(parseReview(body)).toMatchObject({ verdict: 'changes', isReadable: false });
  });
});
