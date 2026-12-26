import type { FC, ReactNode } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { ItemResponseDto } from '@docket/core/src/api-contract/types.gen';
import { GITHUB_LANGUAGE } from '@docket/entities/src/item/ui/github-language';
import { WaitingReasonText } from '@docket/entities/src/item/ui/WaitingReasonText';
import { MarkedText } from '@docket/ui/src/hidden-characters/MarkedText';
import { Typography } from '@docket/ui/src/typography/Typography';

import classes from './ItemHead.module.scss';
import { ReviewText } from './ReviewText';

export interface ItemHeadProps {
  item: ItemResponseDto;
  now: Date;
}

const SHA_START = 0;
const SHORT_SHA_LENGTH = 7;

const renderCode = (text: ReactNode): ReactNode => (
  <Typography as="code" variant="code">
    {text}
  </Typography>
);

export const ItemHead: FC<ItemHeadProps> = ({ item, now }) => {
  const translate = useTranslations(I18N_NAMESPACE.itemPage);
  const { repository, number, title, headSha, reason, headReview, fileCount, lineCount } = item;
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
        <span>
          {translate.rich('commit', {
            sha: headSha.slice(SHA_START, SHORT_SHA_LENGTH),
            code: renderCode,
          })}
        </span>
        <span>
          <ReviewText now={now} review={headReview} />
        </span>
        <span>{translate('counts', { fileCount, lineCount })}</span>
      </div>
    </div>
  );
};
