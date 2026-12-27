import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';
import { REASON_CODE } from '@docket/config/src/queue/reason-code';

import type { ReasonDto } from '../../shared/dtos/reason.dto';
import type { Review } from './afk-review';
import type { ChangedSpec } from './changed-spec-list';
import type { Question } from './question-list';
import type { MergedPullRequest } from './queue-input.types';

import { REVIEW_VERDICT } from './afk-review';
import { getChangedSpecList } from './changed-spec-list';
import { getLatestReview } from './latest-review';
import { prepareKeyedQuestionList } from './question-keys';
import { getQuestionList } from './question-list';

interface MergeOptions {
  pullRequest: MergedPullRequest;
  humanLoginList: readonly string[];
  /** The keys that the owner has marked, also of questions that are gone. */
  seenKeySet: ReadonlySet<string>;
}

interface MarkedQuestion extends Question {
  /** No other question of the pull request has it. */
  key: string;
  isTicked: boolean;
}

interface MergeFindings {
  reasonList: ReasonDto[];
  /** The ones that "question not answered" counts. */
  questionList: MarkedQuestion[];
  /** The ones that "a user can notice it" names. */
  changedSpecList: ChangedSpec[];
  /** False without a reason, whatever is marked. */
  isSeen: boolean;
}

const DEPENDENCY_BOT_LOGIN_SET = new Set(['dependabot[bot]', 'renovate[bot]']);

const prepareMarkedQuestion = (
  question: Omit<MarkedQuestion, 'isTicked'>,
  seenKeySet: ReadonlySet<string>,
): MarkedQuestion => ({ ...question, isTicked: seenKeySet.has(question.key) });

/** With questions a mark of the whole row does not count, so a new question brings the row back. */
const checkIsLookedAt = (
  questionList: readonly MarkedQuestion[],
  seenKeySet: ReadonlySet<string>,
): boolean =>
  questionList.length === 0
    ? seenKeySet.has(WHOLE_ROW_KEY)
    : questionList.every(({ isTicked }) => isTicked);

const getQuestionReasonList = (questionList: readonly MarkedQuestion[]): ReasonDto[] => {
  const [firstQuestion] = questionList;

  return firstQuestion === undefined
    ? []
    : [
        {
          code: REASON_CODE.QuestionNotAnswered,
          questionCount: questionList.length,
          tickedCount: questionList.filter(({ isTicked }) => isTicked).length,
          firstQuestion: firstQuestion.text,
        },
      ];
};

const getReviewReasonList = (review: Review | undefined): ReasonDto[] => {
  if (review === undefined) {
    return [{ code: REASON_CODE.MergedPastReview }];
  }

  const { isReadable, deviatedItemIdList, verdict } = review;

  return [
    ...(isReadable ? [] : [{ code: REASON_CODE.ReviewNotReadable }]),
    ...(deviatedItemIdList.length === 0
      ? []
      : [{ code: REASON_CODE.DiffersFromStory, itemIdList: deviatedItemIdList }]),
    ...(verdict === REVIEW_VERDICT.Changes ? [{ code: REASON_CODE.MergedPastReview }] : []),
  ];
};

const getSpecReasonList = (changedSpecList: readonly ChangedSpec[]): ReasonDto[] =>
  changedSpecList.length === 0
    ? []
    : [
        {
          code: REASON_CODE.UserCanNotice,
          capabilityList: changedSpecList.map(({ capability }) => capability),
        },
      ];

/** The reasons and what they count come from here together, so a row and its page agree. */
export const getMergeFindings = ({
  pullRequest,
  humanLoginList,
  seenKeySet,
}: MergeOptions): MergeFindings => {
  if (DEPENDENCY_BOT_LOGIN_SET.has(pullRequest.authorLogin ?? '')) {
    return { reasonList: [], questionList: [], changedSpecList: [], isSeen: false };
  }

  const questionList = prepareKeyedQuestionList(getQuestionList(pullRequest.body)).map((question) =>
    prepareMarkedQuestion(question, seenKeySet),
  );
  const changedSpecList = getChangedSpecList(pullRequest.fileList);
  const reasonList = [
    ...getQuestionReasonList(questionList),
    ...getReviewReasonList(getLatestReview(pullRequest, humanLoginList)?.review),
    ...getSpecReasonList(changedSpecList),
  ];

  return {
    reasonList,
    questionList,
    changedSpecList,
    isSeen: reasonList.length > 0 && checkIsLookedAt(questionList, seenKeySet),
  };
};
