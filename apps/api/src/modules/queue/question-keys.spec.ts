import { describe, expect, it } from 'vitest';

import { prepareKeyedQuestionList } from './question-keys';
import { getQuestionList } from './question-list';

// SHA-256 of `Right?` and of `Works?`.
const RIGHT = 'f8745aeeb34dfb4c40614faa8d555801d4714199f4041e4eca72702d2dfaeb49';
const WORKS = 'f503a69b22296922b914509f633e9db59ea9dccad986517fa6c9fd4f3f20146e';

const getKeyList = (...lineList: string[]): string[] =>
  prepareKeyedQuestionList(getQuestionList(lineList.join('\n'))).map(({ key }) => key);

describe('prepareKeyedQuestionList', () => {
  it('gives a text always the same key', () => {
    expect(getKeyList('- [ ] Right?')).toEqual([RIGHT]);
  });

  it('gives questions with the same text keys of their own, in the order of the body', () => {
    expect(getKeyList('- [ ] Works?', '- [ ] Right?', '- [ ] Works?', '- [ ] Works?')).toEqual([
      WORKS,
      RIGHT,
      `${WORKS}-2`,
      `${WORKS}-3`,
    ]);
  });

  it('changes no key for another heading, another order and new questions around it', () => {
    expect(
      getKeyList('- [ ] New?', '## Other', '- [ ] Works?', '- [ ] Newer?', '- [ ] Right?'),
    ).toEqual([expect.any(String), WORKS, expect.any(String), RIGHT]);
  });

  it('has nothing without a question', () => {
    expect(prepareKeyedQuestionList([])).toEqual([]);
  });
});
