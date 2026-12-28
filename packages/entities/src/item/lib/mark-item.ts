import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';

export interface Mark {
  /** The key of a question, or the one of the whole row. */
  itemKey: string;
  /** False takes the mark back. */
  isSeen: boolean;
}

interface MarkedItem {
  isSeen: boolean;
  questionList: readonly { key: string; isTicked: boolean }[];
}

/** What the API answers after this mark. Taking back the mark of the whole row takes back each tick. */
export const markItem = <Item extends MarkedItem>(item: Item, { itemKey, isSeen }: Mark): Item => {
  if (itemKey === WHOLE_ROW_KEY) {
    return {
      ...item,
      isSeen,
      questionList: item.questionList.map((question) =>
        isSeen ? question : { ...question, isTicked: false },
      ),
    };
  }

  if (!item.questionList.some(({ key }) => key === itemKey)) {
    return item;
  }

  const questionList = item.questionList.map((question) =>
    question.key === itemKey ? { ...question, isTicked: isSeen } : question,
  );

  return { ...item, questionList, isSeen: questionList.every(({ isTicked }) => isTicked) };
};
