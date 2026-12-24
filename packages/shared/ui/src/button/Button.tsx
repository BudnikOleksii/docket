import type { ComponentProps, FC } from 'react';

import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

import { joinClassNames } from '../class-names/join-class-names';
import classes from './Button.module.scss';

export const BUTTON_VARIANT = {
  Primary: 'primary',
  Outline: 'outline',
} as const;

export type ButtonVariant = ObjectValuesUnion<typeof BUTTON_VARIANT>;

type ButtonElementProps = ComponentProps<'button'> & { href?: never };
type LinkElementProps = ComponentProps<'a'> & { href: string };

export type ButtonProps = { variant: ButtonVariant } & (ButtonElementProps | LinkElementProps);

export const Button: FC<ButtonProps> = ({ variant, className, ...props }) => {
  const buttonClassName = joinClassNames(classes['button'], classes[variant], className);

  if (props.href === undefined) {
    return <button {...props} className={buttonClassName} type={props.type ?? 'button'} />;
  }

  return <a {...props} className={buttonClassName} />;
};
