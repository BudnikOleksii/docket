import type {
  CheckedRepositoryDto,
  QueueResponseDto,
} from '@docket/core/src/api-contract/types.gen';

interface RepositoryNames {
  readNameList: string[];
  neverReadNameList: string[];
  /** Has older data and cannot be read now. */
  failedNameList: string[];
}

const EMPTY_LENGTH = 0;

const getNameList = (repositoryList: readonly CheckedRepositoryDto[]): string[] =>
  repositoryList.map(({ name }) => name);

export const getRepositoryNames = (
  repositoryList: readonly CheckedRepositoryDto[],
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
}: Pick<QueueResponseDto, 'repositoryList' | 'waitingList'>): boolean =>
  waitingList.length === EMPTY_LENGTH &&
  repositoryList.every(({ readAt, failure }) => readAt !== null && failure === null);
