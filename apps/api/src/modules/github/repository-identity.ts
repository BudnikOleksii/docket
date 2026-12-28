import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';
import type { RepositoryName } from '@docket/config/src/repository/repository-name';
import { parseRepositoryName } from '@docket/config/src/repository/repository-name';

import type { GitHubClient } from './github-client';
import type { RepositoryEntry } from './github.repository';
import type { AddedRepository, RepositoryListRepository } from './repository-list.repository';

import { checkIsSameRepository } from './check-is-same-repository';
import { GitHubError } from './github-error';
import { repositorySchema } from './github-response.schema';
import { mapWithLimit } from './map-with-limit';
import { replaceFailure } from './replace-failure';
import { replaceMissingRepository } from './replace-missing-repository';
import { TaskQueue } from './task-queue';

/** Moves what the owner has marked from one name to another; twice changes nothing. */
export type MoveMarks = (from: RepositoryName, target: RepositoryName) => Promise<void>;

/** Its name of today, and the id that stays. */
export interface GitHubIdentity extends RepositoryName {
  gitHubId: number;
}

interface RepositoryIdentityOptions {
  client: GitHubClient;
  repositoryListRepository: RepositoryListRepository;
  moveMarks: MoveMarks;
  signal: AbortSignal;
}

const FOUND = 200;
const LIST_CHANGE = 'list';

/**
 * Keeps a repository in the list once, whatever its names are. Every change of the list goes through
 * here, one after the other; none of them waits for GitHub.
 */
export class RepositoryIdentity {
  private readonly options: RepositoryIdentityOptions;

  private readonly listQueue = new TaskQueue();

  constructor(options: RepositoryIdentityOptions) {
    this.options = options;
  }

  /** GitHub answers for an old name too. */
  async fetch({ owner, name }: RepositoryName): Promise<GitHubIdentity> {
    const { client, signal } = this.options;
    const { data } = await replaceFailure(
      client.fetchAnswer({
        path: `/repos/${owner}/${name}`,
        schema: repositorySchema,
        stored: undefined,
        signal,
      }),
      replaceMissingRepository,
    );
    const nameOfToday = parseRepositoryName(data.full_name);

    if (nameOfToday === undefined) {
      throw new GitHubError({ code: REPOSITORY_FAILURE_CODE.AnswerNotReadable, status: FOUND });
    }

    return { gitHubId: data.id, ...nameOfToday };
  }

  /**
   * When another entry is the same repository, only one of the two stays, with the marks of both.
   * Says whether the given one is in the list after that.
   */
  async keep(entry: RepositoryEntry, identity: GitHubIdentity): Promise<boolean> {
    const { repositoryListRepository, moveMarks } = this.options;
    const { gitHubId } = identity;

    return this.listQueue.run(LIST_CHANGE, async () => {
      const current = await repositoryListRepository.findEntry(entry);
      const other = await repositoryListRepository.findEntryByGitHubId(gitHubId);

      const isListed = current?.id === entry.id;

      if (!isListed || other === undefined || other.id === entry.id) {
        await repositoryListRepository.identify(entry.id, gitHubId);

        return isListed;
      }

      const [staying, leaving] = checkIsSameRepository(entry, identity)
        ? [entry, other]
        : [other, entry];
      await moveMarks(leaving, staying);
      await repositoryListRepository.merge({
        leavingId: leaving.id,
        stayingId: staying.id,
        gitHubId,
      });

      return staying.id === entry.id;
    });
  }

  /** By its id or by its name of today. */
  async findListed(identity: GitHubIdentity): Promise<RepositoryEntry | undefined> {
    const { repositoryListRepository } = this.options;

    return (
      (await repositoryListRepository.findEntryByGitHubId(identity.gitHubId)) ??
      (await repositoryListRepository.findEntry(identity))
    );
  }

  /** Gives the entry that is there already, if one is; then nothing is added. */
  async add(repository: AddedRepository): Promise<RepositoryEntry | undefined> {
    const { repositoryListRepository, moveMarks } = this.options;

    return this.listQueue.run(LIST_CHANGE, async () => {
      const listed = await this.findListed(repository);

      if (listed !== undefined) {
        return listed;
      }

      await mapWithLimit({
        inputList: await repositoryListRepository.findNameList(repository.gitHubId),
        limit: 1,
        convert: async (name) => moveMarks(name, repository),
      });
      await repositoryListRepository.add(repository);

      return undefined;
    });
  }

  async remove(repository: RepositoryName): Promise<void> {
    await this.listQueue.run(LIST_CHANGE, async () =>
      this.options.repositoryListRepository.remove(repository),
    );
  }
}
