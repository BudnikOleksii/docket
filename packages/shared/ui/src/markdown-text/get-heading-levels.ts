import type { HeadingLevel } from './heading-list';

import { HEADING_LIST } from './heading-list';

const DEEPEST_LEVEL: HeadingLevel = 6;

/** The level of each heading: the start level plus the number of headings that are open before it. */
export const getHeadingLevels = (
  depthList: readonly number[],
  startLevel: HeadingLevel,
): HeadingLevel[] => {
  const levelList = HEADING_LIST.map(({ level }) => level).filter((level) => level >= startLevel);
  let openDepthList: number[] = [];

  return depthList.map((depth) => {
    openDepthList = openDepthList.filter((openDepth) => openDepth < depth);
    const level = levelList[openDepthList.length] ?? DEEPEST_LEVEL;
    openDepthList.push(depth);

    return level;
  });
};
