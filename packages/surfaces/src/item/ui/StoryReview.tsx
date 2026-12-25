import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { REVIEW_ITEM_GROUP } from '@docket/config/src/item/review-item-group';
import { STORY_REVIEW_STATE } from '@docket/config/src/item/story-review-state';
import { WAITING_REASON_CODE } from '@docket/config/src/queue/waiting-reason-code';
import type { ItemResponseDto } from '@docket/core/src/api-contract/types.gen';
import { Typography } from '@docket/ui/src/typography/Typography';

import { RequirementList } from './RequirementList';
import { ReviewLine } from './ReviewLine';
import classes from './StoryReview.module.scss';

export interface StoryReviewProps {
  item: Pick<ItemResponseDto, 'reason' | 'storyReview'>;
  /** The page has one part above the risky lines and one below them. */
  place: 'above' | 'below';
}

const EMPTY_LENGTH = 0;

export const StoryReview: FC<StoryReviewProps> = ({ item: { reason, storyReview }, place }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.itemPage}.requirements`);
  const isAbove = place === 'above';
  const isDeviationToAccept = reason?.code === WAITING_REASON_CODE.DeviationToAccept;
  const itemList = storyReview.itemList.filter(
    ({ group }) => isAbove === (isDeviationToAccept && group === REVIEW_ITEM_GROUP.Deviated),
  );
  const isNotReadableHere =
    storyReview.state === STORY_REVIEW_STATE.NotReadable && isAbove === isDeviationToAccept;

  if (itemList.length === EMPTY_LENGTH && !isNotReadableHere) {
    return null;
  }

  return (
    <div className={classes['part']}>
      <ReviewLine url={storyReview.url}>
        {isNotReadableHere ? (
          <Typography variant="text">{translate('notReadable')}</Typography>
        ) : (
          <Typography variant="section">{translate(isAbove ? 'deviated' : 'all')}</Typography>
        )}
      </ReviewLine>
      {!isNotReadableHere && <RequirementList itemList={itemList} />}
    </div>
  );
};
