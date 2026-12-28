import { HttpStatus } from '@nestjs/common';

import type { SeenRefusalCode } from '@docket/config/src/decision/seen-refusal-code';
import { SEEN_REFUSAL_CODE } from '@docket/config/src/decision/seen-refusal-code';
import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';
import { ITEM_STATE } from '@docket/config/src/item/item-state';

import type { ItemState, QueueService } from '../queue/queue.service';

type StoredItemAnswer = Awaited<ReturnType<QueueService['findStoredItem']>>;
type MergedState = Extract<ItemState, { kind: typeof ITEM_STATE.Merged }>;

interface CheckedRow extends Pick<MergedState, 'issueNumber' | 'questionList'> {
  item: { owner: string; name: string; number: number };
}

type RowCheck =
  | { refusalCode: SeenRefusalCode; row?: undefined }
  | { refusalCode?: undefined; row: CheckedRow };

export const SEEN_STATUS_BY_CODE: Record<SeenRefusalCode, HttpStatus> = {
  [SEEN_REFUSAL_CODE.ItemNotKnown]: HttpStatus.NOT_FOUND,
  [SEEN_REFUSAL_CODE.NotMerged]: HttpStatus.CONFLICT,
  [SEEN_REFUSAL_CODE.NotARow]: HttpStatus.CONFLICT,
  [SEEN_REFUSAL_CODE.KeyNotKnown]: HttpStatus.NOT_FOUND,
  [SEEN_REFUSAL_CODE.HasQuestions]: HttpStatus.CONFLICT,
};

const getStateRefusalCode = (state: ItemState | undefined): SeenRefusalCode =>
  state?.kind === ITEM_STATE.Open ? SEEN_REFUSAL_CODE.NotMerged : SEEN_REFUSAL_CODE.ItemNotKnown;

const getRowRefusalCode = (
  { reasonList, questionList }: MergedState,
  itemKey: string,
): SeenRefusalCode | undefined => {
  if (reasonList.length === 0) {
    return SEEN_REFUSAL_CODE.NotARow;
  }

  return itemKey === WHOLE_ROW_KEY || questionList.some(({ key }) => key === itemKey)
    ? undefined
    : SEEN_REFUSAL_CODE.KeyNotKnown;
};

/** Is it a row, and does it have the key? */
export const checkRow = (answer: StoredItemAnswer, itemKey: string): RowCheck => {
  if (answer?.state?.kind !== ITEM_STATE.Merged) {
    return { refusalCode: getStateRefusalCode(answer?.state) };
  }

  const { repository, state } = answer;
  const refusalCode = getRowRefusalCode(state, itemKey);
  const { pullRequest, questionList, issueNumber } = state;

  return refusalCode === undefined
    ? {
        row: {
          item: { owner: repository.owner, name: repository.name, number: pullRequest.number },
          questionList,
          issueNumber,
        },
      }
    : { refusalCode };
};

/** The same for a mark that is set: a row with questions is not marked as a whole. */
export const checkRowToMark = (answer: StoredItemAnswer, itemKey: string): RowCheck => {
  const check = checkRow(answer, itemKey);

  return itemKey === WHOLE_ROW_KEY && check.row !== undefined && check.row.questionList.length > 0
    ? { refusalCode: SEEN_REFUSAL_CODE.HasQuestions }
    : check;
};
