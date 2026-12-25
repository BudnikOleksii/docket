import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { HEAD_REVIEW_STATE } from '@docket/config/src/item/head-review-state';
import type { MergedItemResponseDto } from '@docket/core/src/api-contract/types.gen';
import { Typography } from '@docket/ui/src/typography/Typography';

import { ReviewLine } from './ReviewLine';
import classes from './ReviewProblem.module.scss';

export interface ReviewProblemProps {
  headReview: MergedItemResponseDto['headReview'];
  reviewUrl: string | null;
  isMergedPast: boolean;
  isNotReadable: boolean;
}

/** What is wrong with the review of the merged commit, and one link to it. */
export const ReviewProblem: FC<ReviewProblemProps> = ({
  headReview,
  reviewUrl,
  isMergedPast,
  isNotReadable,
}) => {
  const translate = useTranslations(I18N_NAMESPACE.itemPage);

  if (!isMergedPast && !isNotReadable) {
    return null;
  }

  return (
    <div className={classes['problem']}>
      {isNotReadable && (
        <Typography variant="text">
          {headReview?.state === HEAD_REVIEW_STATE.NotReadable
            ? translate('merged.problem.verdictNotReadable')
            : translate('requirements.notReadable')}
        </Typography>
      )}
      {isMergedPast && (
        <Typography variant="text">
          {headReview === null
            ? translate('merged.problem.notReviewed')
            : translate('merged.problem.changesRequested')}
        </Typography>
      )}
      {reviewUrl !== null && <ReviewLine url={reviewUrl} />}
    </div>
  );
};
