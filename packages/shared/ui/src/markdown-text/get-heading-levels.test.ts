import { describe, expect, it } from 'vitest';

import { getHeadingLevels } from './get-heading-levels';

const START_LEVEL = 3;

describe('getHeadingLevels', () => {
  it.each([
    { depths: '3 5 3', startLevel: 3, levels: '3 4 3' },
    { depths: '3 5 3', startLevel: 2, levels: '2 3 2' },
    { depths: '1 3 2', startLevel: 3, levels: '3 4 4' },
    { depths: '3 1 2', startLevel: 3, levels: '3 3 4' },
    { depths: '1 2 3 4', startLevel: 4, levels: '4 5 6 6' },
  ] as const)(
    'gives the depths $depths from level $startLevel the levels $levels',
    ({ depths, startLevel, levels }) => {
      const levelList = getHeadingLevels(depths.split(' ').map(Number), startLevel);

      expect(levelList.join(' ')).toBe(levels);
    },
  );

  it('gives no level when there is no heading', () => {
    expect(getHeadingLevels([], START_LEVEL)).toEqual([]);
  });
});
