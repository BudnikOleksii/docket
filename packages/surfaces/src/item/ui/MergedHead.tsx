import type { FC } from 'react';

import { useFormatter, useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { HEAD_REVIEW_STATE } from '@docket/config/src/item/head-review-state';
import type { MergedItemResponseDto } from '@docket/core/src/api-contract/types.gen';
import { DATA_TIME_FORMAT } from '@docket/entities/src/item/ui/data-time-format';
import { GITHUB_LANGUAGE } from '@docket/entities/src/item/ui/github-language';
import { ReasonText } from '@docket/entities/src/item/ui/ReasonText';
import { MarkedText } from '@docket/ui/src/hidden-characters/MarkedText';
import { Typography } from '@docket/ui/src/typography/Typography';

import classes from './ItemHead.module.scss';

export interface MergedHeadProps {
  item: MergedItemResponseDto;
}

const MESSAGE_KEY_BY_REVIEW_STATE = {
  [HEAD_REVIEW_STATE.Passed]: 'passed',
  [HEAD_REVIEW_STATE.ChangesRequested]: 'changesRequested',
  [HEAD_REVIEW_STATE.NotReadable]: 'notReadable',
} as const;

export const MergedHead: FC<MergedHeadProps> = ({ item }) => {
  const translate = useTranslations(I18N_NAMESPACE.itemPage);
  const format = useFormatter();
  const { repository, number, title, url, mergedAt, headReview, fileCount, lineCount } = item;
  const [firstReason, ...otherReasonList] = item.reasonList;
  const reviewKey = headReview === null ? 'none' : MESSAGE_KEY_BY_REVIEW_STATE[headReview.state];
  const titleText = (
    <span lang={GITHUB_LANGUAGE}>
      <MarkedText text={title} />
    </span>
  );

  return (
    <div className={classes['head']}>
      <Typography className={classes['title']} variant="title">
        {firstReason === undefined ? titleText : <ReasonText reason={firstReason} />}
      </Typography>
      {firstReason !== undefined && (
        <Typography className={classes['title']} variant="text">
          {titleText}
        </Typography>
      )}
      {otherReasonList.map((reason) => (
        <Typography key={reason.code} className={classes['title']} variant="text">
          <ReasonText reason={reason} />
        </Typography>
      ))}
      <div className={classes['facts']}>
        <Typography as="span" variant="code">
          {translate('name', { repository: repository.name, number: `${number}` })}
        </Typography>
        <span>
          {translate('merged.mergedAt', {
            time: format.dateTime(new Date(mergedAt), DATA_TIME_FORMAT),
          })}
        </span>
        <span>{translate(`merged.review.${reviewKey}`)}</span>
        <span>
          {lineCount === null
            ? translate('merged.fileCount', { count: fileCount })
            : translate('counts', { fileCount, lineCount })}
        </span>
        <a href={url}>{translate('file.open')}</a>
      </div>
    </div>
  );
};
