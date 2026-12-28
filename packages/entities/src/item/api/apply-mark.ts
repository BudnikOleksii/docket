import type { QueryClient } from '@tanstack/react-query';

import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';
import { ITEM_STATE } from '@docket/config/src/item/item-state';
import type {
  MergedItemResponseDto,
  QueueResponseDto,
} from '@docket/core/src/api-contract/types.gen';
import type { ItemAnswer } from '@docket/core/src/ports/backend-api';

import type { Mark } from '../lib/mark-item';
import type { ItemAddress } from './prepare-item-query';

import { markItem } from '../lib/mark-item';
import { markRow } from '../lib/mark-row';
import { prepareItemFilters } from './prepare-item-query';
import { QUEUE_KEY_START } from './prepare-queue-query';

export type ItemMark = ItemAddress & Mark;

const NOTHING = 0;
const QUEUE_FILTERS = { queryKey: QUEUE_KEY_START };

const checkIsMerged = (answer: ItemAnswer | undefined): answer is MergedItemResponseDto =>
  answer !== undefined && 'state' in answer && answer.state === ITEM_STATE.Merged;

const markStoredItem = (
  queryClient: QueryClient,
  { itemKey, isSeen, ...address }: ItemMark,
): MergedItemResponseDto | undefined =>
  queryClient
    .setQueriesData<ItemAnswer>(prepareItemFilters(address), (answer) =>
      checkIsMerged(answer) ? markItem(answer, { itemKey, isSeen }) : answer,
    )
    .map(([, answer]) => answer)
    .find((answer) => checkIsMerged(answer));

/** Asks the API again for everything that shows the mark. The promise is the one of the queue. */
export const askAgainAfterMark = async (
  queryClient: QueryClient,
  address: ItemAddress,
): Promise<void> => {
  void queryClient.invalidateQueries(prepareItemFilters(address));
  // Also from the page of the item, so that the queue is right when the user goes back.
  await queryClient.invalidateQueries({ ...QUEUE_FILTERS, refetchType: 'all' });
};

/**
 * After a mark that the API has confirmed, also when its page is gone. It ends when the change is
 * shown, and that is after the next answer of the queue for a row that comes back.
 */
export const applyMark = async (queryClient: QueryClient, mark: ItemMark): Promise<void> => {
  const { itemKey, isSeen, ...address } = mark;
  // An answer to an older request would undo the mark.
  await Promise.all([
    queryClient.cancelQueries(QUEUE_FILTERS),
    queryClient.cancelQueries(prepareItemFilters(address)),
  ]);

  // Nothing may wait from here to the requests: a cancelled one puts back what was before it.
  const item = markStoredItem(queryClient, mark);
  const isWholeRow = itemKey === WHOLE_ROW_KEY;

  if (isWholeRow || item !== undefined) {
    const state = {
      isSeen: item?.isSeen ?? isSeen,
      tickedCount: item?.questionList.filter(({ isTicked }) => isTicked).length ?? NOTHING,
    };
    queryClient.setQueriesData<QueueResponseDto>(
      QUEUE_FILTERS,
      (queue) => queue && markRow(queue, { address, state }),
    );
  }

  const nextQueue = askAgainAfterMark(queryClient, address);

  if (isWholeRow && !isSeen) {
    await nextQueue;
  }
};
