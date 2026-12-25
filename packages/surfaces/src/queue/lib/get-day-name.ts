import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

export const DAY_NAME = {
  Today: 'today',
  Yesterday: 'yesterday',
} as const;

export type DayName = ObjectValuesUnion<typeof DAY_NAME>;

interface GetDayNameOptions {
  date: string;
  now: Date;
  timeZone: string;
}

const DATE_PART_LIST = ['year', 'month', 'day'];
const NEXT_DAY = 1;

const getCalendarDate = (time: Date, timeZone: string): string => {
  const partList = new Intl.DateTimeFormat('en-US', {
    calendar: 'gregory',
    numberingSystem: 'latn',
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(time);

  return DATE_PART_LIST.map((type) => partList.find((part) => part.type === type)?.value).join('-');
};

const getNextDate = (date: string): string => {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + NEXT_DAY);

  return getCalendarDate(next, 'UTC');
};

export const getDayName = ({ date, now, timeZone }: GetDayNameOptions): DayName | undefined => {
  const today = getCalendarDate(now, timeZone);

  if (date === today) {
    return DAY_NAME.Today;
  }

  return getNextDate(date) === today ? DAY_NAME.Yesterday : undefined;
};
