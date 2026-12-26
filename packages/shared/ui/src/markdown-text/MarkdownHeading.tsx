import type { FC, PropsWithChildren } from 'react';

import type { HeadingLevel } from './heading-list';

import { HEADING_LIST } from './heading-list';
import classes from './MarkdownText.module.scss';

const DEEPEST_ELEMENT = 'h6';

export type MarkdownHeadingProps = PropsWithChildren<{
  level: HeadingLevel;
  startLevel: HeadingLevel;
}>;

export const MarkdownHeading: FC<MarkdownHeadingProps> = ({ level, startLevel, children }) => {
  const Element =
    HEADING_LIST.find((heading) => heading.level === level)?.element ?? DEEPEST_ELEMENT;

  return (
    <Element className={classes[level === startLevel ? 'highestHeading' : 'heading']}>
      {children}
    </Element>
  );
};
