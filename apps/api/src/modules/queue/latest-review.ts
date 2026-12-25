import type { Review } from './afk-review';
import type { PullRequestComment } from './queue-input.types';

import { parseReview } from './afk-review';
import { getTrustedCommentList } from './human-comments';

interface ReviewedPullRequest {
  headSha: string;
  commentList: readonly PullRequestComment[];
}

interface DatedReview {
  review: Review;
  createdAt: string;
}

export const getLatestReview = (
  { headSha, commentList }: ReviewedPullRequest,
  humanLoginList: readonly string[],
): DatedReview | undefined =>
  getTrustedCommentList(commentList, humanLoginList)
    .flatMap(({ body, createdAt }) => {
      const review = parseReview(body);

      return review === undefined ? [] : [{ review, createdAt }];
    })
    .findLast(({ review }) => review.sha === headSha);
