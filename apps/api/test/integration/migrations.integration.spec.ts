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

const TABLE_LIST = [
  { name: 'created_issue' },
  { name: 'decision' },
  { name: 'item_snapshot' },
  { name: 'repository' },
  { name: 'repository_import' },
  { name: 'seen_mark' },
];
const TABLE_QUERY =
  "select table_name as name from information_schema.tables where table_schema = 'public' order by 1";
const APPLIED_QUERY = 'select * from drizzle.__drizzle_migrations order by id';
const EMPTY_QUERY =
  'drop schema if exists drizzle cascade; drop schema public cascade; create schema public';
const MIGRATION_LIST = [
  '0000_repository_snapshot',
  '0001_open_items',
  '0002_decision',
  '0003_comment',
  '0004_seen_mark',
  '0005_created_issue',
];
const COUNT_BEFORE_DECISIONS = 2;
const COUNT_BEFORE_COMMENTS = 3;
const COUNT_BEFORE_MARKS = 4;
const COUNT_BEFORE_ISSUES = 5;
const COUNT_BEFORE_LIST = 6;
const BOTH = 2;
const OTHER_ID = 2;
/** The columns that every earlier version has: later ones may be added. */
const REPOSITORY_QUERY =
  'select id, owner, name, added_at, answers, read_at, failure_code, failed_since, limit_ends_at from repository';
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

/** A folder with the first migrations, as an earlier version of Docket had it. */
const prepareEarlierFolder = async (migrationCount: number): Promise<string> => {
  const folder = await mkdtemp(join(tmpdir(), 'docket-migrations-'));
  const journal = JSON.parse(
    await readFile(join(MIGRATIONS_FOLDER, 'meta', '_journal.json'), 'utf8'),
  );
  await mkdir(join(folder, 'meta'));
  await writeFile(
    join(folder, 'meta', '_journal.json'),
    JSON.stringify({ ...journal, entries: journal.entries.slice(0, migrationCount) }),
  );
  await Promise.all(
    MIGRATION_LIST.slice(0, migrationCount).map(async (name) =>
      copyFile(join(MIGRATIONS_FOLDER, `${name}.sql`), join(folder, `${name}.sql`)),
    ),
  );

  return folder;
};

describe('the migrations on a database that has only merges', () => {
  let firstFolder = '';

  beforeAll(async () => {
    firstFolder = await prepareEarlierFolder(1);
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

describe('the migrations on a database without decisions', () => {
  let earlierFolder = '';

  beforeAll(async () => {
    earlierFolder = await prepareEarlierFolder(COUNT_BEFORE_DECISIONS);
  });

  afterAll(async () => {
    await rm(earlierFolder, { recursive: true, force: true });
  });

  it('add the table of the decisions and keep the stored data', async () => {
    await runMigrations({ databaseUrl, migrationsFolder: earlierFolder });
    await queryRows("insert into repository (owner, name) values ('owner', 'demo')");
    await queryRows(
      `insert into item_snapshot select id, 1, 'sha', now(), null, now(), '{"openPull": 1}' from repository`,
    );
    const readAll = async () => [
      await queryRows(REPOSITORY_QUERY),
      await queryRows('select * from item_snapshot'),
    ];
    const storedList = await readAll();

    expect(await queryRows(TABLE_QUERY)).toEqual([
      { name: 'item_snapshot' },
      { name: 'repository' },
    ]);

    await runMigrations({ databaseUrl, migrationsFolder: MIGRATIONS_FOLDER });

    expect(await queryRows(TABLE_QUERY)).toEqual(TABLE_LIST);
    expect(await readAll()).toEqual(storedList);
    expect(await queryRows('select * from decision')).toEqual([]);
  });
});

describe('the migrations on a database that has only approvals', () => {
  let earlierFolder = '';

  beforeAll(async () => {
    earlierFolder = await prepareEarlierFolder(COUNT_BEFORE_COMMENTS);
  });

  afterAll(async () => {
    await rm(earlierFolder, { recursive: true, force: true });
  });

  it('keep them and then take a comment, which has no commit', async () => {
    const insert = 'insert into decision (kind, owner, name, number, head_sha, started_at, result)';
    await runMigrations({ databaseUrl, migrationsFolder: earlierFolder });
    await queryRows(`${insert} values ('APPROVAL', 'owner', 'demo', 5, 'sha', now(), 'APPROVED')`);
    const approvalList = await queryRows('select * from decision');
    await runMigrations({ databaseUrl, migrationsFolder: MIGRATIONS_FOLDER });

    expect(approvalList).toHaveLength(1);
    expect(await queryRows('select * from decision')).toEqual(approvalList);

    await queryRows(`${insert} values ('COMMENT', 'owner', 'demo', 6, null, now(), 'POSTED')`);

    expect(await queryRows("select head_sha from decision where kind = 'COMMENT'")).toEqual([
      { head_sha: null },
    ]);
  });
});

const fillEarlierTables = async (): Promise<void> => {
  await queryRows("insert into repository (owner, name) values ('owner', 'demo')");
  await queryRows(
    `insert into item_snapshot select id, 1, 'sha', now(), now(), now(), '{"pull": 1}' from repository`,
  );
  await queryRows(
    "insert into decision (kind, owner, name, number, started_at, result) values ('COMMENT', 'owner', 'demo', 6, now(), 'POSTED')",
  );
};

/** As the version before the list of repositories had them, with a repository that met a limit. */
const fillTablesBeforeList = async (): Promise<void> => {
  await fillEarlierTables();
  await queryRows(
    `update repository set answers = '{"config": 1}', read_at = now(), failure_code = 'LIMIT_REACHED', failed_since = now(), limit_ends_at = now()`,
  );
  await queryRows("insert into seen_mark values ('owner', 'demo', 1, 'row', now())");
  await queryRows("insert into created_issue values ('owner', 'demo', 1, 'row', 12, now())");
};

const insertListed = async (name: string, gitHubId: number): Promise<unknown> =>
  queryRows(
    `insert into repository (owner, name, listed_at, github_id) values ('owner', '${name}', now(), ${gitHubId})`,
  );

const readEarlierTables = async () => [
  await queryRows(REPOSITORY_QUERY),
  await queryRows('select * from item_snapshot'),
  await queryRows('select * from decision'),
];

describe('the migrations on a database without marks', () => {
  let earlierFolder = '';

  beforeAll(async () => {
    earlierFolder = await prepareEarlierFolder(COUNT_BEFORE_MARKS);
  });

  afterAll(async () => {
    await rm(earlierFolder, { recursive: true, force: true });
  });

  it('add the table of the marks and keep everything that is stored', async () => {
    await runMigrations({ databaseUrl, migrationsFolder: earlierFolder });
    await fillEarlierTables();
    const storedList = await readEarlierTables();

    expect(storedList).toMatchObject([{ length: 1 }, { length: 1 }, { length: 1 }]);

    await runMigrations({ databaseUrl, migrationsFolder: MIGRATIONS_FOLDER });

    expect(await queryRows(TABLE_QUERY)).toEqual(TABLE_LIST);
    expect(await readEarlierTables()).toEqual(storedList);
    expect(await queryRows('select * from seen_mark')).toEqual([]);
  });
});

describe('the migrations on a database without issues', () => {
  let earlierFolder = '';

  beforeAll(async () => {
    earlierFolder = await prepareEarlierFolder(COUNT_BEFORE_ISSUES);
  });

  afterAll(async () => {
    await rm(earlierFolder, { recursive: true, force: true });
  });

  it('add the table of the issues and keep everything that is stored', async () => {
    await runMigrations({ databaseUrl, migrationsFolder: earlierFolder });
    await fillEarlierTables();
    await queryRows("insert into seen_mark values ('owner', 'demo', 1, 'row', now())");
    const readAll = async () => [
      ...(await readEarlierTables()),
      await queryRows('select * from seen_mark'),
    ];
    const storedList = await readAll();

    expect(storedList.map(({ length }) => length)).toEqual([1, 1, 1, 1]);

    await runMigrations({ databaseUrl, migrationsFolder: MIGRATIONS_FOLDER });

    expect(await queryRows(TABLE_QUERY)).toEqual(TABLE_LIST);
    expect(await readAll()).toEqual(storedList);
    expect(await queryRows('select * from created_issue')).toEqual([]);
  });
});

describe('the migrations on a database without a list of repositories', () => {
  let earlierFolder = '';

  beforeAll(async () => {
    earlierFolder = await prepareEarlierFolder(COUNT_BEFORE_LIST);
  });

  afterAll(async () => {
    await rm(earlierFolder, { recursive: true, force: true });
  });

  it('keep everything that is stored, and no stored repository is in the list', async () => {
    await runMigrations({ databaseUrl, migrationsFolder: earlierFolder });
    await fillTablesBeforeList();
    const readAll = async () => [
      ...(await readEarlierTables()),
      await queryRows('select * from seen_mark'),
      await queryRows('select * from created_issue'),
    ];
    const storedList = await readAll();

    expect(storedList.map(({ length }) => length)).toEqual([1, 1, 1, 1, 1]);

    await runMigrations({ databaseUrl, migrationsFolder: MIGRATIONS_FOLDER });

    expect(await queryRows(TABLE_QUERY)).toEqual(TABLE_LIST);
    expect(await readAll()).toEqual(storedList);
    expect(await queryRows('select listed_at, github_id from repository')).toEqual([
      { listed_at: null, github_id: null },
    ]);
    expect(await queryRows('select * from repository_import')).toEqual([]);
  });
});

describe('the list of repositories', () => {
  beforeEach(async () => {
    await runMigrations({ databaseUrl, migrationsFolder: MIGRATIONS_FOLDER });
  });

  it('takes no name twice, whatever its letter case is, and no id twice', async () => {
    await insertListed('demo', 1);

    await expect(insertListed('DEMO', OTHER_ID)).rejects.toThrow('repository_listed_name_index');
    await expect(insertListed('other', 1)).rejects.toThrow('repository_listed_github_id_index');

    await queryRows('update repository set listed_at = null');
    await insertListed('DEMO', 1);

    expect(await queryRows('select name from repository order by id')).toHaveLength(BOTH);
  });

  it('is imported once', async () => {
    const insert = 'insert into repository_import (imported_at) values (now())';
    await queryRows(insert);

    await expect(queryRows(insert)).rejects.toThrow('repository_import_pkey');
    await expect(
      queryRows('insert into repository_import (id, imported_at) values (2, now())'),
    ).rejects.toThrow('repository_import_one_row');
  });
});
