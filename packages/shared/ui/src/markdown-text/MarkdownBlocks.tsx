import type { Token, Tokens } from 'marked';
import type { FC, ReactNode } from 'react';

import { Fragment } from 'react';

import type { HeadingLevel } from './heading-list';

import { getTokenOffsets } from '../markdown-line/get-token-offsets';
import { MarkdownTokens } from '../markdown-line/MarkdownTokens';
import { checkHasExtraCells } from './check-has-extra-cells';
import { checkIsShown } from './check-is-shown';
import { getNumberColumnWidth } from './get-number-column-width';
import { MarkdownHeading } from './MarkdownHeading';
import { MarkdownTable } from './MarkdownTable';
import { MarkdownTaskLine } from './MarkdownTaskLine';
import classes from './MarkdownText.module.scss';
import { splitTaskItem } from './split-task-item';

export interface MarkdownBlocksProps {
  tokenList: readonly Token[] | undefined;
  startHeadingLevel: HeadingLevel;
  levelByHeading: ReadonlyMap<Token, HeadingLevel>;
}

const NO_TOKENS: readonly Token[] = [];

const renderAsWritten = (raw: string): ReactNode => (
  <p className={classes['raw']}>{raw.trimEnd()}</p>
);

export const MarkdownBlocks: FC<MarkdownBlocksProps> = ({
  tokenList = NO_TOKENS,
  startHeadingLevel,
  levelByHeading,
}) => {
  const offsetList = getTokenOffsets(tokenList);

  const renderBlocks = (innerTokenList: readonly Token[] | undefined): ReactNode => (
    <MarkdownBlocks
      levelByHeading={levelByHeading}
      startHeadingLevel={startHeadingLevel}
      tokenList={innerTokenList}
    />
  );

  const renderItems = (itemList: readonly Tokens.ListItem[]): ReactNode => {
    const itemOffsetList = getTokenOffsets(itemList);

    return itemList.map(({ tokens }, index) => {
      const task = splitTaskItem(tokens);

      return (
        <li key={itemOffsetList[index]} className={task && classes['task']}>
          {task ? (
            <>
              <MarkdownTaskLine isTicked={task.isTicked}>
                {renderBlocks([task.line])}
              </MarkdownTaskLine>
              {renderBlocks(task.restList)}
            </>
          ) : (
            renderBlocks(tokens)
          )}
        </li>
      );
    });
  };

  const renderBlock = (token: Token): ReactNode => {
    switch (token.type) {
      case 'paragraph': {
        return (
          <p>
            <MarkdownTokens tokenList={token.tokens} />
          </p>
        );
      }
      case 'text': {
        return (
          <span>
            <MarkdownTokens tokenList={token.tokens ?? [token]} />
          </span>
        );
      }
      case 'heading': {
        return (
          <MarkdownHeading
            level={levelByHeading.get(token) ?? startHeadingLevel}
            startLevel={startHeadingLevel}
          >
            <MarkdownTokens tokenList={token.tokens} />
          </MarkdownHeading>
        );
      }
      case 'list': {
        return token.ordered ? (
          <ol
            start={token.start}
            style={{ paddingInlineStart: getNumberColumnWidth(token.start, token.items.length) }}
          >
            {renderItems(token.items)}
          </ol>
        ) : (
          <ul>{renderItems(token.items)}</ul>
        );
      }
      case 'blockquote': {
        return <blockquote>{renderBlocks(token.tokens)}</blockquote>;
      }
      case 'code': {
        return (
          <>
            {Boolean(token.lang) && <p className={classes['codeWords']}>{token.lang}</p>}
            <pre tabIndex={0}>
              <code>{token.text}</code>
            </pre>
          </>
        );
      }
      case 'table': {
        return checkHasExtraCells(token.raw, token.header.length) ? (
          renderAsWritten(token.raw)
        ) : (
          <MarkdownTable headCellList={token.header} rowList={token.rows} />
        );
      }
      case 'hr': {
        return <hr />;
      }
      default: {
        return renderAsWritten(token.raw);
      }
    }
  };

  return tokenList.map(
    (token, index) =>
      checkIsShown(token) && <Fragment key={offsetList[index]}>{renderBlock(token)}</Fragment>,
  );
};
