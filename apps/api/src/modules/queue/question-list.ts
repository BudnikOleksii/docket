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

interface ReaderState {
  headingList: Heading[];
  questionList: Question[];
  isQuestionOpen: boolean;
  fence: string | undefined;
  isInComment: boolean;
  contentIndent: number;
  isAfterBlankLine: boolean;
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
  isAfterBlankLine: true,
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
  isAfterBlankLine: false,
});

const continueQuestion = (state: ReaderState, { text }: Line): ReaderState => {
  const question = state.questionList.at(LAST_INDEX);

  if (!state.isQuestionOpen || question === undefined) {
    return state;
  }

  const continued = { ...question, text: `${question.text} ${text.trim()}` };

  return { ...state, questionList: [...state.questionList.slice(0, LAST_INDEX), continued] };
};

const cleanHeadingTitle = (title: string): string =>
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
  text.trim() === '' ? { ...state, isQuestionOpen: false, isAfterBlankLine: true } : undefined;

const readDeepLine: LineReader = (state, line) =>
  line.indent >= state.contentIndent + CODE_INDENT ? continueQuestion(state, line) : undefined;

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

  const level = mark.length;
  const outerHeadingList = state.headingList.filter((heading) => heading.level < level);

  return {
    ...startBlock(state, line),
    headingList: [...outerHeadingList, { level, title: cleanHeadingTitle(title) }],
  };
};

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
    isAfterBlankLine: false,
  };
};

const readText = (state: ReaderState, line: Line): ReaderState =>
  state.isAfterBlankLine ? startBlock(state, line) : continueQuestion(state, line);

const LINE_READER_LIST: readonly LineReader[] = [
  readInsideFence,
  readInsideComment,
  readBlankLine,
  readDeepLine,
  readCommentStart,
  readFenceStart,
  readHeading,
  readDividingLine,
  readListItem,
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
