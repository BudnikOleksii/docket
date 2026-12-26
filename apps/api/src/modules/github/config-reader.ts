import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';

import type { AfkConfig } from './github-response.schema';
import type { PageReader } from './page-reader';
import type { RepositoryAnswers } from './stored-answer.schema';

import { decodeAfkConfig } from './decode-afk-config';
import { GitHubError } from './github-error';
import { fileContentSchema } from './github-response.schema';
import { replaceFailure } from './replace-failure';

interface FetchConfigOptions {
  pageReader: PageReader;
  /** Of the repository. */
  path: string;
  stored: RepositoryAnswers['config'] | undefined;
}

interface ConfigReading {
  configAnswer: RepositoryAnswers['config'];
  config: AfkConfig;
}

const FOUND = 200;
const NOT_FOUND = 404;

const replaceConfigProblem = (failure: GitHubError): GitHubError =>
  failure.code === REPOSITORY_FAILURE_CODE.AnswerNotReadable &&
  (failure.status === FOUND || failure.status === NOT_FOUND)
    ? new GitHubError({ code: REPOSITORY_FAILURE_CODE.ConfigNotReadable, status: failure.status })
    : failure;

export const fetchConfig = async ({
  pageReader,
  path,
  stored,
}: FetchConfigOptions): Promise<ConfigReading> => {
  const configAnswer = await replaceFailure(
    pageReader.fetchAnswer({
      path: `${path}/contents/afk.config.json`,
      schema: fileContentSchema,
      stored,
    }),
    replaceConfigProblem,
  );
  const config = decodeAfkConfig(configAnswer.data);

  if (config === undefined) {
    throw new GitHubError({ code: REPOSITORY_FAILURE_CODE.ConfigNotReadable, status: FOUND });
  }

  return { configAnswer, config };
};
