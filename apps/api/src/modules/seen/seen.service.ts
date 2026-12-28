import { Inject, Injectable } from '@nestjs/common';

import type {
  CreatedIssue,
  ItemKey,
  MarkedIssue,
  RepositoryKey,
  SeenMark,
} from './seen.repository';

import { SeenRepository } from './seen.repository';

/** Keeps the marks and the numbers of the created issues. What one means for a row is a rule of the queue. */
@Injectable()
export class SeenService {
  constructor(@Inject(SeenRepository) private readonly seenRepository: SeenRepository) {}

  async findMarkList(repositoryList: readonly RepositoryKey[]): Promise<SeenMark[]> {
    return this.seenRepository.findMarkList(repositoryList);
  }

  /** Of the questions of one item and of its whole row. */
  async findIssueList(item: ItemKey): Promise<CreatedIssue[]> {
    return this.seenRepository.findIssueList(item);
  }

  async add(mark: SeenMark): Promise<void> {
    await this.seenRepository.add(mark, new Date());
  }

  /** Also marks what the issue was created from. */
  async addIssue(issue: MarkedIssue): Promise<void> {
    await this.seenRepository.addIssue(issue, new Date());
  }

  async remove(mark: SeenMark): Promise<void> {
    await this.seenRepository.remove(mark);
  }

  /** Also the marks of questions that are gone. */
  async removeAll(item: ItemKey): Promise<void> {
    await this.seenRepository.removeAll(item);
  }

  /** For a repository that is now kept under another name. Doing it twice changes nothing. */
  async move(from: RepositoryKey, target: RepositoryKey): Promise<void> {
    await this.seenRepository.move(from, target);
  }
}
