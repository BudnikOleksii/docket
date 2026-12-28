import { useQueryClient } from '@tanstack/react-query';

import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';
import type { ItemAddress } from '@docket/entities/src/item/api/prepare-item-query';

import type { MarkFailure } from '../lib/mark-changes';
import type { MarkApi } from './use-marks';

import { getPendingMark } from '../api/send-mark';
import { getShownFailure } from '../lib/mark-changes';
import { useMarks } from './use-marks';

export interface RowMarks {
  checkIsRunning: (address: ItemAddress) => boolean;
  /** Why the last change is not saved, for a row or an entry that is in this state now. */
  getFailure: (address: ItemAddress, isSeen: boolean) => MarkFailure | undefined;
  mark: (address: ItemAddress, isSeen: boolean) => void;
}

/** The marks of whole rows in the queue. It keeps the messages, because a row can go away. */
export const useRowMarks = (backendApi: MarkApi): RowMarks => {
  const queryClient = useQueryClient();
  const { getPendingList, getChangeList, send } = useMarks(backendApi);

  return {
    checkIsRunning: (address) =>
      getPendingList(address).some(({ itemKey }) => itemKey === WHOLE_ROW_KEY),
    getFailure: (address, isSeen) =>
      getShownFailure(getChangeList(address), { isSeen, questionList: [] }),
    mark: (address, isSeen) => {
      const target = { ...address, itemKey: WHOLE_ROW_KEY };

      if (getPendingMark(queryClient, target) === undefined) {
        send({ ...target, isSeen });
      }
    },
  };
};
