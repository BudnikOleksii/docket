import type { IssueState } from '@docket/config/src/decision/issue-state';
import { ISSUE_STATE } from '@docket/config/src/decision/issue-state';

import type { ChangeReaderOptions } from './change-reader';
import type { IssueCreation, IssueRequest } from './github-gateway';

import { ChangeReader } from './change-reader';
import { checkIsRefusal } from './check-is-refusal';
import { GitHubError } from './github-error';

interface LiveIssueCreationOptions extends ChangeReaderOptions {
  request: IssueRequest;
}

export class LiveIssueCreation implements IssueCreation {
  readonly repository: LiveIssueCreationOptions['repository'];

  issueState: IssueState = ISSUE_STATE.NotCreated;

  private readonly options: LiveIssueCreationOptions;

  private readonly reader: ChangeReader;

  constructor(options: LiveIssueCreationOptions) {
    this.options = options;
    this.repository = options.repository;
    this.reader = new ChangeReader(options);
  }

  async create(): Promise<number> {
    const { client, repository, request } = this.options;
    // It throws during a limit.
    await this.reader.findStored();

    return this.reader.ask(async () => {
      try {
        const issueNumber = await client.createIssueClient({ ...repository, ...request }).create();
        this.issueState = ISSUE_STATE.Created;

        return issueNumber;
      } catch (error) {
        if (!(error instanceof GitHubError) || !checkIsRefusal(error)) {
          this.issueState = ISSUE_STATE.NotKnown;
        }

        throw error;
      }
    });
  }
}
