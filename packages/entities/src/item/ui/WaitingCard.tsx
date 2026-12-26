import type { FC, Ref } from 'react';

import { WAITING_REASON_CODE } from '@docket/config/src/queue/waiting-reason-code';
import type { WaitingItemDto } from '@docket/core/src/api-contract/types.gen';
import { Badge, BADGE_TONE } from '@docket/ui/src/badge/Badge';
import { MarkedText } from '@docket/ui/src/hidden-characters/MarkedText';
import { MarkdownLine } from '@docket/ui/src/markdown-line/MarkdownLine';
import { Typography } from '@docket/ui/src/typography/Typography';

import type { ItemLinkProps } from './item-link-props';

import { GITHUB_LANGUAGE } from './github-language';
import classes from './WaitingCard.module.scss';
import { WaitingReasonText } from './WaitingReasonText';

export interface WaitingCardProps {
  item: WaitingItemDto;
  waitingTime: string;
  isRepositoryShown: boolean;
  ItemLink: FC<ItemLinkProps>;
  titleRef?: Ref<HTMLAnchorElement> | undefined;
}

const PART_SEPARATOR = ' · ';

export const WaitingCard: FC<WaitingCardProps> = ({
  item: { repository, number, title, reason },
  waitingTime,
  isRepositoryShown,
  ItemLink,
  titleRef,
}) => {
  const reportSentence =
    reason.code === WAITING_REASON_CODE.AgentStopped ? reason.reportSentence : null;

  return (
    <div className={isRepositoryShown ? classes['stacked'] : classes['card']}>
      <Typography as="span" className={classes['number']} variant="code">
        {isRepositoryShown ? `${repository.name} #${number}` : `#${number}`}
      </Typography>
      <div className={classes['content']}>
        <ItemLink
          ref={titleRef}
          className={classes['title']}
          number={number}
          repository={repository}
        >
          <WaitingReasonText reason={reason} />
        </ItemLink>
        <Typography className={classes['detail']} variant="text">
          <span lang={GITHUB_LANGUAGE}>
            <MarkedText text={title} />
          </span>
          {reportSentence !== null && (
            <>
              {PART_SEPARATOR}
              <span lang={GITHUB_LANGUAGE}>
                “<MarkdownLine isWithoutLinks text={reportSentence} />”
              </span>
            </>
          )}
        </Typography>
      </div>
      <div className={classes['time']}>
        <Badge tone={BADGE_TONE.Waiting}>{waitingTime}</Badge>
      </div>
    </div>
  );
};
