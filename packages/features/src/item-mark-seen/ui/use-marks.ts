import type { MutationState } from '@tanstack/react-query';

import { useMutationState, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import type { BackendApi } from '@docket/core/src/ports/backend-api';
import type { ItemMark } from '@docket/entities/src/item/api/apply-mark';
import type { ItemAddress } from '@docket/entities/src/item/api/prepare-item-query';

import type { MarkChange } from '../lib/mark-changes';

import { checkIsItemMark, getItemId, PENDING_MARK_FILTERS, sendMark } from '../api/send-mark';
import { addChange, failChange } from '../lib/mark-changes';

export type MarkApi = Pick<BackendApi, 'markSeen' | 'unmarkSeen'>;

interface Marks {
  /** The oldest first. */
  getPendingList: (address: ItemAddress) => ItemMark[];
  getChangeList: (address: ItemAddress) => MarkChange[];
  send: (mark: ItemMark) => void;
}

/** The marks that wait for the API, and what the user has changed since the screen was opened. */
export const useMarks = (backendApi: MarkApi): Marks => {
  const queryClient = useQueryClient();
  const [allChangeList, setAllChangeList] = useState<readonly MarkChange[]>([]);
  const allPendingList = useMutationState<MutationState>({ filters: PENDING_MARK_FILTERS })
    .map(({ variables }) => variables)
    .filter((variables) => checkIsItemMark(variables));

  const sendAndNote = async (mark: ItemMark): Promise<void> => {
    const change = { itemId: getItemId(mark), itemKey: mark.itemKey, isSeen: mark.isSeen };
    setAllChangeList((changeList) => addChange(changeList, change));
    const failure = await sendMark({ backendApi, queryClient, mark });

    if (failure !== undefined) {
      setAllChangeList((changeList) => failChange(changeList, change, failure));
    }
  };

  return {
    getPendingList: (address) =>
      allPendingList.filter((mark) => getItemId(mark) === getItemId(address)),
    getChangeList: (address) => allChangeList.filter(({ itemId }) => itemId === getItemId(address)),
    send: (mark) => {
      void sendAndNote(mark);
    },
  };
};
