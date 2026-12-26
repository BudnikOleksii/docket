import type { FC, HTMLAttributes, RefCallback } from 'react';

import { joinClassNames } from '../class-names/join-class-names';
import classes from './Typography.module.scss';

const DEFAULT_ELEMENT_BY_VARIANT = {
  title: 'h1',
  section: 'h2',
  cardTitle: 'h3',
  text: 'p',
  note: 'p',
  code: 'code',
} as const;

export type TypographyVariant = keyof typeof DEFAULT_ELEMENT_BY_VARIANT;

export type TypographyElement = 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div' | 'code';

export interface TypographyProps extends HTMLAttributes<HTMLElement> {
  variant: TypographyVariant;
  as?: TypographyElement;
  /** A function, because the element is not known here. */
  ref?: RefCallback<HTMLElement>;
}

export const Typography: FC<TypographyProps> = ({ variant, as, className, ...props }) => {
  const Element = as ?? DEFAULT_ELEMENT_BY_VARIANT[variant];

  return (
    <Element
      {...props}
      className={joinClassNames(classes['typography'], classes[variant], className)}
    />
  );
};
