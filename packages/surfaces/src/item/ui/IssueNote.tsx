import type { FC, PropsWithChildren } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { Typography } from '@docket/ui/src/typography/Typography';

import classes from './IssueNote.module.scss';

export type IssueNoteProps = PropsWithChildren<{ url: string }>;

/** What Docket does not know, and the link to the issue, where it may stand. */
export const IssueNote: FC<IssueNoteProps> = ({ url, children }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.itemPage}.openIssue`);

  return (
    <Typography className={classes['note']} variant="text">
      <span>{children}</span>
      <a href={url}>{translate('onGitHub')}</a>
    </Typography>
  );
};
