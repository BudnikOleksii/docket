import { REASON_CODE } from '@docket/config/src/queue/reason-code';

import type { Review } from './afk-review';
import type { ReasonDto } from './dtos/reason.dto';
import type { MergedPullRequest, PullRequestComment } from './queue-input.types';

import { parseReview, REVIEW_VERDICT } from './afk-review';
import { getChangedCapabilityList } from './changed-capability-list';
import { getQuestionList } from './question-list';

interface GetReasonListOptions {
  pullRequest: MergedPullRequest;
  humanLoginList: readonly string[];
}

const DEPENDENCY_BOT_LOGIN_SET = new Set(['dependabot[bot]', 'renovate[bot]']);

const compareCommentOrder = (left: PullRequestComment, right: PullRequestComment): number =>
  Date.parse(left.createdAt) - Date.parse(right.createdAt) || left.id - right.id;

const checkIsHuman = (login: string | null, humanLoginList: readonly string[]): boolean =>
  humanLoginList.some((human) => human.toLowerCase() === login?.toLowerCase());

const getLatestReview = ({
  pullRequest: { commentList, headSha },
  humanLoginList,
}: GetReasonListOptions): Review | undefined =>
  commentList
    .filter(({ authorLogin }) => checkIsHuman(authorLogin, humanLoginList))
    .toSorted(compareCommentOrder)
    .map(({ body }) => parseReview(body))
    .findLast((review) => review?.sha === headSha);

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
        ...getReviewReasonList(getLatestReview({ pullRequest, humanLoginList })),
        ...getCapabilityReasonList(pullRequest),
      ];
