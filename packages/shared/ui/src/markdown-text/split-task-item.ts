import type { Token, Tokens } from 'marked';

export interface TaskItem {
  isTicked: boolean;
  /** The block that stands next to the box, without the box. */
  line: Token;
  restList: Token[];
}

const checkIsCheckbox = (token: Token | undefined): token is Tokens.Checkbox =>
  token?.type === 'checkbox';

/** The parts of an item with a box, and nothing for any other item. */
export const splitTaskItem = (tokenList: readonly Token[]): TaskItem | undefined => {
  const [first, ...restList] = tokenList;

  if (checkIsCheckbox(first)) {
    const [line, ...belowList] = restList;

    return line && { isTicked: first.checked, line, restList: belowList };
  }

  const [box, ...inlineList] = first?.type === 'paragraph' ? (first.tokens ?? []) : [];

  return first && checkIsCheckbox(box)
    ? { isTicked: box.checked, line: { ...first, tokens: inlineList }, restList }
    : undefined;
};
