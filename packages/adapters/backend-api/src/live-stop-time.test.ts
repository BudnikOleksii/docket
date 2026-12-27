import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { parse } from 'yaml';

import { DEFAULT_DECISION_TIME_LIMIT_MS } from './create-backend-api';

const COMPOSE_FILE = resolve(process.cwd(), '../../../docker/docker-compose.yml');
const EXTRA_SECONDS = 10;
const MS_PER_SECOND = 1000;

it('gives the live instance 10 seconds more to stop than the page waits for a decision', () => {
  const stopSeconds = DEFAULT_DECISION_TIME_LIMIT_MS / MS_PER_SECOND + EXTRA_SECONDS;

  expect(parse(readFileSync(COMPOSE_FILE, 'utf8'))).toHaveProperty(
    'services.live.stop_grace_period',
    `${stopSeconds}s`,
  );
});
