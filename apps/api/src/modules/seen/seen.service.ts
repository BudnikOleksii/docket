import { Inject, Injectable } from '@nestjs/common';

import type { ItemKey, RepositoryKey, SeenMark } from './seen.repository';

import { SeenRepository } from './seen.repository';

/** Keeps the marks. What one means for a row is a rule of the queue. */
@Injectable()
export class SeenService {
  constructor(@Inject(SeenRepository) private readonly seenRepository: SeenRepository) {}

  async findMarkList(repositoryList: readonly RepositoryKey[]): Promise<SeenMark[]> {
    return this.seenRepository.findMarkList(repositoryList);
  }

  async add(mark: SeenMark): Promise<void> {
    await this.seenRepository.add(mark, new Date());
  }

  async remove(mark: SeenMark): Promise<void> {
    await this.seenRepository.remove(mark);
  }

  /** Also the marks of questions that are gone. */
  async removeAll(item: ItemKey): Promise<void> {
    await this.seenRepository.removeAll(item);
  }
}
