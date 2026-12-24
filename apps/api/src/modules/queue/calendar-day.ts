interface GetCalendarDateOptions {
  time: Date;
  timeZone: string;
}

interface ShiftCalendarDateOptions {
  date: string;
  dayCount: number;
}

const ISO_DATE_LENGTH = 'YYYY-MM-DD'.length;

export const getCalendarDate = ({ time, timeZone }: GetCalendarDateOptions): string => {
  const partList = new Intl.DateTimeFormat('en-US', {
    calendar: 'gregory',
    numberingSystem: 'latn',
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(time);

  return ['year', 'month', 'day']
    .map((type) => partList.find((part) => part.type === type)?.value)
    .join('-');
};

export const shiftCalendarDate = ({ date, dayCount }: ShiftCalendarDateOptions): string => {
  const shifted = new Date(date);
  shifted.setUTCDate(shifted.getUTCDate() + dayCount);

  return shifted.toISOString().slice(0, ISO_DATE_LENGTH);
};

export const checkIsTimeZone = (value: unknown): value is string => {
  if (typeof value !== 'string') {
    return false;
  }

  try {
    return new Intl.DateTimeFormat('en-US', { timeZone: value }) instanceof Intl.DateTimeFormat;
  } catch {
    return false;
  }
};
