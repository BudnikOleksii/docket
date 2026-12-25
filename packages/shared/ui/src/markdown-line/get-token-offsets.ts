import type { Token } from 'marked';

const START = 0;

/** Where each token starts in the line. */
export const getTokenOffsets = (tokenList: readonly Token[]): number[] => {
  let nextOffset = START;

  return tokenList.map(({ raw }) => {
    const offset = nextOffset;
    nextOffset += raw.length;

    return offset;
  });
};
