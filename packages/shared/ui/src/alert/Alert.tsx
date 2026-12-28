import type { FC, PropsWithChildren, Ref } from 'react';

import type { ObjectValuesUnion } from '@docket/core/src/primitives/utility-types/object-values-union';

import { Button } from '../button/Button';
import { joinClassNames } from '../class-names/join-class-names';
import classes from './Alert.module.scss';

export const ALERT_TONE = {
  Success: 'success',
  Warning: 'warning',
  Error: 'error',
} as const;

export type AlertTone = ObjectValuesUnion<typeof ALERT_TONE>;

export type AlertProps = PropsWithChildren<{
  tone: AlertTone;
  action?: { label: string; onClick: () => void };
  /** With it a page can move the focus to the message. */
  ref?: Ref<HTMLDivElement> | undefined;
}>;

const ROLE_BY_TONE = {
  [ALERT_TONE.Success]: 'status',
  [ALERT_TONE.Warning]: 'status',
  [ALERT_TONE.Error]: 'alert',
} as const;

const ONLY_BY_THE_PAGE = -1;

export const Alert: FC<AlertProps> = ({ tone, action, ref, children }) => {
  const handleClick = (): void => {
    action?.onClick();
  };

  return (
    <div
      ref={ref}
      className={joinClassNames(classes['alert'], classes[tone])}
      role={ROLE_BY_TONE[tone]}
      tabIndex={ref === undefined ? undefined : ONLY_BY_THE_PAGE}
    >
      <span>{children}</span>
      {action !== undefined && (
        <Button className={classes['button']} variant="outline" onClick={handleClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
};
