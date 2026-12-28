import { HttpException, Inject, Injectable } from '@nestjs/common';

import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';

import type { SeenRefusalDto } from './dtos/seen-refusal.dto';

import { QueueService } from '../queue/queue.service';
import { SeenService } from '../seen/seen.service';
import { checkRow, checkRowToMark, SEEN_STATUS_BY_CODE } from './check-row';

interface MarkOptions {
  owner: string;
  repo: string;
  /** As it is in the address, so whatever is not a number of an item is just not found. */
  number: string;
  itemKey: string;
}

type RowCheck = ReturnType<typeof checkRow>;
type MarkedItem = NonNullable<RowCheck['row']>['item'];

const getItem = ({ refusalCode, row }: RowCheck): MarkedItem => {
  if (row === undefined) {
    const answer: SeenRefusalDto = { code: refusalCode };

    throw new HttpException(answer, SEEN_STATUS_BY_CODE[refusalCode]);
  }

  return row.item;
};

/** What the owner has looked at. It stays in Docket, and GitHub is not asked for it. */
@Injectable()
export class MarkService {
  constructor(
    @Inject(QueueService) private readonly queueService: QueueService,
    @Inject(SeenService) private readonly seenService: SeenService,
  ) {}

  async mark(options: MarkOptions): Promise<void> {
    const { itemKey } = options;
    const item = getItem(checkRowToMark(await this.findStoredItem(options), itemKey));

    await this.seenService.add({ ...item, itemKey });
  }

  /** With the key of the whole row it brings the row back, so all of its marks go. */
  async unmark(options: MarkOptions): Promise<void> {
    const { itemKey } = options;
    const item = getItem(checkRow(await this.findStoredItem(options), itemKey));

    await (itemKey === WHOLE_ROW_KEY
      ? this.seenService.removeAll(item)
      : this.seenService.remove({ ...item, itemKey }));
  }

  private async findStoredItem({
    owner,
    repo,
    number,
  }: MarkOptions): ReturnType<QueueService['findStoredItem']> {
    return this.queueService.findStoredItem({ owner, name: repo, number });
  }
}
