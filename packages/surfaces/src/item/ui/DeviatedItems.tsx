import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { REVIEW_ITEM_GROUP } from '@docket/config/src/item/review-item-group';
import type { MergedItemResponseDto } from '@docket/core/src/api-contract/types.gen';
import { Typography } from '@docket/ui/src/typography/Typography';

import { RequirementList } from './RequirementList';
import { ReviewLine } from './ReviewLine';

export type DeviatedItemsProps = Pick<MergedItemResponseDto, 'storyReview'>;

export const DeviatedItems: FC<DeviatedItemsProps> = ({ storyReview: { url, itemList } }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.itemPage}.requirements`);

  return (
    <section>
      <ReviewLine url={url}>
        <Typography variant="section">{translate('deviated')}</Typography>
      </ReviewLine>
      <RequirementList
        itemList={itemList.filter(({ group }) => group === REVIEW_ITEM_GROUP.Deviated)}
      />
    </section>
  );
};
