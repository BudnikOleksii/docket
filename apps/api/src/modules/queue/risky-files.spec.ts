import { describe, expect, it } from 'vitest';

import type { ReviewedFile } from './queue-input.types';

import { getRiskyFileList, getRiskySummary } from './risky-files';

const RISKY_PATH_LIST = [
  'apps/api/src/database/migrations/**',
  'scripts/afk/**',
  'afk.config.json',
  '.mcp.json',
  '.claude/**',
  '.github/**',
  '**/openapi.json',
  'Dockerfile',
];

const prepareFile = (file: Partial<ReviewedFile> & Pick<ReviewedFile, 'path'>): ReviewedFile => ({
  status: 'modified',
  lineCount: 1,
  ...file,
});

const summarize = (...fileList: ReviewedFile[]) =>
  getRiskySummary({ fileList, riskyPathList: RISKY_PATH_LIST });

describe('getRiskySummary', () => {
  it('is empty when no file is on a risky path', () => {
    expect(summarize(prepareFile({ path: 'docs/a.md' }))).toBeUndefined();
  });

  it('counts the lines of the risky files and names each kind once', () => {
    expect(
      summarize(
        prepareFile({ path: '.github/workflows/ci.yml', lineCount: 2 }),
        prepareFile({ path: 'apps/api/src/database/migrations/meta/a.json', lineCount: 5 }),
        prepareFile({ path: 'scripts/afk/a.mjs', lineCount: 1 }),
        prepareFile({ path: 'scripts/afk/a.test.mjs', lineCount: 2 }),
        prepareFile({ path: 'src/index.ts', lineCount: 40 }),
      ),
    ).toEqual({
      riskyLineCount: 10,
      riskyKindList: ['AGENT_RULES', 'DATABASE_MIGRATION'],
      riskyDirectoryList: ['.github/workflows'],
    });
  });

  it.each(['.claude/rules/a.md', 'scripts/afk/a.mjs', 'afk.config.json', '.mcp.json'])(
    'calls %s agent rules and scripts',
    (path) => {
      expect(summarize(prepareFile({ path }))).toMatchObject({
        riskyKindList: ['AGENT_RULES'],
        riskyDirectoryList: [],
      });
    },
  );

  it('names directories by alphabet, each once, and a file in the root by its name', () => {
    expect(
      summarize(
        prepareFile({ path: 'packages/b/openapi.json' }),
        prepareFile({ path: 'Dockerfile' }),
        prepareFile({ path: '.github/a.yml' }),
        prepareFile({ path: '.github/b.yml' }),
      ),
    ).toMatchObject({
      riskyKindList: [],
      riskyDirectoryList: ['.github', 'Dockerfile', 'packages/b'],
    });
  });

  it('judges a file that moved out of a risky path by its old name', () => {
    expect(
      summarize(prepareFile({ path: 'docs/a.mjs', previousPath: 'scripts/afk/a.mjs' })),
    ).toEqual({ riskyLineCount: 1, riskyKindList: ['AGENT_RULES'], riskyDirectoryList: [] });
  });

  it('counts the lines once when both names are risky', () => {
    expect(
      summarize(
        prepareFile({ path: '.claude/a.md', previousPath: 'scripts/afk/a.md', lineCount: 3 }),
      ),
    ).toMatchObject({ riskyLineCount: 3 });
  });
});

describe('getRiskyFileList', () => {
  it('has the files that the summary counts: a moved one and one without lines too', () => {
    const fileList = [
      prepareFile({ path: 'scripts/afk/a.mjs', lineCount: 4 }),
      prepareFile({ path: 'docs/a.mjs', previousPath: 'scripts/afk/b.mjs', lineCount: 2 }),
      prepareFile({ path: 'docs/a.md', lineCount: 40 }),
      prepareFile({ path: '.claude/logo.png', lineCount: 0 }),
    ];
    const [first, moved, , binary] = fileList;
    const riskyFileList = getRiskyFileList({ fileList, riskyPathList: RISKY_PATH_LIST });

    expect(riskyFileList).toEqual([first, moved, binary]);
    expect(riskyFileList.reduce((sum, { lineCount }) => sum + lineCount, 0)).toBe(
      summarize(...fileList)?.riskyLineCount,
    );
  });
});
