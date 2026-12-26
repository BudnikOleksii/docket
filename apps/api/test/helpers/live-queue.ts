import { afterEach, beforeEach, vi } from 'vitest';

import type { QueueResponseDto } from '../../src/modules/queue/dtos/queue-response.dto';
import type { CheckedRepositoryDto } from '../../src/shared/dtos/checked-repository.dto';
import type { LiveApp } from './live-app';
import type { LocalGitHub, LocalIssue, LocalPull } from './local-github';

import { useLiveApp } from './live-app';
import { useLocalGitHub } from './local-github';

interface ReviewOptions {
  verdict: 'changes' | 'pass';
  createdAt?: string;
  sha?: string;
}

interface StartOptions {
  repositoryNameList?: string[];
  maxWaitMs?: number;
  requestTimeoutMs?: number;
}

interface QueueSummary {
  numbers: string;
  waiting: string;
  reasonsByNumber: Record<string, string>;
  repositoryByName: Record<string, Pick<CheckedRepositoryDto, 'failure' | 'readAt'>>;
}

interface LiveQueue {
  github: LocalGitHub;
  start: (options?: StartOptions) => Promise<LiveApp>;
  setPullList: (...pullList: LocalPull[]) => void;
  getDatabaseUrl: () => string;
  queryRows: (query: string) => Promise<unknown[]>;
}

export const HEAD = '98b3f4cbbbeb24f8336597e57186ec8e37f265f7';
const COMMENTED_AT = '2026-12-24T10:00:00Z';
const START_TIME = '13:00:00';

export const setTime = (time: string): void => {
  vi.setSystemTime(`2026-12-24T${time}Z`);
};

export const formatTime = (time: string): string => `2026-12-24T${time}.000Z`;

export const prepareReview = ({
  verdict,
  createdAt = COMMENTED_AT,
  sha = HEAD,
}: ReviewOptions) => ({
  body: `<!-- afk:role=code-reviewer agent=code-reviewer-1 kind=review sha=${sha} verdict=${verdict} mustfix=0 -->`,
  createdAt,
});

export const prepareTextList = (length: number) =>
  Array.from({ length }, () => ({ body: 'text', createdAt: COMMENTED_AT }));

/** Merged two hours before the start with a passed review, so it is a quiet one. */
export const preparePull = (pull: Partial<LocalPull> & Pick<LocalPull, 'number'>): LocalPull => ({
  updatedAt: '2026-12-24T11:00:00Z',
  mergedAt: '2026-12-24T11:00:00Z',
  headSha: HEAD,
  commentList: [prepareReview({ verdict: 'pass' })],
  ...pull,
});

/** Needs approval: its head passed the review at 10:00 and it touches a risky path. */
export const prepareRiskyPull = (pull: Partial<LocalPull> = {}): LocalPull =>
  preparePull({
    number: 5,
    isOpen: true,
    mergedAt: null,
    branch: 'DOCKET-9/x',
    fileNameList: ['scripts/afk/a.mjs'],
    ...pull,
  });

export const prepareStoppedIssue = (issue: Partial<LocalIssue> = {}): LocalIssue => ({
  number: 6,
  updatedAt: '2026-12-24T11:00:00Z',
  labelNameList: ['needs human'],
  labelEventList: [{ labelName: 'needs human', createdAt: '2026-12-24T11:00:00Z' }],
  ...issue,
});

const summarize = ({ repositoryList, waitingList, dayList }: QueueResponseDto): QueueSummary => {
  const entryList = dayList.flatMap(({ rowList, quietList }) => [
    ...rowList.map(({ number, reasonList }) => ({
      number,
      reasons: reasonList.map(({ code }) => code).join(' '),
    })),
    ...quietList.map(({ number }) => ({ number, reasons: '' })),
  ]);

  return {
    waiting: waitingList.map(({ number, reason }) => `${number} ${reason.code}`).join(', '),
    numbers: entryList
      .map(({ number }) => number)
      .toSorted((left, right) => left - right)
      .join(' '),
    reasonsByNumber: Object.fromEntries(entryList.map(({ number, reasons }) => [number, reasons])),
    repositoryByName: Object.fromEntries(
      repositoryList.map(({ name, readAt, failure }) => [name, { readAt, failure }]),
    ),
  };
};

export const fetchSummary = async (app: LiveApp): Promise<QueueSummary> =>
  summarize(await app.fetchQueue());

/** The live mode with an empty database and a local GitHub that has `owner/demo`; it is 13:00. */
export const useLiveQueue = (github: LocalGitHub = useLocalGitHub()): LiveQueue => {
  const context = useLiveApp();

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    setTime(START_TIME);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  return {
    github,
    getDatabaseUrl: context.getDatabaseUrl,
    queryRows: context.queryRows,
    start: async (options) => context.start({ gitHubUrl: github.baseUrl, ...options }),
    setPullList: (...pullList) => {
      github.repositoryByName.set('owner/demo', { pullList });
    },
  };
};
