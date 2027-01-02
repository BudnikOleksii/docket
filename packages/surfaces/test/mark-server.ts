import { vi } from 'vitest';

import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';
import type {
  IssueRefusalDto,
  MergedItemResponseDto,
  QueueResponseDto,
  QueueRowDto,
  QuietPullRequestDto,
} from '@docket/core/src/api-contract/types.gen';
import type {
  BackendApi,
  CreateIssueOptions,
  IssueAnswer,
  SeenMarkAnswer,
  SeenMarkOptions,
} from '@docket/core/src/ports/backend-api';

import { prepareMergedItem, prepareNotKnown } from './prepare-item';
import {
  prepareAnswer,
  prepareDay,
  preparePullRequest,
  prepareRepository,
  prepareRow,
} from './prepare-queue';

export interface FakePullRequest {
  number: number;
  date?: string;
  /** The text of a question is its key too. */
  questionList?: string[];
  /** Without questions. A pull request without a reason is quiet. */
  hasReason?: boolean;
}

type ReasonList = QueueRowDto['reasonList'];
type SendMark = (apply: () => void) => Promise<SeenMarkAnswer>;
type SendIssue = (create: () => number) => Promise<IssueAnswer>;

const DATE = '2026-12-24';
const EMPTY_LENGTH = 0;
const FIRST_ISSUE_NUMBER = 232;

const getMarkId = (number: number | string, itemKey: string): string => `${number}/${itemKey}`;

/** The rules of the API for marks, with a state that a test can change as GitHub would. */
export class MarkServer {
  pullRequestList: FakePullRequest[];

  /** The method, the number and the key of each request. */
  readonly requestList: string[] = [];

  /** Replace it for an API that waits or fails. */
  sendMark: SendMark = async (apply) => {
    apply();

    return undefined;
  };

  /** Replace it for an API that waits or fails. */
  sendIssue: SendIssue = async (create) => create();

  /** What was sent to create an issue. */
  readonly issueRequestList: CreateIssueOptions[] = [];

  readonly fetchQueue = vi.fn<BackendApi['fetchQueue']>(async () => this.getQueue());

  readonly fetchItem = vi.fn<BackendApi['fetchItem']>(async ({ number }) => this.getItem(number));

  private readonly markSet = new Set<string>();

  private readonly issueByMark = new Map<string, number>();

  constructor(pullRequestList: FakePullRequest[]) {
    this.pullRequestList = pullRequestList;
  }

  get backendApi() {
    return {
      fetchQueue: this.fetchQueue,
      fetchItem: this.fetchItem,
      markSeen: async (options: SeenMarkOptions) => this.answer('PUT', options),
      unmarkSeen: async (options: SeenMarkOptions) => this.answer('DELETE', options),
      createIssue: async (options: CreateIssueOptions) => {
        this.issueRequestList.push(options);

        return this.sendIssue(() => this.addIssue(Number(options.number), options.itemKey));
      },
    };
  }

  mark(number: number, ...keyList: string[]): void {
    keyList.forEach((itemKey) => {
      this.markSet.add(getMarkId(number, itemKey));
    });
  }

  /** As another tab does it too: the mark and the number, which stays when the mark is taken back. */
  addIssue(
    number: number,
    itemKey: string,
    issueNumber = FIRST_ISSUE_NUMBER + this.issueByMark.size,
  ): number {
    this.mark(number, itemKey);
    this.issueByMark.set(getMarkId(number, itemKey), issueNumber);

    return issueNumber;
  }

  private getIssueNumber(number: number, itemKey: string): number | null {
    return this.issueByMark.get(getMarkId(number, itemKey)) ?? null;
  }

  private async answer(
    method: 'DELETE' | 'PUT',
    { number, itemKey }: SeenMarkOptions,
  ): Promise<SeenMarkAnswer> {
    this.requestList.push(`${method} ${getMarkId(number, itemKey)}`);

    return this.sendMark(() => {
      if (method === 'PUT') {
        this.markSet.add(getMarkId(number, itemKey));
      } else {
        this.unmark(number, itemKey);
      }
    });
  }

  private unmark(number: string, itemKey: string): void {
    if (itemKey !== WHOLE_ROW_KEY) {
      this.markSet.delete(getMarkId(number, itemKey));

      return;
    }

    [...this.markSet]
      .filter((markId) => markId.startsWith(getMarkId(number, '')))
      .forEach((markId) => {
        this.markSet.delete(markId);
      });
  }

  private getTickedList({ number, questionList = [] }: FakePullRequest): string[] {
    return questionList.filter((text) => this.markSet.has(getMarkId(number, text)));
  }

  private getReasonList(pullRequest: FakePullRequest): ReasonList {
    const { questionList = [], hasReason = true } = pullRequest;
    const [firstQuestion] = questionList;

    if (firstQuestion === undefined) {
      return hasReason ? [{ code: 'MERGED_PAST_REVIEW' }] : [];
    }

    return [
      {
        code: 'QUESTION_NOT_ANSWERED',
        questionCount: questionList.length,
        tickedCount: this.getTickedList(pullRequest).length,
        firstQuestion,
      },
    ];
  }

  private checkIsSeen(pullRequest: FakePullRequest): boolean {
    const { number, questionList = [] } = pullRequest;

    return questionList.length === EMPTY_LENGTH
      ? this.getReasonList(pullRequest).length > EMPTY_LENGTH &&
          this.markSet.has(getMarkId(number, WHOLE_ROW_KEY))
      : this.getTickedList(pullRequest).length === questionList.length;
  }

  private getItem(number: string): MergedItemResponseDto | ReturnType<typeof prepareNotKnown> {
    const pullRequest = this.pullRequestList.find(
      (candidate) => getMarkId(candidate.number, '') === getMarkId(number, ''),
    );

    return pullRequest === undefined
      ? prepareNotKnown(prepareRepository())
      : prepareMergedItem({
          number: pullRequest.number,
          reasonList: this.getReasonList(pullRequest),
          isSeen: this.checkIsSeen(pullRequest),
          questionList: (pullRequest.questionList ?? []).map((text) => ({
            text,
            key: text,
            heading: null,
            isTicked: this.getTickedList(pullRequest).includes(text),
            issueNumber: this.getIssueNumber(pullRequest.number, text),
          })),
          issueNumber: this.getIssueNumber(pullRequest.number, WHOLE_ROW_KEY),
        });
  }

  private getRow(pullRequest: FakePullRequest): QueueRowDto {
    return {
      ...prepareRow({ number: pullRequest.number }),
      reasonList: this.getReasonList(pullRequest),
    };
  }

  private getEntry(pullRequest: FakePullRequest): QuietPullRequestDto {
    return {
      ...preparePullRequest({ number: pullRequest.number }),
      isSeen: this.checkIsSeen(pullRequest),
    };
  }

  private getQueue(): QueueResponseDto {
    const dateList = [...new Set(this.pullRequestList.map(({ date = DATE }) => date))];

    return prepareAnswer({ dayList: dateList.map((date) => this.getDay(date)) });
  }

  private getDay(dayDate: string): QueueResponseDto['dayList'][number] {
    const pullRequestList = this.pullRequestList.filter(({ date = DATE }) => date === dayDate);
    const checkIsRow = (pullRequest: FakePullRequest): boolean =>
      this.getReasonList(pullRequest).length > EMPTY_LENGTH && !this.checkIsSeen(pullRequest);

    return prepareDay({
      date: dayDate,
      rowList: pullRequestList.filter(checkIsRow).map((pullRequest) => this.getRow(pullRequest)),
      quietList: pullRequestList
        .filter((pullRequest) => !checkIsRow(pullRequest))

        .map((pullRequest) => this.getEntry(pullRequest)),
    });
  }
}

/** Lets a test answer each mark when it wants to. */
export const holdMarks = (server: MarkServer) => {
  const heldList: {
    confirm: () => void;
    refuse: (code: 'KEY_NOT_KNOWN') => void;
    fail: () => void;
  }[] = [];
  server.sendMark = async (apply) =>
    new Promise((resolve, reject) => {
      heldList.push({
        confirm: () => {
          apply();
          resolve(undefined);
        },
        refuse: (code) => {
          resolve({ code });
        },
        fail: () => {
          reject(new Error('no answer'));
        },
      });
    });

  return heldList;
};

/** Every mark is refused with this code. */
export const refuseMarks = (
  server: MarkServer,
  code: NonNullable<SeenMarkAnswer>['code'],
): void => {
  server.sendMark = async () => ({ code });
};

export const failMarks = (server: MarkServer, error = new Error('no answer')): void => {
  server.sendMark = async () => {
    throw error;
  };
};

/** Lets a test answer each request for an issue when it wants to. */
export const holdIssues = (server: MarkServer) => {
  const heldList: {
    confirm: () => void;
    refuse: (refusal: IssueRefusalDto) => void;
    fail: () => void;
  }[] = [];
  server.sendIssue = async (create) =>
    new Promise((resolve, reject) => {
      heldList.push({
        confirm: () => {
          resolve(create());
        },
        refuse: resolve,
        fail: () => {
          reject(new Error('no answer'));
        },
      });
    });

  return heldList;
};
