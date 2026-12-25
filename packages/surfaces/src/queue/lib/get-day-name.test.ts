import { describe, expect, it } from 'vitest';

import { DAY_NAME, getDayName } from './get-day-name';

const LOS_ANGELES = 'America/Los_Angeles';
const KYIV = 'Europe/Kyiv';

describe('getDayName', () => {
  it.each([
    { date: '2026-12-24', now: '2026-12-24T13:02:00Z', timeZone: KYIV, expected: DAY_NAME.Today },
    {
      date: '2026-12-23',
      now: '2026-12-24T13:02:00Z',
      timeZone: KYIV,
      expected: DAY_NAME.Yesterday,
    },
    { date: '2026-12-22', now: '2026-12-24T13:02:00Z', timeZone: KYIV, expected: undefined },
    { date: '2026-12-25', now: '2026-12-24T13:02:00Z', timeZone: KYIV, expected: undefined },
    { date: '2026-12-25', now: '2026-12-24T22:30:00Z', timeZone: KYIV, expected: DAY_NAME.Today },
    {
      date: '2026-12-24',
      now: '2026-12-25T07:30:00Z',
      timeZone: LOS_ANGELES,
      expected: DAY_NAME.Today,
    },
    {
      date: '2026-12-31',
      now: '2027-01-01T12:00:00Z',
      timeZone: 'UTC',
      expected: DAY_NAME.Yesterday,
    },
    {
      date: '2026-10-25',
      now: '2026-10-25T22:30:00Z',
      timeZone: KYIV,
      expected: DAY_NAME.Yesterday,
    },
  ])('says $expected about $date at $now in $timeZone', ({ date, now, timeZone, expected }) => {
    expect(getDayName({ date, now: new Date(now), timeZone })).toBe(expected);
  });
});
