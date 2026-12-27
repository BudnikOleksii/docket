const NUMBER_PATTERN = /^[1-9]\d{0,9}$/u;
// The largest number that the column of the table takes.
const MAX_NUMBER = 2_147_483_647;

export const parseItemNumber = (text: string): number | undefined =>
  NUMBER_PATTERN.test(text) && Number(text) <= MAX_NUMBER ? Number(text) : undefined;
