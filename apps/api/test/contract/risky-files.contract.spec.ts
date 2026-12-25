import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';

import { getRiskyPathList } from '../../src/modules/queue/risky-files';

type ListRiskyFiles = (pathList: string[], riskyPathList: string[]) => string[];

const GATES_PATH = resolve(process.cwd(), '../../scripts/afk/gates.mjs');
const RECORDED_DIRECTORY = resolve(process.cwd(), 'fixtures/github/supertool');

const RISKY_PATH_LIST = [
  'scripts/*.mjs',
  'apps/api/src/database/migrations/**',
  '**/api-contract/**',
  '**/openapi.json',
  'packages/*/src/**/index.ts',
  '.github/**',
  'afk.config.json',
  'docs/(a|b)/[id]+$.md',
];
const RISKY_LIST = [
  'scripts/a.mjs',
  'apps/api/src/database/migrations/meta/0000_snapshot.json',
  'api-contract/a.ts',
  'packages/shared/core/src/api-contract/a/b.ts',
  'openapi.json',
  'apps/api/openapi.json',
  'packages/ui/src/index.ts',
  'packages/ui/src/a/b/index.ts',
  '.github/workflows/ci.yml',
  'afk.config.json',
  'docs/(a|b)/[id]+$.md',
];
const SAFE_LIST = [
  'scripts/afk/a.mjs',
  'scripts/a.mjsx',
  'scripts/a-mjs',
  'apps/api/src/database/migrations.ts',
  'packages/api-contract.ts',
  'my-openapi.json',
  'packages/a/b/src/index.ts',
  'xgithub/workflows/ci.yml',
  'afkxconfig.json',
  'docs/afk.config.json',
  'docs/a/i.md',
];

const readRecorded = async (path: string) =>
  JSON.parse(await readFile(resolve(RECORDED_DIRECTORY, path), 'utf8'));

const returnNothing: ListRiskyFiles = () => [];

describe('the files on risky paths', () => {
  let listRiskyFileList = returnNothing;

  beforeAll(async () => {
    ({ listRiskyFileList } = await import(pathToFileURL(GATES_PATH).href));
  });

  it('are the ones of the gates of afk for every form of a path', () => {
    const pathList = [...RISKY_LIST, ...SAFE_LIST];

    expect(getRiskyPathList({ pathList, riskyPathList: RISKY_PATH_LIST })).toEqual(RISKY_LIST);
    expect(listRiskyFileList(pathList, RISKY_PATH_LIST)).toEqual(RISKY_LIST);
  });

  it.each([
    { number: 229, riskyCount: 12 },
    { number: 231, riskyCount: 0 },
  ])('are the ones of the gates of afk for #$number', async ({ number, riskyCount }) => {
    const fileList: { filename: string }[] = await readRecorded(`items/${number}/files.json`);
    const { riskyPaths } = await readRecorded('afk.config.json');
    const pathList = fileList.map(({ filename }) => filename);
    const riskyList = getRiskyPathList({ pathList, riskyPathList: riskyPaths });

    expect(riskyList).toHaveLength(riskyCount);
    expect(riskyList).toEqual(listRiskyFileList(pathList, riskyPaths));
  });
});
