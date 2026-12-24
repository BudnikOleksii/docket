import { describe, expect, it } from 'vitest';

import { checkIsTimeZone, getCalendarDate, shiftCalendarDate } from './calendar-day';

describe('getCalendarDate', () => {
  it.each([
    ['2026-12-23T02:37:45Z', 'Europe/Kyiv', '2026-12-23'],
    ['2026-12-23T02:37:45Z', 'America/New_York', '2026-12-22'],
    ['2026-12-23T22:00:00Z', 'Europe/Kyiv', '2026-12-24'],
    ['2026-12-23T21:59:59Z', 'Europe/Kyiv', '2026-12-23'],
    ['2026-10-24T20:59:59Z', 'Europe/Kyiv', '2026-10-24'],
    ['2026-10-24T21:00:00Z', 'Europe/Kyiv', '2026-10-25'],
    ['2026-10-25T21:59:59Z', 'Europe/Kyiv', '2026-10-25'],
    ['2026-10-25T22:00:00Z', 'Europe/Kyiv', '2026-10-26'],
  ])('puts %s in %s on %s', (time, timeZone, expected) => {
    expect(getCalendarDate({ time: new Date(time), timeZone })).toBe(expected);
  });
});

describe('shiftCalendarDate', () => {
  it.each([
    { date: '2026-12-24', dayCount: -6, expected: '2026-12-18' },
    { date: '2027-01-03', dayCount: -6, expected: '2026-12-28' },
    { date: '2026-10-28', dayCount: -6, expected: '2026-10-22' },
  ])('moves $date by $dayCount days to $expected', ({ date, dayCount, expected }) => {
    expect(shiftCalendarDate({ date, dayCount })).toBe(expected);
  });
});

describe('checkIsTimeZone', () => {
  it.each(['Europe/Kyiv', 'UTC'])('accepts %s', (value) => {
    expect(checkIsTimeZone(value)).toBe(true);
  });

  it.each(['Mars/Base', '', undefined, ['Europe/Kyiv']])('rejects %j', (value) => {
    expect(checkIsTimeZone(value)).toBe(false);
  });
});
