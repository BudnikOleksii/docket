import { describe, expect, it } from 'vitest';

import { getFirstSentence } from './first-sentence';

describe('getFirstSentence', () => {
  it.each([
    ['One. Two.', 'One.'],
    ['## Heading\n\nIt goes\n  on here. Then another.', 'It goes on here.'],
    ['## Heading\r\nIt goes\r\non here. Then another.', 'It goes on here.'],
    ['Waits for `A2`. Everything else goes on.', 'Waits for `A2`.'],
    [
      'The version 1.2 of afk.config.json waits. More.',
      'The version 1.2 of afk.config.json waits.',
    ],
    ['No full stop\n\nNext paragraph.', 'No full stop'],
    ['No full stop\n## Next heading', 'No full stop'],
    ['A <b>bold</b> word. More.', 'A <b>bold</b> word.'],
  ])('of %j is %j', (text, sentence) => {
    expect(getFirstSentence(text)).toBe(sentence);
  });

  it.each(['', '\n \n', '# Only a heading'])('is nothing for %j', (text) => {
    expect(getFirstSentence(text)).toBeNull();
  });
});
