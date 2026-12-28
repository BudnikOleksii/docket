import type { Octokit } from 'octokit';

import type { IssueTarget } from './issue-target';

import { createIssueOctokit } from './create-octokit';
import { createdIssueSchema } from './github-response.schema';
import { getIssueListPath } from './issue-target';
import { replaceFailure } from './replace-failure';
import { replaceNotFound, sendWrite } from './send-write';

interface IssueClientOptions {
  token: string;
  baseUrl: string;
  requestTimeoutMs: number;
  target: IssueTarget;
}

const CREATED = 201;

/** The one write that creates an issue. */
export class IssueClient {
  private readonly octokit: Octokit;

  private readonly options: IssueClientOptions;

  constructor(options: IssueClientOptions) {
    this.options = options;
    this.octokit = createIssueOctokit(options);
  }

  /** Gives the number. Throws nothing but `GitHubError`; only a readable number confirms the issue. */
  async create(): Promise<number> {
    const { target, requestTimeoutMs } = this.options;
    const { title, body } = target;
    const { number } = await replaceFailure(
      sendWrite({
        octokit: this.octokit,
        requestTimeoutMs,
        request: { method: 'POST', url: getIssueListPath(target), title, body },
        expectedStatus: CREATED,
        schema: createdIssueSchema,
      }),
      replaceNotFound,
    );

    return number;
  }
}
