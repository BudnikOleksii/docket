const LAST_ITEM = 1;

/** Room for the longest number of a list, so that it does not stand outside the text. */
export const getNumberColumnWidth = (start: number, itemCount: number): string => {
  const lastNumber = start + itemCount - LAST_ITEM;

  return `calc(${String(lastNumber).length}ch + var(--space-12))`;
};
