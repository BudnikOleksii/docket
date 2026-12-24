import { describe, expect, it } from 'vitest';

import { EXIT_CODE } from './changed-areas.mjs';
import { main, SERVER_PORT_LIST } from './stop-servers.mjs';

const ROOT = '/repo/.claude/worktrees/afk-team-lead-1';
const MAIN_ROOT = '/repo';
const NESTED_ROOT = `${ROOT}/.afk/scratch/old`;
const ROOT_LIST = [NESTED_ROOT, ROOT, MAIN_ROOT];

const createSystem = ({ serverList = [], stubbornPidList = [], ...overrides } = {}) => {
  const terminatedList = [];
  const lineList = [];
  let runningList = serverList;

  return {
    terminatedList,
    lineList,
    root: ROOT,
    isLinkedWorktree: true,
    listListenerPidList: (port) =>
      runningList.filter((server) => server.port === port).map(({ pid }) => pid),
    readProcessCwd: (pid) => serverList.find((server) => server.pid === pid)?.cwd,
    readToplevel: (cwd) => ROOT_LIST.find((root) => cwd === root || cwd.startsWith(`${root}/`)),
    terminate: (pid) => {
      terminatedList.push(pid);

      if (!stubbornPidList.includes(pid)) {
        runningList = runningList.filter((server) => server.pid !== pid);
      }
    },
    pause: () => Promise.resolve(),
    write: (line) => lineList.push(line),
    ...overrides,
  };
};

describe('servers:stop', () => {
  it('stops the servers of its own worktree, in the root and in a package', async () => {
    const system = createSystem({
      serverList: [
        { port: 4000, pid: 10, cwd: `${ROOT}/apps/web` },
        { port: 4001, pid: 11, cwd: ROOT },
      ],
    });

    await expect(main(system)).resolves.toBe(EXIT_CODE.OK);
    expect(system.terminatedList).toEqual([10, 11]);
    expect(system.lineList.at(-1)).toBe('2 server(s) stopped');
  });

  it.each([
    ['the main checkout', `${MAIN_ROOT}/apps/web`],
    ['another worktree inside this one', `${NESTED_ROOT}/apps/web`],
    ['a directory outside the repository', '/elsewhere'],
    ['an unknown directory', undefined],
  ])('leaves a server of %s', async (_name, cwd) => {
    const system = createSystem({ serverList: [{ port: 4000, pid: 20, cwd }] });

    await expect(main(system)).resolves.toBe(EXIT_CODE.OK);
    expect(system.terminatedList).toEqual([]);
    expect(system.lineList[0]).toContain('left     :4000  pid 20');
  });

  it('refuses in the main checkout, where the servers are those of the owner', async () => {
    const system = createSystem({
      root: MAIN_ROOT,
      isLinkedWorktree: false,
      serverList: [{ port: 4000, pid: 30, cwd: `${MAIN_ROOT}/apps/web` }],
    });

    await expect(main(system)).resolves.toBe(EXIT_CODE.FAILURE);
    expect(system.terminatedList).toEqual([]);
  });

  it('fails when a server does not stop', async () => {
    const system = createSystem({
      serverList: [{ port: 4000, pid: 40, cwd: ROOT }],
      stubbornPidList: [40],
    });

    await expect(main(system)).resolves.toBe(EXIT_CODE.FAILURE);
    expect(system.lineList).toContain('FAILED   :4000  pid 40');
  });

  it('is content when a server ended by itself', async () => {
    let isListening = true;
    const system = createSystem({
      serverList: [{ port: 4001, pid: 50, cwd: ROOT }],
      listListenerPidList: (port) => (isListening && port === 4001 ? [50] : []),
      terminate: () => {
        isListening = false;
        throw new Error('ESRCH');
      },
    });

    await expect(main(system)).resolves.toBe(EXIT_CODE.OK);
  });

  it('never looks at the live mode, a database or the e2e browser', () => {
    expect(SERVER_PORT_LIST).toEqual([4000, 4001, 4006]);
  });
});
