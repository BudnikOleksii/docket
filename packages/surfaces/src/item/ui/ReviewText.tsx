import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { HEAD_REVIEW_STATE } from '@docket/config/src/item/head-review-state';
import type { ItemResponseDto } from '@docket/core/src/api-contract/types.gen';
import { checkIsJustRead } from '@docket/entities/src/item/lib/data-age';
import { useWaitingTimeText } from '@docket/entities/src/item/ui/use-waiting-time-text';

export interface ReviewTextProps {
  review: ItemResponseDto['headReview'];
  now: Date;
}

const MESSAGE_KEY_BY_STATE = {
  [HEAD_REVIEW_STATE.Passed]: 'passed',
  [HEAD_REVIEW_STATE.ChangesRequested]: 'changesRequested',
  [HEAD_REVIEW_STATE.NotReadable]: 'notReadable',
} as const;

export const ReviewText: FC<ReviewTextProps> = ({ review, now }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.itemPage}.review`);
  const getWaitingTimeText = useWaitingTimeText();

  if (review === null) {
    return translate('none');
  }

  const since = new Date(review.createdAt);
  const time = getWaitingTimeText({ since, now });
  // "Just now" is a whole answer, every other time needs "ago".
  const age = checkIsJustRead({ readAt: since, now }) ? time : translate('ago', { time });

  return translate(MESSAGE_KEY_BY_STATE[review.state], { age });
};
