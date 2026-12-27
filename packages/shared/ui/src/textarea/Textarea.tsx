import type { ComponentProps, FC } from 'react';

import { useId } from 'react';

import { joinClassNames } from '../class-names/join-class-names';
import { Typography } from '../typography/Typography';
import classes from './Textarea.module.scss';

export interface TextareaProps extends Omit<
  ComponentProps<'textarea'>,
  'aria-describedby' | 'children' | 'id'
> {
  label: string;
  /** About the text in it. */
  note?: string | undefined;
}

/** With `readOnly` it keeps the focus, which `disabled` would take from it. */
export const Textarea: FC<TextareaProps> = ({ label, note, className, ...props }) => {
  const id = useId();
  const noteId = useId();

  return (
    <div className={joinClassNames(classes['field'], className)}>
      <label className={classes['label']} htmlFor={id}>
        {label}
      </label>
      <textarea
        {...props}
        aria-describedby={note === undefined ? undefined : noteId}
        className={classes['textarea']}
        id={id}
      />
      {note !== undefined && (
        <Typography id={noteId} variant="note">
          {note}
        </Typography>
      )}
    </div>
  );
};
