import { isDeepStrictEqual } from 'node:util';
import { Octokit } from 'octokit';

import type { AnswerTarget } from './answer-target';
import type { IssueTarget } from './issue-target';
import type { LabelTarget } from './label-target';

import { getCommentListPath } from './answer-target';
import { getIssueListPath } from './issue-target';
import { getLabelListPath, getLabelPath } from './label-target';

interface CreateOctokitOptions {
  token: string;
  baseUrl: string;
}

interface CreateLabelOctokitOptions extends CreateOctokitOptions {
  target: LabelTarget;
}

interface CreateAnswerOctokitOptions extends CreateOctokitOptions {
  target: AnswerTarget;
}

interface CreateIssueOctokitOptions extends CreateOctokitOptions {
  target: IssueTarget;
}

interface Write {
  method: string;
  url: string;
  body: string | undefined;
}

const READ_METHOD = 'GET';
// Otherwise fetch repeats a write at the address of a redirect.
const NO_REDIRECT = 'manual';

const ignoreLog = (): void => undefined;

const refuseWriting = ({ method }: { method: string }): void => {
  if (method !== READ_METHOD) {
    throw new Error(`Docket only reads GitHub: ${method} is refused`);
  }
};

const startOctokit = (
  { token, baseUrl }: CreateOctokitOptions,
  request: { redirect?: 'manual' } = {},
): Octokit => {
  const log = { debug: ignoreLog, info: ignoreLog, warn: ignoreLog, error: ignoreLog };

  return new Octokit({
    auth: token,
    baseUrl,
    log,
    request: { ...request, log },
    retry: { enabled: false },
    throttle: { enabled: false },
  });
};

/** This file is the only place that makes an instance of octokit; this one can read and nothing else. */
export const createOctokit = (options: CreateOctokitOptions): Octokit => {
  const octokit = startOctokit(options);
  octokit.hook.before('request', refuseWriting);

  return octokit;
};

/** Refuses everything that is not exactly one of the writes, before it is sent. */
const allowOnly = (octokit: Octokit, name: string, allowedList: readonly Write[]): Octokit => {
  octokit.hook.before('request', (requestOptions) => {
    // What is really sent: the whole address and the body, whatever way the request was made.
    const { method, url, body } = octokit.request.endpoint.parse(requestOptions);
    const isAllowed =
      requestOptions.request?.redirect === NO_REDIRECT &&
      allowedList.some((allowed) =>
        isDeepStrictEqual(allowed, { method, url, body: JSON.stringify(body) }),
      );

    if (!isAllowed) {
      throw new Error(`Not a write of ${name}: ${method} is refused`);
    }
  });

  return octokit;
};

/** Can add one label to one pull request and remove it from there, and nothing else. */
export const createLabelOctokit = ({ target, ...options }: CreateLabelOctokitOptions): Octokit => {
  const { baseUrl } = options;

  return allowOnly(startOctokit(options, { redirect: NO_REDIRECT }), 'an approval', [
    {
      method: 'POST',
      url: `${baseUrl}${getLabelListPath(target)}`,
      body: JSON.stringify({ labels: [target.labelName] }),
    },
    { method: 'DELETE', url: `${baseUrl}${getLabelPath(target)}`, body: undefined },
  ]);
};

/** Can post one text as a comment on one item, remove one label from it, and nothing else. */
export const createAnswerOctokit = ({
  target,
  ...options
}: CreateAnswerOctokitOptions): Octokit => {
  const { baseUrl } = options;
  const { body, labelName } = target;
  const comment = {
    method: 'POST',
    url: `${baseUrl}${getCommentListPath(target)}`,
    body: JSON.stringify({ body }),
  };

  return allowOnly(startOctokit(options, { redirect: NO_REDIRECT }), 'an answer', [
    ...(body === null ? [] : [comment]),
    ...(labelName === null
      ? []
      : [
          {
            method: 'DELETE',
            url: `${baseUrl}${getLabelPath({ ...target, labelName })}`,
            body: undefined,
          },
        ]),
  ]);
};

/** Can create one issue with this title and this text, and nothing else. */
export const createIssueOctokit = ({ target, ...options }: CreateIssueOctokitOptions): Octokit => {
  const { title, body } = target;

  return allowOnly(startOctokit(options, { redirect: NO_REDIRECT }), 'an issue', [
    {
      method: 'POST',
      url: `${options.baseUrl}${getIssueListPath(target)}`,
      body: JSON.stringify({ title, body }),
    },
  ]);
};
