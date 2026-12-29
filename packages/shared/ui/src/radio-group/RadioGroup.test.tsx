import type { FC } from 'react';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { RadioGroup } from './RadioGroup';

const TITLE = 'Theme';
const OPTION_LIST = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

interface ThemeChoiceProps {
  onChange: (value: string) => void;
}

const ThemeChoice: FC<ThemeChoiceProps> = ({ onChange }) => {
  const [value, setValue] = useState('system');

  return (
    <RadioGroup
      optionList={OPTION_LIST}
      title={TITLE}
      value={value}
      onChange={(chosen) => {
        setValue(chosen);
        onChange(chosen);
      }}
    />
  );
};

const renderChoice = () => {
  const handleChange = vi.fn<(value: string) => void>();
  render(<ThemeChoice onChange={handleChange} />);

  return { user: userEvent.setup(), handleChange };
};

const getOptionList = () =>
  within(screen.getByRole('group', { name: TITLE }))
    .getAllByRole<HTMLInputElement>('radio')
    .map((radio) => ({ name: radio.closest('label')?.textContent, isChosen: radio.checked }));

describe('RadioGroup', () => {
  it('is a group with its name, and one of its options is chosen', () => {
    renderChoice();

    expect(getOptionList()).toEqual([
      { name: 'System', isChosen: true },
      { name: 'Light', isChosen: false },
      { name: 'Dark', isChosen: false },
    ]);
  });

  it('chooses with a click on the words, and does nothing for the chosen option', async () => {
    const { user, handleChange } = renderChoice();
    await user.click(screen.getByText('Dark'));
    await user.click(screen.getByText('Dark'));

    expect(screen.getAllByRole('radio', { checked: true })).toEqual([
      screen.getByRole('radio', { name: 'Dark' }),
    ]);
    expect(handleChange).toHaveBeenCalledExactlyOnceWith('dark');
  });

  it('is one stop of Tab, and the arrow keys choose', async () => {
    const { user, handleChange } = renderChoice();
    await user.tab();
    await user.keyboard('{ArrowDown}');

    expect(screen.getByRole('radio', { name: 'Light' })).toHaveFocus();
    expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked();

    await user.keyboard('{ArrowUp}');

    expect(screen.getByRole('radio', { name: 'System' })).toBeChecked();
    expect(handleChange.mock.calls).toEqual([['light'], ['system']]);

    await user.tab();

    expect(document.body).toHaveFocus();
  });

  it('shows what the page says and not what was clicked', async () => {
    render(
      <RadioGroup
        optionList={OPTION_LIST}
        title={TITLE}
        value="light"
        onChange={() => undefined}
      />,
    );
    await userEvent.setup().click(screen.getByText('Dark'));

    expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked();
  });

  it('marks an option with its language, and only when it has one', () => {
    render(
      <RadioGroup
        optionList={[
          { value: 'en', label: 'English' },
          { value: 'uk', label: 'Українська', lang: 'uk' },
        ]}
        title="Language"
        value="en"
        onChange={() => undefined}
      />,
    );

    expect(screen.getByText('Українська').closest('[lang]')).toHaveAttribute('lang', 'uk');
    expect(screen.getByText('English').closest('[lang]')).toBeNull();
  });

  it('does not share its choice with another group', async () => {
    const { user } = renderChoice();
    render(
      <RadioGroup
        optionList={[{ value: 'en', label: 'English' }]}
        title="Language"
        value="en"
        onChange={() => undefined}
      />,
    );
    await user.click(screen.getByText('Dark'));

    expect(screen.getByRole('radio', { name: 'English' })).toBeChecked();
  });
});
