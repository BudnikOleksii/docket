import type { StartedTestContainer } from 'testcontainers';

import { GenericContainer, Wait } from 'testcontainers';

const POSTGRES_IMAGE = 'postgres:16.16-alpine';
const POSTGRES_PORT = 5432;
// The image starts the server twice: once for its init scripts, then for real.
const READY_MESSAGE_COUNT = 2;

export const CONTAINER_START_TIMEOUT_MS = 120_000;

export const startPostgresContainer = async (): Promise<StartedTestContainer> =>
  new GenericContainer(POSTGRES_IMAGE)
    .withEnvironment({ POSTGRES_USER: 'test', POSTGRES_PASSWORD: 'test', POSTGRES_DB: 'test' })
    .withExposedPorts(POSTGRES_PORT)
    .withWaitStrategy(
      Wait.forLogMessage(/database system is ready to accept connections/u, READY_MESSAGE_COUNT),
    )
    .start();

export const getDatabaseUrl = (container: StartedTestContainer): string =>
  `postgres://test:test@${container.getHost()}:${container.getMappedPort(POSTGRES_PORT)}/test`;
