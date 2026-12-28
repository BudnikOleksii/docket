import type { FC } from 'react';

import { useEffect, useRef } from 'react';
import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { Button, BUTTON_VARIANT } from '@docket/ui/src/button/Button';
import { Dialog } from '@docket/ui/src/dialog/Dialog';
import { Typography } from '@docket/ui/src/typography/Typography';

import type { OpenIssue } from './use-issues';

import { CREATE_BUTTON } from '../lib/get-form-state';
import { checkCanCreate } from '../lib/get-issue-message';
import { IssueAlert } from './IssueAlert';
import classes from './IssueCreate.module.scss';
import { IssueForm } from './IssueForm';

export interface IssueDialogProps {
  issue: OpenIssue;
}

const BUTTON_KEY_BY_STATE = {
  [CREATE_BUTTON.Running]: 'running',
  [CREATE_BUTTON.WaitsForGitHub]: 'waitsForGitHub',
  [CREATE_BUTTON.WaitsForText]: 'create',
  [CREATE_BUTTON.Ready]: 'create',
} as const;

export const IssueDialog: FC<IssueDialogProps> = ({ issue }) => {
  const translate = useTranslations(I18N_NAMESPACE.issueCreate);
  const { button, message, pullRequestUrl, isWholeRow, send, close } = issue;
  const titleRef = useRef<HTMLInputElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const canCreate = checkCanCreate(message);

  useEffect(() => {
    // The button that had the focus is gone.
    if (!canCreate && document.activeElement === document.body) {
      alertRef.current?.focus();
    }
  }, [canCreate]);

  return (
    <Dialog
      closeLabel={translate('close')}
      focusRef={titleRef}
      title={translate('title')}
      onClose={close}
    >
      <div className={classes['form']}>
        <IssueForm issue={issue} titleRef={titleRef} />
        {message !== undefined && (
          <IssueAlert ref={alertRef} message={message} pullRequestUrl={pullRequestUrl} />
        )}
        {canCreate && (
          <>
            <Button
              aria-disabled={button !== CREATE_BUTTON.Ready}
              variant={BUTTON_VARIANT.Primary}
              onClick={send}
            >
              {translate(BUTTON_KEY_BY_STATE[button])}
            </Button>
            <Typography className={classes['muted']} variant="note">
              {translate(isWholeRow ? 'explanation.row' : 'explanation.question')}
            </Typography>
          </>
        )}
      </div>
    </Dialog>
  );
};
