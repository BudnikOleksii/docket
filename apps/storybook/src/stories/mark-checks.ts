const MARK_PATTERN = /^U\+[\dA-F]{4,6}$/u;
const NO_BORDER = 0;
const NOT_FOUND = -1;

export const FIRST_HEBREW_WORD = '\u05E9\u05DC\u05D5\u05DD';
export const SECOND_HEBREW_WORD = '\u05E2\u05D5\u05DC\u05DD';
export const DIRECTION_CODE = 'U+202E';

export const getMarkList = (container: HTMLElement): HTMLElement[] =>
  [...container.querySelectorAll('span')].filter(({ textContent }) =>
    MARK_PATTERN.test(textContent),
  );

export const checkHasBorder = (mark: HTMLElement): boolean => {
  const { borderTopWidth, borderTopStyle, borderTopColor, backgroundColor } =
    getComputedStyle(mark);

  return (
    Number.parseFloat(borderTopWidth) > NO_BORDER &&
    borderTopStyle === 'solid' &&
    borderTopColor !== backgroundColor
  );
};

/** Where the text stands in its first text node. */
export const getTextRectangle = (container: HTMLElement, text: string): DOMRect => {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);

  while (walker.nextNode() !== null) {
    const { currentNode } = walker;
    const start = currentNode.textContent?.indexOf(text) ?? NOT_FOUND;

    if (start !== NOT_FOUND) {
      const range = document.createRange();
      range.setStart(currentNode, start);
      range.setEnd(currentNode, start + text.length);

      return range.getBoundingClientRect();
    }
  }

  throw new Error(`There is no text "${text}"`);
};

export const getWidestRight = (container: HTMLElement): number =>
  Math.max(
    ...[...container.querySelectorAll('*')].map((element) => element.getBoundingClientRect().right),
  );

/** Whether the two words of a right-to-left language stand around the mark in their stored order. */
export const checkIsInStoredOrder = (container: HTMLElement): boolean => {
  const mark = getTextRectangle(container, DIRECTION_CODE);

  return (
    getTextRectangle(container, FIRST_HEBREW_WORD).right <= mark.left &&
    getTextRectangle(container, SECOND_HEBREW_WORD).left >= mark.right
  );
};
