import type { Octokit } from 'octokit';

import type { LabelTarget } from './label-target';

import { createLabelOctokit } from './create-octokit';
import { labelListSchema } from './github-response.schema';
import { checkLabelName, getLabelListPath, getLabelPath } from './label-target';
import { replaceFailure } from './replace-failure';
import { replaceNotFound, sendWrite } from './send-write';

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

    return replaceFailure(
      this.send({ method: 'POST', url: getLabelListPath(target), labels: [target.labelName] }),
      replaceNotFound,
    );
  }

  /** Throws nothing but `GitHubError`; with the status 404 the label is not there. */
  async remove(): Promise<string[]> {
    return this.send({ method: 'DELETE', url: getLabelPath(this.options.target) });
  }

  private async send(request: LabelRequest): Promise<string[]> {
    const labelList = await sendWrite({
      octokit: this.octokit,
      requestTimeoutMs: this.options.requestTimeoutMs,
      request,
      expectedStatus: OK,
      schema: labelListSchema,
    });

    return labelList.map(({ name }) => name);
  }
}
