import type { Meta, StoryObj } from '@storybook/react-vite';
import type { FC } from 'react';

import { useRef, useState } from 'react';
import { expect } from 'storybook/test';

import { Alert } from '@docket/ui/src/alert/Alert';
import { Button } from '@docket/ui/src/button/Button';
import { Dialog } from '@docket/ui/src/dialog/Dialog';
import { Textarea } from '@docket/ui/src/textarea/Textarea';

const TITLE = 'Your answer';
const OPEN = 'Answer';
const CLOSE = 'Close';
const LINE_COUNT = 60;
const LONG_TEXT = 'It waits for an answer. '.repeat(LINE_COUNT);
const LONG_VALUE = 'Yes.\n'.repeat(LINE_COUNT);
const KEY_LIST = Array.from({ length: 8 }, () => 'Tab');
const TOP = 0;

interface PageProps {
  isLong?: boolean;
}

const Page: FC<PageProps> = ({ isLong = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState(isLong ? LONG_VALUE : '');
  const fieldRef = useRef<HTMLTextAreaElement>(null);

  const handleOpen = (): void => {
    setIsOpen(true);
  };

  const handleClose = (): void => {
    setIsOpen(false);
  };

  return (
    <main>
      <Button variant="primary" onClick={handleOpen}>
        {OPEN}
      </Button>
      {isOpen && (
        <Dialog closeLabel={CLOSE} focusRef={fieldRef} title={TITLE} onClose={handleClose}>
          <Textarea
            ref={fieldRef}
            label={TITLE}
            value={text}
            onChange={(event) => {
              setText(event.target.value);
            }}
          />
          {isLong && <Alert tone="error">{LONG_TEXT}</Alert>}
          <Button variant="primary">Send</Button>
        </Dialog>
      )}
    </main>
  );
};

const meta = { title: 'UI/Dialog', component: Page } satisfies Meta<typeof Page>;

export default meta;

type Story = StoryObj<typeof meta>;
type Play = NonNullable<Story['play']>;

const LIGHT = { theme: 'light' };
const DARK = { theme: 'dark' };

const open: Play = async ({ canvas, userEvent }) => {
  canvas.getByRole('button', { name: OPEN }).focus();
  await userEvent.keyboard('{Enter}');
};

export const OpenLight: Story = {
  globals: LIGHT,
  play: async (context) => {
    await open(context);

    await expect(context.canvas.getByRole('dialog', { name: TITLE })).toBeVisible();
    await expect(context.canvas.getByRole('textbox')).toHaveFocus();
  },
};

export const OpenDark: Story = { ...OpenLight, globals: DARK };

export const ClosedWithItsButton: Story = {
  globals: LIGHT,
  play: async (context) => {
    await open(context);
    await context.userEvent.click(context.canvas.getByRole('button', { name: CLOSE }));

    await expect(context.canvas.queryByRole('dialog')).not.toBeInTheDocument();
    await expect(context.canvas.getByRole('button', { name: OPEN })).toHaveFocus();
  },
};

/** Keys of a test do not reach the browser itself, so Escape and real Tab keys are in e2e. */
export const PageOutOfReach: Story = {
  globals: LIGHT,
  play: async (context) => {
    await open(context);
    const { canvas, userEvent } = context;
    const dialog = canvas.getByRole('dialog');
    const opener = canvas.getByRole('button', { name: OPEN });
    opener.focus();

    await expect(opener).not.toHaveFocus();
    await expect(dialog.matches(':modal')).toBe(true);

    await userEvent.keyboard(KEY_LIST.map((key) => `{${key}}`).join(''));

    await expect(opener).not.toHaveFocus();
  },
};

export const LowWindowLight: Story = {
  args: { isLong: true },
  globals: { ...LIGHT, viewport: { value: 'lowPhone' } },
  play: async (context) => {
    await open(context);
    const dialog = context.canvas.getByRole('dialog');
    const box = dialog.getBoundingClientRect();

    await expect(box.top).toBeGreaterThanOrEqual(TOP);
    await expect(box.left).toBeGreaterThanOrEqual(TOP);
    await expect(box.bottom).toBeLessThanOrEqual(window.innerHeight);
    await expect(box.right).toBeLessThanOrEqual(window.innerWidth);
    await expect(dialog.scrollHeight).toBeGreaterThan(dialog.clientHeight);
    await expect(dialog.scrollWidth).toBe(dialog.clientWidth);
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};

export const LowWindowDark: Story = {
  ...LowWindowLight,
  globals: { ...DARK, viewport: { value: 'lowPhone' } },
};
