import type { FC } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Checkbox } from './Checkbox';

const NAME = 'First question';

interface QuestionProps {
  onChange: (isChecked: boolean) => void;
}

const Question: FC<QuestionProps> = ({ onChange }) => {
  const [isChecked, setIsChecked] = useState(false);

  return (
    <>
      <Checkbox
        isChecked={isChecked}
        labelledBy="question"
        onChange={(isNowChecked) => {
          setIsChecked(isNowChecked);
          onChange(isNowChecked);
        }}
      />
      <p id="question">{NAME}</p>
    </>
  );
};

describe('Checkbox', () => {
  it('has the name of the text, and changes with a click and with Space', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn<(isChecked: boolean) => void>();
    render(<Question onChange={handleChange} />);
    const checkbox = screen.getByRole('checkbox', { name: NAME });
    expect(checkbox).not.toBeChecked();

    await user.click(checkbox);
    expect(checkbox).toBeChecked();

    await user.keyboard(' ');
    expect(checkbox).not.toBeChecked();
    expect(handleChange.mock.calls).toEqual([[true], [false]]);
  });

  it('shows what the page says and not what was clicked', async () => {
    render(<Checkbox isChecked={false} labelledBy="question" onChange={() => undefined} />);
    await userEvent.setup().click(screen.getByRole('checkbox'));

    expect(screen.getByRole('checkbox')).not.toBeChecked();
  });
});
