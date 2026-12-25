interface Question {
  text: string;
  heading: string | null;
}

export interface QuestionGroup {
  /** The place of its first question in the answer. */
  startIndex: number;
  heading: string | null;
  textList: string[];
}

const LAST = -1;

/** Only neighbours stand together, so the order of the answer stays. */
export const groupQuestions = (questionList: readonly Question[]): QuestionGroup[] => {
  const groupList: QuestionGroup[] = [];

  questionList.forEach(({ heading, text }, startIndex) => {
    const lastGroup = groupList.at(LAST);

    if (lastGroup !== undefined && lastGroup.heading === heading) {
      lastGroup.textList.push(text);
    } else {
      groupList.push({ startIndex, heading, textList: [text] });
    }
  });

  return groupList;
};
