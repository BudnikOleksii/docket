import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Alert } from './Alert';

const TEXT = 'The API does not answer.';

describe('Alert', () => {
  it.each([
    { tone: 'success', role: 'status', otherRole: 'alert' },
    { tone: 'warning', role: 'status', otherRole: 'alert' },
    { tone: 'error', role: 'alert', otherRole: 'status' },
  ] as const)('tells assistive technology about the tone $tone as $role', (testCase) => {
    render(<Alert tone={testCase.tone}>{TEXT}</Alert>);

    expect(screen.getByRole(testCase.role)).toHaveTextContent(TEXT);
    expect(screen.queryByRole(testCase.otherRole)).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('can get the focus from the page only when it is asked to', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Alert tone="error">{TEXT}</Alert>);
    expect(screen.getByRole('alert')).not.toHaveAttribute('tabindex');
    cleanup();

    render(
      <Alert ref={ref} tone="error">
        {TEXT}
      </Alert>,
    );
    ref.current?.focus();
    expect(screen.getByRole('alert')).toHaveFocus();
  });

  it('runs the action of its button once', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn<() => void>();

    render(
      <Alert action={{ label: 'Try again', onClick: handleClick }} tone="error">
        {TEXT}
      </Alert>,
    );
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(handleClick).toHaveBeenCalledOnce();
  });
});
