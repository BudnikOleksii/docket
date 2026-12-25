import type { FC } from 'react';

import { WAITING_REASON_CODE } from '@docket/config/src/queue/waiting-reason-code';
import type { WaitingItemDto } from '@docket/core/src/api-contract/types.gen';
import { Badge, BADGE_TONE } from '@docket/ui/src/badge/Badge';
import { Typography } from '@docket/ui/src/typography/Typography';

import type { ItemLinkProps } from './item-link-props';

import { checkIsPullRequest } from '../lib/check-is-pull-request';
import { GITHUB_LANGUAGE } from './github-language';
import classes from './WaitingCard.module.scss';
import { WaitingReasonText } from './WaitingReasonText';

export interface WaitingCardProps {
  item: WaitingItemDto;
  waitingTime: string;
  isRepositoryShown: boolean;
  ItemLink: FC<ItemLinkProps>;
}

const PART_SEPARATOR = ' · ';

export const WaitingCard: FC<WaitingCardProps> = ({
  item: { repository, number, title, url, reason },
  waitingTime,
  isRepositoryShown,
  ItemLink,
}) => {
  const reportSentence =
    reason.code === WAITING_REASON_CODE.AgentStopped ? reason.reportSentence : null;
  // Docket has no page for an issue and no answer to a question.
  const hasPage = reason.code !== WAITING_REASON_CODE.QuestionToAnswer && checkIsPullRequest(url);

  return (
    <div className={isRepositoryShown ? classes['stacked'] : classes['card']}>
      <Typography as="span" className={classes['number']} variant="code">
        {isRepositoryShown ? `${repository.name} #${number}` : `#${number}`}
      </Typography>
      <div className={classes['content']}>
        {hasPage ? (
          <ItemLink className={classes['title']} number={number} repository={repository}>
            <WaitingReasonText reason={reason} />
          </ItemLink>
        ) : (
          <a className={classes['title']} href={url}>
            <WaitingReasonText reason={reason} />
          </a>
        )}
        <Typography className={classes['detail']} variant="text">
          <span lang={GITHUB_LANGUAGE}>{title}</span>
          {reportSentence !== null && (
            <>
              {PART_SEPARATOR}
              <span lang={GITHUB_LANGUAGE}>{`“${reportSentence}”`}</span>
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
