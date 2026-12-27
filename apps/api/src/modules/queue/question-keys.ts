import { createHash } from 'node:crypto';

const getTextHash = (text: string): string => createHash('sha256').update(text).digest('hex');

/** From the text alone, so moving a question keeps its key. Equal texts are told apart by their order. */
export const prepareKeyedQuestionList = <T extends { text: string }>(
  questionList: readonly T[],
): (T & { key: string })[] => {
  const countByText = new Map<string, number>();

  return questionList.map((question) => {
    const { text } = question;
    const count = (countByText.get(text) ?? 0) + 1;
    countByText.set(text, count);

    return { ...question, key: count === 1 ? getTextHash(text) : `${getTextHash(text)}-${count}` };
  });
};
