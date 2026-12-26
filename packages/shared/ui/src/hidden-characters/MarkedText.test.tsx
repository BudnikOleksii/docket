import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MarkedText } from './MarkedText';
import classes from './MarkedText.module.scss';

const getMarkList = () =>
  screen.queryAllByText(/^U\+[\dA-F]{4,6}$/u).map(({ textContent }) => textContent);

describe('MarkedText', () => {
  it('has a mark in the place of each hidden character, and not the character', () => {
    const { container } = render(<MarkedText text={'a\u202Eb\u200Bc\rd'} />);

    expect(container.textContent).toBe('aU+202EbU+200BcU+000Dd');
    expect(getMarkList()).toEqual(['U+202E', 'U+200B', 'U+000D']);
    expect(screen.getByText('U+202E')).toHaveClass(String(classes['mark']));
  });

  it('has no mark for a tab and a line break, and none for a whole emoji', () => {
    const { container } = render(
      <MarkedText text={'a\tb\nc\r\nd \u26A0\uFE0F \u{1F469}\u200D\u{1F4BB}'} />,
    );

    expect(container.innerHTML).toBe('a\tb\nc\nd \u26A0\uFE0F \u{1F469}\u200D\u{1F4BB}');
  });

  it('marks every hidden character when it is asked to', () => {
    render(<MarkedText isEveryCharacterMarked text={'\u26A0\uFE0F\r\n'} />);

    expect(getMarkList()).toEqual(['U+FE0F', 'U+000D', 'U+000A']);
  });
});
