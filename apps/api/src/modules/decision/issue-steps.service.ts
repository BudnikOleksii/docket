import { Inject, Injectable, Logger } from '@nestjs/common';

import { ISSUE_REFUSAL_CODE } from '@docket/config/src/decision/issue-refusal-code';
import { ISSUE_STATE } from '@docket/config/src/decision/issue-state';
import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';

import type { IssueOutcome } from './issue-outcome';

import { GitHubService } from '../github/github.service';
import { QueueService } from '../queue/queue.service';
import { SeenService } from '../seen/seen.service';
import { checkRowToMark } from './check-row';
import { prepareIssueRefusal } from './issue-outcome';

type IssueCreation = Parameters<Parameters<GitHubService['createIssue']>['2']>['0'];

interface CreateFromRowOptions {
  number: number;
  itemKey: string;
}

type CheckedRow = NonNullable<ReturnType<typeof checkRowToMark>['row']>;

const findIssueNumber = (
  { questionList, issueNumber }: CheckedRow,
  itemKey: string,
): number | null =>
  itemKey === WHOLE_ROW_KEY
    ? issueNumber
    : (questionList.find(({ key }) => key === itemKey)?.issueNumber ?? null);

/** The steps of one creation: the check on the stored data, the write, the number and the mark. */
@Injectable()
export class IssueStepsService {
  private readonly logger = new Logger('Decision');

  constructor(
    @Inject(GitHubService) private readonly gitHubService: GitHubService,
    @Inject(QueueService) private readonly queueService: QueueService,
    @Inject(SeenService) private readonly seenService: SeenService,
  ) {}

  async create(
    creation: IssueCreation,
    { number, itemKey }: CreateFromRowOptions,
  ): Promise<IssueOutcome> {
    const { refusalCode, row } = checkRowToMark(
      await this.queueService.findStoredItem({ ...creation.repository, number: `${number}` }),
      itemKey,
    );

    if (row === undefined) {
      return prepareIssueRefusal(refusalCode);
    }

    const issueNumber = findIssueNumber(row, itemKey);

    if (issueNumber !== null) {
      return prepareIssueRefusal(ISSUE_REFUSAL_CODE.IssueExists, { issueNumber });
    }

    const sent = await this.send(creation);

    return sent.issueNumber === undefined
      ? sent
      : this.store({ ...row.item, itemKey, issueNumber: sent.issueNumber });
  }

  /** Turns a failure of GitHub into a refusal; any other error goes on. */
  private async send(creation: IssueCreation): Promise<IssueOutcome> {
    try {
      return { issueNumber: await creation.create() };
    } catch (error) {
      const gitHubFailureCode = this.gitHubService.getFailureCode(error);

      if (gitHubFailureCode === undefined) {
        throw error;
      }

      return prepareIssueRefusal(ISSUE_REFUSAL_CODE.GitHubFailed, {
        issueState: creation.issueState,
        gitHubFailureCode,
      });
    }
  }

  private async store(issue: Parameters<SeenService['addIssue']>[0]): Promise<IssueOutcome> {
    const { owner, name, number, issueNumber } = issue;

    try {
      await this.seenService.addIssue(issue);

      return { issueNumber };
    } catch {
      this.logger.error(
        `${owner}/${name}#${number}: the issue #${issueNumber} is created, but its number cannot be stored`,
      );

      return prepareIssueRefusal(ISSUE_REFUSAL_CODE.NotStored, {
        issueState: ISSUE_STATE.Created,
        issueNumber,
      });
    }
  }
}
