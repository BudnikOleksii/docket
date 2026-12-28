interface Day {
  date: string;
  rowList: readonly { url: string }[];
  quietList: readonly { url: string }[];
}

export type NextPlace = { url: string } | { quietLineDate: string };

interface GetNextPlaceOptions {
  /** The row or the entry of the quiet line that had the focus. */
  url: string;
  /** Of the queue in which it had the focus. */
  previousDayList: readonly Day[];
  dayList: readonly Day[];
}

const EMPTY_LENGTH = 0;
const NOT_FOUND = -1;
const LAST = -1;
const NEXT = 1;

const checkHasUrl = (list: readonly { url: string }[], url: string): boolean =>
  list.some((pullRequest) => pullRequest.url === url);

const getFollowingRow = (
  previousDay: Day,
  day: Day,
  rowIndex: number,
): { url: string } | undefined =>
  previousDay.rowList.slice(rowIndex + NEXT).find(({ url }) => checkHasUrl(day.rowList, url));

const getQuietLine = ({ date, quietList }: Day): NextPlace | undefined =>
  quietList.length > EMPTY_LENGTH ? { quietLineDate: date } : undefined;

/** Where the focus goes when what had it is gone. Undefined when nothing of the day is left. */
export const getNextPlace = ({
  url,
  previousDayList,
  dayList,
}: GetNextPlaceOptions): NextPlace | undefined => {
  const previousDay = previousDayList.find(
    ({ rowList, quietList }) => checkHasUrl(rowList, url) || checkHasUrl(quietList, url),
  );
  const day = dayList.find(({ date }) => date === previousDay?.date);

  if (previousDay === undefined || day === undefined) {
    return undefined;
  }

  const rowIndex = previousDay.rowList.findIndex((row) => row.url === url);
  const wasRow = rowIndex !== NOT_FOUND;

  // It is still at its place, or it is a row again.
  if (checkHasUrl(day.rowList, url) || (!wasRow && checkHasUrl(day.quietList, url))) {
    return { url };
  }

  const followingRow = wasRow ? getFollowingRow(previousDay, day, rowIndex) : undefined;

  return followingRow ?? getQuietLine(day) ?? day.rowList.at(LAST);
};
