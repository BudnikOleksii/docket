import type { FC } from 'react';

import { useFormatter, useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { OpenIssueResponseDto } from '@docket/core/src/api-contract/types.gen';
import { DATA_TIME_FORMAT } from '@docket/entities/src/item/ui/data-time-format';
import { GITHUB_LANGUAGE } from '@docket/entities/src/item/ui/github-language';
import type { ItemLinkProps } from '@docket/entities/src/item/ui/item-link-props';
import { WaitingReasonText } from '@docket/entities/src/item/ui/WaitingReasonText';
import { MarkedText } from '@docket/ui/src/hidden-characters/MarkedText';
import { Typography } from '@docket/ui/src/typography/Typography';

import classes from './ItemHead.module.scss';

export interface OpenIssueHeadProps {
  issue: OpenIssueResponseDto;
  ItemLink: FC<ItemLinkProps>;
}

export const OpenIssueHead: FC<OpenIssueHeadProps> = ({ issue, ItemLink }) => {
  const translate = useTranslations(I18N_NAMESPACE.itemPage);
  const format = useFormatter();
  const { repository, number, title, url, reason, waitingSince, pullRequest } = issue;
  const titleText = (
    <span lang={GITHUB_LANGUAGE}>
      <MarkedText text={title} />
    </span>
  );

  return (
    <div className={classes['head']}>
      <Typography className={classes['title']} variant="title">
        {reason === null ? titleText : <WaitingReasonText reason={reason} />}
      </Typography>
      {reason !== null && (
        <Typography className={classes['title']} variant="text">
          {titleText}
        </Typography>
      )}
      <div className={classes['facts']}>
        <Typography as="span" variant="code">
          {translate('name', { repository: repository.name, number: `${number}` })}
        </Typography>
        {waitingSince !== null && (
          <span>
            {translate('openIssue.waitingSince', {
              time: format.dateTime(new Date(waitingSince), DATA_TIME_FORMAT),
            })}
          </span>
        )}
        {pullRequest !== null && (
          <span className={classes['title']}>
            <ItemLink number={pullRequest.number} repository={repository}>
              {translate('openIssue.pullRequest', { number: `${pullRequest.number}` })}
            </ItemLink>{' '}
            <span lang={GITHUB_LANGUAGE}>
              <MarkedText text={pullRequest.title} />
            </span>
          </span>
        )}
        <a href={url}>{translate('file.open')}</a>
      </div>
    </div>
  );
};
