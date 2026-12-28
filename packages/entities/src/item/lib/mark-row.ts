import type { Address } from './check-is-at-address';

import { checkIsAtAddress } from './check-is-at-address';

interface PullRequest {
  repository: { owner: string; name: string };
  number: number;
}

interface Row extends PullRequest {
  reasonList: readonly { code: string; tickedCount?: number }[];
}

interface Day {
  rowList: readonly Row[];
  quietList: readonly (PullRequest & { isSeen: boolean })[];
}

interface RowState {
  isSeen: boolean;
  tickedCount: number;
}

interface MarkRowOptions {
  address: Address;
  state: RowState;
}

const tickRow = (row: Row, tickedCount: number): Row => ({
  ...row,
  reasonList: row.reasonList.map((reason) =>
    'tickedCount' in reason ? { ...reason, tickedCount } : reason,
  ),
});

const markDay = (day: Day, { address, state }: MarkRowOptions): Day => {
  const markedRow = day.rowList.find((row) => checkIsAtAddress(row, address));

  if (markedRow === undefined) {
    return day;
  }

  if (!state.isSeen) {
    return {
      ...day,
      rowList: day.rowList.map((row) =>
        row === markedRow ? tickRow(row, state.tickedCount) : row,
      ),
    };
  }

  const { reasonList: _reasonList, ...pullRequest } = markedRow;

  return {
    ...day,
    rowList: day.rowList.filter((row) => row !== markedRow),
    // By number, as the API sorts them.
    quietList: [
      ...day.quietList.filter(({ number }) => number <= pullRequest.number),
      { ...pullRequest, isSeen: true },
      ...day.quietList.filter(({ number }) => number > pullRequest.number),
    ],
  };
};

/**
 * The queue with the new state of one row. A row that comes back is not in it: only the API knows
 * its reasons and its place.
 */
export const markRow = <Queue extends { dayList: readonly Day[] }>(
  queue: Queue,
  options: MarkRowOptions,
): Queue => ({ ...queue, dayList: queue.dayList.map((day) => markDay(day, options)) });
