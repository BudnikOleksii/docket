import type { FC, ReactNode } from 'react';

import type { DiffHunk } from './parse-diff';

import { joinClassNames } from '../class-names/join-class-names';
import { MarkedText } from '../hidden-characters/MarkedText';
import classes from './DiffTable.module.scss';
import { DIFF_LINE_KIND } from './parse-diff';

export interface HunkTitle {
  firstLine: number;
  /** It already has its marks; `null` when the hunk names nothing around it. */
  context: ReactNode;
}

export interface DiffTableProps {
  hunkList: readonly DiffHunk[];
  language: string | undefined;
  renderHunkTitle: (title: HunkTitle) => ReactNode;
}

const COLUMN_COUNT = 3;
const SIGN_BY_KIND = {
  [DIFF_LINE_KIND.Added]: '+',
  [DIFF_LINE_KIND.Deleted]: '−',
  [DIFF_LINE_KIND.Unchanged]: '',
};

export const DiffTable: FC<DiffTableProps> = ({ hunkList, language, renderHunkTitle }) => (
  <table className={classes['table']}>
    <colgroup>
      <col className={classes['numberColumn']} />
      <col className={classes['signColumn']} />
      <col />
    </colgroup>
    {hunkList.map((hunk) => (
      <tbody key={`${hunk.firstLine} ${hunk.context}`}>
        <tr>
          <td className={classes['hunk']} colSpan={COLUMN_COUNT}>
            {renderHunkTitle({
              firstLine: hunk.firstLine,
              context:
                hunk.context === '' ? null : (
                  <MarkedText isEveryCharacterMarked text={hunk.context} />
                ),
            })}
          </td>
        </tr>
        {hunk.lineList.map(({ kind, number, text }) => (
          <tr key={`${kind} ${number}`} className={classes[kind]}>
            <td className={joinClassNames(classes['gutter'], classes['number'])}>{number}</td>
            <td className={classes['gutter']}>{SIGN_BY_KIND[kind]}</td>
            <td className={classes['text']} lang={language}>
              <MarkedText isEveryCharacterMarked text={text} />
            </td>
          </tr>
        ))}
      </tbody>
    ))}
  </table>
);
