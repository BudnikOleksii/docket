import { REASON_CODE } from '@docket/config/src/queue/reason-code';

import type { Review } from './afk-review';
import type { ReasonDto } from './dtos/reason.dto';
import type { MergedPullRequest } from './queue-input.types';

import { REVIEW_VERDICT } from './afk-review';
import { getChangedCapabilityList } from './changed-capability-list';
import { getLatestReview } from './latest-review';
import { getQuestionList } from './question-list';

interface GetReasonListOptions {
  pullRequest: MergedPullRequest;
  humanLoginList: readonly string[];
}

const DEPENDENCY_BOT_LOGIN_SET = new Set(['dependabot[bot]', 'renovate[bot]']);

const getQuestionReasonList = (body: string | null): ReasonDto[] => {
  const questionList = getQuestionList(body);
  const [firstQuestion] = questionList;

  return firstQuestion === undefined
    ? []
    : [
        {
          code: REASON_CODE.QuestionNotAnswered,
          questionCount: questionList.length,
          firstQuestion,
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

const getCapabilityReasonList = (pullRequest: MergedPullRequest): ReasonDto[] => {
  const capabilityList = getChangedCapabilityList(pullRequest.fileList);

  return capabilityList.length === 0 ? [] : [{ code: REASON_CODE.UserCanNotice, capabilityList }];
};

export const getReasonList = ({ pullRequest, humanLoginList }: GetReasonListOptions): ReasonDto[] =>
  DEPENDENCY_BOT_LOGIN_SET.has(pullRequest.authorLogin ?? '')
    ? []
    : [
        ...getQuestionReasonList(pullRequest.body),
        ...getReviewReasonList(getLatestReview(pullRequest, humanLoginList)?.review),
        ...getCapabilityReasonList(pullRequest),
      ];
