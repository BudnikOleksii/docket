import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { LINT_CONFIG_ROOT } from '../../contour/paths.mjs';
import { checkDeclaredDependenciesRepo } from './declared-dependencies.mjs';
import { PACKAGE_TYPE } from './package-map.mjs';
import { checkUnclassifiedPackageRepo } from './unclassified-package.mjs';
import {
  expandWorkspaceGlob,
  findImporter,
  listWorkspacePackageList,
  parseWorkspaceGlobList,
  resolveImportTarget,
} from './workspace.mjs';

const WORKSPACE_TEXT = [
  'packages:',
  "  - 'apps/*'",
  '  - "packages/*" # comment',
  '  - scripts/ops',
  'catalog:',
  "  - 'not/a/package'",
].join('\n');

const temporaryDirectoryList = [];

const prepareRepo = (manifestByDirectory) => {
  const root = mkdtempSync(join(LINT_CONFIG_ROOT, '.package-boundaries-test-'));

  temporaryDirectoryList.push(root);
  writeFileSync(join(root, 'pnpm-workspace.yaml'), WORKSPACE_TEXT);
  Object.entries(manifestByDirectory).forEach(([directory, manifest]) => {
    mkdirSync(join(root, directory), { recursive: true });
    writeFileSync(join(root, directory, 'package.json'), JSON.stringify(manifest));
  });

  return root;
};

afterEach(() => {
  temporaryDirectoryList
    .splice(0)
    .forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

describe('parseWorkspaceGlobList', () => {
  it('reads the packages list and stops at the next top-level key', () => {
    expect(parseWorkspaceGlobList(WORKSPACE_TEXT)).toEqual(['apps/*', 'packages/*', 'scripts/ops']);
  });

  it('returns nothing without a packages key', () => {
    expect(parseWorkspaceGlobList('catalog:\n  a: 1\n')).toEqual([]);
  });
});

describe('expandWorkspaceGlob', () => {
  it('fails closed on a glob it cannot expand', () => {
    expect(() => expandWorkspaceGlob({ root: '.', glob: 'packages/**' })).toThrow('not supported');
  });
});

describe('a miniature repo', () => {
  it('lists the root and the workspace packages that have a manifest', () => {
    const root = prepareRepo({
      '.': { name: 'docket' },
      'apps/budget': { name: '@docket/budget' },
      'packages/features': { name: '@docket/features' },
      'scripts/ops': { name: '@docket/ops-scripts' },
    });
    mkdirSync(join(root, 'packages', 'empty'));

    expect(listWorkspacePackageList(root).map(({ directory }) => directory)).toEqual([
      '.',
      'apps/budget',
      'packages/features',
      'scripts/ops',
    ]);
  });

  it('finds the importer of a file and resolves a relative import into another package', () => {
    const root = prepareRepo({
      'packages/features': { name: '@docket/features' },
      'packages/surfaces': { name: '@docket/surfaces' },
    });
    const filename = join(root, 'packages/features/src/a/ui/A.tsx');

    expect(findImporter({ filename, root })).toMatchObject({
      name: '@docket/features',
      type: PACKAGE_TYPE.FEATURES,
      subpath: 'src/a/ui/A.tsx',
    });
    expect(
      resolveImportTarget({ specifier: '../../../../surfaces/src/b/ui/B', filename, root }),
    ).toEqual({ name: '@docket/surfaces', type: PACKAGE_TYPE.SURFACES, subpath: 'src/b/ui/B' });
    expect(resolveImportTarget({ specifier: 'react', filename, root })).toBeUndefined();
    expect(
      resolveImportTarget({ specifier: '../../../../../../outside', filename, root }),
    ).toBeUndefined();
    expect(
      resolveImportTarget({ specifier: '@docket/core/src/primitives/x', filename, root }),
    ).toEqual({ name: '@docket/core', type: PACKAGE_TYPE.CORE, subpath: 'src/primitives/x' });
  });

  it('resolves a relative import into an unnamed tool app by its directory', () => {
    const root = prepareRepo({
      'apps/budget': {},
      'packages/features': { name: '@docket/features' },
    });
    const filename = join(root, 'packages/features/src/a/ui/A.tsx');

    expect(
      resolveImportTarget({ specifier: '../../../../../apps/budget/src/page', filename, root }),
    ).toEqual({ name: 'apps/budget', type: PACKAGE_TYPE.APP, subpath: 'src/page' });
    expect(findImporter({ filename: join(root, 'apps/budget/src/page.ts'), root })).toMatchObject({
      name: 'apps/budget',
      type: PACKAGE_TYPE.APP,
    });
  });

  it('keeps an unnamed package outside apps/<tool> untyped, named by its directory', () => {
    const root = prepareRepo({
      'packages/scratch': {},
      'packages/features': { name: '@docket/features' },
    });
    const filename = join(root, 'packages/features/src/a/ui/A.tsx');

    expect(resolveImportTarget({ specifier: '../../../../scratch/src/b', filename, root })).toEqual(
      { name: 'packages/scratch', type: undefined, subpath: 'src/b' },
    );
  });

  it('treats a child directory whose name starts with two dots as inside the root', () => {
    const root = prepareRepo({ '..cache/pkg': { name: '@docket/features' } });

    expect(findImporter({ filename: join(root, '..cache/pkg/src/a.ts'), root })).toMatchObject({
      name: '@docket/features',
    });
  });

  it('reports each unclassified package once, at its manifest', () => {
    const root = prepareRepo({
      '.': { name: 'docket' },
      'packages/shell': { name: '@docket/shell' },
      'packages/ui': { name: '@docket/ui' },
    });

    expect(checkUnclassifiedPackageRepo({ repoRoot: root }).map(({ file }) => file)).toEqual([
      'packages/shell/package.json',
    ]);
  });

  it('reports each forbidden declaration at the manifest that declares it', () => {
    const root = prepareRepo({
      'apps/e2e': {
        name: '@docket/e2e',
        devDependencies: { '@docket/budget': 'workspace:*' },
      },
      'apps/budget': {
        name: '@docket/budget',
        dependencies: { '@docket/features': 'workspace:*', react: '19.3.0' },
      },
      'packages/features': {
        name: '@docket/features',
        dependencies: { '@docket/ui': 'workspace:*', '@docket/shell': 'workspace:*' },
        devDependencies: { '@docket/port-fakes': 'workspace:*' },
      },
      'packages/shell': { name: '@docket/shell', dependencies: { '@docket/features': '1' } },
    });

    expect(checkDeclaredDependenciesRepo({ repoRoot: root }).map(({ file }) => file)).toEqual([
      'apps/budget/package.json',
      'packages/features/package.json',
    ]);
  });
});
