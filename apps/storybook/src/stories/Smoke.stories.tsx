import type { Meta, StoryObj } from '@storybook/react-vite';

import { expect } from 'storybook/test';

// Not a component: it proves that Storybook builds and that its tests run in a browser.
// Delete it with the first real story.
const meta: Meta = { title: 'Setup/Smoke' };

export default meta;

export const Smoke: StoryObj = {
  render: () => <p>Docket</p>,
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Docket')).toBeVisible();
  },
};
