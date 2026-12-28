import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { SeenButtonProps } from './SeenButton';

import { renderMarks } from '../../../test/render-marks';
import { SeenButton } from './SeenButton';

const KEYBOARD = 0;
const SINGLE_CLICK = 1;
const SECOND_CLICK = 2;

const renderButton = (props: Partial<SeenButtonProps> = {}, locale: 'en' | 'uk' = 'en') => {
  const handlePress = vi.fn<SeenButtonProps['onPress']>();
  renderMarks(
    <SeenButton isRunning={false} isSeen={false} onPress={handlePress} {...props} />,
    locale,
  );

  return handlePress;
};

describe.each([
  { isSeen: false, locale: 'en', text: 'Seen' },
  { isSeen: true, locale: 'en', text: 'Bring back' },
  { isSeen: false, locale: 'uk', text: 'Бачив' },
  { isSeen: true, locale: 'uk', text: 'Повернути' },
] as const)('"$text"', ({ isSeen, locale, text }) => {
  it.each([KEYBOARD, SINGLE_CLICK])('asks for the other state, detail %d', (detail) => {
    const handlePress = renderButton({ isSeen }, locale);
    fireEvent.click(screen.getByRole('button', { name: text }), { detail });

    expect(handlePress).toHaveBeenCalledExactlyOnceWith(!isSeen);
    expect(screen.getByRole('button')).toHaveFocus();
  });

  it('does nothing for the second click of a double click', () => {
    const handlePress = renderButton({ isSeen }, locale);
    fireEvent.click(screen.getByRole('button'), { detail: SECOND_CLICK });

    expect(handlePress).not.toHaveBeenCalled();
  });

  it('can be told apart in a list', () => {
    renderButton({ isSeen, pullRequestName: 'docket #12' }, locale);

    expect(screen.getByRole('button', { name: `${text}: docket #12` })).toHaveTextContent(text);
  });
});

it('keeps the focus while it is running', () => {
  renderButton({ isRunning: true });
  const button = screen.getByRole('button');
  button.focus();

  expect(button).toHaveAttribute('aria-disabled', 'true');
  expect(button).toHaveFocus();
});
