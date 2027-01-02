import type { QueryClient } from '@tanstack/react-query';

import { MutationObserver, mutationOptions } from '@tanstack/react-query';

import type { BackendApi } from '@docket/core/src/ports/backend-api';
import { getApiProblem } from '@docket/core/src/primitives/api-problem/api-problem';
import type { ItemMark } from '@docket/entities/src/item/api/apply-mark';
import { applyMark, askAgainAfterMark } from '@docket/entities/src/item/api/apply-mark';
import type { ItemAddress } from '@docket/entities/src/item/api/prepare-item-query';

import type { MarkFailure } from '../lib/mark-changes';

import { MARK_REFUSED } from '../lib/mark-changes';

interface SendMarkOptions {
  backendApi: Pick<BackendApi, 'markSeen' | 'unmarkSeen'>;
  queryClient: QueryClient;
  mark: ItemMark;
}

type MarkTarget = Omit<ItemMark, 'isSeen'>;

const MARK_KEY = 'mark';
const SEPARATOR = '/';
const LAST = -1;

/** The marks that the API has not answered yet, also those of a page that is gone. */
export const PENDING_MARK_FILTERS = { mutationKey: [MARK_KEY], status: 'pending' } as const;

/** The API finds a repository in any case, so the id is the same for each. */
export const getItemId = ({ owner, repo, number }: ItemAddress): string =>
  [owner, repo, number].join(SEPARATOR).toLowerCase();

const prepareMarkKey = ({ itemKey, ...address }: MarkTarget): string[] => [
  MARK_KEY,
  getItemId(address),
  itemKey,
];

export const checkIsItemMark = (variables: unknown): variables is ItemMark =>
  typeof variables === 'object' &&
  variables !== null &&
  'itemKey' in variables &&
  'isSeen' in variables;

/** Asks the cache and not the screen, which knows of a click only after it was drawn. */
export const getPendingMark = (
  queryClient: QueryClient,
  target: MarkTarget,
): ItemMark | undefined =>
  queryClient
    .getMutationCache()
    .findAll({ ...PENDING_MARK_FILTERS, mutationKey: prepareMarkKey(target), exact: true })
    .map(({ state }) => state.variables)
    .filter((variables) => checkIsItemMark(variables))
    .at(LAST);

const prepareMarkMutation = ({ backendApi, queryClient, mark }: SendMarkOptions) => {
  const mutationKey = prepareMarkKey(mark);

  return mutationOptions({
    mutationKey,
    // The changes of one question run in their order, and different questions side by side.
    scope: { id: mutationKey.join(SEPARATOR) },
    networkMode: 'always',
    retry: false,
    mutationFn: async ({
      isSeen,
      ...target
    }: ItemMark): Promise<typeof MARK_REFUSED | undefined> => {
      const refusal = await (isSeen ? backendApi.markSeen(target) : backendApi.unmarkSeen(target));

      if (refusal !== undefined) {
        void askAgainAfterMark(queryClient, target);

        return MARK_REFUSED;
      }

      await applyMark(queryClient, { ...target, isSeen });

      return undefined;
    },
    onError: () => {
      void askAgainAfterMark(queryClient, mark);
    },
  });
};

/** What has to happen also after the page went away is here. It says why the mark is not saved. */
export const sendMark = async (options: SendMarkOptions): Promise<MarkFailure | undefined> => {
  const observer = new MutationObserver(options.queryClient, prepareMarkMutation(options));

  try {
    return await observer.mutate(options.mark);
  } catch (error) {
    return getApiProblem(error);
  } finally {
    // So that the cache can forget the mutation.
    observer.reset();
  }
};
