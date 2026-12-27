import type { Octokit } from 'octokit';

import type { AnswerTarget } from './answer-target';
import type { Comment } from './github-response.schema';

import { getCommentListPath } from './answer-target';
import { createAnswerOctokit } from './create-octokit';
import { commentSchema, labelListSchema } from './github-response.schema';
import { checkLabelName, getLabelPath } from './label-target';
import { replaceFailure } from './replace-failure';
import { replaceNotFound, sendWrite } from './send-write';

interface AnswerClientOptions {
  token: string;
  baseUrl: string;
  requestTimeoutMs: number;
  target: AnswerTarget;
}

const OK = 200;
const CREATED = 201;

/** The two writes of one answer. */
export class AnswerClient {
  private readonly octokit: Octokit;

  private readonly options: AnswerClientOptions;

  /** Throws a `GitHubError` for a name of the config that cannot be a part of an address. */
  constructor(options: AnswerClientOptions) {
    const { labelName } = options.target;

    if (labelName !== null) {
      checkLabelName(labelName);
    }

    this.options = options;
    this.octokit = createAnswerOctokit(options);
  }

  /** Throws nothing but `GitHubError`. Only an answer that can be read confirms the comment. */
  async postComment(): Promise<Comment> {
    const { target, requestTimeoutMs } = this.options;

    return replaceFailure(
      sendWrite({
        octokit: this.octokit,
        requestTimeoutMs,
        request: { method: 'POST', url: getCommentListPath(target), body: target.body },
        expectedStatus: CREATED,
        schema: commentSchema,
      }),
      replaceNotFound,
    );
  }

  /** Gives the names of the labels that stay. With the status 404 the label is not there. */
  async removeLabel(): Promise<string[]> {
    const { target, requestTimeoutMs } = this.options;
    const labelList = await sendWrite({
      octokit: this.octokit,
      requestTimeoutMs,
      request: {
        method: 'DELETE',
        url: getLabelPath({ ...target, labelName: target.labelName ?? '' }),
      },
      expectedStatus: OK,
      schema: labelListSchema,
    });

    return labelList.map(({ name }) => name);
  }
}
