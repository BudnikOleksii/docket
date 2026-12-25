import { describe, expect, it } from 'vitest';

import { getWaitingTime } from './get-waiting-time';

const NOW = new Date('2026-12-24T13:02:00Z');

describe('getWaitingTime', () => {
  it.each([
    ['2026-12-24T13:05:00Z', { unit: 'justNow', days: 0, hours: 0, minutes: 0 }],
    ['2026-12-24T13:01:01Z', { unit: 'justNow', days: 0, hours: 0, minutes: 0 }],
    ['2026-12-24T13:01:00Z', { unit: 'minutes', days: 0, hours: 0, minutes: 1 }],
    ['2026-12-24T12:02:01Z', { unit: 'minutes', days: 0, hours: 0, minutes: 59 }],
    ['2026-12-24T10:22:00Z', { unit: 'hoursAndMinutes', days: 0, hours: 2, minutes: 40 }],
    ['2026-12-24T10:02:00Z', { unit: 'hours', days: 0, hours: 3, minutes: 0 }],
    ['2026-12-23T12:20:00Z', { unit: 'days', days: 1, hours: 0, minutes: 42 }],
    ['2026-12-22T08:02:00Z', { unit: 'daysAndHours', days: 2, hours: 5, minutes: 0 }],
  ])('of %s is %j', (since, expected) => {
    expect(getWaitingTime({ since: new Date(since), now: NOW })).toEqual(expected);
  });
});
