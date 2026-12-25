import type { HeadReviewState } from '@docket/config/src/item/head-review-state';
import { HEAD_REVIEW_STATE } from '@docket/config/src/item/head-review-state';

import type { OpenPullRequest } from './queue-input.types';

import { REVIEW_VERDICT } from './afk-review';
import { getLatestReview } from './latest-review';

interface HeadReview {
  state: HeadReviewState;
  createdAt: string;
}

const STATE_BY_VERDICT = {
  [REVIEW_VERDICT.Pass]: HEAD_REVIEW_STATE.Passed,
  [REVIEW_VERDICT.Changes]: HEAD_REVIEW_STATE.ChangesRequested,
};

/** Only a review of the head commit counts, as for the reason. */
export const getHeadReview = (
  pullRequest: Pick<OpenPullRequest, 'commentList' | 'headSha'>,
  humanLoginList: readonly string[],
): HeadReview | null => {
  const latest = getLatestReview(pullRequest, humanLoginList);

  if (latest === undefined) {
    return null;
  }

  const { review, createdAt } = latest;

  return {
    state:
      review.verdict === undefined
        ? HEAD_REVIEW_STATE.NotReadable
        : STATE_BY_VERDICT[review.verdict],
    createdAt,
  };
};
