import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

import { MARKER_START } from '@docket/config/src/decision/comment-text';

import { POSTED, setQuestion, TEXT } from '../helpers/comment';
import { useLiveQueue } from '../helpers/live-queue';
import { DEFAULT_CONFIG, useAnswerableGitHub } from '../helpers/local-github';

const AFK_DIRECTORY = resolve(process.cwd(), '../../scripts/afk');
const REPOSITORY_PATH = '/repos/owner/demo';
const NUMBER = 6;
const LAST_INDEX = -1;

const { github, start } = useLiveQueue(useAnswerableGitHub());

const importScript = async (name: string) =>
  import(pathToFileURL(resolve(AFK_DIRECTORY, name)).href);

/** The scripts of afk with their own client of GitHub, which here asks the local one. */
const createGh = async () => {
  const script = await importScript('gh.mjs');

  return script.createGh({
    run: async ({ argList }: { argList: string[] }) => {
      const path = argList.at(LAST_INDEX)?.replace('repos/{owner}/{repo}', REPOSITORY_PATH);
      const response = await fetch(`${github.baseUrl}${path}`);
      const body = await response.text();

      return { exitCode: 0, stdout: argList.includes('--slurp') ? `[${body}]` : body, stderr: '' };
    },
  });
};

const readWithAfk = async () => {
  const { checkIsInputAnswered } = await importScript('labels.mjs');
  const { listHumanCommentList } = await importScript('markers.mjs');
  const gh = await createGh();
  const commentList: { body: string }[] = listHumanCommentList(
    await gh.listComments(NUMBER),
    DEFAULT_CONFIG.humans,
  );

  return {
    bodyList: commentList.map(({ body }) => body),
    isAnswered: await checkIsInputAnswered({ gh, config: DEFAULT_CONFIG }, { number: NUMBER }),
  };
};

describe('a comment through the API', () => {
  it('is one of the owner for the scripts of afk, and answers the question', async () => {
    setQuestion(github);

    expect(await readWithAfk()).toEqual({ bodyList: [], isAnswered: false });

    const app = await start();

    expect(await app.comment({ body: TEXT, resume: false })).toEqual(POSTED);
    expect(await readWithAfk()).toEqual({ bodyList: [TEXT], isAnswered: true });
  });
});

describe('the start of a marker', () => {
  it('is the one of the scripts of afk', async () => {
    const { formatMarker, classifyComment, COMMENT_ORIGIN } = await importScript('markers.mjs');
    const marker = formatMarker({ role: 'team-lead', agent: 'team-lead-1', kind: 'status' });
    const classify = (body: string): string =>
      classifyComment({ body, user: { login: 'owner' } }, DEFAULT_CONFIG.humans).origin;

    expect(marker.startsWith(MARKER_START)).toBe(true);
    expect(classify(MARKER_START)).not.toBe(COMMENT_ORIGIN.HUMAN);
    // One character less is a comment of the owner.
    expect(classify(MARKER_START.slice(0, LAST_INDEX))).toBe(COMMENT_ORIGIN.HUMAN);
  });
});
