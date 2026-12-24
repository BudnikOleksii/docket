import type { ReasonCode } from '@docket/config/src/queue/reason-code';
import { REASON_CODE } from '@docket/config/src/queue/reason-code';

import type { QueueDayDto } from './dtos/queue-day.dto';
import type { QueuePullRequestDto } from './dtos/queue-pull-request.dto';
import type { QueueRowDto } from './dtos/queue-row.dto';
import type { RepositoryMerges } from './queue-input.types';

import { getCalendarDate, shiftCalendarDate } from './calendar-day';
import { getReasonList } from './merge-reasons';

interface PrepareQueueDayListOptions {
  repositoryList: readonly RepositoryMerges[];
  now: Date;
  timeZone: string;
}

interface DatedRow {
  date: string;
  row: QueueRowDto;
}

export const DAY_COUNT = 7;

const REASON_ORDER: readonly (readonly ReasonCode[])[] = [
  [REASON_CODE.QuestionNotAnswered],
  [REASON_CODE.DiffersFromStory, REASON_CODE.ReviewNotReadable],
  [REASON_CODE.MergedPastReview],
  [REASON_CODE.UserCanNotice],
];

const getRowRank = ({ reasonList: [firstReason] }: QueueRowDto): number =>
  REASON_ORDER.findIndex((codeList) => codeList.some((code) => code === firstReason?.code));

const compareNumber = (left: QueuePullRequestDto, right: QueuePullRequestDto): number =>
  left.number - right.number;

const compareRow = (left: QueueRowDto, right: QueueRowDto): number =>
  getRowRank(left) - getRowRank(right) || compareNumber(left, right);

const prepareDatedRowList = (
  { repository, humanLoginList, pullRequestList }: RepositoryMerges,
  timeZone: string,
): DatedRow[] =>
  pullRequestList.map((pullRequest) => ({
    date: getCalendarDate({ time: new Date(pullRequest.mergedAt), timeZone }),
    row: {
      repository,
      number: pullRequest.number,
      title: pullRequest.title,
      url: pullRequest.url,
      mergedAt: pullRequest.mergedAt,
      reasonList: getReasonList({ pullRequest, humanLoginList }),
    },
  }));

const prepareQueueDay = (date: string, rowList: readonly QueueRowDto[]): QueueDayDto => ({
  date,
  mergedCount: rowList.length,
  rowList: rowList.filter(({ reasonList }) => reasonList.length > 0).toSorted(compareRow),
  quietList: rowList
    .filter(({ reasonList }) => reasonList.length === 0)
    .map(({ reasonList: _reasonList, ...pullRequest }) => pullRequest)
    .toSorted(compareNumber),
});

export const prepareQueueDayList = ({
  repositoryList,
  now,
  timeZone,
}: PrepareQueueDayListOptions): QueueDayDto[] => {
  const today = getCalendarDate({ time: now, timeZone });
  const datedRowList = repositoryList.flatMap((merges) => prepareDatedRowList(merges, timeZone));

  return Array.from({ length: DAY_COUNT }, (_value, index) =>
    shiftCalendarDate({ date: today, dayCount: -index }),
  )
    .map((date) =>
      prepareQueueDay(
        date,
        datedRowList.filter((datedRow) => datedRow.date === date).map(({ row }) => row),
      ),
    )
    .filter(({ mergedCount }) => mergedCount > 0);
};
