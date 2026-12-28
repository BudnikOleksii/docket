import { describe, expect, it } from 'vitest';

import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';

import { markItem } from './mark-item';

const FIRST = 0;

const prepareItem = (tickList: boolean[], isSeen = false) => ({
  isSeen,
  issueNumber: null,
  questionList: tickList.map((isTicked, index) => ({
    key: `q${index}`,
    isTicked,
    issueNumber: null,
  })),
});

const ISSUE_NUMBER = 232;

/** The first question has an issue, and the item has another one as a whole. */
const prepareItemWithIssues = (tickList: boolean[], isSeen = false) => ({
  isSeen,
  issueNumber: 12,
  questionList: tickList.map((isTicked, index) => ({
    key: `q${index}`,
    isTicked,
    issueNumber: index === FIRST ? ISSUE_NUMBER : null,
  })),
});

describe('markItem', () => {
  it.each([
    {
      name: 'a tick',
      item: prepareItem([false, false]),
      mark: { itemKey: 'q1', isSeen: true },
      expected: prepareItem([false, true]),
    },
    {
      name: 'the last tick',
      item: prepareItem([true, false]),
      mark: { itemKey: 'q1', isSeen: true },
      expected: prepareItem([true, true], true),
    },
    {
      name: 'a tick of a seen item that is taken back',
      item: prepareItem([true, true], true),
      mark: { itemKey: 'q0', isSeen: false },
      expected: prepareItem([false, true]),
    },
    {
      name: 'a question that is gone',
      item: prepareItem([true]),
      mark: { itemKey: 'q9', isSeen: true },
      expected: prepareItem([true]),
    },
    {
      name: '"Seen"',
      item: prepareItem([]),
      mark: { itemKey: WHOLE_ROW_KEY, isSeen: true },
      expected: prepareItem([], true),
    },
    {
      name: '"Bring back", which takes back every tick',
      item: prepareItem([true, true], true),
      mark: { itemKey: WHOLE_ROW_KEY, isSeen: false },
      expected: prepareItem([false, false]),
    },
    {
      name: 'an issue from a question',
      item: { ...prepareItem([false, false]), issueNumber: 12 },
      mark: { itemKey: 'q0', isSeen: true, issueNumber: ISSUE_NUMBER },
      expected: prepareItemWithIssues([true, false]),
    },
    {
      name: 'an issue from the whole row',
      item: prepareItem([]),
      mark: { itemKey: WHOLE_ROW_KEY, isSeen: true, issueNumber: ISSUE_NUMBER },
      expected: { ...prepareItem([], true), issueNumber: ISSUE_NUMBER },
    },
    {
      name: 'a tick next to issues',
      item: prepareItemWithIssues([true, false]),
      mark: { itemKey: 'q1', isSeen: true },
      expected: prepareItemWithIssues([true, true], true),
    },
    {
      name: 'a tick with an issue that is taken back',
      item: prepareItemWithIssues([true, false]),
      mark: { itemKey: 'q0', isSeen: false },
      expected: prepareItemWithIssues([false, false]),
    },
    {
      name: '"Bring back" of a row with issues',
      item: prepareItemWithIssues([true, true], true),
      mark: { itemKey: WHOLE_ROW_KEY, isSeen: false },
      expected: prepareItemWithIssues([false, false]),
    },
  ])('has the state after $name', ({ item, mark, expected }) => {
    expect(markItem(item, mark)).toEqual(expected);
  });
});
