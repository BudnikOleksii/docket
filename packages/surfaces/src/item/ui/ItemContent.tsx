import type { FC } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { ITEM_STATE } from '@docket/config/src/item/item-state';
import type { ItemAnswer } from '@docket/core/src/ports/backend-api';
import type { ItemLinkProps } from '@docket/entities/src/item/ui/item-link-props';
import { MarkedText } from '@docket/ui/src/hidden-characters/MarkedText';
import { Typography } from '@docket/ui/src/typography/Typography';

import type { MergedContentProps } from './MergedContent';

import { AgentComment } from './AgentComment';
import { ItemHead } from './ItemHead';
import { ItemNotKnown } from './ItemNotKnown';
import { ItemSkeleton } from './ItemSkeleton';
import { MergedContent } from './MergedContent';
import { OpenIssueContent } from './OpenIssueContent';
import { RiskyLines } from './RiskyLines';
import { StoryReview } from './StoryReview';

export interface ItemContentProps {
  answer: ItemAnswer | undefined;
  /** The name and the number of the address, for as long as there is no answer. */
  name: string;
  number: string;
  isError: boolean;
  now: Date;
  onTick: MergedContentProps['onTick'];
  getIssue: MergedContentProps['getIssue'];
  ItemLink: FC<ItemLinkProps>;
}

export const ItemContent: FC<ItemContentProps> = ({
  answer,
  name,
  number,
  isError,
  now,
  onTick,
  getIssue,
  ItemLink,
}) => {
  const translate = useTranslations(I18N_NAMESPACE.itemPage);

  if (answer === undefined) {
    return (
      <>
        <Typography variant="title">
          <MarkedText text={translate('name', { repository: name, number })} />
        </Typography>
        {!isError && <ItemSkeleton number={number} />}
      </>
    );
  }

  if ('code' in answer) {
    return <ItemNotKnown name={name} number={number} repository={answer.repository} />;
  }

  if (answer.state === ITEM_STATE.OpenIssue) {
    return <OpenIssueContent ItemLink={ItemLink} issue={answer} />;
  }

  return answer.state === ITEM_STATE.Merged ? (
    <MergedContent getIssue={getIssue} item={answer} onTick={onTick} />
  ) : (
    <>
      <ItemHead item={answer} now={now} />
      <AgentComment comment={answer.agentComment} />
      <StoryReview item={answer} place="above" />
      <RiskyLines item={answer} />
      <StoryReview item={answer} place="below" />
    </>
  );
};
