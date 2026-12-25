import { defineConfig, devices } from '@playwright/test';

import {
  API_ENVIRONMENT,
  API_HEALTH_URL,
  API_PACKAGE_DIR,
  BROWSER_SERVER_WS_ENDPOINT,
  WEB_PACKAGE_DIR,
  WEB_URL,
} from './src/constants/environment';

const IS_CI = Boolean(process.env.CI);
const SERVER_START_TIMEOUT_MS = 60_000;

export default defineConfig({
  testDir: './src',
  outputDir: './test-results',
  fullyParallel: true,
  forbidOnly: IS_CI,
  retries: 0,
  // Without the platform in the name: the pinned browser container draws the same everywhere.
  snapshotPathTemplate: '{testDir}/baselines/{arg}{ext}',
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.002 } },
  reporter: IS_CI
    ? [['github'], ['list'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    ...devices['Desktop Chrome'],
    baseURL: WEB_URL,
    connectOptions: { wsEndpoint: BROWSER_SERVER_WS_ENDPOINT, exposeNetwork: '<loopback>' },
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      name: 'api',
      command: 'node dist/main.js',
      cwd: API_PACKAGE_DIR,
      env: API_ENVIRONMENT,
      url: API_HEALTH_URL,
      reuseExistingServer: false,
      timeout: SERVER_START_TIMEOUT_MS,
    },
    {
      name: 'web',
      command: 'pnpm exec vite preview',
      cwd: WEB_PACKAGE_DIR,
      url: WEB_URL,
      reuseExistingServer: false,
      timeout: SERVER_START_TIMEOUT_MS,
    },
  ],
});
