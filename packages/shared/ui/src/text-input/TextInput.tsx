import type { ComponentProps, FC, ReactNode } from 'react';

import { useId } from 'react';

import { joinClassNames } from '../class-names/join-class-names';
import { Typography } from '../typography/Typography';
import classes from './TextInput.module.scss';

export interface TextInputProps extends Omit<
  ComponentProps<'input'>,
  'aria-describedby' | 'children' | 'id' | 'type'
> {
  label: string;
  /** About the text in it, also as its description. */
  note?: ReactNode;
}

/** One line. With `readOnly` it keeps the focus, which `disabled` would take from it. */
export const TextInput: FC<TextInputProps> = ({ label, note, className, ...props }) => {
  const id = useId();
  const noteId = useId();

  return (
    <div className={joinClassNames(classes['field'], className)}>
      <label className={classes['label']} htmlFor={id}>
        {label}
      </label>
      <input
        {...props}
        aria-describedby={note === undefined ? undefined : noteId}
        className={classes['input']}
        id={id}
        type="text"
      />
      {note !== undefined && (
        <Typography id={noteId} variant="note">
          {note}
        </Typography>
      )}
    </div>
  );
};
