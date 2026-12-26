import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

import {
  NEW_HEAD,
  OLD_LABEL,
  PULL_NUMBER,
  pushNewHead,
  setApprovablePull,
} from '../helpers/approval';
import { HEAD, useLiveQueue } from '../helpers/live-queue';
import { DEFAULT_CONFIG, useWritableGitHub } from '../helpers/local-github';

const AFK_DIRECTORY = resolve(process.cwd(), '../../scripts/afk');
const REPOSITORY_PATH = '/repos/owner/demo';

const LAST_INDEX = -1;

const { github, start } = useLiveQueue(useWritableGitHub());

const importScript = async (name: string) =>
  import(pathToFileURL(resolve(AFK_DIRECTORY, name)).href);

/** The scripts of afk with their own client of GitHub, which here asks the local one. */
const fetchApprovalState = async (): Promise<unknown> => {
  const { getApprovalState } = await importScript('labels.mjs');
  const { createGh } = await importScript('gh.mjs');
  const gh = createGh({
    run: async ({ argList }: { argList: string[] }) => {
      const path = argList.at(LAST_INDEX)?.replace('repos/{owner}/{repo}', REPOSITORY_PATH);
      const response = await fetch(`${github.baseUrl}${path}`);
      const body = await response.text();

      return { exitCode: 0, stdout: argList.includes('--slurp') ? `[${body}]` : body, stderr: '' };
    },
  });

  return getApprovalState({ gh, config: DEFAULT_CONFIG }, { pull: await gh.getPull(PULL_NUMBER) });
};

describe('an approval through the API', () => {
  it.each([
    { name: 'no label before', pull: {}, before: 'absent' },
    { name: 'an old label', pull: OLD_LABEL, before: 'stale' },
  ])('is valid for the scripts of afk, with $name', async ({ pull, before }) => {
    setApprovablePull(github, pull);

    expect(await fetchApprovalState()).toMatchObject({ valid: false, reason: before });

    const app = await start();

    expect(await app.approve({ headSha: HEAD })).toMatchObject({ status: 200 });
    expect(await fetchApprovalState()).toMatchObject({ valid: true, headSha: HEAD });
  });

  it('is not valid for a commit that was pushed right after the last check', async () => {
    setApprovablePull(github);
    github.changeAfterRequest({ rest: 'pulls/5', count: 4 }, () => {
      pushNewHead(github, '2026-12-24T13:00:01Z');
    });
    const app = await start();

    expect(await app.approve({ headSha: HEAD })).toMatchObject({ status: 200 });
    expect(await fetchApprovalState()).toMatchObject({
      valid: false,
      reason: 'stale',
      headSha: NEW_HEAD,
    });
  });
});
