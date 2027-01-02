import type { IssueRefusalCode } from '@docket/config/src/decision/issue-refusal-code';
import { ISSUE_REFUSAL_CODE } from '@docket/config/src/decision/issue-refusal-code';
import type { IssueState } from '@docket/config/src/decision/issue-state';
import { ISSUE_STATE } from '@docket/config/src/decision/issue-state';
import type { RepositoryFailureCode } from '@docket/config/src/repository/repository-failure-code';
import type { ApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';

export const ISSUE_MESSAGE = {
  /** There is one already, for example from another tab. */
  Exists: 'EXISTS',
  /** It is created, and Docket could not keep its number. */
  NotStored: 'NOT_STORED',
  NotCreated: 'NOT_CREATED',
  /** Nobody knows whether it exists. */
  NotKnown: 'NOT_KNOWN',
} as const;

export interface Refusal {
  code: IssueRefusalCode;
  issueState: IssueState;
  issueNumber: number | null;
  gitHubFailureCode: RepositoryFailureCode | null;
}

/** The last one for a question or a row. */
export interface Attempt {
  isRunning: boolean;
  isCreated: boolean;
  /** Undefined also when the answer of the API could not be read. */
  refusal: Refusal | undefined;
  /** Why there is neither a success nor a refusal. */
  problem: ApiProblem;
}

export type IssueMessage =
  | {
      kind: typeof ISSUE_MESSAGE.Exists | typeof ISSUE_MESSAGE.NotStored;
      issueNumber: number;
    }
  | {
      kind: typeof ISSUE_MESSAGE.NotCreated | typeof ISSUE_MESSAGE.NotKnown;
      /** Undefined when the API gave no answer that can be read. */
      refusal: Refusal | undefined;
      /** Why there is no refusal. */
      problem: ApiProblem;
    };

interface IssueMessageOptions {
  /** What the API says about this question or row. */
  storedNumber: number | null;
  attempt: Attempt | undefined;
}

const getFailureMessage = ({ refusal, problem }: Attempt): IssueMessage => {
  const issueNumber = refusal?.issueNumber ?? null;

  if (issueNumber !== null && refusal?.code === ISSUE_REFUSAL_CODE.IssueExists) {
    return { kind: ISSUE_MESSAGE.Exists, issueNumber };
  }

  if (issueNumber !== null && refusal?.code === ISSUE_REFUSAL_CODE.NotStored) {
    return { kind: ISSUE_MESSAGE.NotStored, issueNumber };
  }

  return {
    kind:
      refusal?.issueState === ISSUE_STATE.NotCreated
        ? ISSUE_MESSAGE.NotCreated
        : ISSUE_MESSAGE.NotKnown,
    refusal,
    problem,
  };
};

export const getIssueMessage = ({
  storedNumber,
  attempt,
}: IssueMessageOptions): IssueMessage | undefined => {
  // The stored answer has the number a moment before the attempt ends.
  if (attempt?.isRunning === true) {
    return undefined;
  }

  if (storedNumber !== null) {
    return { kind: ISSUE_MESSAGE.Exists, issueNumber: storedNumber };
  }

  return attempt === undefined || attempt.isCreated ? undefined : getFailureMessage(attempt);
};

/** Not when there is an issue: the next request would create a second one. */
export const checkCanCreate = (message: IssueMessage | undefined): boolean =>
  message?.kind !== ISSUE_MESSAGE.Exists && message?.kind !== ISSUE_MESSAGE.NotStored;
