import { describe, expect, it } from 'vitest';

import { checkIsJustRead, getLaterTime, getOldestReadAt } from './data-age';

const NOW = new Date('2026-12-24T13:02:00Z');

describe('getOldestReadAt', () => {
  it('takes the oldest time', () => {
    const repositoryList = [
      { readAt: '2026-12-24T13:00:00Z' },
      { readAt: '2026-12-24T12:57:00Z' },
      { readAt: '2026-12-24T12:59:00Z' },
    ];

    expect(getOldestReadAt(repositoryList)).toEqual(new Date('2026-12-24T12:57:00Z'));
  });

  it('leaves out a repository that was never read', () => {
    expect(getOldestReadAt([{ readAt: null }, { readAt: '2026-12-24T12:57:00Z' }])).toEqual(
      new Date('2026-12-24T12:57:00Z'),
    );
  });

  it.each([{ repositoryList: [] }, { repositoryList: [{ readAt: null }] }])(
    'has no time for $repositoryList',
    ({ repositoryList }) => {
      expect(getOldestReadAt(repositoryList)).toBeUndefined();
    },
  );
});

describe('getLaterTime', () => {
  it('trusts an answer that is newer than the clock', () => {
    const answeredAt = new Date('2026-12-24T13:02:30Z');

    expect(getLaterTime(NOW, answeredAt.getTime())).toEqual(answeredAt);
  });

  it('keeps the clock when the answer is older', () => {
    expect(getLaterTime(NOW, new Date('2026-12-24T13:01:30Z').getTime())).toEqual(NOW);
  });
});

describe('checkIsJustRead', () => {
  it.each([
    ['2026-12-24T13:01:01Z', true],
    ['2026-12-24T13:02:30Z', true],
    ['2026-12-24T13:01:00Z', false],
  ])('answers for data read at %s: %s', (readAt, expected) => {
    expect(checkIsJustRead({ readAt: new Date(readAt), now: NOW })).toBe(expected);
  });
});
