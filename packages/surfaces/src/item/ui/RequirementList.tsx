import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { REVIEW_ITEM_GROUP } from '@docket/config/src/item/review-item-group';
import type { ReviewItemDto } from '@docket/core/src/api-contract/types.gen';
import { GITHUB_LANGUAGE } from '@docket/entities/src/item/ui/github-language';
import { Disclosure } from '@docket/ui/src/disclosure/Disclosure';
import { ItemList } from '@docket/ui/src/item-list/ItemList';

import classes from './RequirementList.module.scss';
import { useListedItem } from './use-listed-item';

export interface RequirementListProps {
  itemList: readonly ReviewItemDto[];
}

const EMPTY_LENGTH = 0;

/** What the owner has to look at, and the rest folded. */
export const RequirementList: FC<RequirementListProps> = ({ itemList }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.itemPage}.requirements`);
  const getListedItem = useListedItem();
  const visibleList = itemList.filter(({ group }) => group !== REVIEW_ITEM_GROUP.Rest);
  const restList = itemList.filter(({ group }) => group === REVIEW_ITEM_GROUP.Rest);

  return (
    <div className={classes['list']}>
      {visibleList.length > EMPTY_LENGTH && (
        <ItemList itemList={visibleList.map(getListedItem)} language={GITHUB_LANGUAGE} />
      )}
      {restList.length > EMPTY_LENGTH && (
        <Disclosure label={translate('rest', { count: restList.length })}>
          <ItemList itemList={restList.map(getListedItem)} language={GITHUB_LANGUAGE} />
        </Disclosure>
      )}
    </div>
  );
};
