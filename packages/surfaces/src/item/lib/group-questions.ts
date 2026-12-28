interface Question {
  key: string;
  text: string;
  isTicked: boolean;
  heading: string | null;
}

type GroupedQuestion = Omit<Question, 'heading'>;

export interface QuestionGroup {
  /** Its place, so that a changed question does not draw the others anew. */
  id: string;
  heading: string | null;
  questionList: GroupedQuestion[];
}

const LAST = -1;

/** Only neighbours stand together, so the order of the answer stays. */
export const groupQuestions = (questionList: readonly Question[]): QuestionGroup[] => {
  const groupList: QuestionGroup[] = [];

  questionList.forEach(({ heading, key, text, isTicked }) => {
    const lastGroup = groupList.at(LAST);
    const question = { key, text, isTicked };

    if (lastGroup !== undefined && lastGroup.heading === heading) {
      lastGroup.questionList.push(question);
    } else {
      groupList.push({ id: `${groupList.length}`, heading, questionList: [question] });
    }
  });

  return groupList;
};
