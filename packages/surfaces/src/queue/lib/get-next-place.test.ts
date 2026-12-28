import { describe, expect, it } from 'vitest';

import { getNextPlace } from './get-next-place';

const DATE = '2026-12-24';
const OTHER_DAY = { date: '2026-12-23', rowList: [{ url: 'other' }], quietList: [] };

const prepareDayList = ([rowUrls, quietUrls]: readonly [string, string]) => [
  {
    date: DATE,
    rowList: [...rowUrls].map((url) => ({ url })),
    quietList: [...quietUrls].map((url) => ({ url })),
  },
  OTHER_DAY,
];

describe('getNextPlace', () => {
  it.each([
    { name: 'the next row', before: ['abc', ''], after: ['ac', 'b'], expected: { url: 'c' } },
    { name: 'the row after it', before: ['abc', ''], after: ['c', 'ab'], expected: { url: 'c' } },
    {
      name: 'the quiet line when no row follows',
      before: ['ab', ''],
      after: ['a', 'b'],
      expected: { quietLineDate: DATE },
    },
    {
      name: 'the last row when there is no quiet line either',
      before: ['ab', ''],
      after: ['a', ''],
      expected: { url: 'a' },
    },
    { name: 'its own title', before: ['ab', ''], after: ['ab', ''], expected: { url: 'b' } },
    {
      name: 'the row that an entry of the quiet line became',
      before: ['a', 'b'],
      after: ['ab', ''],
      expected: { url: 'b' },
    },
    {
      name: 'the title of an entry that lost its button',
      before: ['a', 'b'],
      after: ['a', 'b'],
      expected: { url: 'b' },
    },
    {
      name: 'the quiet line when an entry is gone',
      before: ['a', 'bc'],
      after: ['a', 'c'],
      expected: { quietLineDate: DATE },
    },
  ] as const)('is $name', ({ before, after, expected }) => {
    expect(
      getNextPlace({
        url: 'b',
        previousDayList: prepareDayList(before),
        dayList: prepareDayList(after),
      }),
    ).toEqual(expected);
  });

  it('is unknown when the day is gone', () => {
    expect(
      getNextPlace({ url: 'b', previousDayList: prepareDayList(['b', '']), dayList: [OTHER_DAY] }),
    ).toBeUndefined();
  });
});
