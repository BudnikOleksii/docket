import type { QueryClient } from '@tanstack/react-query';

import { mutationOptions } from '@tanstack/react-query';

import type {
  ApprovalRefusalDto,
  QueueResponseDto,
  WaitingItemDto,
} from '@docket/core/src/api-contract/types.gen';
import type { BackendApi } from '@docket/core/src/ports/backend-api';
import type { ItemAddress } from '@docket/entities/src/item/api/prepare-item-query';
import { prepareItemKey } from '@docket/entities/src/item/api/prepare-item-query';
import { QUEUE_KEY_START } from '@docket/entities/src/item/api/prepare-queue-query';

export const NEXT_FOCUS_KIND = {
  /** The one that followed the approved one. */
  Card: 'CARD',
  /** The queue was not loaded, so nobody knows which one follows. */
  FirstCard: 'FIRST_CARD',
  Heading: 'HEADING',
} as const;

/** Where the focus goes when the queue opens after an approval. */
export type NextFocus =
  | { kind: typeof NEXT_FOCUS_KIND.Card; url: string }
  | { kind: typeof NEXT_FOCUS_KIND.FirstCard | typeof NEXT_FOCUS_KIND.Heading };

export type ApproveResult =
  | { isApproved: true; headSha: string; nextFocus: NextFocus }
  | { isApproved: false; refusal: ApprovalRefusalDto };

interface PrepareApproveMutationOptions extends ItemAddress {
  backendApi: Pick<BackendApi, 'approveItem'>;
  queryClient: QueryClient;
}

interface SendApprovalOptions {
  queryClient: QueryClient;
  address: ItemAddress;
  send: () => Promise<unknown>;
}

const APPROVE_KEY = 'approve';
const NOTHING = 0;
const NEXT = 1;

/** The API finds a repository in any case, so the key is the same for each. */
export const prepareApproveKey = ({ owner, repo, number }: ItemAddress): string[] => [
  APPROVE_KEY,
  owner.toLowerCase(),
  repo.toLowerCase(),
  number,
];

/** Asks the cache and not the screen, which knows of the first click only after it was drawn. */
export const sendApproval = async ({
  queryClient,
  address,
  send,
}: SendApprovalOptions): Promise<void> => {
  const runningCount = queryClient.isMutating({
    mutationKey: prepareApproveKey(address),
    exact: true,
  });

  if (runningCount === NOTHING) {
    await send();
  }
};

const checkIsAtAddress = (
  { repository, number }: WaitingItemDto,
  { owner, repo, number: addressNumber }: ItemAddress,
): boolean =>
  repository.owner.toLowerCase() === owner.toLowerCase() &&
  repository.name.toLowerCase() === repo.toLowerCase() &&
  `${number}` === addressNumber;

const getNextFocus = (queryClient: QueryClient, address: ItemAddress): NextFocus => {
  const waitingListList = queryClient
    .getQueriesData<QueueResponseDto>({ queryKey: QUEUE_KEY_START })
    .flatMap(([, queue]) => (queue === undefined ? [] : [queue.waitingList]));

  if (waitingListList.length === NOTHING) {
    return { kind: NEXT_FOCUS_KIND.FirstCard };
  }

  const nextItem = waitingListList
    .map((waitingList) => {
      const index = waitingList.findIndex((item) => checkIsAtAddress(item, address));

      return index < NOTHING ? undefined : waitingList[index + NEXT];
    })
    .find((item) => item !== undefined);

  return nextItem === undefined
    ? { kind: NEXT_FOCUS_KIND.Heading }
    : { kind: NEXT_FOCUS_KIND.Card, url: nextItem.url };
};

/** GitHub has confirmed, and the next answer of the API has no such card. */
const removeCard = async (queryClient: QueryClient, address: ItemAddress): Promise<void> => {
  queryClient.setQueriesData<QueueResponseDto>(
    { queryKey: QUEUE_KEY_START },
    (queue) =>
      queue && {
        ...queue,
        waitingList: queue.waitingList.filter((item) => !checkIsAtAddress(item, address)),
      },
  );
  await queryClient.invalidateQueries({ queryKey: QUEUE_KEY_START });
};

/** The stored answer still needs an approval, so "back" must not find it. */
const removeAnswerOnceUnused = (queryClient: QueryClient, address: ItemAddress): void => {
  const filters = { queryKey: prepareItemKey(address), exact: true };
  const queryCache = queryClient.getQueryCache();
  const query = queryCache.find(filters);

  if (query?.isActive() !== true) {
    queryClient.removeQueries(filters);

    return;
  }

  const unsubscribe = queryCache.subscribe((event) => {
    if (event.query === query && !query.isActive()) {
      unsubscribe();
      queryCache.remove(query);
    }
  });
};

/** What has to happen also after the page went away is here and not in the page. */
export const prepareApproveMutation = ({
  backendApi,
  queryClient,
  ...address
}: PrepareApproveMutationOptions) => {
  const askForItemAgain = (): void => {
    void queryClient.invalidateQueries({ queryKey: prepareItemKey(address), exact: true });
  };

  return mutationOptions({
    mutationKey: prepareApproveKey(address),
    networkMode: 'always',
    retry: false,
    // The page reads the last attempt from here for as long as the tab is open.
    gcTime: Number.POSITIVE_INFINITY,
    mutationFn: async (headSha: string): Promise<ApproveResult> => {
      const answer = await backendApi.approveItem({ ...address, headSha });

      if ('code' in answer) {
        return { isApproved: false, refusal: answer };
      }

      await queryClient.cancelQueries({ queryKey: QUEUE_KEY_START });
      const nextFocus = getNextFocus(queryClient, address);
      void removeCard(queryClient, address);
      removeAnswerOnceUnused(queryClient, address);

      return { isApproved: true, headSha: answer.headSha, nextFocus };
    },
    onSuccess: ({ isApproved }) => {
      if (!isApproved) {
        askForItemAgain();
      }
    },
    onError: askForItemAgain,
  });
};
