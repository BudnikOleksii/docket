import type { Mutation, QueryClient } from '@tanstack/react-query';

import type { RepositoryName } from '@docket/config/src/repository/repository-name';

import { checkIsListed, getRepositoryId } from '../lib/repository-id';
import { askForList, getStoredList, resetAnswers } from './stored-answers';

const NOTHING = 0;
const ADDING_KEY = ['repository-adding'];
const REMOVAL_KEY = ['repository-removal'];

/** Older addings than the last one. The field never shows them again, and the list can settle them. */
const replacedAddingSet = new WeakSet<Mutation>();

export const ADDING_MUTATION_KEY = ADDING_KEY;

export const prepareRemovalKey = (repository: RepositoryName): string[] => [
  ...REMOVAL_KEY,
  getRepositoryId(repository),
];

/** The last adding of this tab, also one of a page that is gone. */
export const LAST_ADDING_FILTERS = {
  mutationKey: ADDING_KEY,
  predicate: (mutation: Mutation): boolean => !replacedAddingSet.has(mutation),
};

export const replaceAddings = (queryClient: QueryClient): void => {
  queryClient
    .getMutationCache()
    .findAll({ mutationKey: ADDING_KEY })
    .forEach((mutation) => {
      replacedAddingSet.add(mutation);
    });
};

const checkIsRepository = (variables: unknown): variables is RepositoryName =>
  typeof variables === 'object' &&
  variables !== null &&
  'owner' in variables &&
  'name' in variables;

const checkIsNotKnown = ({ state: { status } }: Mutation): boolean => status === 'error';

const checkIsFailed = (mutation: Mutation): boolean =>
  checkIsNotKnown(mutation) ||
  // A success has no data, and a refusal is data.
  (mutation.state.status === 'success' && mutation.state.data !== undefined);

/**
 * Forgets every attempt that failed and took place after all, as the stored list shows, and what
 * was read before it. Each is settled once, because it is gone after that.
 */
export const settleAttempts = (queryClient: QueryClient): void => {
  const storedList = getStoredList(queryClient);

  if (storedList === undefined) {
    return;
  }

  const cache = queryClient.getMutationCache();
  const checkIsStored = ({ state: { variables } }: Mutation): boolean =>
    checkIsRepository(variables) && checkIsListed(variables, storedList);
  const settledList = [
    ...cache
      .findAll({ mutationKey: ADDING_KEY })
      .filter((mutation) => checkIsNotKnown(mutation) && checkIsStored(mutation)),
    ...cache
      .findAll({ mutationKey: REMOVAL_KEY })
      .filter((mutation) => checkIsFailed(mutation) && !checkIsStored(mutation)),
  ];

  settledList.forEach((mutation) => {
    cache.remove(mutation);
  });
  const repositoryList = settledList
    .map(({ state }) => state.variables)
    .filter((variables) => checkIsRepository(variables));

  if (repositoryList.length > NOTHING) {
    resetAnswers(queryClient, repositoryList);
  }
};

/** After a failure, also when the page is gone. */
export const askAgainAfterFailure = async (queryClient: QueryClient): Promise<void> => {
  await askForList(queryClient);
  settleAttempts(queryClient);
};
