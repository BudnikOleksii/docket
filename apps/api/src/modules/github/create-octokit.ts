import { Octokit } from 'octokit';

interface CreateOctokitOptions {
  token: string;
  baseUrl: string;
}

const READ_METHOD = 'GET';

const ignoreLog = (): void => undefined;

const refuseWriting = ({ method }: { method: string }): void => {
  if (method !== READ_METHOD) {
    throw new Error(`Docket only reads GitHub: ${method} is refused`);
  }
};

/** The only place that makes an instance of octokit: it can read and nothing else. */
export const createOctokit = ({ token, baseUrl }: CreateOctokitOptions): Octokit => {
  const log = { debug: ignoreLog, info: ignoreLog, warn: ignoreLog, error: ignoreLog };
  const octokit = new Octokit({
    auth: token,
    baseUrl,
    log,
    request: { log },
    retry: { enabled: false },
    throttle: { enabled: false },
  });
  octokit.hook.before('request', refuseWriting);

  return octokit;
};
