import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { exit, stdout } from 'node:process';
import { fileURLToPath, URL } from 'node:url';

import { checkManifest, MANIFEST_PATH } from './manifest.mjs';

const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url));
const FAILURE_EXIT_CODE = 1;
const EMPTY_LENGTH = 0;

const listPathList = () =>
  execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  })
    .split('\0')
    .filter((path) => path !== '' && existsSync(join(REPO_ROOT, path)));

const readFile = (path) => {
  const filePath = join(REPO_ROOT, path);

  return existsSync(filePath) ? readFileSync(filePath) : undefined;
};

const manifest = JSON.parse(readFileSync(join(REPO_ROOT, MANIFEST_PATH), 'utf8'));
const { problemList, lockedCount, differenceList } = checkManifest({
  manifest,
  readFile,
  pathList: listPathList(),
});

stdout.write(`setup: ${differenceList.length} files differ from supertool on purpose\n`);
differenceList.forEach((line) => stdout.write(`  - ${line}\n`));

if (problemList.length > EMPTY_LENGTH) {
  stdout.write(`setup: ${problemList.length} problems\n`);
  problemList.forEach((line) => stdout.write(`  - ${line}\n`));
  exit(FAILURE_EXIT_CODE);
}

stdout.write(`setup: ${lockedCount} files are the ones of ${manifest.commit}\n`);
