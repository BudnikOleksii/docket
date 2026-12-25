import type { StartedTestContainer } from 'testcontainers';

import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Pool } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { runMigrations } from '../../src/database/run-migrations';
import { MIGRATIONS_FOLDER } from '../helpers/live-app';
import {
  CONTAINER_START_TIMEOUT_MS,
  getDatabaseUrl,
  startPostgresContainer,
} from '../helpers/postgres-container';

const TABLE_LIST = [{ name: 'item_snapshot' }, { name: 'repository' }];
const TABLE_QUERY =
  "select table_name as name from information_schema.tables where table_schema = 'public' order by 1";
const APPLIED_QUERY = 'select * from drizzle.__drizzle_migrations order by id';
const EMPTY_QUERY =
  'drop schema if exists drizzle cascade; drop schema public cascade; create schema public';
const FIRST_MIGRATION = '0000_repository_snapshot';
const SKELETON_JOURNAL = JSON.stringify({ version: '7', dialect: 'postgresql', entries: [] });

let container: StartedTestContainer | undefined = undefined;
let databaseUrl = '';

const queryRows = async (query: string): Promise<unknown[]> => {
  const pool = new Pool({ connectionString: databaseUrl });

  try {
    const { rows } = await pool.query(query);

    return rows;
  } finally {
    await pool.end();
  }
};

beforeAll(async () => {
  container = await startPostgresContainer();
  databaseUrl = getDatabaseUrl(container);
}, CONTAINER_START_TIMEOUT_MS);

beforeEach(async () => {
  await queryRows(EMPTY_QUERY);
});

afterAll(async () => {
  await container?.stop();
});

describe('the migrations on an empty database', () => {
  it('make the tables', async () => {
    await runMigrations({ databaseUrl, migrationsFolder: MIGRATIONS_FOLDER });

    expect(await queryRows(TABLE_QUERY)).toEqual(TABLE_LIST);
  });
});

describe('the migrations on the database of the skeleton', () => {
  let skeletonFolder = '';

  beforeAll(async () => {
    skeletonFolder = await mkdtemp(join(tmpdir(), 'docket-migrations-'));
    await mkdir(join(skeletonFolder, 'meta'));
    await writeFile(join(skeletonFolder, 'meta', '_journal.json'), SKELETON_JOURNAL);
  });

  beforeEach(async () => {
    await runMigrations({ databaseUrl, migrationsFolder: skeletonFolder });
  });

  afterAll(async () => {
    await rm(skeletonFolder, { recursive: true, force: true });
  });

  it('make the tables', async () => {
    expect(await queryRows(APPLIED_QUERY)).toEqual([]);
    expect(await queryRows(TABLE_QUERY)).toEqual([]);

    await runMigrations({ databaseUrl, migrationsFolder: MIGRATIONS_FOLDER });

    expect(await queryRows(TABLE_QUERY)).toEqual(TABLE_LIST);
  });

  it('change nothing in a second run', async () => {
    await runMigrations({ databaseUrl, migrationsFolder: MIGRATIONS_FOLDER });
    await queryRows("insert into repository (owner, name) values ('owner', 'demo')");
    const appliedList = await queryRows(APPLIED_QUERY);
    await runMigrations({ databaseUrl, migrationsFolder: MIGRATIONS_FOLDER });

    expect(await queryRows(APPLIED_QUERY)).toEqual(appliedList);
    expect(await queryRows('select name from repository')).toEqual([{ name: 'demo' }]);
  });
});

describe('the migrations on a database that has only merges', () => {
  let firstFolder = '';

  beforeAll(async () => {
    firstFolder = await mkdtemp(join(tmpdir(), 'docket-migrations-'));
    const journal = JSON.parse(
      await readFile(join(MIGRATIONS_FOLDER, 'meta', '_journal.json'), 'utf8'),
    );
    await mkdir(join(firstFolder, 'meta'));
    await writeFile(
      join(firstFolder, 'meta', '_journal.json'),
      JSON.stringify({ ...journal, entries: journal.entries.slice(0, 1) }),
    );
    await copyFile(
      join(MIGRATIONS_FOLDER, `${FIRST_MIGRATION}.sql`),
      join(firstFolder, `${FIRST_MIGRATION}.sql`),
    );
  });

  afterAll(async () => {
    await rm(firstFolder, { recursive: true, force: true });
  });

  it('keep a stored merge and then take an open item', async () => {
    await runMigrations({ databaseUrl, migrationsFolder: firstFolder });
    await queryRows("insert into repository (owner, name) values ('owner', 'demo')");
    await queryRows(
      `insert into item_snapshot select id, 1, 'sha', now(), now(), now(), '{"pull": 1}' from repository`,
    );
    const mergedList = await queryRows('select * from item_snapshot');
    await runMigrations({ databaseUrl, migrationsFolder: MIGRATIONS_FOLDER });

    expect(mergedList).toHaveLength(1);
    expect(await queryRows('select * from item_snapshot')).toEqual(mergedList);

    await queryRows(
      `insert into item_snapshot select id, 2, null, now(), null, now(), '{}' from repository`,
    );

    expect(
      await queryRows('select number, head_sha, merged_at from item_snapshot where number = 2'),
    ).toEqual([{ number: 2, head_sha: null, merged_at: null }]);
  });
});
