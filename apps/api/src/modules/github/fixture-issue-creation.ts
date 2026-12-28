import type { IssueState } from '@docket/config/src/decision/issue-state';
import { ISSUE_STATE } from '@docket/config/src/decision/issue-state';

import type { IssueCreation } from './github-gateway';

interface FixtureIssueCreationOptions {
  repository: IssueCreation['repository'];
  takeNumber: () => Promise<number>;
}

/** Only a number: an issue without a label has no card, so nobody would see more of it. */
export class FixtureIssueCreation implements IssueCreation {
  readonly repository: IssueCreation['repository'];

  issueState: IssueState = ISSUE_STATE.NotCreated;

  private readonly options: FixtureIssueCreationOptions;

  constructor(options: FixtureIssueCreationOptions) {
    this.options = options;
    this.repository = options.repository;
  }

  async create(): Promise<number> {
    const issueNumber = await this.options.takeNumber();
    this.issueState = ISSUE_STATE.Created;

    return issueNumber;
  }
}
