import type { FC } from 'react';

import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useRef, useState } from 'react';
import { describe, expect, it } from 'vitest';

import { Dialog } from './Dialog';

const OPEN = 'Open';
const TITLE = 'Your answer';

const Page: FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const fieldRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setIsOpen(true);
        }}
      >
        {OPEN}
      </button>
      {isOpen && (
        <Dialog
          closeLabel="Close"
          focusRef={fieldRef}
          title={TITLE}
          onClose={() => {
            setIsOpen(false);
          }}
        >
          <input ref={fieldRef} aria-label="Field" />
        </Dialog>
      )}
    </>
  );
};

const openDialog = async () => {
  const user = userEvent.setup();
  render(
    <StrictMode>
      <Page />
    </StrictMode>,
  );
  await user.click(screen.getByRole('button', { name: OPEN }));

  return user;
};

/** What the browser does with Escape. jsdom does not. */
const pressEscape = async (): Promise<void> => {
  await act(async () => {
    screen.getByRole<HTMLDialogElement>('dialog').close();
  });
};

describe('Dialog', () => {
  it('has a name, and gives the focus to the control of the caller', async () => {
    await openDialog();

    expect(screen.getByRole('dialog', { name: TITLE })).toBeVisible();
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('is gone after its button', async () => {
    const user = await openDialog();
    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('is gone after the browser closed it', async () => {
    await openDialog();
    await pressEscape();

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
