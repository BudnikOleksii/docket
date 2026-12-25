interface RepositoryState {
  name: string;
  readAt: string | null;
  failure: object | null;
}

interface CheckIsNothingWaitingOptions {
  waitingList: readonly unknown[];
  repositoryList: readonly RepositoryState[];
}

interface RepositoryNames {
  readNameList: string[];
  neverReadNameList: string[];
  /** Has older data and cannot be read now. */
  failedNameList: string[];
}

const EMPTY_LENGTH = 0;

const getNameList = (repositoryList: readonly RepositoryState[]): string[] =>
  repositoryList.map(({ name }) => name);

export const getRepositoryNames = (
  repositoryList: readonly RepositoryState[],
): RepositoryNames => ({
  readNameList: getNameList(repositoryList.filter(({ readAt }) => readAt !== null)),
  neverReadNameList: getNameList(repositoryList.filter(({ readAt }) => readAt === null)),
  failedNameList: getNameList(
    repositoryList.filter(({ readAt, failure }) => readAt !== null && failure !== null),
  ),
});

export const checkIsNothingWaiting = ({
  waitingList,
  repositoryList,
}: CheckIsNothingWaitingOptions): boolean =>
  waitingList.length === EMPTY_LENGTH &&
  repositoryList.every(({ readAt, failure }) => readAt !== null && failure === null);
