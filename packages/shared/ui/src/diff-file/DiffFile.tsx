import type { FC, PropsWithChildren, ReactNode } from 'react';

import type { DiffHunk } from './parse-diff';

import { Disclosure } from '../disclosure/Disclosure';
import classes from './DiffFile.module.scss';
import { DiffTable } from './DiffTable';
import { parseDiff } from './parse-diff';

/** The children are shown when there is no diff that can be read. */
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
  renderHunkTitle: (hunk: Pick<DiffHunk, 'context' | 'firstLine'>) => ReactNode;
}>;

const PATH_SEPARATOR = ' → ';

export const DiffFile: FC<DiffFileProps> = ({
  path,
  previousPath = null,
  addedCount,
  deletedCount,
  diff,
  language,
  renderHunkTitle,
  children,
}) => {
  const hunkList = diff === null ? undefined : parseDiff(diff);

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
                  <span>{previousPath}</span>
                  {PATH_SEPARATOR}
                </>
              )}
              <span>{path}</span>
            </span>{' '}
            <span className={classes['counts']}>{`+${addedCount} −${deletedCount}`}</span>
          </>
        }
        toggleClassName={classes['head']}
      >
        {hunkList === undefined ? (
          <div className={classes['fallback']}>{children}</div>
        ) : (
          <DiffTable hunkList={hunkList} language={language} renderHunkTitle={renderHunkTitle} />
        )}
      </Disclosure>
    </div>
  );
};
