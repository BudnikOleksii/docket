import type { FC, PropsWithChildren, ReactNode } from 'react';

import { useRef } from 'react';
import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { DecisionPanel } from '@docket/ui/src/decision-panel/DecisionPanel';
import { Typography } from '@docket/ui/src/typography/Typography';

import type { UseApprovalOptions } from './use-approval';

import { APPROVE_BUTTON } from '../lib/get-approve-state';
import { ApproveButton } from './ApproveButton';
import { FailureAlert } from './FailureAlert';
import classes from './ItemApproval.module.scss';
import { MovedNotice } from './MovedNotice';
import { useApproval } from './use-approval';

export type ItemApprovalProps = PropsWithChildren<
  UseApprovalOptions & {
    /** What else the user can do with the item. */
    otherAction?: ReactNode;
  }
>;

/**
 * The content of the page of an item, with the approval beside it when there is something to
 * approve. It remembers what this page showed, so another item needs another `key`.
 */
export const ItemApproval: FC<ItemApprovalProps> = ({ otherAction, children, ...options }) => {
  const translate = useTranslations(I18N_NAMESPACE.itemApprove);
  const { button, move, movedLabelState, failure, pullRequest, approve } = useApproval(options);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const hasButton = button.kind !== APPROVE_BUTTON.None;

  const handleTryAgain = (): void => {
    if (button.kind === APPROVE_BUTTON.Ready) {
      // The pressed button goes away with its alert.
      buttonRef.current?.focus();
      approve(button.headSha);
    }
  };

  const renderExplanation = (): ReactNode =>
    hasButton && (
      <Typography className={classes['muted']} variant="note">
        {translate('explanation')}
      </Typography>
    );

  const renderAction = (): ReactNode =>
    hasButton || move !== undefined ? (
      <>
        {pullRequest !== undefined && move !== undefined && (
          <MovedNotice labelState={movedLabelState} move={move} pullRequestUrl={pullRequest.url} />
        )}
        {pullRequest !== undefined && failure !== undefined && (
          <FailureAlert
            pullRequestUrl={pullRequest.url}
            refusal={failure.refusal}
            onTryAgain={button.kind === APPROVE_BUTTON.Ready ? handleTryAgain : undefined}
          />
        )}
        {hasButton && <ApproveButton ref={buttonRef} state={button} onApprove={approve} />}
      </>
    ) : null;

  return (
    <DecisionPanel
      action={renderAction()}
      explanation={renderExplanation()}
      otherAction={otherAction}
    >
      {children}
    </DecisionPanel>
  );
};
