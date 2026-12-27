import type { FC, PropsWithChildren, ReactNode } from 'react';

import classes from './DecisionPanel.module.scss';

export type DecisionPanelProps = PropsWithChildren<{
  /** What the user can do. Without it the content has the whole width. */
  action: ReactNode;
  /** What the action does; only the column has room for it. */
  explanation?: ReactNode;
  /** Something else that the user can do, after the action and its explanation. */
  otherAction?: ReactNode;
}>;

/**
 * The content of a page with its action: a column on a wide window, a bar at the bottom on a narrow
 * one. The page around it has the padding of `--space-16` at its sides and `--space-64` below.
 */
export const DecisionPanel: FC<DecisionPanelProps> = ({
  action,
  explanation,
  otherAction,
  children,
}) => {
  const hasAction = [action, otherAction].some((part) => part !== null && part !== undefined);

  return (
    <div className={hasAction ? classes['layout'] : undefined}>
      <div className={hasAction ? classes['content'] : undefined}>{children}</div>
      {hasAction && (
        <div className={classes['panel']}>
          {action}
          {Boolean(explanation) && <div className={classes['explanation']}>{explanation}</div>}
          {otherAction}
        </div>
      )}
    </div>
  );
};
