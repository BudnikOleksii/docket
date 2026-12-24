import type { OnApplicationShutdown } from '@nestjs/common';

import { Global, Inject, Logger, Module } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import type { Env } from '../app/env.schema';

import { ENV } from '../app/env.schema';
import { DRIZZLE, PG_POOL } from './database.constants';

const CONNECTION_TIMEOUT_MS = 2000;

// Without a listener an error of an idle connection ends the process.
const preparePool = ({ DATABASE_URL }: Env): Pool => {
  const logger = new Logger('Database');
  const pool = new Pool({
    connectionString: DATABASE_URL,
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
  });

  return pool.on('error', (error) => logger.error(`An idle connection failed: ${error.message}`));
};

@Global()
@Module({
  providers: [
    { provide: PG_POOL, inject: [ENV], useFactory: preparePool },
    { provide: DRIZZLE, inject: [PG_POOL], useFactory: (pool: Pool) => drizzle(pool) },
  ],
  exports: [DRIZZLE],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}
