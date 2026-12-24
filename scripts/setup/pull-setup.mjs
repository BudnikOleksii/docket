import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { exit, stdout } from 'node:process';
import { fileURLToPath, URL } from 'node:url';
import { parseArgs } from 'node:util';

import { formatManifest, MANIFEST_PATH, preparePull } from './manifest.mjs';

const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url));
const USAGE_EXIT_CODE = 2;
const MAX_BUFFER_BYTES = 67_108_864;

const { values } = parseArgs({
  options: {
    from: { type: 'string' },
    ref: { type: 'string', default: 'origin/main' },
    write: { type: 'boolean', default: false },
  },
});

if (values.from === undefined) {
  stdout.write(
    'usage: pnpm setup:pull --from <checkout of supertool> [--ref <commit>] [--write]\n',
  );
  exit(USAGE_EXIT_CODE);
}

const readGit = (argumentList) =>
  execFileSync('git', argumentList, { cwd: values.from, maxBuffer: MAX_BUFFER_BYTES });

const commit = readGit(['rev-parse', '--verify', `${values.ref}^{commit}`])
  .toString()
  .trim();
const sourcePathList = readGit(['ls-tree', '-r', '-z', '--name-only', commit])
  .toString()
  .split('\0');
const readSource = (path) =>
  sourcePathList.includes(path) ? readGit(['show', `${commit}:${path}`]).toString() : undefined;

const manifestPath = join(REPO_ROOT, MANIFEST_PATH);
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const pull = preparePull({ manifest, commit, readSource, sourcePathList });

stdout.write(`setup: ${manifest.commit} -> ${commit}, ${pull.stepList.length} files\n`);
pull.stepList.forEach(({ action, path }) =>
  stdout.write(`  ${action.padEnd('removed'.length)} ${path}\n`),
);
stdout.write(`"merge" is by hand: git -C <checkout> diff ${manifest.commit} ${commit} -- <path>\n`);

if (values.write) {
  for (const { action, path, content } of pull.stepList) {
    const filePath = join(REPO_ROOT, path);

    if (action === 'removed') {
      rmSync(filePath, { force: true });
    } else if (action !== 'merge') {
      mkdirSync(dirname(filePath), { recursive: true });
      writeFileSync(filePath, content);
    }
  }

  writeFileSync(manifestPath, formatManifest(pull.manifest));
}
