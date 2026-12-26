import type { Tokens } from 'marked';
import type { FC } from 'react';

import { MarkdownTokens } from '../markdown-line/MarkdownTokens';
import classes from './MarkdownText.module.scss';

const EMPTY_TEXT = '';

export interface MarkdownTableProps {
  headCellList: readonly Tokens.TableCell[];
  rowList: readonly (readonly Tokens.TableCell[])[];
}

interface Column {
  key: string;
  className: string | undefined;
}

export const MarkdownTable: FC<MarkdownTableProps> = ({ headCellList, rowList }) => {
  const columnList = headCellList.map(({ align }, index): Column => ({
    key: `column-${index}`,
    className: align === null ? undefined : classes[align],
  }));
  const keyedRowList = rowList.map((cellList, index) => ({ key: `row-${index}`, cellList }));

  return (
    <div className={classes['scroll']} tabIndex={0}>
      <table>
        <thead>
          <tr>
            {columnList.map(({ key, className }, index) => {
              const cell = headCellList[index];
              const isEmpty = cell === undefined || cell.text.trim() === EMPTY_TEXT;

              return isEmpty ? (
                <td key={key} />
              ) : (
                <th key={key} className={className} scope="col">
                  <MarkdownTokens tokenList={cell.tokens} />
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {keyedRowList.map(({ key: rowKey, cellList }) => (
            <tr key={rowKey}>
              {columnList.map(({ key, className }, index) => (
                <td key={key} className={className}>
                  <MarkdownTokens tokenList={cellList[index]?.tokens} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
