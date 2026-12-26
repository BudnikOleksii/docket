import type { FC, Ref } from 'react';

import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { Button, BUTTON_VARIANT } from '@docket/ui/src/button/Button';
import { Typography } from '@docket/ui/src/typography/Typography';

import type { ApproveButton as ButtonState } from '../lib/get-approve-state';

import { APPROVE_BUTTON } from '../lib/get-approve-state';
import classes from './ItemApproval.module.scss';
import { getShortSha, renderSha } from './render-sha';

export interface ApproveButtonProps {
  state: ButtonState;
  ref: Ref<HTMLButtonElement>;
  onApprove: (headSha: string) => void;
}

/** One element for every state, because it keeps the focus from one to the next. */
export const ApproveButton: FC<ApproveButtonProps> = ({ state, ref, onApprove }) => {
  const translate = useTranslations(I18N_NAMESPACE.itemApprove);

  const renderText = () => {
    if (!('headSha' in state)) {
      return translate('waitsForGitHub');
    }

    return translate.rich(state.kind === APPROVE_BUTTON.Running ? 'running' : 'approve', {
      sha: getShortSha(state.headSha),
      code: renderSha,
    });
  };

  const handleClick = (): void => {
    if (state.kind === APPROVE_BUTTON.Ready) {
      onApprove(state.headSha);
    }
  };

  return (
    <>
      <Button
        ref={ref}
        aria-disabled={state.kind !== APPROVE_BUTTON.Ready}
        className={classes['button']}
        variant={BUTTON_VARIANT.Primary}
        onClick={handleClick}
      >
        <span>{renderText()}</span>
      </Button>
      {state.kind === APPROVE_BUTTON.WaitsForReview && (
        <Typography className={classes['muted']} variant="note">
          {translate('waitsForReview')}
        </Typography>
      )}
    </>
  );
};
