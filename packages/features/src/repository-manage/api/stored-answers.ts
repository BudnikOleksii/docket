import type { QueryClient } from '@tanstack/react-query';

import type { RepositoryName } from '@docket/config/src/repository/repository-name';
import type {
  CheckedRepositoryDto,
  RepositoryListResponseDto,
} from '@docket/core/src/api-contract/types.gen';
import { prepareRepositoryItemFilters } from '@docket/entities/src/item/api/prepare-item-query';
import { QUEUE_KEY_START } from '@docket/entities/src/item/api/prepare-queue-query';
import { CONNECTION_KEY_START } from '@docket/entities/src/repository/api/prepare-connection-query';
import { REPOSITORY_LIST_KEY } from '@docket/entities/src/repository/api/prepare-repository-list-query';

import { getRepositoryId } from '../lib/repository-id';

type EntryList = RepositoryListResponseDto['repositoryList'];

const LIST_FILTERS = { queryKey: REPOSITORY_LIST_KEY, exact: true };

export const getStoredList = (queryClient: QueryClient): EntryList | undefined =>
  queryClient.getQueryData<RepositoryListResponseDto>(REPOSITORY_LIST_KEY)?.repositoryList;

/**
 * Forgets the queue and the items of these repositories. An invalid answer would still be shown
 * until the next one comes, and that can take seconds.
 */
export const resetAnswers = (
  queryClient: QueryClient,
  repositoryList: readonly RepositoryName[],
): void => {
  void queryClient.resetQueries({ queryKey: QUEUE_KEY_START });
  // Asked for again, but not forgotten: it still is the answer for the same names.
  void queryClient.invalidateQueries({ queryKey: CONNECTION_KEY_START });
  repositoryList.forEach(({ owner, name }) => {
    void queryClient.resetQueries(prepareRepositoryItemFilters({ owner, repo: name }));
  });
};

const changeStoredList = async (
  queryClient: QueryClient,
  change: (entryList: EntryList) => EntryList,
): Promise<void> => {
  // An answer to an older request would undo the change.
  await queryClient.cancelQueries(LIST_FILTERS);
  queryClient.setQueryData<RepositoryListResponseDto>(
    REPOSITORY_LIST_KEY,
    (answer) => answer && { ...answer, repositoryList: change(answer.repositoryList) },
  );
  void queryClient.invalidateQueries(LIST_FILTERS);
};

interface ApplyAddingOptions {
  /** The name that was sent. */
  repository: RepositoryName;
  entry: CheckedRepositoryDto;
}

export const applyAdding = async (
  queryClient: QueryClient,
  { repository, entry }: ApplyAddingOptions,
): Promise<void> => {
  await changeStoredList(queryClient, (entryList) => {
    const id = getRepositoryId(entry);

    // A refresh can have brought it before.
    return entryList.some((listed) => getRepositoryId(listed) === id)
      ? entryList.map((listed) => (getRepositoryId(listed) === id ? entry : listed))
      : [...entryList, entry];
  });
  resetAnswers(queryClient, [repository, entry]);
};

export const applyRemoval = async (
  queryClient: QueryClient,
  repository: RepositoryName,
): Promise<void> => {
  await changeStoredList(queryClient, (entryList) =>
    entryList.filter((listed) => getRepositoryId(listed) !== getRepositoryId(repository)),
  );
  resetAnswers(queryClient, [repository]);
};

const getAnswerCount = (queryClient: QueryClient): number | undefined => {
  const state = queryClient.getQueryState(REPOSITORY_LIST_KEY);

  return state && state.dataUpdateCount + state.errorUpdateCount;
};

/** Ends with the next answer for the list, also when nothing shows it. */
export const askForList = async (queryClient: QueryClient): Promise<void> => {
  const answerCount = getAnswerCount(queryClient);
  await queryClient.invalidateQueries({ ...LIST_FILTERS, refetchType: 'all' });

  // A page that goes away takes its running request with it.
  if (getAnswerCount(queryClient) === answerCount) {
    await queryClient.refetchQueries(LIST_FILTERS, { cancelRefetch: false });
  }
};
