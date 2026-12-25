const HEADING_LINE_PATTERN = /^ {0,3}#{1,6}(?:\s.*)?$/u;
const LINE_BREAK_PATTERN = /\r?\n/u;
const PARAGRAPH_BREAK_PATTERN = /\n{2,}/u;

export const getFirstSentence = (text: string): string | null => {
  const [paragraph = ''] = text
    .split(LINE_BREAK_PATTERN)
    .map((line) => (HEADING_LINE_PATTERN.test(line) ? '' : line.trim()))
    .join('\n')
    .trim()
    .split(PARAGRAPH_BREAK_PATTERN);
  const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });
  const [sentence] = segmenter.segment(paragraph.replaceAll('\n', ' '));

  return sentence?.segment.trim() ?? null;
};
