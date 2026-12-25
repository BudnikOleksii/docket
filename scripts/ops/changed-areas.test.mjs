import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  checkIsLocalManifestChange,
  formatGithubOutput,
  getDiffDecision,
  getJobDecision,
  JOB,
  JOB_LIST,
  listChangedScriptList,
  listCiScriptNameList,
  mergeJobDecisionList,
  prepareFullRunDecision,
  REASON,
} from './changed-areas.mjs';

const getRunningJobList = (decision) => JOB_LIST.filter((job) => decision.jobs[job].run);

const ALWAYS_JOB_LIST = [JOB.FMT_CHECK, JOB.AI_SETUP];

const ANY_CODE_JOB_LIST = [
  JOB.LINT,
  JOB.ARCH_CONTOUR,
  JOB.FMT_CHECK,
  JOB.AI_SETUP,
  JOB.TYPE_CHECK,
  JOB.BUILD,
  JOB.TEST,
  JOB.STORYBOOK,
];

const OPS_DIR = import.meta.dirname;
const ROOT_DIR = join(OPS_DIR, '..', '..');
// `from './x.mjs'`, `import './x.mjs'` and `import('./x.mjs')`, from any directory of the repository.
const LOCAL_IMPORT_PATTERN = /\b(?:from|import)\s*\(?\s*'(?<specifier>\.{1,2}\/[^']+)'/gu;
const CI_ENTRY_SCRIPT_LIST = [
  'scripts/ops/changed-areas.mjs',
  'scripts/ops/ci-ok.mjs',
  'scripts/ops/e2e-run.mjs',
];

const listImportedPathList = ({ path, source }) =>
  [...source.matchAll(LOCAL_IMPORT_PATTERN)].map(({ groups }) =>
    posix.join(posix.dirname(path), groups.specifier),
  );

const readRootFile = (path) => readFileSync(join(ROOT_DIR, path), 'utf8');

// Reads the imports, so a new one cannot fall out of the map.
const listScriptPathList = (entryPathList) => {
  const pathSet = new Set(entryPathList);

  // A set also visits what is added to it during the loop.
  for (const path of pathSet) {
    for (const importedPath of listImportedPathList({ path, source: readRootFile(path) })) {
      pathSet.add(importedPath);
    }
  }

  return [...pathSet];
};

describe('getJobDecision', () => {
  describe('one changed area', () => {
    it('runs only the jobs that always run for a docs-only change', () => {
      const actual = getJobDecision([
        'docs/modernization/README.md',
        'CLAUDE.md',
        'apps/e2e/AGENTS.md',
        '.claude/skills/create-pr/SKILL.md',
        'docs/sdd/diagram.png',
      ]);

      expect(getRunningJobList(actual)).toEqual(ALWAYS_JOB_LIST);
      expect(actual.runEverything).toBe(false);
    });

    it('runs only the jobs that always run for an empty diff', () => {
      expect(getRunningJobList(getJobDecision([]))).toEqual(ALWAYS_JOB_LIST);
    });

    it('runs the code jobs and e2e, but not client-drift, for a single frontend package', () => {
      const actual = getJobDecision(['packages/ui/src/components/button/Button.tsx']);

      expect(getRunningJobList(actual)).toEqual([...ANY_CODE_JOB_LIST, JOB.E2E]);
    });

    it('adds client-drift and e2e for an API-only change', () => {
      const actual = getJobDecision(['apps/api/src/users/users.service.ts']);

      expect(getRunningJobList(actual)).toEqual([...ANY_CODE_JOB_LIST, JOB.CLIENT_DRIFT, JOB.E2E]);
      expect(actual.jobs[JOB.CLIENT_DRIFT].reason).toBe('apps/api/src/users/users.service.ts');
    });

    it.each([
      'packages/shared/core/src/api-contract/types.gen.ts',
      'packages/adapters/backend-api/openapi-ts.config.ts',
    ])('adds client-drift for %s, a part of the generated client', (path) => {
      expect(getJobDecision([path]).jobs[JOB.CLIENT_DRIFT].run).toBe(true);
    });

    it('adds stylelint for a styles-only change and leaves i18n-parity and client-drift off', () => {
      const actual = getJobDecision(['packages/ui/src/components/button/Button.module.scss']);

      expect(getRunningJobList(actual)).toEqual([
        JOB.LINT,
        JOB.ARCH_CONTOUR,
        JOB.FMT_CHECK,
        JOB.AI_SETUP,
        JOB.TYPE_CHECK,
        JOB.STYLELINT,
        JOB.BUILD,
        JOB.TEST,
        JOB.STORYBOOK,
        JOB.E2E,
      ]);
    });

    it('adds i18n-parity for a messages-only change', () => {
      const actual = getJobDecision(['apps/money-tracker/messages/uk.json']);

      expect(getRunningJobList(actual)).toEqual([...ANY_CODE_JOB_LIST, JOB.I18N_PARITY, JOB.E2E]);
    });

    it('adds i18n-parity when the parity script itself changes, without e2e', () => {
      const actual = getJobDecision(['scripts/check-i18n-parity.mjs']);

      expect(getRunningJobList(actual)).toEqual([...ANY_CODE_JOB_LIST, JOB.I18N_PARITY]);
    });

    it('runs stylelint when a package manifest changes', () => {
      expect(getJobDecision(['packages/ui/package.json']).jobs[JOB.STYLELINT].run).toBe(true);
    });

    it('runs e2e but no API jobs for a Dockerfile change', () => {
      const actual = getJobDecision(['docker/web.Dockerfile']);

      expect(getRunningJobList(actual)).toEqual([...ANY_CODE_JOB_LIST, JOB.E2E]);
    });
  });

  describe('ai-setup', () => {
    it.each([
      'docs/modernization/README.md',
      'apps/api/src/users/users.service.ts',
      'skills-lock.json',
    ])('runs when only %s changes', (path) => {
      expect(getJobDecision([path]).jobs[JOB.AI_SETUP]).toEqual({
        run: true,
        reason: REASON.ALWAYS,
      });
    });
  });

  describe('the locale constant the parity script reads', () => {
    it.each(['packages/shared/config/src/i18n/locales.ts'])(
      'adds i18n-parity when %s changes',
      (path) => {
        expect(getJobDecision([path]).jobs[JOB.I18N_PARITY]).toEqual({ run: true, reason: path });
      },
    );

    it.each(listScriptPathList(['scripts/check-i18n-parity.mjs']))(
      'runs i18n-parity when %s changes, a script that the job runs',
      (path) => {
        expect(getJobDecision([path]).jobs[JOB.I18N_PARITY]).toEqual({ run: true, reason: path });
      },
    );
  });

  describe('run-everything paths, afk inputs and the architecture contour', () => {
    it.each([
      'pnpm-lock.yaml',
      '.github/workflows/ci.yml',
      '.github/actions/env-versions/action.yml',
      'turbo.json',
      'pnpm-workspace.yaml',
      'package.json',
      '.nvmrc',
      'afk.config.json',
      'scripts/ops/changed-areas.mjs',
    ])('runs everything when %s changes', (path) => {
      const actual = getJobDecision(['docs/modernization/README.md', path]);

      expect(getRunningJobList(actual)).toEqual(JOB_LIST);
      expect(actual.runEverything).toBe(true);
      expect(actual.jobs[JOB.E2E].reason).toBe(path);
    });

    it.each(listScriptPathList(CI_ENTRY_SCRIPT_LIST))(
      'runs everything when %s changes, a script that decides or runs a CI job',
      (path) => {
        expect(getJobDecision([path]).runEverything).toBe(true);
      },
    );

    it.each([
      ["import { x } from './a.mjs';", 'scripts/ops/a.mjs'],
      ["export { x } from './a.mjs';", 'scripts/ops/a.mjs'],
      ["import './a.mjs';", 'scripts/ops/a.mjs'],
      ["const { x } = await import('./a.mjs');", 'scripts/ops/a.mjs'],
      ["import { x } from '../afk/a.mjs';", 'scripts/afk/a.mjs'],
    ])('follows the import %s of a script', (source, expected) => {
      expect(listImportedPathList({ path: 'scripts/ops/ci-ok.mjs', source })).toEqual([expected]);
    });

    it('runs the code jobs, not e2e, for the specs the afk tests take as input', () => {
      const actual = getJobDecision(['docs/specs/transactions/spec.md']);

      expect(getRunningJobList(actual)).toEqual(ANY_CODE_JOB_LIST);
      expect(getJobDecision(['docs/changes/12-export/tasks.md']).jobs[JOB.TEST].run).toBe(true);
    });

    it('runs the code jobs, not e2e, for the afk scripts', () => {
      expect(getRunningJobList(getJobDecision(['scripts/afk/queue.mjs']))).toEqual(
        ANY_CODE_JOB_LIST,
      );
    });

    it.each([
      'packages/lint-config/rules/registry.mjs',
      'packages/lint-config/architecture-limits.json',
      'packages/lint-config/fixtures/contour/no-unsanctioned-disable/bad/disable-self.ts',
      'apps/money-tracker/src/proxy.ts',
      'scripts/check-fixtures.mjs',
      'commitlint.config.ts',
    ])('runs arch-contour when %s changes', (path) => {
      expect(getJobDecision([path]).jobs[JOB.ARCH_CONTOUR]).toEqual({ run: true, reason: path });
    });

    it('runs the code jobs, not e2e, for a change in the lint-config package only', () => {
      const actual = getJobDecision([
        'packages/lint-config/rules/registry.mjs',
        'packages/lint-config/configs/architecture.json',
      ]);

      expect(getRunningJobList(actual)).toEqual(ANY_CODE_JOB_LIST);
    });

    it.each([
      'apps/money-tracker/src/proxy.ts',
      'packages/stylelint-config/index.js',
      'packages/lint-config-next/index.mjs',
      'pnpm-lock.yaml',
    ])('runs e2e when %s changes together with the lint-config package', (path) => {
      const actual = getJobDecision(['packages/lint-config/rules/registry.mjs', path]);

      expect(actual.jobs[JOB.E2E]).toEqual({ run: true, reason: path });
    });

    it('skips arch-contour for a docs-only change, also inside the lint-config package', () => {
      const actual = getJobDecision([
        'packages/lint-config/AGENTS.md',
        'docs/modernization/decisions.md',
      ]);

      expect(actual.jobs[JOB.ARCH_CONTOUR].run).toBe(false);
    });
  });

  describe('a local change of the root manifest', () => {
    it('runs the code jobs, not e2e, for a local change of the root manifest', () => {
      const actual = getJobDecision(['package.json'], { isLocalManifestChange: true });

      expect(getRunningJobList(actual)).toEqual(ANY_CODE_JOB_LIST);
      expect(getJobDecision(['package.json']).runEverything).toBe(true);
    });

    it('does not let a local change of the root manifest hide another path', () => {
      const options = { isLocalManifestChange: true };

      expect(getJobDecision(['package.json', 'pnpm-lock.yaml'], options).runEverything).toBe(true);
      expect(
        getJobDecision(['package.json', 'apps/api/src/main.ts'], options).jobs[JOB.E2E].run,
      ).toBe(true);
    });
  });

  describe('unknown, mixed and edge-case paths', () => {
    it('runs everything for a root file it does not know', () => {
      const actual = getJobDecision(['brand-new.config.json']);

      expect(actual.runEverything).toBe(true);
    });

    it('takes the union for a mixed change', () => {
      const actual = getJobDecision([
        'docs/modernization/decisions.md',
        'apps/money-tracker/messages/en.json',
        'apps/api/src/app/app.module.ts',
        'packages/ui/src/styles/tokens.scss',
      ]);

      expect(getRunningJobList(actual)).toEqual(JOB_LIST);
      expect(actual.runEverything).toBe(false);
    });

    it('does not treat a Markdown file inside an app as an app change', () => {
      const actual = getJobDecision(['apps/api/README.md']);

      expect(getRunningJobList(actual)).toEqual(ALWAYS_JOB_LIST);
    });

    it('treats MDX and nested package manifests as code', () => {
      expect(getJobDecision(['packages/ui/src/Intro.mdx']).jobs[JOB.BUILD].run).toBe(true);
      expect(getJobDecision(['apps/api/package.json']).jobs[JOB.CLIENT_DRIFT].run).toBe(true);
    });

    it('ignores blank entries', () => {
      expect(getRunningJobList(getJobDecision(['', '  ']))).toEqual(ALWAYS_JOB_LIST);
    });
  });
});

describe('prepareFullRunDecision', () => {
  it('turns every job on', () => {
    const actual = prepareFullRunDecision();

    expect(getRunningJobList(actual)).toEqual(JOB_LIST);
    expect(actual.jobs[JOB.E2E].reason).toBe(REASON.FORCED);
  });
});

describe('mergeJobDecisionList', () => {
  it('runs a job when any decision needs it', () => {
    const actual = mergeJobDecisionList([
      getJobDecision(['docs/a.md']),
      getJobDecision(['apps/api/src/main.ts']),
    ]);

    expect(actual.jobs[JOB.E2E]).toEqual({ run: true, reason: 'apps/api/src/main.ts' });
    expect(actual.jobs[JOB.I18N_PARITY].run).toBe(false);
  });

  it('runs nothing for an empty list', () => {
    expect(getRunningJobList(mergeJobDecisionList([]))).toEqual([]);
  });
});

describe('formatGithubOutput', () => {
  it('writes one name=value line per job', () => {
    const actual = formatGithubOutput(getJobDecision(['docs/a.md']));

    expect(actual).toContain('fmt-check=true\n');
    expect(actual).toContain('e2e=false\n');
    expect(actual.trim().split('\n')).toHaveLength(JOB_LIST.length);
  });
});

describe('listCiScriptNameList', () => {
  it('reads the short and the long form, with arguments, and adds the pre and post scripts', () => {
    const nameList = listCiScriptNameList('run: |\n  pnpm lint:arch --x\n  pnpm run build\n');

    expect(nameList).toEqual(
      expect.arrayContaining(['lint:arch', 'prelint:arch', 'postlint:arch', 'build', 'prebuild']),
    );
    expect(nameList).not.toContain('run');
  });
});

describe('listChangedScriptList', () => {
  const scriptNameList = ['lint', 'test'];

  it.each([
    ['{"scripts":{"lint":"a","test":"b"}}', '{"scripts":{"test":"b","lint":"a","dev":"c"}}', []],
    ['{"scripts":{"lint":"a"}}', '{"scripts":{"lint":"a","test":"b"}}', ['test']],
    ['{"scripts":{"lint":"a"}}', '{}', ['lint']],
    ['{"scripts":{"lint":"a"}}', null, null],
    ['not json', '{}', null],
  ])('%s → %s: %j', (baseText, headText, expected) => {
    expect(listChangedScriptList({ baseText, headText, scriptNameList })).toEqual(expected);
  });
});

const WORKFLOW = 'run: |\n  pnpm lint\n  pnpm test --filter=a\n';

const prepareManifest = ({ scripts = {}, ...rest } = {}) =>
  JSON.stringify({
    name: 'docket',
    scripts: { lint: 'oxlint', test: 'turbo run test', gates: 'node gates.mjs', ...scripts },
    devDependencies: { turbo: '2.0.0' },
    ...rest,
  });

describe('checkIsLocalManifestChange', () => {
  it.each([
    ['a script that CI does not run', { scripts: { gates: 'node other.mjs', extra: 'x' } }, true],
    ['a script that CI runs', { scripts: { lint: 'true' } }, false],
    ['a hook of a script that CI runs', { scripts: { pretest: 'x' } }, false],
    ['a script that the install runs', { scripts: { postinstall: 'x' } }, false],
    ['a dependency', { devDependencies: { turbo: '2.0.1' } }, false],
    ['a new field', { engines: { node: '26' } }, false],
  ])('%s: %s', (_name, change, expected) => {
    const actual = checkIsLocalManifestChange({
      baseText: prepareManifest(),
      headText: prepareManifest(change),
      workflow: WORKFLOW,
    });

    expect(actual).toBe(expected);
  });

  it.each([
    ['not json', prepareManifest()],
    [prepareManifest(), 'not json'],
    ['null', prepareManifest()],
  ])('is false when a side cannot be read: %s → %s', (baseText, headText) => {
    expect(checkIsLocalManifestChange({ baseText, headText, workflow: WORKFLOW })).toBe(false);
  });
});

describe('the root scripts of this repository', () => {
  it('has no script that CI runs and that calls a root script CI does not name', () => {
    const { scripts } = JSON.parse(readRootFile('package.json'));
    const ciNameList = listCiScriptNameList(readRootFile('.github/workflows/ci.yml'));
    const hiddenList = ciNameList
      .flatMap((name) => listCiScriptNameList(scripts[name] ?? ''))
      .filter((name) => Object.hasOwn(scripts, name) && !ciNameList.includes(name));

    expect(ciNameList).toContain('test:e2e');
    expect(hiddenList).toEqual([]);
  });
});

describe('getDiffDecision', () => {
  let cwd = '';
  const git = (...argumentList) =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...argumentList], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  const commitManifest = (text) => {
    writeFileSync(join(cwd, 'package.json'), text);
    git('add', '--all');
    git('commit', '--quiet', '--message', 'x');
  };

  beforeEach(() => {
    cwd = mkdtempSync(join(tmpdir(), 'changed-areas-'));
    git('init', '--quiet');
    commitManifest(prepareManifest());
  });

  afterEach(() => {
    rmSync(cwd, { recursive: true, force: true });
  });

  it.each([
    [{ scripts: { gates: 'node other.mjs' } }, false],
    [{ scripts: { lint: 'true' } }, true],
    [{ devDependencies: {} }, true],
  ])('compares the root manifest of both commits: %j', (change, runEverything) => {
    commitManifest(prepareManifest(change));

    const actual = getDiffDecision({ base: 'HEAD^1', head: 'HEAD', cwd });

    expect(actual.runEverything).toBe(runEverything);
    expect(actual.jobs[JOB.E2E].run).toBe(runEverything);
  });

  it('runs everything when the root manifest is deleted', () => {
    git('rm', '--quiet', 'package.json');
    git('commit', '--quiet', '--message', 'x');

    expect(getDiffDecision({ base: 'HEAD^1', head: 'HEAD', cwd }).runEverything).toBe(true);
  });
});
