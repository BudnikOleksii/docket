import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';
import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

export const MARK_FAILURE = {
  /** The API knows the item in another state than the page. */
  Refused: 'refused',
  /** Nobody knows whether the change is saved. */
  NoAnswer: 'noAnswer',
} as const;

export type MarkFailure = ObjectValuesUnion<typeof MARK_FAILURE>;

interface Mark {
  itemKey: string;
  isSeen: boolean;
}

/** What the user has changed on this screen. */
export interface MarkChange extends Mark {
  itemId: string;
  failure?: MarkFailure;
}

interface Question {
  key: string;
  isTicked: boolean;
}

/** As the API gave it last. */
interface StoredItem {
  isSeen: boolean;
  questionList: readonly Question[];
}

const LAST = -1;

/** Only the newest change of a question or a row is kept, so an older one has no say any more. */
export const addChange = (
  changeList: readonly MarkChange[],
  change: MarkChange,
): readonly MarkChange[] => [
  ...changeList.filter(
    ({ itemId, itemKey }) => itemId !== change.itemId || itemKey !== change.itemKey,
  ),
  change,
];

export const failChange = (
  changeList: readonly MarkChange[],
  failedChange: MarkChange,
  failure: MarkFailure,
): readonly MarkChange[] =>
  changeList.map((change) => (change === failedChange ? { ...change, failure } : change));

const checkIsStillFailed = (
  { itemKey, isSeen, failure }: MarkChange,
  item: StoredItem | undefined,
): boolean => {
  if (failure === undefined) {
    return false;
  }

  if (itemKey === WHOLE_ROW_KEY) {
    // An item that lost its reasons is not seen either, so the answer says nothing about a refusal.
    return failure === MARK_FAILURE.Refused || item?.isSeen !== isSeen;
  }

  return item?.questionList.find(({ key }) => key === itemKey)?.isTicked !== isSeen;
};

/** What to say about the changes of one item, which is undefined when the API does not know it. */
export const getShownFailure = (
  changeList: readonly MarkChange[],
  item: StoredItem | undefined,
): MarkFailure | undefined =>
  changeList.filter((change) => checkIsStillFailed(change, item)).at(LAST)?.failure;

/** The stored questions with the marks over them that the API has not answered yet. */
export const getTickedQuestions = <StoredQuestion extends Question>(
  questionList: readonly StoredQuestion[],
  pendingList: readonly Mark[],
): StoredQuestion[] =>
  questionList.map((question) => {
    const lastMark = pendingList.filter(({ itemKey }) => itemKey === question.key).at(LAST);

    return lastMark === undefined ? question : { ...question, isTicked: lastMark.isSeen };
  });
