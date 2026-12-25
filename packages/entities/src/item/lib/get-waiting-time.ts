import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

/** Each is a key of the messages. */
const WAITING_UNIT = {
  JustNow: 'justNow',
  Minutes: 'minutes',
  Hours: 'hours',
  HoursAndMinutes: 'hoursAndMinutes',
  Days: 'days',
  DaysAndHours: 'daysAndHours',
} as const;

type WaitingUnit = ObjectValuesUnion<typeof WAITING_UNIT>;

export interface GetWaitingTimeOptions {
  since: Date;
  now: Date;
}

interface Duration {
  days: number;
  hours: number;
  minutes: number;
}

interface WaitingTime extends Duration {
  unit: WaitingUnit;
}

const NOTHING = 0;
const MINUTE_MS = 60_000;
const HOUR_MINUTES = 60;
const DAY_HOURS = 24;

const getUnit = ({ days, hours, minutes }: Duration): WaitingUnit => {
  if (days > NOTHING) {
    return hours > NOTHING ? WAITING_UNIT.DaysAndHours : WAITING_UNIT.Days;
  }

  if (hours > NOTHING) {
    return minutes > NOTHING ? WAITING_UNIT.HoursAndMinutes : WAITING_UNIT.Hours;
  }

  return minutes > NOTHING ? WAITING_UNIT.Minutes : WAITING_UNIT.JustNow;
};

export const getWaitingTime = ({ since, now }: GetWaitingTimeOptions): WaitingTime => {
  const totalMinutes = Math.max(Math.floor((now.getTime() - since.getTime()) / MINUTE_MS), NOTHING);
  const totalHours = Math.floor(totalMinutes / HOUR_MINUTES);
  const duration = {
    days: Math.floor(totalHours / DAY_HOURS),
    hours: totalHours % DAY_HOURS,
    minutes: totalMinutes % HOUR_MINUTES,
  };

  return { unit: getUnit(duration), ...duration };
};
