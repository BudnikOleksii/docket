import { describe, expect, it } from 'vitest';

import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';

import type { MarkChange, MarkFailure } from './mark-changes';

import { ERROR_500 } from '../../../test/api-problems';
import {
  addChange,
  failChange,
  getShownFailure,
  getTickedQuestions,
  MARK_REFUSED,
} from './mark-changes';

const ITEM_ID = 'owner/supertool/196';
const NOT_KNOWN = ERROR_500.problem;

const prepareChange = (change: Partial<MarkChange> = {}): MarkChange => ({
  itemId: ITEM_ID,
  itemKey: 'Q1',
  isSeen: true,
  ...change,
});

const prepareItem = ({ isSeen = false, isTicked = false } = {}) => ({
  isSeen,
  questionList: [
    { key: 'Q1', isTicked },
    { key: 'Q2', isTicked: false },
  ],
});

describe('getTickedQuestions', () => {
  it('leaves the stored ticks without a pending mark', () => {
    const { questionList } = prepareItem({ isTicked: true });

    expect(getTickedQuestions(questionList, [])).toEqual(questionList);
  });

  it.each([
    { name: 'a tick', markList: [true], expected: true },
    { name: 'a tick that is taken back', markList: [true, false], expected: false },
    { name: 'three of one question', markList: [true, false, true], expected: true },
  ])('shows the last pending mark: $name', ({ markList, expected }) => {
    const pendingList = markList.map((isSeen) => ({ itemKey: 'Q1', isSeen }));

    expect(getTickedQuestions(prepareItem().questionList, pendingList)).toEqual([
      { key: 'Q1', isTicked: expected },
      { key: 'Q2', isTicked: false },
    ]);
  });

  it('does not take a mark of the row for one of a question', () => {
    const { questionList } = prepareItem();

    expect(getTickedQuestions(questionList, [{ itemKey: WHOLE_ROW_KEY, isSeen: true }])).toEqual(
      questionList,
    );
  });
});

describe('getShownFailure', () => {
  it('is nothing for a change that has not failed', () => {
    expect(getShownFailure([prepareChange()], prepareItem())).toBeUndefined();
  });

  it.each<{ failure: MarkFailure }>([{ failure: NOT_KNOWN }, { failure: MARK_REFUSED }])(
    'is $failure for a tick that is not saved',
    ({ failure }) => {
      expect(getShownFailure([prepareChange({ failure })], prepareItem())).toBe(failure);
    },
  );

  it.each<{ failure: MarkFailure }>([{ failure: NOT_KNOWN }, { failure: MARK_REFUSED }])(
    'is nothing after $failure when the tick is there',
    ({ failure }) => {
      const item = prepareItem({ isTicked: true });

      expect(getShownFailure([prepareChange({ failure })], item)).toBeUndefined();
    },
  );

  it('is there for a question that is gone and for an item that is gone', () => {
    const changeList = [prepareChange({ itemKey: 'Old', failure: MARK_REFUSED })];

    expect(getShownFailure(changeList, prepareItem())).toBe(MARK_REFUSED);
    expect(getShownFailure(changeList, undefined)).toBe(MARK_REFUSED);
  });

  it.each<{ failure: MarkFailure; isStored: boolean; expected: MarkFailure | undefined }>([
    { failure: NOT_KNOWN, isStored: false, expected: NOT_KNOWN },
    { failure: NOT_KNOWN, isStored: true, expected: undefined },
    { failure: MARK_REFUSED, isStored: false, expected: MARK_REFUSED },
    { failure: MARK_REFUSED, isStored: true, expected: MARK_REFUSED },
  ])('of a row after $failure, stored as wanted: $isStored', ({ failure, isStored, expected }) => {
    const changeList = [prepareChange({ itemKey: WHOLE_ROW_KEY, failure })];

    expect(getShownFailure(changeList, prepareItem({ isSeen: isStored }))).toBe(expected);
  });

  it('is the one of the newest change', () => {
    const changeList = [
      prepareChange({ failure: MARK_REFUSED }),
      prepareChange({ itemKey: 'Q2', failure: NOT_KNOWN }),
    ];

    expect(getShownFailure(changeList, prepareItem())).toBe(NOT_KNOWN);
  });
});

describe('addChange and failChange', () => {
  it('forget a failed tick that was taken back', () => {
    const tick = prepareChange();
    const wayBack = prepareChange({ isSeen: false });
    const changeList = addChange(addChange([], tick), wayBack);

    expect(failChange(changeList, tick, NOT_KNOWN)).toEqual([wayBack]);
  });

  it('keep the change of another question and of another item', () => {
    const otherList = [prepareChange({ itemKey: 'Q2' }), prepareChange({ itemId: 'other' })];

    expect(addChange(otherList, prepareChange())).toEqual([...otherList, prepareChange()]);
  });

  it('note why the newest change failed', () => {
    const change = prepareChange();

    expect(failChange([change], change, MARK_REFUSED)).toEqual([
      { ...change, failure: MARK_REFUSED },
    ]);
  });
});
