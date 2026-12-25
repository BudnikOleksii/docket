import type { StoryReviewState } from '@docket/config/src/item/story-review-state';
import { STORY_REVIEW_STATE } from '@docket/config/src/item/story-review-state';

import type { Review, ReviewItem } from './afk-review';
import type { OpenPullRequest } from './queue-input.types';

import { getLatestReview } from './latest-review';

interface StoryReview {
  state: StoryReviewState;
  /** The comment on GitHub; null without a review. */
  url: string | null;
  itemList: ReviewItem[];
}

const getState = ({ isReadable, story }: Review): StoryReviewState => {
  if (!isReadable) {
    return STORY_REVIEW_STATE.NotReadable;
  }

  return story === undefined ? STORY_REVIEW_STATE.NoStory : STORY_REVIEW_STATE.Listed;
};

/** What the latest review of the head commit says about each requirement of the story. */
export const getStoryReview = (
  pullRequest: Pick<OpenPullRequest, 'url' | 'headSha' | 'commentList'>,
  humanLoginList: readonly string[],
): StoryReview => {
  const latest = getLatestReview(pullRequest, humanLoginList);

  if (latest === undefined) {
    return { state: STORY_REVIEW_STATE.NoReview, url: null, itemList: [] };
  }

  const state = getState(latest.review);

  return {
    state,
    url: `${pullRequest.url}#issuecomment-${latest.commentId}`,
    itemList: state === STORY_REVIEW_STATE.Listed ? latest.review.itemList : [],
  };
};
