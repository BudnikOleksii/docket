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
  commentId: number;
  createdAt: string;
}

export const getLatestReview = (
  { headSha, commentList }: ReviewedPullRequest,
  humanLoginList: readonly string[],
): DatedReview | undefined =>
  getTrustedCommentList(commentList, humanLoginList)
    .flatMap(({ id, body, createdAt }) => {
      const review = parseReview(body);

      return review === undefined ? [] : [{ review, commentId: id, createdAt }];
    })
    .findLast(({ review }) => review.sha === headSha);
