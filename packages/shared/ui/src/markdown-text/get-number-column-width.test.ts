import { describe, expect, it } from 'vitest';

import { getNumberColumnWidth } from './get-number-column-width';

describe('getNumberColumnWidth', () => {
  it.each([
    { start: 1, itemCount: 9, width: 'calc(1ch + var(--space-12))' },
    { start: 1, itemCount: 10, width: 'calc(2ch + var(--space-12))' },
    { start: 230, itemCount: 1, width: 'calc(3ch + var(--space-12))' },
  ])('fits the last number of $itemCount from $start', ({ start, itemCount, width }) => {
    expect(getNumberColumnWidth(start, itemCount)).toBe(width);
  });
});
