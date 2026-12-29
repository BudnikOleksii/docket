import type { ReactElement } from 'react';

import { useId } from 'react';

import classes from './RadioGroup.module.scss';

export interface RadioOption<Value extends string> {
  value: Value;
  label: string;
  /** The language of the label, when it is not the one of the page. */
  lang?: string;
}

export interface RadioGroupProps<Value extends string> {
  title: string;
  optionList: readonly RadioOption<Value>[];
  /** The chosen option. */
  value: Value;
  /** Not called for the option that is already chosen. */
  onChange: (value: Value) => void;
}

/** The title looks like the one of a section and is no heading: it is the name of the group. */
export const RadioGroup = <Value extends string>({
  title,
  optionList,
  value: chosenValue,
  onChange,
}: RadioGroupProps<Value>): ReactElement => {
  const name = useId();

  return (
    <fieldset className={classes['group']}>
      <legend className={classes['title']}>{title}</legend>
      <div className={classes['options']}>
        {optionList.map(({ value, label, lang }) => (
          <label key={value} className={classes['option']} lang={lang}>
            <input
              checked={value === chosenValue}
              className={classes['input']}
              name={name}
              type="radio"
              value={value}
              onChange={() => {
                onChange(value);
              }}
            />
            <span className={classes['label']}>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
};
