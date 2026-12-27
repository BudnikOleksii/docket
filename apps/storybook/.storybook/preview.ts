import '@docket/ui/src/styles/fonts.scss';
import '@docket/ui/src/styles/index.scss';
import type { Preview } from '@storybook/react-vite';

import { withThemeByDataAttribute } from '@storybook/addon-themes';

const preview: Preview = {
  decorators: [
    withThemeByDataAttribute({
      themes: { light: 'light', dark: 'dark' },
      defaultTheme: 'light',
      attributeName: 'data-theme',
    }),
  ],
  parameters: {
    a11y: { test: 'error' },
    viewport: {
      options: {
        lowPhone: { name: 'Low phone, 412 × 500 px', styles: { width: '412px', height: '500px' } },
        phone: { name: 'Phone, 412 px', styles: { width: '412px', height: '915px' } },
        belowDesktop: {
          name: 'Below desktop, 1023 px',
          styles: { width: '1023px', height: '900px' },
        },
        desktop: { name: 'Desktop, 1024 px', styles: { width: '1024px', height: '900px' } },
        wide: { name: 'Wide, 1440 px', styles: { width: '1440px', height: '900px' } },
      },
    },
  },
};

export default preview;
