import type { FC, PropsWithChildren, ReactNode } from 'react';

import type { DiffTableProps } from './DiffTable';
import type { ParsedDiff } from './parse-diff';

import { Badge, BADGE_TONE } from '../badge/Badge';
import { Disclosure } from '../disclosure/Disclosure';
import { getHiddenCharacterCount } from '../hidden-characters/hidden-characters';
import { MarkedText } from '../hidden-characters/MarkedText';
import classes from './DiffFile.module.scss';
import { DiffTable } from './DiffTable';
import { DIFF_STATE, parseDiff } from './parse-diff';

/** The children are shown when there is no diff. */
export type DiffFileProps = PropsWithChildren<{
  path: string;
  /** The old path of a renamed file. */
  previousPath?: string | null;
  addedCount: number;
  deletedCount: number;
  /** The hunks of a unified diff. */
  diff: string | null;
  /** The language of the paths and of the lines. */
  language?: string;
  renderHunkTitle: DiffTableProps['renderHunkTitle'];
  /** The words for the head. The number is a lower bound when no line is shown. */
  getHiddenCharacterNote: (count: number, isLowerBound: boolean) => string;
  /** Stands in the place of the lines when the diff is only a part. */
  notCompleteContent: ReactNode;
}>;

const PATH_SEPARATOR = ' → ';
const NO_CHARACTER = 0;

const renderFallback = (
  state: Exclude<ParsedDiff['state'], typeof DIFF_STATE.Complete>,
  { children, notCompleteContent }: Pick<DiffFileProps, 'children' | 'notCompleteContent'>,
): ReactNode => (
  <div className={classes['fallback']}>
    {state === DIFF_STATE.None ? children : notCompleteContent}
  </div>
);

export const DiffFile: FC<DiffFileProps> = ({
  path,
  previousPath = null,
  addedCount,
  deletedCount,
  diff,
  language,
  renderHunkTitle,
  getHiddenCharacterNote,
  notCompleteContent,
  children,
}) => {
  const parsedDiff = parseDiff({ diff, addedCount, deletedCount });
  const hiddenCharacterCount = getHiddenCharacterCount({ path, previousPath, diff });

  return (
    <div className={classes['file']}>
      <Disclosure
        defaultOpen
        headingElement="h3"
        label={
          <>
            <span className={classes['path']} lang={language}>
              {previousPath !== null && (
                <>
                  <span>
                    <MarkedText isEveryCharacterMarked text={previousPath} />
                  </span>
                  {PATH_SEPARATOR}
                </>
              )}
              <span>
                <MarkedText isEveryCharacterMarked text={path} />
              </span>
            </span>{' '}
            <span className={classes['counts']}>{`+${addedCount} −${deletedCount}`}</span>
            {hiddenCharacterCount > NO_CHARACTER && (
              <>
                {' '}
                <span className={classes['note']}>
                  <Badge tone={BADGE_TONE.Waiting}>
                    {getHiddenCharacterNote(
                      hiddenCharacterCount,
                      parsedDiff.state !== DIFF_STATE.Complete,
                    )}
                  </Badge>
                </span>
              </>
            )}
          </>
        }
        toggleClassName={classes['head']}
      >
        {parsedDiff.state === DIFF_STATE.Complete ? (
          <DiffTable
            hunkList={parsedDiff.hunkList}
            language={language}
            renderHunkTitle={renderHunkTitle}
          />
        ) : (
          renderFallback(parsedDiff.state, { children, notCompleteContent })
        )}
      </Disclosure>
    </div>
  );
};
