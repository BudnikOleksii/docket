import type { FC, PropsWithChildren } from 'react';

import { useId } from 'react';

import classes from './MarkdownText.module.scss';

export type MarkdownTaskLineProps = PropsWithChildren<{ isTicked: boolean }>;

export const MarkdownTaskLine: FC<MarkdownTaskLineProps> = ({ isTicked, children }) => {
  const lineId = useId();

  return (
    <>
      <input
        disabled
        readOnly
        aria-labelledby={lineId}
        checked={isTicked}
        className={classes['box']}
        type="checkbox"
      />
      <div id={lineId}>{children}</div>
    </>
  );
};
