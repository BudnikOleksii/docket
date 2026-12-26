import { isDeepStrictEqual } from 'node:util';
import { Octokit } from 'octokit';

import type { LabelTarget } from './label-target';

import { getLabelListPath, getLabelPath } from './label-target';

interface CreateOctokitOptions {
  token: string;
  baseUrl: string;
}

interface CreateLabelOctokitOptions extends CreateOctokitOptions {
  target: LabelTarget;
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

/** Can add one label to one pull request and remove it from there, and nothing else. */
export const createLabelOctokit = ({ target, ...options }: CreateLabelOctokitOptions): Octokit => {
  const octokit = startOctokit(options, { redirect: NO_REDIRECT });
  const { baseUrl } = options;
  const allowedList = [
    {
      method: 'POST',
      url: `${baseUrl}${getLabelListPath(target)}`,
      body: JSON.stringify({ labels: [target.labelName] }),
    },
    { method: 'DELETE', url: `${baseUrl}${getLabelPath(target)}`, body: undefined },
  ];

  octokit.hook.before('request', (requestOptions) => {
    // What is really sent: the whole address and the body, whatever way the request was made.
    const { method, url, body } = octokit.request.endpoint.parse(requestOptions);
    const isAllowed =
      requestOptions.request?.redirect === NO_REDIRECT &&
      allowedList.some((allowed) =>
        isDeepStrictEqual(allowed, { method, url, body: JSON.stringify(body) }),
      );

    if (!isAllowed) {
      throw new Error(`Not a write of an approval: ${method} is refused`);
    }
  });

  return octokit;
};
