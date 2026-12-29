import type { FC } from 'react';

import { useRef } from 'react';
import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { RepositoryName } from '@docket/config/src/repository/repository-name';
import { Button, BUTTON_VARIANT } from '@docket/ui/src/button/Button';
import { Dialog } from '@docket/ui/src/dialog/Dialog';
import { Typography } from '@docket/ui/src/typography/Typography';

import classes from './RepositoryManage.module.scss';
import { RepositoryText } from './RepositoryText';

export interface RemovalDialogProps {
  repository: RepositoryName;
  onClose: () => void;
  onConfirm: () => void;
}

export const RemovalDialog: FC<RemovalDialogProps> = ({ repository, onClose, onConfirm }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.repositoryManage}.removal`);
  const name = <RepositoryText repository={repository} />;
  const confirmRef = useRef<HTMLButtonElement>(null);

  return (
    <Dialog
      closeLabel={translate('cancel')}
      focusRef={confirmRef}
      title={translate('title')}
      onClose={onClose}
    >
      <Typography className={classes['explanation']} variant="text">
        {translate.rich('explanation', { repository: () => name })}
      </Typography>
      <Button ref={confirmRef} variant={BUTTON_VARIANT.Primary} onClick={onConfirm}>
        {translate('remove')}
      </Button>
    </Dialog>
  );
};
