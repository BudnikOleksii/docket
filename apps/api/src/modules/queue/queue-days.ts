import type { ReasonCode } from '@docket/config/src/queue/reason-code';
import { REASON_CODE } from '@docket/config/src/queue/reason-code';

import type { QueueDayDto } from './dtos/queue-day.dto';
import type { QueuePullRequestDto } from './dtos/queue-pull-request.dto';
import type { QueueRowDto } from './dtos/queue-row.dto';
import type { QuietPullRequestDto } from './dtos/quiet-pull-request.dto';
import type { RepositoryMerges } from './queue-input.types';
import type { SeenKeyFinder } from './seen-keys';

import { DAY_COUNT } from '../../shared/merge-window';
import { getCalendarDate, shiftCalendarDate } from './calendar-day';
import { getMergeFindings } from './merge-reasons';

interface PrepareQueueDayListOptions {
  repositoryList: readonly RepositoryMerges[];
  now: Date;
  timeZone: string;
  findSeenKeys: SeenKeyFinder;
}

interface MergedRow {
  date: string;
  isSeen: boolean;
  row: QueueRowDto;
}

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

const prepareMergedRowList = (
  { repository, humanLoginList, pullRequestList }: RepositoryMerges,
  { timeZone, findSeenKeys }: Pick<PrepareQueueDayListOptions, 'findSeenKeys' | 'timeZone'>,
): MergedRow[] =>
  pullRequestList.map((pullRequest) => {
    const { reasonList, isSeen } = getMergeFindings({
      pullRequest,
      humanLoginList,
      seenKeySet: findSeenKeys(repository, pullRequest.number),
    });

    return {
      date: getCalendarDate({ time: new Date(pullRequest.mergedAt), timeZone }),
      isSeen,
      row: {
        repository,
        number: pullRequest.number,
        title: pullRequest.title,
        url: pullRequest.url,
        mergedAt: pullRequest.mergedAt,
        reasonList,
      },
    };
  });

const prepareQuietPullRequest = ({
  isSeen,
  row: { reasonList: _reasonList, ...pullRequest },
}: MergedRow): QuietPullRequestDto => ({ ...pullRequest, isSeen });

const checkIsQuiet = ({ isSeen, row }: MergedRow): boolean => isSeen || row.reasonList.length === 0;

const prepareQueueDay = (date: string, mergedRowList: readonly MergedRow[]): QueueDayDto => ({
  date,
  mergedCount: mergedRowList.length,
  rowList: mergedRowList
    .filter((mergedRow) => !checkIsQuiet(mergedRow))
    .map(({ row }) => row)
    .toSorted(compareRow),
  quietList: mergedRowList
    .filter((mergedRow) => checkIsQuiet(mergedRow))
    .map((mergedRow) => prepareQuietPullRequest(mergedRow))
    .toSorted(compareNumber),
});

export const prepareQueueDayList = ({
  repositoryList,
  now,
  timeZone,
  findSeenKeys,
}: PrepareQueueDayListOptions): QueueDayDto[] => {
  const today = getCalendarDate({ time: now, timeZone });
  const mergedRowList = repositoryList.flatMap((merges) =>
    prepareMergedRowList(merges, { timeZone, findSeenKeys }),
  );

  return Array.from({ length: DAY_COUNT }, (_value, index) =>
    shiftCalendarDate({ date: today, dayCount: -index }),
  )
    .map((date) =>
      prepareQueueDay(
        date,
        mergedRowList.filter((mergedRow) => mergedRow.date === date),
      ),
    )
    .filter(({ mergedCount }) => mergedCount > 0);
};
