import { HttpException, HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';

import type { ApprovalRefusalCode } from '@docket/config/src/decision/approval-refusal-code';
import { APPROVAL_REFUSAL_CODE } from '@docket/config/src/decision/approval-refusal-code';
import { LABEL_STATE } from '@docket/config/src/decision/label-state';

import type { ApprovalCase } from '../../shared/approval-case';
import type { ApprovalRefusalDto } from './dtos/approval-refusal.dto';
import type { ApprovalResponseDto } from './dtos/approval-response.dto';

import { APPROVAL_CASE } from '../../shared/approval-case';
import { GitHubService } from '../github/github.service';
import { QueueService } from '../queue/queue.service';
import { DecisionRepository } from './decision.repository';

interface ApproveOptions {
  owner: string;
  repo: string;
  /** As it is in the address, so whatever is not a number of an item is just not found. */
  number: string;
  headSha: string;
}

interface AttemptOptions {
  pullRequest: PullRequestChange;
  number: number;
  headSha: string;
}

type PullRequestChange = Parameters<Parameters<GitHubService['changePullRequest']>[1]>[0];
type PullRequestHead = Awaited<ReturnType<PullRequestChange['readHead']>>;
type Refusal = Pick<ApprovalRefusalDto, 'code' | 'gitHubFailureCode'>;
type RefusalByCase = Partial<Record<ApprovalCase, ApprovalRefusalCode>>;

const NUMBER_PATTERN = /^[1-9]\d{0,9}$/u;
// The largest number that the column of the table takes.
const MAX_NUMBER = 2_147_483_647;

const STATUS_BY_CODE: Record<ApprovalRefusalCode, HttpStatus> = {
  [APPROVAL_REFUSAL_CODE.ItemNotKnown]: HttpStatus.NOT_FOUND,
  [APPROVAL_REFUSAL_CODE.HeadMoved]: HttpStatus.CONFLICT,
  [APPROVAL_REFUSAL_CODE.Closed]: HttpStatus.CONFLICT,
  [APPROVAL_REFUSAL_CODE.NotReviewed]: HttpStatus.CONFLICT,
  [APPROVAL_REFUSAL_CODE.NothingToApprove]: HttpStatus.CONFLICT,
  [APPROVAL_REFUSAL_CODE.ApprovalNotValid]: HttpStatus.CONFLICT,
  [APPROVAL_REFUSAL_CODE.GitHubFailed]: HttpStatus.BAD_GATEWAY,
};

const REFUSAL_BEFORE: RefusalByCase = {
  [APPROVAL_CASE.Nothing]: APPROVAL_REFUSAL_CODE.NothingToApprove,
  [APPROVAL_CASE.NotReviewed]: APPROVAL_REFUSAL_CODE.NotReviewed,
  [APPROVAL_CASE.Approved]: APPROVAL_REFUSAL_CODE.NothingToApprove,
};

const REFUSAL_AFTER: RefusalByCase = {
  [APPROVAL_CASE.Nothing]: APPROVAL_REFUSAL_CODE.NothingToApprove,
  [APPROVAL_CASE.NotReviewed]: APPROVAL_REFUSAL_CODE.NotReviewed,
  [APPROVAL_CASE.Needed]: APPROVAL_REFUSAL_CODE.ApprovalNotValid,
};

const NOT_KNOWN: ApprovalRefusalDto = {
  code: APPROVAL_REFUSAL_CODE.ItemNotKnown,
  headSha: null,
  labelState: LABEL_STATE.NotKnown,
  gitHubFailureCode: null,
};

const parseItemNumber = (text: string): number | undefined =>
  NUMBER_PATTERN.test(text) && Number(text) <= MAX_NUMBER ? Number(text) : undefined;

const prepareRefusal = (code: ApprovalRefusalCode): Refusal => ({ code, gitHubFailureCode: null });

const getHeadRefusal = (head: PullRequestHead, headSha: string): Refusal | undefined => {
  if (head === undefined) {
    return prepareRefusal(APPROVAL_REFUSAL_CODE.ItemNotKnown);
  }

  if (head.headSha !== headSha) {
    return prepareRefusal(APPROVAL_REFUSAL_CODE.HeadMoved);
  }

  return head.isOpen ? undefined : prepareRefusal(APPROVAL_REFUSAL_CODE.Closed);
};

const getLabel = ({ repository: { owner, name } }: PullRequestChange, number: number): string =>
  `${owner}/${name}#${number}`;

/** What the owner decides. The order of the steps is explained in `docs/architecture.md`. */
@Injectable()
export class DecisionService {
  private readonly logger = new Logger('Decision');

  constructor(
    @Inject(GitHubService) private readonly gitHubService: GitHubService,
    @Inject(QueueService) private readonly queueService: QueueService,
    @Inject(DecisionRepository) private readonly decisionRepository: DecisionRepository,
  ) {}

  async approve({ owner, repo, number, headSha }: ApproveOptions): Promise<ApprovalResponseDto> {
    const itemNumber = parseItemNumber(number);
    const attempt =
      itemNumber === undefined
        ? undefined
        : await this.gitHubService.changePullRequest(
            { owner, name: repo, number: itemNumber },
            async (pullRequest) => this.attempt({ pullRequest, number: itemNumber, headSha }),
          );
    const { refusal } = attempt ?? { refusal: NOT_KNOWN };

    if (refusal !== undefined) {
      throw new HttpException(refusal, STATUS_BY_CODE[refusal.code]);
    }

    return { headSha };
  }

  private async attempt(
    options: AttemptOptions,
  ): Promise<{ refusal: ApprovalRefusalDto | undefined }> {
    const { pullRequest, number, headSha } = options;
    const id = await this.decisionRepository.startApproval({
      ...pullRequest.repository,
      number,
      headSha,
      startedAt: new Date(),
    });
    const refusal = await this.approveShownCommit(pullRequest, headSha);

    if (refusal === undefined) {
      await this.store(options);
    }

    await this.finish(id, refusal, options);
    const { headSha: lastHeadSha, labelState } = pullRequest;

    return { refusal: refusal && { ...refusal, headSha: lastHeadSha, labelState } };
  }

  private async approveShownCommit(
    pullRequest: PullRequestChange,
    headSha: string,
  ): Promise<Refusal | undefined> {
    const refusal = await this.check(pullRequest, headSha, REFUSAL_BEFORE);

    if (refusal !== undefined) {
      return refusal;
    }

    // Only a new event is newer than the push, and GitHub makes none for a label that is there.
    const removalRefusal =
      pullRequest.labelState === LABEL_STATE.Set
        ? await this.tryStep(async () => pullRequest.removeApproved())
        : undefined;

    return removalRefusal ?? this.addAndConfirm(pullRequest, headSha);
  }

  /** Nothing but a success leaves a label that may have been added. */
  private async addAndConfirm(
    pullRequest: PullRequestChange,
    headSha: string,
  ): Promise<Refusal | undefined> {
    const additionRefusal = await this.tryStep(async () => pullRequest.addApproved());

    if (additionRefusal !== undefined && pullRequest.labelState === LABEL_STATE.NotSet) {
      return additionRefusal;
    }

    const refusal = additionRefusal ?? (await this.confirm(pullRequest, headSha));

    if (refusal === undefined) {
      return undefined;
    }

    const removalRefusal = await this.tryStep(async () => pullRequest.removeApproved());

    return {
      ...refusal,
      gitHubFailureCode: refusal.gitHubFailureCode ?? removalRefusal?.gitHubFailureCode ?? null,
    };
  }

  private async confirm(
    pullRequest: PullRequestChange,
    headSha: string,
  ): Promise<Refusal | undefined> {
    try {
      return await this.check(pullRequest, headSha, REFUSAL_AFTER);
    } catch (error) {
      await this.tryStep(async () => pullRequest.removeApproved());

      throw error;
    }
  }

  private async check(
    pullRequest: PullRequestChange,
    headSha: string,
    refusalByCase: RefusalByCase,
  ): Promise<Refusal | undefined> {
    return this.tryStep(async () => {
      const headRefusal = getHeadRefusal(await pullRequest.readHead(), headSha);

      if (headRefusal !== undefined) {
        return headRefusal;
      }

      const reading = await pullRequest.read();

      if (reading.pullRequest.headSha !== headSha) {
        return prepareRefusal(APPROVAL_REFUSAL_CODE.HeadMoved);
      }

      const code =
        refusalByCase[this.queueService.getApprovalCase(reading.pullRequest, reading.rules)];

      return code && prepareRefusal(code);
    });
  }

  /** Turns a failure of GitHub into a refusal; any other error goes on. */
  private async tryStep(step: () => Promise<Refusal | void>): Promise<Refusal | undefined> {
    try {
      return (await step()) ?? undefined;
    } catch (error) {
      const gitHubFailureCode = this.gitHubService.getFailureCode(error);

      if (gitHubFailureCode === undefined) {
        throw error;
      }

      return { code: APPROVAL_REFUSAL_CODE.GitHubFailed, gitHubFailureCode };
    }
  }

  private async store({ pullRequest, number }: AttemptOptions): Promise<void> {
    try {
      await pullRequest.store();
    } catch {
      this.logger.error(
        `${getLabel(pullRequest, number)}: it is approved on GitHub, but the new state cannot be stored`,
      );
    }
  }

  private async finish(
    id: number,
    refusal: Refusal | undefined,
    { pullRequest, number }: AttemptOptions,
  ): Promise<void> {
    try {
      await this.decisionRepository.finishApproval(id, refusal?.code);
    } catch {
      this.logger.error(
        `${getLabel(pullRequest, number)}: the result of the decision ${id} cannot be stored`,
      );
    }
  }
}
