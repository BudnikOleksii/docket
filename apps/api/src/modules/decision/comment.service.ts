import { HttpException, HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';

import type { CommentRefusalCode } from '@docket/config/src/decision/comment-refusal-code';
import { COMMENT_REFUSAL_CODE } from '@docket/config/src/decision/comment-refusal-code';
import { COMMENT_STATE } from '@docket/config/src/decision/comment-state';
import { LABEL_STATE } from '@docket/config/src/decision/label-state';

import type { CommentRefusalDto } from './dtos/comment-refusal.dto';
import type { CommentResponseDto } from './dtos/comment-response.dto';

import { DECISION_RESULT } from '../../database/schemas/decision.schema';
import { GitHubService } from '../github/github.service';
import { QueueService } from '../queue/queue.service';
import { DecisionRepository } from './decision.repository';
import { parseItemNumber } from './parse-item-number';

interface CommentRequest {
  /** The text as it was sent; null when only the label goes. */
  body: string | null;
  isResuming: boolean;
}

interface CommentOptions extends CommentRequest {
  owner: string;
  repo: string;
  /** As it is in the address, so whatever is not a number of an item is just not found. */
  number: string;
}

type ItemAnswer = Parameters<Parameters<GitHubService['answerItem']>['2']>['0'];
type ItemHead = Awaited<ReturnType<ItemAnswer['readHead']>>;
type Refusal = Pick<CommentRefusalDto, 'code' | 'gitHubFailureCode'>;

const STATUS_BY_CODE: Record<CommentRefusalCode, HttpStatus> = {
  [COMMENT_REFUSAL_CODE.ItemNotKnown]: HttpStatus.NOT_FOUND,
  [COMMENT_REFUSAL_CODE.Closed]: HttpStatus.CONFLICT,
  [COMMENT_REFUSAL_CODE.NotAnIssue]: HttpStatus.CONFLICT,
  [COMMENT_REFUSAL_CODE.NotAnswered]: HttpStatus.CONFLICT,
  [COMMENT_REFUSAL_CODE.CommentNotValid]: HttpStatus.CONFLICT,
  [COMMENT_REFUSAL_CODE.GitHubFailed]: HttpStatus.BAD_GATEWAY,
};

const NOT_KNOWN: CommentRefusalDto = {
  code: COMMENT_REFUSAL_CODE.ItemNotKnown,
  commentState: COMMENT_STATE.NotPosted,
  labelState: LABEL_STATE.NotKnown,
  gitHubFailureCode: null,
};

const prepareRefusal = (code: CommentRefusalCode): Refusal => ({ code, gitHubFailureCode: null });

const getHeadRefusal = (head: ItemHead, isResuming: boolean): Refusal | undefined => {
  if (head === undefined) {
    return prepareRefusal(COMMENT_REFUSAL_CODE.ItemNotKnown);
  }

  if (!head.isOpen) {
    return prepareRefusal(COMMENT_REFUSAL_CODE.Closed);
  }

  return head.isPullRequest && isResuming
    ? prepareRefusal(COMMENT_REFUSAL_CODE.NotAnIssue)
    : undefined;
};

const getLabel = ({ repository: { owner, name } }: ItemAnswer, number: number): string =>
  `${owner}/${name}#${number}`;

/** The answer of the owner. No line of its log may have the text. */
@Injectable()
export class CommentService {
  private readonly logger = new Logger('Decision');

  constructor(
    @Inject(GitHubService) private readonly gitHubService: GitHubService,
    @Inject(QueueService) private readonly queueService: QueueService,
    @Inject(DecisionRepository) private readonly decisionRepository: DecisionRepository,
  ) {}

  async comment({ owner, repo, number, ...request }: CommentOptions): Promise<CommentResponseDto> {
    const itemNumber = parseItemNumber(number);
    const attempt =
      itemNumber === undefined
        ? undefined
        : await this.gitHubService.answerItem(
            { owner, name: repo, number: itemNumber },
            request,
            async (item) => this.attempt(item, itemNumber, request),
          );
    const { refusal } = attempt ?? { refusal: NOT_KNOWN };

    if (refusal !== undefined) {
      throw new HttpException(refusal, STATUS_BY_CODE[refusal.code]);
    }

    return { isResumed: request.isResuming };
  }

  private async attempt(
    item: ItemAnswer,
    number: number,
    request: CommentRequest,
  ): Promise<{ refusal: CommentRefusalDto | undefined }> {
    const id = await this.decisionRepository.startComment({
      ...item.repository,
      number,
      startedAt: new Date(),
    });
    const refusal =
      (await this.tryStep(async () => this.answer(item, request))) ??
      (await this.tryStep(async () => this.resume(item, request)));

    // A comment that is posted counts for the queue also when the label stayed.
    if (refusal === undefined || item.commentState === COMMENT_STATE.Posted) {
      await this.store(item, number);
    }

    const success = request.body === null ? DECISION_RESULT.Resumed : DECISION_RESULT.Posted;
    await this.finish(id, refusal?.code ?? success, getLabel(item, number));
    const { commentState, labelState } = item;

    return { refusal: refusal && { ...refusal, commentState, labelState } };
  }

  private async answer(
    item: ItemAnswer,
    { body, isResuming }: CommentRequest,
  ): Promise<Refusal | undefined> {
    const headRefusal = getHeadRefusal(await item.readHead(), isResuming);

    if (headRefusal !== undefined) {
      return headRefusal;
    }

    const reading = await item.read();

    if (body === null) {
      // Without the label there is nothing to compare, and often no comment was read either.
      return item.labelState === LABEL_STATE.Set &&
        !this.queueService.checkIsStopAnswered(reading.item, reading.rules)
        ? prepareRefusal(COMMENT_REFUSAL_CODE.NotAnswered)
        : undefined;
    }

    const { authorLogin } = await item.postComment();

    return this.queueService.checkIsOwner(authorLogin, reading.rules)
      ? undefined
      : prepareRefusal(COMMENT_REFUSAL_CODE.CommentNotValid);
  }

  /** A label that was set after the reading may be a new stop, so it is not removed. */
  private async resume(item: ItemAnswer, { isResuming }: CommentRequest): Promise<void> {
    if (isResuming && item.labelState === LABEL_STATE.Set) {
      await item.removeNeedsHuman();
    }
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

      return { code: COMMENT_REFUSAL_CODE.GitHubFailed, gitHubFailureCode };
    }
  }

  private async store(item: ItemAnswer, number: number): Promise<void> {
    try {
      await item.store();
    } catch {
      this.logger.error(
        `${getLabel(item, number)}: it is answered on GitHub, but the new state cannot be stored`,
      );
    }
  }

  private async finish(
    id: number,
    result: Parameters<DecisionRepository['finishComment']>[1],
    label: string,
  ): Promise<void> {
    try {
      await this.decisionRepository.finishComment(id, result);
    } catch {
      this.logger.error(`${label}: the result of the decision ${id} cannot be stored`);
    }
  }
}
