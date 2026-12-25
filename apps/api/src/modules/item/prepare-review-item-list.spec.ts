import { describe, expect, it } from 'vitest';

import type { ReviewItemStatus } from '@docket/config/src/item/review-item-status';
import { REVIEW_ITEM_STATUS } from '@docket/config/src/item/review-item-status';

import { prepareReviewItemList } from './prepare-review-item-list';

interface TestItem {
  id?: string;
  status?: ReviewItemStatus;
  evidenceList?: string[];
  testList?: string[];
  note?: string;
}

const prepareReviewedItem = (item: TestItem) => ({
  id: 'B1',
  text: 'It works',
  status: REVIEW_ITEM_STATUS.Done,
  evidenceList: [],
  testList: [],
  ...item,
});

const prepareItemList = (...itemList: TestItem[]) =>
  prepareReviewItemList({
    repository: { owner: 'owner', name: 'demo' },
    sha: 'abc',
    itemList: itemList.map((item) => prepareReviewedItem(item)),
  });

describe('prepareReviewItemList', () => {
  it('has the evidence and then the tests, in the order of the review', () => {
    const [item] = prepareItemList({
      evidenceList: ['DIFF', 'REPORT', 'see the PR body', 'src/a.ts', 'src/a.ts:9-4'],
      testList: ['CI'],
    });

    expect(item?.proofList).toEqual([
      { kind: 'DIFF', text: 'DIFF', place: null },
      { kind: 'REPORT', text: 'REPORT', place: null },
      { kind: 'OTHER', text: 'see the PR body', place: null },
      { kind: 'OTHER', text: 'src/a.ts', place: null },
      { kind: 'OTHER', text: 'src/a.ts:9-4', place: null },
      { kind: 'CI', text: 'CI', place: null },
    ]);
  });

  it('has the note, or null', () => {
    const itemList = prepareItemList({ note: 'why' }, {});

    expect(itemList.map(({ note }) => note)).toEqual(['why', null]);
  });

  it.each([
    { name: 'only REPORT', item: { evidenceList: ['REPORT'] }, isClaim: true },
    { name: 'REPORT twice', item: { evidenceList: ['REPORT', 'REPORT'] }, isClaim: true },
    { name: 'REPORT and a place', item: { evidenceList: ['REPORT', 'a.ts:1'] }, isClaim: false },
    {
      name: 'REPORT and a test',
      item: { evidenceList: ['REPORT'], testList: ['CI'] },
      isClaim: false,
    },
    { name: 'REPORT and another text', item: { evidenceList: ['REPORT', 'x'] }, isClaim: false },
    { name: 'only DIFF', item: { evidenceList: ['DIFF'] }, isClaim: false },
    { name: 'no proof', item: {}, isClaim: false },
  ])('says whether an item with $name is a claim: $isClaim', ({ item, isClaim }) => {
    expect(prepareItemList(item)).toMatchObject([{ isClaim, group: isClaim ? 'CLAIM' : 'REST' }]);
  });

  it.each([
    { status: 'deviated', group: 'DEVIATED' },
    { status: 'partial', group: 'OPEN' },
    { status: 'missing', group: 'OPEN' },
    { status: 'unclear', group: 'OPEN' },
    { status: 'done', group: 'CLAIM' },
    { status: 'not-a-requirement', group: 'CLAIM' },
  ] as const)('puts a claim that is $status into $group', ({ status, group }) => {
    expect(prepareItemList({ status, evidenceList: ['REPORT'] })).toMatchObject([
      { status, isClaim: true, group },
    ]);
  });

  it('sorts by group and keeps the order of the review inside of each', () => {
    const itemList = prepareItemList(
      { id: 'B1', status: 'unclear' },
      { id: 'B2', status: 'missing' },
      { id: 'B3', status: 'partial' },
      { id: 'A1', evidenceList: ['REPORT'] },
      { id: 'A2', status: 'deviated' },
      { id: 'C1', status: 'not-a-requirement' },
    );

    expect(itemList.map(({ id }) => id)).toEqual(['A2', 'B1', 'B2', 'B3', 'A1', 'C1']);
  });
});
