import type { ChangeEvent, FC } from 'react';

import classes from './Checkbox.module.scss';

export interface CheckboxProps {
  /** The id of the text that names it. */
  labelledBy: string;
  isChecked: boolean;
  onChange: (isChecked: boolean) => void;
}

/** It stands before a text and lines up with its first line. */
export const Checkbox: FC<CheckboxProps> = ({ labelledBy, isChecked, onChange }) => {
  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    onChange(event.target.checked);
  };

  return (
    <label className={classes['area']}>
      <input
        aria-labelledby={labelledBy}
        checked={isChecked}
        className={classes['input']}
        type="checkbox"
        onChange={handleChange}
      />
    </label>
  );
};
