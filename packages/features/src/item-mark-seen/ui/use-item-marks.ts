import type { Ref } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';
import { ITEM_STATE } from '@docket/config/src/item/item-state';
import type { MergedItemResponseDto } from '@docket/core/src/api-contract/types.gen';
import type { ItemAnswer } from '@docket/core/src/ports/backend-api';
import type { ItemMark } from '@docket/entities/src/item/api/apply-mark';
import type { ItemAddress } from '@docket/entities/src/item/api/prepare-item-query';

import type { MarkFailure } from '../lib/mark-changes';
import type { MarkApi } from './use-marks';

import { getPendingMark } from '../api/send-mark';
import { getShownFailure, getTickedQuestions } from '../lib/mark-changes';
import { useMarks } from './use-marks';

export interface UseItemMarksOptions extends ItemAddress {
  backendApi: MarkApi;
  answer: ItemAnswer | undefined;
}

export interface ItemMarks {
  /** The answer with the ticks that are not saved yet. */
  answer: ItemAnswer | undefined;
  /** What can be marked. Undefined for a pull request that has no reason for a row. */
  row: Pick<MergedItemResponseDto, 'isSeen' | 'questionList'> | undefined;
  isRunning: boolean;
  failure: MarkFailure | undefined;
  /** The message takes the focus when a refusal has taken away what had it. */
  alertRef: Ref<HTMLDivElement>;
  tick: (itemKey: string, isTicked: boolean) => void;
  markRow: (isSeen: boolean) => void;
}

const EMPTY_LENGTH = 0;
const LAST = -1;

const getMergedItem = (answer: ItemAnswer | undefined): MergedItemResponseDto | undefined =>
  answer !== undefined && 'state' in answer && answer.state === ITEM_STATE.Merged
    ? answer
    : undefined;

const getRowMark = (pendingList: readonly ItemMark[]): ItemMark | undefined =>
  pendingList.filter(({ itemKey }) => itemKey === WHOLE_ROW_KEY).at(LAST);

const getShownItem = (
  item: MergedItemResponseDto,
  pendingList: readonly ItemMark[],
): MergedItemResponseDto => {
  const rowMark = getRowMark(pendingList);

  return {
    ...item,
    questionList: getTickedQuestions(item.questionList, pendingList),
    // The old state until the end of the request, so that the button changes once.
    isSeen: rowMark === undefined ? item.isSeen : !rowMark.isSeen,
  };
};

const useAlertFocus = (failure: MarkFailure | undefined) => {
  const alertRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<Element>(null);

  // After every render, because the answer that takes the control away can come at any time.
  useEffect(() => {
    const isControlGone = controlRef.current?.isConnected === false;

    if (failure !== undefined && isControlGone && document.activeElement === document.body) {
      controlRef.current = null;
      alertRef.current?.focus({ preventScroll: true });
    }
  });

  const rememberControl = (): void => {
    controlRef.current = document.activeElement;
  };

  return { alertRef, rememberControl };
};

/** Everything that the page of one item needs to mark it. */
export const useItemMarks = ({
  backendApi,
  answer,
  ...address
}: UseItemMarksOptions): ItemMarks => {
  const queryClient = useQueryClient();
  const { getPendingList, getChangeList, send } = useMarks(backendApi);
  const storedItem = getMergedItem(answer);
  const pendingList = getPendingList(address);
  const failure = getShownFailure(getChangeList(address), storedItem);
  const { alertRef, rememberControl } = useAlertFocus(failure);
  const item = storedItem && getShownItem(storedItem, pendingList);

  const markRow = (isSeen: boolean): void => {
    const target = { ...address, itemKey: WHOLE_ROW_KEY };

    if (getPendingMark(queryClient, target) === undefined) {
      rememberControl();
      send({ ...target, isSeen });
    }
  };

  const tick = (itemKey: string, isTicked: boolean): void => {
    const target = { ...address, itemKey };
    const pendingMark = getPendingMark(queryClient, target);
    rememberControl();
    // The second click of a double click can come before the first one is drawn.
    send({ ...target, isSeen: pendingMark === undefined ? isTicked : !pendingMark.isSeen });
  };

  return {
    answer: item ?? answer,
    row: item !== undefined && item.reasonList.length > EMPTY_LENGTH ? item : undefined,
    isRunning: getRowMark(pendingList) !== undefined,
    failure,
    alertRef,
    tick,
    markRow,
  };
};
