import { describe, expect, it } from 'vitest';

import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';

import { markItem } from './mark-item';

const prepareItem = (tickList: boolean[], isSeen = false) => ({
  isSeen,
  questionList: tickList.map((isTicked, index) => ({ key: `q${index}`, isTicked })),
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
  ])('has the state after $name', ({ item, mark, expected }) => {
    expect(markItem(item, mark)).toEqual(expected);
  });
});
