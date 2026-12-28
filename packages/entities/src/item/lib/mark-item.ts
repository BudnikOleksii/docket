import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';

export interface Mark {
  /** The key of a question, or the one of the whole row. */
  itemKey: string;
  /** False takes the mark back. */
  isSeen: boolean;
  /** Of the issue that was created together with the mark. Without it the numbers stay as they are. */
  issueNumber?: number;
}

interface MarkedItem {
  isSeen: boolean;
  issueNumber: number | null;
  questionList: readonly { key: string; isTicked: boolean; issueNumber: number | null }[];
}

/** What the API answers after this mark. Taking back the mark of the whole row takes back each tick. */
export const markItem = <Item extends MarkedItem>(
  item: Item,
  { itemKey, isSeen, issueNumber }: Mark,
): Item => {
  if (itemKey === WHOLE_ROW_KEY) {
    return {
      ...item,
      isSeen,
      issueNumber: issueNumber ?? item.issueNumber,
      questionList: item.questionList.map((question) =>
        isSeen ? question : { ...question, isTicked: false },
      ),
    };
  }

  if (!item.questionList.some(({ key }) => key === itemKey)) {
    return item;
  }

  const questionList = item.questionList.map((question) =>
    question.key === itemKey
      ? { ...question, isTicked: isSeen, issueNumber: issueNumber ?? question.issueNumber }
      : question,
  );

  return { ...item, questionList, isSeen: questionList.every(({ isTicked }) => isTicked) };
};
