import type { Octokit } from 'octokit';

import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';

import type { LabelTarget } from './label-target';

import { createLabelOctokit } from './create-octokit';
import { convertToGitHubError, GitHubError } from './github-error';
import { labelListSchema } from './github-response.schema';
import { checkLabelName, getLabelListPath, getLabelPath } from './label-target';
import { NO_BODY } from './no-body';
import { replaceNullCharacters } from './replace-null-characters';

interface LabelClientOptions {
  token: string;
  baseUrl: string;
  requestTimeoutMs: number;
  target: LabelTarget;
}

type LabelRequest =
  | { method: 'DELETE'; url: string }
  | { method: 'POST'; url: string; labels: string[] };

const OK = 200;
const NOT_FOUND = 404;

/** The two writes of an approval, each of which gives the names of the labels that are there then. */
export class LabelClient {
  private readonly octokit: Octokit;

  private readonly options: LabelClientOptions;

  constructor(options: LabelClientOptions) {
    checkLabelName(options.target.labelName);
    this.options = options;
    this.octokit = createLabelOctokit(options);
  }

  /** Throws nothing but `GitHubError`. A 404 is about the rights: the pull request was just read. */
  async add(): Promise<string[]> {
    const { target } = this.options;

    try {
      return await this.send({
        method: 'POST',
        url: getLabelListPath(target),
        labels: [target.labelName],
      });
    } catch (error) {
      throw error instanceof GitHubError && error.status === NOT_FOUND
        ? new GitHubError({ code: REPOSITORY_FAILURE_CODE.AccessDenied, status: NOT_FOUND })
        : error;
    }
  }

  /** Throws nothing but `GitHubError`; with the status 404 the label is not there. */
  async remove(): Promise<string[]> {
    return this.send({ method: 'DELETE', url: getLabelPath(this.options.target) });
  }

  private async send(labelRequest: LabelRequest): Promise<string[]> {
    try {
      const { status, data } = await this.octokit.request({
        ...labelRequest,
        request: { signal: AbortSignal.timeout(this.options.requestTimeoutMs) },
      });

      if (data === NO_BODY && status === OK) {
        throw new GitHubError({ code: REPOSITORY_FAILURE_CODE.GitHubNotAnswering, status });
      }

      const parsed = labelListSchema.safeParse(replaceNullCharacters(data));

      // The status is checked too, because octokit does not throw for a redirect.
      if (status !== OK || !parsed.success) {
        throw new GitHubError({ code: REPOSITORY_FAILURE_CODE.AnswerNotReadable, status });
      }

      return parsed.data.map(({ name }) => name);
    } catch (error) {
      throw error instanceof GitHubError ? error : convertToGitHubError(error);
    }
  }
}
