import { describe, expect, it } from 'vitest';

import { applyRename, checkManifest, hashContent, MODE, preparePull } from './manifest.mjs';

const RENAME_LIST = [
  { from: '@source/', to: '@target/' },
  { from: 'SRC-', to: 'TGT-' },
];
const SAME_PATH = 'scripts/afk/queue.mjs';
const RENAMED_PATH = 'scripts/ops/push.mjs';
const EDITED_PATH = '.claude/agents/role.md';
const OWN_PATH = 'scripts/afk/repository.test.mjs';

const FILE_MAP = {
  [SAME_PATH]: 'queue',
  [RENAMED_PATH]: 'import "@target/core"',
  [EDITED_PATH]: 'edited role',
  [OWN_PATH]: 'own test',
};
const SOURCE_FILE_MAP = {
  [SAME_PATH]: 'queue',
  [RENAMED_PATH]: 'import "@source/core"',
  [EDITED_PATH]: 'role',
  [OWN_PATH]: 'source test',
};

const prepareManifest = () => ({
  commit: 'old',
  renameList: RENAME_LIST,
  completeDirectoryList: ['scripts/afk'],
  fileMap: {
    [SAME_PATH]: { mode: MODE.SAME, hash: hashContent(FILE_MAP[SAME_PATH]) },
    [RENAMED_PATH]: { mode: MODE.RENAMED, hash: hashContent(FILE_MAP[RENAMED_PATH]) },
    [EDITED_PATH]: { mode: MODE.EDITED, reason: 'ports', sourceHash: hashContent('role') },
    [OWN_PATH]: { mode: MODE.OWN, reason: 'values of the project' },
  },
});

const check = ({ manifest = prepareManifest(), fileMap = FILE_MAP } = {}) =>
  checkManifest({ manifest, readFile: (path) => fileMap[path], pathList: Object.keys(fileMap) });

const pull = (sourceFileMap) =>
  preparePull({
    manifest: prepareManifest(),
    commit: 'new',
    readSource: (path) => sourceFileMap[path],
    sourcePathList: Object.keys(sourceFileMap),
  });

describe('applyRename', () => {
  it('replaces every name', () => {
    expect(applyRename('@source/a @source/b SRC-1', RENAME_LIST)).toBe('@target/a @target/b TGT-1');
  });
});

describe('checkManifest', () => {
  it('accepts untouched copies and names every intended difference', () => {
    expect(check()).toEqual({
      problemList: [],
      lockedCount: 2,
      differenceList: [
        `${EDITED_PATH} (edited): ports`,
        `${OWN_PATH} (own): values of the project`,
      ],
    });
  });

  it.each([SAME_PATH, RENAMED_PATH])('rejects an edit of %s', (path) => {
    const { problemList } = check({ fileMap: { ...FILE_MAP, [path]: 'changed' } });

    expect(problemList).toEqual([expect.stringContaining(`${path}: edited here`)]);
  });

  it('rejects a missing file', () => {
    const { problemList } = check({ fileMap: { ...FILE_MAP, [SAME_PATH]: undefined } });

    expect(problemList).toEqual([`${SAME_PATH}: the file is missing`]);
  });

  it('rejects a new file in a directory that has to be complete, and only there', () => {
    const { problemList } = check({
      fileMap: { ...FILE_MAP, 'scripts/afk/extra.mjs': '', 'scripts/ops/extra.mjs': '' },
    });

    expect(problemList).toEqual(['scripts/afk/extra.mjs: not in setup-manifest.json']);
  });

  it.each([
    [{ mode: MODE.EDITED }, 'needs a reason'],
    [{ mode: MODE.OWN }, 'needs a reason'],
    [{ mode: 'loose', reason: 'x' }, 'unknown mode'],
  ])('rejects the entry %j', (entry, message) => {
    const manifest = prepareManifest();
    manifest.fileMap[EDITED_PATH] = entry;

    expect(check({ manifest }).problemList).toEqual([expect.stringContaining(message)]);
  });
});

describe('preparePull', () => {
  it('has nothing to do when the source did not change', () => {
    const { stepList, manifest } = pull(SOURCE_FILE_MAP);

    expect(stepList).toEqual([]);
    expect(manifest).toEqual({ ...prepareManifest(), commit: 'new' });
  });

  it('updates, renames, adds, removes and leaves an edited file to a person', () => {
    const { stepList, manifest } = pull({
      [RENAMED_PATH]: 'import "@source/lib"',
      [EDITED_PATH]: 'new role',
      [OWN_PATH]: 'new source test',
      'scripts/afk/new.mjs': 'new',
      'scripts/ops/unrelated.mjs': 'unrelated',
    });

    expect(stepList.map(({ action, path, content }) => [action, path, content])).toEqual([
      ['removed', SAME_PATH, undefined],
      ['update', RENAMED_PATH, 'import "@target/lib"'],
      ['merge', EDITED_PATH, undefined],
      ['add', 'scripts/afk/new.mjs', 'new'],
    ]);
    expect(Object.keys(manifest.fileMap)).toEqual([
      RENAMED_PATH,
      EDITED_PATH,
      OWN_PATH,
      'scripts/afk/new.mjs',
    ]);
    expect(manifest.fileMap[EDITED_PATH]).toEqual({
      mode: MODE.EDITED,
      reason: 'ports',
      sourceHash: hashContent('new role'),
    });
  });
});
