import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';

import type { SeenRefusalCode } from '@docket/config/src/decision/seen-refusal-code';
import { SEEN_REFUSAL_CODE } from '@docket/config/src/decision/seen-refusal-code';
import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';
import { ITEM_STATE } from '@docket/config/src/item/item-state';

import type { ItemState } from '../queue/queue.service';
import type { SeenRefusalDto } from './dtos/seen-refusal.dto';

import { QueueService } from '../queue/queue.service';
import { SeenService } from '../seen/seen.service';

interface MarkOptions {
  owner: string;
  repo: string;
  /** As it is in the address, so whatever is not a number of an item is just not found. */
  number: string;
  itemKey: string;
}

interface MarkableRow {
  item: { owner: string; name: string; number: number };
  hasQuestions: boolean;
}

type MergedState = Extract<ItemState, { kind: typeof ITEM_STATE.Merged }>;

const STATUS_BY_CODE: Record<SeenRefusalCode, HttpStatus> = {
  [SEEN_REFUSAL_CODE.ItemNotKnown]: HttpStatus.NOT_FOUND,
  [SEEN_REFUSAL_CODE.NotMerged]: HttpStatus.CONFLICT,
  [SEEN_REFUSAL_CODE.NotARow]: HttpStatus.CONFLICT,
  [SEEN_REFUSAL_CODE.KeyNotKnown]: HttpStatus.NOT_FOUND,
  [SEEN_REFUSAL_CODE.HasQuestions]: HttpStatus.CONFLICT,
};

const prepareRefusal = (code: SeenRefusalCode): HttpException => {
  const answer: SeenRefusalDto = { code };

  return new HttpException(answer, STATUS_BY_CODE[code]);
};

const getMergedState = (state: ItemState | undefined): MergedState => {
  if (state === undefined || state.kind === ITEM_STATE.OpenIssue) {
    throw prepareRefusal(SEEN_REFUSAL_CODE.ItemNotKnown);
  }

  if (state.kind === ITEM_STATE.Open) {
    throw prepareRefusal(SEEN_REFUSAL_CODE.NotMerged);
  }

  return state;
};

/** What the owner has looked at. It stays in Docket, and GitHub is not asked for it. */
@Injectable()
export class MarkService {
  constructor(
    @Inject(QueueService) private readonly queueService: QueueService,
    @Inject(SeenService) private readonly seenService: SeenService,
  ) {}

  async mark(options: MarkOptions): Promise<void> {
    const { item, hasQuestions } = await this.findRow(options);
    const { itemKey } = options;

    if (itemKey === WHOLE_ROW_KEY && hasQuestions) {
      throw prepareRefusal(SEEN_REFUSAL_CODE.HasQuestions);
    }

    await this.seenService.add({ ...item, itemKey });
  }

  /** With the key of the whole row it brings the row back, so all of its marks go. */
  async unmark(options: MarkOptions): Promise<void> {
    const { item } = await this.findRow(options);
    const { itemKey } = options;

    await (itemKey === WHOLE_ROW_KEY
      ? this.seenService.removeAll(item)
      : this.seenService.remove({ ...item, itemKey }));
  }

  private async findRow({ owner, repo, number, itemKey }: MarkOptions): Promise<MarkableRow> {
    const answer = await this.queueService.findStoredItem({ owner, name: repo, number });

    if (answer === undefined) {
      throw prepareRefusal(SEEN_REFUSAL_CODE.ItemNotKnown);
    }

    const { repository, state } = answer;
    const { pullRequest, reasonList, questionList } = getMergedState(state);

    if (reasonList.length === 0) {
      throw prepareRefusal(SEEN_REFUSAL_CODE.NotARow);
    }

    if (itemKey !== WHOLE_ROW_KEY && !questionList.some(({ key }) => key === itemKey)) {
      throw prepareRefusal(SEEN_REFUSAL_CODE.KeyNotKnown);
    }

    return {
      item: { owner: repository.owner, name: repository.name, number: pullRequest.number },
      hasQuestions: questionList.length > 0,
    };
  }
}
