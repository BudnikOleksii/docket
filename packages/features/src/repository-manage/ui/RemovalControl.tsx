import type { FC, MouseEvent } from 'react';

import { useId, useState } from 'react';
import { useTranslations } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import { Button, BUTTON_VARIANT } from '@docket/ui/src/button/Button';

import type { Removal } from './use-removal';

import { RemovalDialog } from './RemovalDialog';

export interface RemovalControlProps {
  removal: Removal;
  /** The id of the element with the name of the repository, which is a part of the name of the button. */
  repositoryNameId: string;
}

/** "Remove", which asks before it does so. */
export const RemovalControl: FC<RemovalControlProps> = ({ removal, repositoryNameId }) => {
  const translate = useTranslations(`${I18N_NAMESPACE.repositoryManage}.removal`);
  const buttonId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const { isRunning, repository, send } = removal;

  const handleClick = ({ currentTarget }: MouseEvent<HTMLButtonElement>): void => {
    // Safari gives a clicked button no focus, and the dialog could not give it back.
    currentTarget.focus({ preventScroll: true });
    setIsOpen(true);
  };

  const handleClose = (): void => {
    setIsOpen(false);
  };

  const handleConfirm = (): void => {
    setIsOpen(false);
    send();
  };

  return (
    <>
      <Button
        aria-disabled={isRunning}
        aria-labelledby={`${buttonId} ${repositoryNameId}`}
        id={buttonId}
        variant={BUTTON_VARIANT.Outline}
        onClick={handleClick}
      >
        {translate(isRunning ? 'removing' : 'remove')}
      </Button>
      {isOpen && (
        <RemovalDialog repository={repository} onClose={handleClose} onConfirm={handleConfirm} />
      )}
    </>
  );
};
