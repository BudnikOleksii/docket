import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import process, { argv, exit, stdout } from 'node:process';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL, URL } from 'node:url';

import { EMPTY_LENGTH, EXIT_CODE } from './changed-areas.mjs';

const REPO_ROOT = fileURLToPath(new URL('../..', import.meta.url));
const WEB_PORT = 4000;
const API_PORT = 4001;
const STORYBOOK_PORT = 4006;
const CWD_FIELD_PREFIX = 'n';
const POLL_MS = 100;
const POLL_LIMIT = 50;
const POLL_STEP = 1;

// Never the live mode, a database or the e2e browser: those are not started by a role by hand.
export const SERVER_PORT_LIST = [WEB_PORT, API_PORT, STORYBOOK_PORT];

const run = (command, argumentList) => {
  try {
    return execFileSync(command, argumentList, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return '';
  }
};

const listListenerPidList = (port) => [
  ...new Set(
    run('lsof', ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN', '-t'])
      .split('\n')
      .filter((pid) => pid !== '')
      .map(Number),
  ),
];

const readProcessCwd = (pid) =>
  run('lsof', ['-a', '-p', String(pid), '-d', 'cwd', '-Fn'])
    .split('\n')
    .find((line) => line.startsWith(CWD_FIELD_PREFIX))
    ?.slice(CWD_FIELD_PREFIX.length);

const readToplevel = (directory) => {
  const toplevel = run('git', ['-C', directory, 'rev-parse', '--show-toplevel']);

  return toplevel === '' ? undefined : realpathSync.native(toplevel);
};

const checkIsLinkedWorktree = (directory) => {
  const [gitDirectory, commonDirectory] = run('git', [
    '-C',
    directory,
    'rev-parse',
    '--path-format=absolute',
    '--git-dir',
    '--git-common-dir',
  ]).split('\n');

  return commonDirectory !== undefined && gitDirectory !== commonDirectory;
};

const createSystem = () => ({
  root: readToplevel(REPO_ROOT),
  isLinkedWorktree: checkIsLinkedWorktree(REPO_ROOT),
  listListenerPidList,
  readProcessCwd,
  readToplevel,
  terminate: (pid) => process.kill(pid, 'SIGTERM'),
  pause: () => wait(POLL_MS),
  write: (message) => stdout.write(`${message}\n`),
});

/** A server belongs to a worktree when it runs in it; a nested worktree is another one. */
export const listServers = ({
  root,
  listListenerPidList: listPidList,
  readProcessCwd: readCwd,
  readToplevel: readRoot,
}) =>
  SERVER_PORT_LIST.flatMap((port) =>
    listPidList(port).map((pid) => {
      const cwd = readCwd(pid);
      const isOwn = root !== undefined && cwd !== undefined && readRoot(cwd) === root;

      return { port, pid, cwd, isOwn };
    }),
  );

const waitUntilStopped = async ({ system, ownList, pollCount = POLL_LIMIT }) => {
  const runningList = ownList.filter(({ port, pid }) =>
    system.listListenerPidList(port).includes(pid),
  );

  if (runningList.length === EMPTY_LENGTH || pollCount === EMPTY_LENGTH) {
    return runningList;
  }

  await system.pause();

  return waitUntilStopped({ system, ownList, pollCount: pollCount - POLL_STEP });
};

const terminateAll = ({ system, ownList }) => {
  for (const pid of new Set(ownList.map((server) => server.pid))) {
    try {
      system.terminate(pid);
    } catch {
      // It ended by itself; a server that is still there is found by the wait below.
    }
  }
};

const writeResult = ({ system, ownList, runningList }) => {
  ownList.forEach((server) =>
    system.write(
      `${runningList.includes(server) ? 'FAILED ' : 'stopped'}  :${server.port}  pid ${server.pid}`,
    ),
  );
  system.write(`${ownList.length - runningList.length} server(s) stopped`);
};

const stopOwnServers = async (system) => {
  const serverList = listServers(system);
  const ownList = serverList.filter(({ isOwn }) => isOwn);

  serverList
    .filter(({ isOwn }) => !isOwn)
    .forEach(({ port, pid, cwd }) =>
      system.write(`left     :${port}  pid ${pid}, not of this worktree (${cwd ?? 'unknown'})`),
    );
  terminateAll({ system, ownList });

  const runningList = await waitUntilStopped({ system, ownList });

  writeResult({ system, ownList, runningList });

  return runningList.length === EMPTY_LENGTH ? EXIT_CODE.OK : EXIT_CODE.FAILURE;
};

export const main = async (system = createSystem()) => {
  if (system.isLinkedWorktree) {
    return stopOwnServers(system);
  }

  system.write(
    "servers:stop: only in a worktree; the servers of the main checkout are the owner's",
  );

  return EXIT_CODE.FAILURE;
};

const [, scriptPath] = argv;

if (scriptPath !== undefined && import.meta.url === pathToFileURL(scriptPath).href) {
  exit(await main());
}
