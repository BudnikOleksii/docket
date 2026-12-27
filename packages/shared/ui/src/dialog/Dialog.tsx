import type { FC, PropsWithChildren, RefObject, SyntheticEvent } from 'react';

import { useId, useLayoutEffect, useRef } from 'react';

import { Button } from '../button/Button';
import { Typography } from '../typography/Typography';
import classes from './Dialog.module.scss';

export type DialogProps = PropsWithChildren<{
  title: string;
  closeLabel: string;
  /** The control that gets the focus when the dialog opens. */
  focusRef: RefObject<HTMLElement | null>;
  /** Render no dialog after it. */
  onClose: () => void;
}>;

/** It is open for as long as it is rendered. The browser keeps the page behind it out of reach. */
export const Dialog: FC<DialogProps> = ({ title, closeLabel, focusRef, onClose, children }) => {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Before the element is removed, because only `close()` gives the focus back.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    focusRef.current?.focus();

    return () => {
      dialog?.close();
    };
  }, [focusRef]);

  const handleClose = (event: SyntheticEvent<HTMLDialogElement>): void => {
    // The event comes late: in strict mode the dialog is open again by then.
    if (!event.currentTarget.open) {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className={classes['dialog']}
      onClose={handleClose}
    >
      <div className={classes['content']}>
        <div className={classes['head']}>
          <Typography id={titleId} variant="section">
            {title}
          </Typography>
          <Button variant="outline" onClick={onClose}>
            {closeLabel}
          </Button>
        </div>
        {children}
      </div>
    </dialog>
  );
};
