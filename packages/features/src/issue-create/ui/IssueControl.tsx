import type { FC, MouseEvent } from 'react';

import { useId } from 'react';
import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { Button, BUTTON_VARIANT } from '@docket/ui/src/button/Button';

import type { ItemIssue } from './use-issues';

import { getIssueUrl } from '../lib/get-issue-url';
import classes from './IssueCreate.module.scss';

export interface IssueControlProps {
  issue: ItemIssue;
  /** The id of the question, which is then a part of the name of the button. */
  questionId?: string | undefined;
}

/** "Issue", which opens the dialog, or the link to the issue that is there. */
export const IssueControl: FC<IssueControlProps> = ({ issue, questionId }) => {
  const translate = useTranslations(I18N_NAMESPACE.issueCreate);
  const buttonId = useId();
  const { issueNumber, pullRequestUrl, linkRef, open } = issue;

  const handleClick = ({ currentTarget }: MouseEvent<HTMLButtonElement>): void => {
    // Safari gives a clicked button no focus, and the dialog could not give it back.
    currentTarget.focus({ preventScroll: true });
    open(currentTarget);
  };

  return issueNumber === null ? (
    <Button
      aria-labelledby={questionId === undefined ? undefined : `${buttonId} ${questionId}`}
      id={buttonId}
      variant={BUTTON_VARIANT.Outline}
      onClick={handleClick}
    >
      {translate('open')}
    </Button>
  ) : (
    <a ref={linkRef} className={classes['link']} href={getIssueUrl(pullRequestUrl, issueNumber)}>
      {translate('link', { number: `${issueNumber}` })}
    </a>
  );
};
