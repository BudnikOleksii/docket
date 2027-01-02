import type { StorybookConfig } from '@storybook/react-vite';

import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';

const REPOSITORY_ROOT = new URL('../../../', import.meta.url);
const MESSAGES_MODULE = 'virtual:feature-messages';
const RESOLVED_MESSAGES_MODULE = `\0${MESSAGES_MODULE}`;

const getPath = (path: string): string => fileURLToPath(new URL(path, REPOSITORY_ROOT));

const readNamespace = (locale: string, name: string): unknown =>
  JSON.parse(readFileSync(getPath(`apps/web/messages/${locale}/${name}.json`), 'utf8'));

const readMessages = (locale: string) => ({
  issueCreate: readNamespace(locale, 'issue-create'),
  item: readNamespace(locale, 'item'),
  itemAnswer: readNamespace(locale, 'item-answer'),
  itemApprove: readNamespace(locale, 'item-approve'),
  itemMarkSeen: readNamespace(locale, 'item-mark-seen'),
  repositoryManage: readNamespace(locale, 'repository-manage'),
});

const config: StorybookConfig = {
  stories: ['../src/stories/**/*.stories.tsx'],
  addons: [
    '@storybook/addon-docs',
    '@storybook/addon-a11y',
    '@storybook/addon-themes',
    '@storybook/addon-vitest',
  ],
  framework: '@storybook/react-vite',
  core: { disableTelemetry: true },
  viteFinal: (viteConfig) => ({
    ...viteConfig,
    plugins: [
      ...(viteConfig.plugins ?? []),
      {
        // A package may not import an app, so the real texts are read from the disk.
        name: 'messages',
        resolveId: (id) => (id === MESSAGES_MODULE ? RESOLVED_MESSAGES_MODULE : undefined),
        load: (id) =>
          id === RESOLVED_MESSAGES_MODULE
            ? `export const EN = ${JSON.stringify(readMessages('en'))};
export const UK = ${JSON.stringify(readMessages('uk'))};`
            : undefined,
      },
    ],
    resolve: {
      ...viteConfig.resolve,
      // As in apps/web/vite.config.ts: both are built to CommonJS for the API.
      alias: {
        ...viteConfig.resolve?.alias,
        '@docket/core/src': getPath('packages/shared/core/src'),
        '@docket/config/src': getPath('packages/shared/config/src'),
      },
    },
  }),
};

export default config;
