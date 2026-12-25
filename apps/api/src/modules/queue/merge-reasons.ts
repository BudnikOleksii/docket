import { REASON_CODE } from '@docket/config/src/queue/reason-code';

import type { ReasonDto } from '../../shared/dtos/reason.dto';
import type { Review } from './afk-review';
import type { ChangedSpec } from './changed-spec-list';
import type { Question } from './question-list';
import type { MergedPullRequest } from './queue-input.types';

import { REVIEW_VERDICT } from './afk-review';
import { getChangedSpecList } from './changed-spec-list';
import { getLatestReview } from './latest-review';
import { getQuestionList } from './question-list';

interface MergeOptions {
  pullRequest: MergedPullRequest;
  humanLoginList: readonly string[];
}

interface MergeFindings {
  reasonList: ReasonDto[];
  /** The ones that "question not answered" counts. */
  questionList: Question[];
  /** The ones that "a user can notice it" names. */
  changedSpecList: ChangedSpec[];
}

const DEPENDENCY_BOT_LOGIN_SET = new Set(['dependabot[bot]', 'renovate[bot]']);

const getQuestionReasonList = (questionList: readonly Question[]): ReasonDto[] => {
  const [firstQuestion] = questionList;

  return firstQuestion === undefined
    ? []
    : [
        {
          code: REASON_CODE.QuestionNotAnswered,
          questionCount: questionList.length,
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
export const getMergeFindings = ({ pullRequest, humanLoginList }: MergeOptions): MergeFindings => {
  if (DEPENDENCY_BOT_LOGIN_SET.has(pullRequest.authorLogin ?? '')) {
    return { reasonList: [], questionList: [], changedSpecList: [] };
  }

  const questionList = getQuestionList(pullRequest.body);
  const changedSpecList = getChangedSpecList(pullRequest.fileList);

  return {
    reasonList: [
      ...getQuestionReasonList(questionList),
      ...getReviewReasonList(getLatestReview(pullRequest, humanLoginList)?.review),
      ...getSpecReasonList(changedSpecList),
    ],
    questionList,
    changedSpecList,
  };
};

export const getReasonList = (options: MergeOptions): ReasonDto[] =>
  getMergeFindings(options).reasonList;
