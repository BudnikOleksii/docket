import type { FC, PropsWithChildren } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { StoryReviewDto } from '@docket/core/src/api-contract/types.gen';

import classes from './ReviewLine.module.scss';

export type ReviewLineProps = PropsWithChildren<Pick<StoryReviewDto, 'url'>>;

/** What it is given and the link to the whole review next to it. */
export const ReviewLine: FC<ReviewLineProps> = ({ url, children }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.itemPage}.requirements`);

  return (
    <div className={classes['line']}>
      {children}
      {url !== null && <a href={url}>{translate('review')}</a>}
    </div>
  );
};
