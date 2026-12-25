const EXCLUDED_HEADING_PART_LIST = ['test plan', 'visual qa', 'checklist', 'evidence'];
const CODE_INDENT = 4;
const LEADING_PATTERN = /^[\s>]+/u;
const TAB = '\t';
const TAB_AS_SPACES = ' '.repeat(CODE_INDENT);
const LINE_BREAK_PATTERN = /\r?\n/u;
const QUOTE_PATTERN = /^(?: {0,3}> ?)+/u;
const HEADING_PATTERN = /^\s*(?<mark>#{1,6})(?:\s+(?<title>.*))?$/u;
const HEADING_END_PATTERN = /(?:^|\s)#+$/u;
const LINE_PATTERN = /^\s*(?:(?:-\s*){3,}|(?:\*\s*){3,}|(?:_\s*){3,})$/u;
const LIST_ITEM_PATTERN = /^(?<mark>\s*(?:[-*+]|\d{1,9}[.)]))(?:(?<space>\s+)(?<content>.*))?$/u;
const UNTICKED_BOX_PATTERN = /^\[ \]\s+(?<question>\S.*)$/u;
const FENCE_PATTERN = /^\s*(?<fence>`{3,}(?=[^`]*$)|~{3,})/u;
const FENCE_END_PATTERN = /^\s*(?<fence>`{3,}|~{3,})\s*$/u;
const COMMENT_START_PATTERN = /^\s*<!--/u;
const COMMENT_END = '-->';
const UNDERLINE_PATTERN = /^\s*(?:(?<top>=+)|-+)\s*$/u;
const UNDERLINE_LEVEL = { top: 1, second: 2 };
const BOX_PATTERN = /^\[[ x]\]\s/iu;
const TABLE_DIVIDER_PATTERN = /^(?=[^|]*\|)[\s|:-]+$/u;
const HTML_BLOCK_PATTERN =
  /^\s*<\/?(?:address|article|aside|blockquote|center|dd|details|div|dl|dt|figcaption|figure|footer|form|h[1-6]|header|hr|iframe|li|main|nav|ol|p|pre|section|summary|table|tbody|td|tfoot|th|thead|tr|ul)(?:[\s>]|\/>|$)/iu;
const LONE_TAG_PATTERN = /^\s*<\/?[a-z][^<>]*>\s*$/iu;
const LINK_ADDRESS_PATTERN = /^\s*\[[^\]]+\]:\s*\S/u;
const LAST_INDEX = -1;

interface Heading {
  level: number;
  title: string;
}

/** Both are raw Markdown. */
export interface Question {
  text: string;
  /** The nearest one above, whatever its level is; null without one or without a text in it. */
  heading: string | null;
}

interface TextBlock {
  text: string;
  /** False for a table, HTML, a quote and anything else that an underline does not turn into a heading. */
  canBeHeading: boolean;
}

interface ReaderState {
  headingList: Heading[];
  questionList: Question[];
  isQuestionOpen: boolean;
  fence: string | undefined;
  isInComment: boolean;
  contentIndent: number;
  /** The text that the next line may go on with. */
  textBlock: TextBlock | undefined;
}

interface Line {
  text: string;
  indent: number;
  isQuoted: boolean;
}

type LineReader = (state: ReaderState, line: Line) => ReaderState | undefined;

const INITIAL_STATE: ReaderState = {
  headingList: [],
  questionList: [],
  isQuestionOpen: false,
  fence: undefined,
  isInComment: false,
  contentIndent: 0,
  textBlock: undefined,
};

const prepareLine = (rawLine: string): Line => {
  const line = rawLine.replace(LEADING_PATTERN, (leading) =>
    leading.replaceAll(TAB, TAB_AS_SPACES),
  );
  const text = line.replace(QUOTE_PATTERN, '');

  return { text, indent: text.length - text.trimStart().length, isQuoted: text !== line };
};

const checkIsExcluded = (headingList: readonly Heading[]): boolean =>
  headingList.some(({ title }) =>
    EXCLUDED_HEADING_PART_LIST.some((part) => title.toLowerCase().includes(part)),
  );

const startBlock = (state: ReaderState, { indent }: Line): ReaderState => ({
  ...state,
  isQuestionOpen: false,
  contentIndent: Math.min(state.contentIndent, indent),
  textBlock: undefined,
});

const continueQuestion = (state: ReaderState, { text }: Line): ReaderState => {
  const question = state.questionList.at(LAST_INDEX);

  if (!state.isQuestionOpen || question === undefined) {
    return state;
  }

  const continued = { ...question, text: `${question.text} ${text.trim()}` };

  return { ...state, questionList: [...state.questionList.slice(0, LAST_INDEX), continued] };
};

const checkIsHeadingText = ({ text, isQuoted }: Line): boolean =>
  !isQuoted && !HTML_BLOCK_PATTERN.test(text) && !TABLE_DIVIDER_PATTERN.test(text);

const startText = (state: ReaderState, line: Line): ReaderState => ({
  ...startBlock(state, line),
  textBlock: {
    text: line.text.trim(),
    canBeHeading: checkIsHeadingText(line) && !LONE_TAG_PATTERN.test(line.text),
  },
});

const continueText = (state: ReaderState, line: Line): ReaderState => {
  if (state.textBlock === undefined) {
    return state;
  }

  const { text, canBeHeading } = state.textBlock;

  return {
    ...continueQuestion(state, line),
    textBlock: {
      text: `${text} ${line.text.trim()}`,
      canBeHeading: canBeHeading && checkIsHeadingText(line),
    },
  };
};

const getItemTextBlock = (content: string, isQuoted: boolean): TextBlock | undefined => {
  const isOtherBlock = [HEADING_PATTERN, LINE_PATTERN, FENCE_PATTERN, COMMENT_START_PATTERN].some(
    (pattern) => pattern.test(content),
  );

  if (content.trim() === '' || isOtherBlock) {
    return undefined;
  }

  const canBeHeading =
    checkIsHeadingText({ text: content, indent: 0, isQuoted }) &&
    ![BOX_PATTERN, LIST_ITEM_PATTERN, QUOTE_PATTERN, LONE_TAG_PATTERN].some((pattern) =>
      pattern.test(content),
    );

  return { text: content.trim(), canBeHeading };
};

const addHeading = (state: ReaderState, line: Line, heading: Heading): ReaderState => ({
  ...startBlock(state, line),
  headingList: [...state.headingList.filter(({ level }) => level < heading.level), heading],
});

const normalizeHeadingTitle = (title: string): string =>
  title.trim().replace(HEADING_END_PATTERN, '').trimEnd();

const getNearestHeading = ({ headingList }: ReaderState): string | null => {
  const { title = '' } = headingList.at(LAST_INDEX) ?? {};

  return title === '' ? null : title;
};

const readInsideFence: LineReader = (state, { text }) => {
  if (state.fence === undefined) {
    return undefined;
  }

  const isEnd = FENCE_END_PATTERN.exec(text)?.groups?.['fence']?.startsWith(state.fence) ?? false;

  return isEnd ? { ...state, fence: undefined } : state;
};

const readInsideComment: LineReader = (state, { text }) =>
  state.isInComment ? { ...state, isInComment: !text.includes(COMMENT_END) } : undefined;

const readBlankLine: LineReader = (state, { text }) =>
  text.trim() === '' ? { ...state, isQuestionOpen: false, textBlock: undefined } : undefined;

const readDeepLine: LineReader = (state, line) =>
  line.indent >= state.contentIndent + CODE_INDENT ? continueText(state, line) : undefined;

const readCommentStart: LineReader = (state, line) =>
  COMMENT_START_PATTERN.test(line.text)
    ? { ...startBlock(state, line), isInComment: !line.text.includes(COMMENT_END) }
    : undefined;

const readFenceStart: LineReader = (state, line) => {
  const fence = FENCE_PATTERN.exec(line.text)?.groups?.['fence'];

  return fence === undefined ? undefined : { ...startBlock(state, line), fence };
};

const readHeading: LineReader = (state, line) => {
  const { mark, title = '' } = HEADING_PATTERN.exec(line.text)?.groups ?? {};

  if (mark === undefined || line.isQuoted) {
    return undefined;
  }

  return addHeading(state, line, { level: mark.length, title: normalizeHeadingTitle(title) });
};

const readUnderline: LineReader = (state, line) => {
  const { textBlock, contentIndent } = state;
  const underline = UNDERLINE_PATTERN.exec(line.text)?.groups;
  const isInSameBlock = !line.isQuoted && line.indent >= contentIndent;

  if (underline === undefined || !isInSameBlock || textBlock?.canBeHeading !== true) {
    return undefined;
  }

  const level = underline['top'] === undefined ? UNDERLINE_LEVEL.second : UNDERLINE_LEVEL.top;

  return addHeading(state, line, { level, title: textBlock.text });
};

const readLinkAddress: LineReader = (state, line) =>
  state.textBlock === undefined && LINK_ADDRESS_PATTERN.test(line.text)
    ? startBlock(state, line)
    : undefined;

const readDividingLine: LineReader = (state, line) =>
  LINE_PATTERN.test(line.text) ? startBlock(state, line) : undefined;

const readListItem: LineReader = (state, line) => {
  const { mark, space = ' ', content = '' } = LIST_ITEM_PATTERN.exec(line.text)?.groups ?? {};

  if (mark === undefined) {
    return undefined;
  }

  const text = UNTICKED_BOX_PATTERN.exec(content)?.groups?.['question']?.trimEnd();
  const isQuestion = text !== undefined && !checkIsExcluded(state.headingList);

  return {
    ...state,
    questionList: isQuestion
      ? [...state.questionList, { text, heading: getNearestHeading(state) }]
      : state.questionList,
    isQuestionOpen: isQuestion,
    fence: FENCE_PATTERN.exec(content)?.groups?.['fence'],
    isInComment: COMMENT_START_PATTERN.test(content) && !content.includes(COMMENT_END),
    contentIndent: mark.length + (space.length > CODE_INDENT ? 1 : space.length),
    textBlock: getItemTextBlock(content, line.isQuoted),
  };
};

const readText = (state: ReaderState, line: Line): ReaderState =>
  state.textBlock === undefined ? startText(state, line) : continueText(state, line);

const LINE_READER_LIST: readonly LineReader[] = [
  readInsideFence,
  readInsideComment,
  readBlankLine,
  readDeepLine,
  readCommentStart,
  readFenceStart,
  readHeading,
  readUnderline,
  readDividingLine,
  readListItem,
  readLinkAddress,
];

const readLine = (state: ReaderState, rawLine: string): ReaderState => {
  const line = prepareLine(rawLine);

  for (const read of LINE_READER_LIST) {
    const nextState = read(state, line);

    if (nextState !== undefined) {
      return nextState;
    }
  }

  return readText(state, line);
};

export const getQuestionList = (body: string | null): Question[] =>
  (body ?? '')
    .split(LINE_BREAK_PATTERN)
    .reduce((state, line) => readLine(state, line), INITIAL_STATE).questionList;
