import { join } from 'node:path';

const PACKAGE_ROOT = join(import.meta.dirname, '..', '..');

export const WEB_URL = 'http://localhost:4000';
export const API_HEALTH_URL = 'http://127.0.0.1:4001/api/health';
export const BROWSER_SERVER_WS_ENDPOINT = 'ws://127.0.0.1:4200/';
export const API_PACKAGE_DIR = join(PACKAGE_ROOT, '..', 'api');
export const WEB_PACKAGE_DIR = join(PACKAGE_ROOT, '..', 'web');

/** An approving test has an API of its own on this port plus the index of its worker. */
export const FIRST_OWN_API_PORT = 4300;

export const API_ENVIRONMENT = {
  PORT: '4001',
  DATABASE_URL: 'postgres://docket:docket@127.0.0.1:5443/docket_e2e',
} as const;
