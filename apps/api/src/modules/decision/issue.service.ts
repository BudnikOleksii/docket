import { HttpException, HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';

import type { IssueRefusalCode } from '@docket/config/src/decision/issue-refusal-code';
import { ISSUE_REFUSAL_CODE } from '@docket/config/src/decision/issue-refusal-code';

import type { IssueRequestDto } from './dtos/issue-request.dto';
import type { IssueResponseDto } from './dtos/issue-response.dto';
import type { IssueOutcome } from './issue-outcome';

import { GitHubService } from '../github/github.service';
import { SEEN_STATUS_BY_CODE } from './check-row';
import { DecisionRepository } from './decision.repository';
import { prepareIssueRefusal } from './issue-outcome';
import { IssueStepsService } from './issue-steps.service';
import { parseItemNumber } from './parse-item-number';

interface CreateIssueOptions extends IssueRequestDto {
  owner: string;
  repo: string;
  /** As it is in the address, so whatever is not a number of an item is just not found. */
  number: string;
}

interface ItemKey {
  owner: string;
  name: string;
  number: number;
}

const STATUS_BY_CODE: Record<IssueRefusalCode, HttpStatus> = {
  ...SEEN_STATUS_BY_CODE,
  [ISSUE_REFUSAL_CODE.IssueExists]: HttpStatus.CONFLICT,
  [ISSUE_REFUSAL_CODE.GitHubFailed]: HttpStatus.BAD_GATEWAY,
  [ISSUE_REFUSAL_CODE.NotStored]: HttpStatus.INTERNAL_SERVER_ERROR,
};

const NOT_KNOWN = prepareIssueRefusal(ISSUE_REFUSAL_CODE.ItemNotKnown);

const getLabel = ({ owner, name, number }: ItemKey): string => `${owner}/${name}#${number}`;

/** The end of the first of two requests at the same time, for the second one. */
const prepareTakenOver = (outcome: IssueOutcome): IssueOutcome => {
  const { issueNumber } = outcome;

  return issueNumber === undefined
    ? outcome
    : prepareIssueRefusal(ISSUE_REFUSAL_CODE.IssueExists, { issueNumber });
};

/** Issues from what was merged. No line of its log may have a title or a text. */
@Injectable()
export class IssueService {
  private readonly logger = new Logger('Decision');

  /** What runs for each question and row. */
  private readonly runningByKey = new Map<string, Promise<IssueOutcome>>();

  constructor(
    @Inject(GitHubService) private readonly gitHubService: GitHubService,
    @Inject(IssueStepsService) private readonly issueStepsService: IssueStepsService,
    @Inject(DecisionRepository) private readonly decisionRepository: DecisionRepository,
  ) {}

  async create({ owner, repo, number, ...request }: CreateIssueOptions): Promise<IssueResponseDto> {
    const itemNumber = parseItemNumber(number);
    const { refusal, issueNumber } =
      itemNumber === undefined
        ? NOT_KNOWN
        : await this.run({ owner, name: repo, number: itemNumber }, request);

    if (refusal !== undefined) {
      throw new HttpException(refusal, STATUS_BY_CODE[refusal.code]);
    }

    return { issueNumber };
  }

  /**
   * A request that finds another one for the same key takes over its end. To wait is not enough:
   * without a number of the first one it would create a second issue. Nothing may wait before
   * `start`, because the first one has to be the first in the queue of changes too.
   */
  private async run(item: ItemKey, request: IssueRequestDto): Promise<IssueOutcome> {
    const key = `${getLabel(item).toLowerCase()}/${request.itemKey}`;
    const running = this.runningByKey.get(key);
    const outcome = this.start(item, request, running);

    if (running !== undefined) {
      return outcome;
    }

    this.runningByKey.set(key, outcome);

    try {
      return await outcome;
    } finally {
      this.runningByKey.delete(key);
    }
  }

  private async start(
    item: ItemKey,
    { itemKey, title, body }: IssueRequestDto,
    running: Promise<IssueOutcome> | undefined,
  ): Promise<IssueOutcome> {
    const { number } = item;
    const outcome = await this.gitHubService.createIssue(item, { title, body }, async (creation) =>
      this.attempt({ ...creation.repository, number }, async () =>
        running === undefined
          ? this.issueStepsService.create(creation, { number, itemKey })
          : prepareTakenOver(await running),
      ),
    );

    return outcome ?? NOT_KNOWN;
  }

  /** The row of the attempt comes before the first request to GitHub. */
  private async attempt(item: ItemKey, create: () => Promise<IssueOutcome>): Promise<IssueOutcome> {
    const id = await this.decisionRepository.startIssue({ ...item, startedAt: new Date() });
    const outcome = await create();

    try {
      await this.decisionRepository.finishIssue(id, outcome.refusal?.code);
    } catch {
      this.logger.error(`${getLabel(item)}: the result of the decision ${id} cannot be stored`);
    }

    return outcome;
  }
}
