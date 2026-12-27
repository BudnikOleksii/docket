import type {
  CheckedRepositoryDto,
  QueueDayDto,
  QueuePullRequestDto,
  QueueResponseDto,
  QueueRowDto,
  QuietPullRequestDto,
  WaitingItemDto,
} from '@docket/core/src/api-contract/types.gen';

const DEFAULT_NUMBER = 131;

interface PullRequestValues {
  number?: number;
  name?: string;
}

const prepareShared = ({
  number = DEFAULT_NUMBER,
  name = 'supertool',
}: PullRequestValues = {}): QueuePullRequestDto => ({
  repository: { owner: 'owner', name },
  number,
  title: `feat: change ${number}`,
  url: `https://github.com/owner/${name}/pull/${number}`,
  mergedAt: '2026-12-24T10:00:00Z',
});

/** A quiet one that never was a row. */
export const preparePullRequest = (values?: PullRequestValues): QuietPullRequestDto => ({
  ...prepareShared(values),
  isSeen: false,
});

export const prepareRow = (values?: PullRequestValues): QueueRowDto => ({
  ...prepareShared(values),
  reasonList: [{ code: 'MERGED_PAST_REVIEW' }],
});

export const prepareDay = ({
  date = '2026-12-24',
  rowList = [],
  quietList = [],
}: Partial<QueueDayDto>): QueueDayDto => ({
  date,
  mergedCount: rowList.length + quietList.length,
  rowList,
  quietList,
});

export const prepareWaitingItem = ({
  number = DEFAULT_NUMBER,
  name = 'supertool',
  waitingSince = '2026-12-24T12:53:00Z',
}: PullRequestValues & { waitingSince?: string } = {}): WaitingItemDto => ({
  repository: { owner: 'owner', name },
  number,
  title: `feat: waits ${number}`,
  url: `https://github.com/owner/${name}/issues/${number}`,
  waitingSince,
  reason: { code: 'QUESTION_TO_ANSWER' },
});

export const prepareRepository = ({
  name = 'supertool',
  readAt = '2026-12-24T13:00:00Z',
  failure = null,
}: Partial<Omit<CheckedRepositoryDto, 'owner'>> = {}): CheckedRepositoryDto => ({
  owner: 'owner',
  name,
  readAt,
  failure,
});

export const prepareAnswer = (overrides: Partial<QueueResponseDto> = {}): QueueResponseDto => ({
  repositoryList: [prepareRepository()],
  waitingList: [],
  dayList: [prepareDay({ rowList: [prepareRow()] })],
  ...overrides,
});
