import type { RepositoryFailureCode } from '@docket/config/src/repository/repository-failure-code';
import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';
import type { RepositoryName } from '@docket/config/src/repository/repository-name';
import type { RepositoryRefusalCode } from '@docket/config/src/repository/repository-refusal-code';
import { REPOSITORY_REFUSAL_CODE } from '@docket/config/src/repository/repository-refusal-code';
import type { ApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';
import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

import { checkIsListed } from './repository-id';

/** Why the text in the field is not a repository in the list. */
export const ADDING_REASON = {
  ...REPOSITORY_FAILURE_CODE,
  /** Neither `owner/name` nor an address. Nothing was sent. */
  NotARepository: 'NOT_A_REPOSITORY',
  RecordedData: REPOSITORY_REFUSAL_CODE.RecordedData,
  AlreadyListed: REPOSITORY_REFUSAL_CODE.AlreadyListed,
  /** Nobody knows whether it was added. */
  NotKnown: 'NOT_KNOWN',
} as const;

export type AddingReason = ObjectValuesUnion<typeof ADDING_REASON>;

export interface Refusal {
  code: RepositoryRefusalCode;
  /** The entry that is there, maybe with another name. */
  repository: RepositoryName | null;
  gitHubFailureCode: RepositoryFailureCode | null;
}

/** The last one of this tab. */
export interface Adding extends RepositoryName {
  /** As it was typed. */
  text: string;
  isRunning: boolean;
  isAdded: boolean;
  /** Undefined also when the answer of the API could not be read. */
  refusal: Refusal | undefined;
  /** Why there is neither a success nor a refusal. */
  apiProblem: ApiProblem;
}

/** What was typed since the last attempt. */
export interface TypedText {
  text: string;
  /** The button was pressed with it, and it is not a repository. */
  isRejected: boolean;
}

export interface FormStateOptions {
  typed: TypedText | undefined;
  adding: Adding | undefined;
  repositoryList: readonly RepositoryName[];
}

export interface FormState {
  text: string;
  /** The repository that Docket reads now. */
  running: RepositoryName | undefined;
  problem:
    | {
        reason: AddingReason;
        repository: RepositoryName;
        /** Why nobody knows whether it was added. */
        apiProblem?: ApiProblem;
      }
    | undefined;
}

const NO_TEXT = '';
const NO_REPOSITORY: RepositoryName = { owner: '', name: '' };

const getProblem = ({
  owner,
  name,
  refusal,
  apiProblem,
}: Adding): NonNullable<FormState['problem']> => {
  const repository = { owner, name };

  if (refusal === undefined) {
    return { reason: ADDING_REASON.NotKnown, repository, apiProblem };
  }

  if (refusal.code === REPOSITORY_REFUSAL_CODE.GitHubFailed) {
    return {
      reason: refusal.gitHubFailureCode ?? ADDING_REASON.AnswerNotReadable,
      repository,
    };
  }

  return { reason: refusal.code, repository: refusal.repository ?? repository };
};

/** Of an adding that is not known: the list says that it took place. */
const checkIsAddedAfterAll = (adding: Adding, repositoryList: readonly RepositoryName[]): boolean =>
  adding.refusal === undefined && checkIsListed(adding, repositoryList);

export const getFormState = ({ typed, adding, repositoryList }: FormStateOptions): FormState => {
  if (adding?.isRunning === true) {
    return { text: adding.text, running: adding, problem: undefined };
  }

  const failed =
    adding === undefined || adding.isAdded || checkIsAddedAfterAll(adding, repositoryList)
      ? undefined
      : adding;
  const text = typed?.text ?? failed?.text ?? NO_TEXT;

  if (typed?.isRejected === true) {
    return {
      text,
      running: undefined,
      problem: { reason: ADDING_REASON.NotARepository, repository: NO_REPOSITORY },
    };
  }

  return {
    text,
    running: undefined,
    problem: failed?.text === text ? getProblem(failed) : undefined,
  };
};
