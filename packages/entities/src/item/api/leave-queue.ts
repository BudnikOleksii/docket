import type { QueryClient } from '@tanstack/react-query';

import type { QueueResponseDto, WaitingItemDto } from '@docket/core/src/api-contract/types.gen';

import type { ItemAddress } from './prepare-item-query';

import { prepareItemKey } from './prepare-item-query';
import { QUEUE_KEY_START } from './prepare-queue-query';

export const NEXT_FOCUS_KIND = {
  /** The one that followed the decided one. */
  Card: 'CARD',
  /** The queue was not loaded, so nobody knows which one follows. */
  FirstCard: 'FIRST_CARD',
  Heading: 'HEADING',
} as const;

/** Where the focus goes when the queue opens after a decision. */
export type NextFocus =
  | { kind: typeof NEXT_FOCUS_KIND.Card; url: string }
  | { kind: typeof NEXT_FOCUS_KIND.FirstCard | typeof NEXT_FOCUS_KIND.Heading };

const NOTHING = 0;
const NEXT = 1;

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

/** The stored answer still needs the decision, so "back" must not find it. */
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

/** After a decision that GitHub has confirmed, also when the page of the item is gone. */
export const leaveQueue = async (
  queryClient: QueryClient,
  address: ItemAddress,
): Promise<NextFocus> => {
  // An answer to an older request would bring the card back.
  await queryClient.cancelQueries({ queryKey: QUEUE_KEY_START });
  const nextFocus = getNextFocus(queryClient, address);
  void removeCard(queryClient, address);
  removeAnswerOnceUnused(queryClient, address);

  return nextFocus;
};
