import type { IssueRefusalCode } from '@docket/config/src/decision/issue-refusal-code';
import { ISSUE_STATE } from '@docket/config/src/decision/issue-state';

import type { IssueRefusalDto } from './dtos/issue-refusal.dto';

/** How an attempt to create an issue ended. */
export type IssueOutcome =
  | { issueNumber: number; refusal?: undefined }
  | { issueNumber?: undefined; refusal: IssueRefusalDto };

export const prepareIssueRefusal = (
  code: IssueRefusalCode,
  details: Partial<IssueRefusalDto> = {},
): IssueOutcome => ({
  refusal: {
    code,
    issueState: ISSUE_STATE.NotCreated,
    issueNumber: null,
    gitHubFailureCode: null,
    ...details,
  },
});
