import { LABEL_STATE } from '@docket/config/src/decision/label-state';

import type { Comment } from './github-response.schema';
import type { IssueAnswers, ItemAnswers, OpenPullAnswers } from './stored-answer.schema';

import { getLabelState } from './get-label-state';

interface AnswerChange {
  comment: Comment | undefined;
  removedLabelName: string | undefined;
}

type CommentPageList = OpenPullAnswers['commentPageList'];
type LabelList = IssueAnswers['issue']['labels'];

const LAST_INDEX = -1;

/** Without its ETag, because GitHub never sent this page. */
const addComment = (pageList: CommentPageList, comment: Comment | undefined): CommentPageList => {
  const lastPage = pageList.at(LAST_INDEX);

  return comment === undefined || lastPage === undefined
    ? pageList
    : [
        ...pageList.slice(0, LAST_INDEX),
        { ...lastPage, etag: null, data: [...lastPage.data, comment] },
      ];
};

const removeLabel = (labelList: LabelList, labelName: string | undefined): LabelList =>
  labelName === undefined
    ? labelList
    : labelList.filter(({ name }) => getLabelState([name], labelName) === LABEL_STATE.NotSet);

/** What is stored of an open item, with what an answer changed on GitHub. */
export const addAnswer = (
  answers: ItemAnswers,
  { comment, removedLabelName }: AnswerChange,
): ItemAnswers => {
  if ('issue' in answers) {
    const { issue, commentPageList } = answers;

    return {
      ...answers,
      issue: { ...issue, labels: removeLabel(issue.labels, removedLabelName) },
      // Null means that nobody needs them, and one of them alone would look like all.
      commentPageList: commentPageList && addComment(commentPageList, comment),
    };
  }

  return 'openPull' in answers
    ? { ...answers, commentPageList: addComment(answers.commentPageList, comment) }
    : answers;
};
