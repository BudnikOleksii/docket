import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { ITEM_STATE } from '@docket/config/src/item/item-state';
import type { ItemAnswer } from '@docket/core/src/ports/backend-api';
import { Typography } from '@docket/ui/src/typography/Typography';

import { ItemHead } from './ItemHead';
import { ItemNotKnown } from './ItemNotKnown';
import { ItemSkeleton } from './ItemSkeleton';
import { MergedContent } from './MergedContent';
import { RiskyLines } from './RiskyLines';
import { StoryReview } from './StoryReview';

export interface ItemContentProps {
  answer: ItemAnswer | undefined;
  /** The name and the number of the address, for as long as there is no answer. */
  name: string;
  number: string;
  isError: boolean;
  now: Date;
}

export const ItemContent: FC<ItemContentProps> = ({ answer, name, number, isError, now }) => {
  const translate = useTranslations(I18N_NAMESPACE.itemPage);

  if (answer === undefined) {
    return (
      <>
        <Typography variant="title">{translate('name', { repository: name, number })}</Typography>
        {!isError && <ItemSkeleton number={number} />}
      </>
    );
  }

  if ('code' in answer || answer.state === ITEM_STATE.OpenIssue) {
    return <ItemNotKnown name={name} number={number} repository={answer.repository} />;
  }

  return answer.state === ITEM_STATE.Merged ? (
    <MergedContent item={answer} />
  ) : (
    <>
      <ItemHead item={answer} now={now} />
      <StoryReview item={answer} place="above" />
      <RiskyLines item={answer} />
      <StoryReview item={answer} place="below" />
    </>
  );
};
