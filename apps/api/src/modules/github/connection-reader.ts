import type { z } from 'zod';

import type { ReadingState } from '@docket/config/src/connection/reading-state';
import { READING_STATE } from '@docket/config/src/connection/reading-state';
import { WRITING_STATE } from '@docket/config/src/connection/writing-state';
import type { RepositoryFailureCode } from '@docket/config/src/repository/repository-failure-code';
import { REPOSITORY_FAILURE_CODE } from '@docket/config/src/repository/repository-failure-code';
import type { RepositoryName } from '@docket/config/src/repository/repository-name';

import type { GitHubClient } from './github-client';
import type { ConnectedRepository } from './github-gateway';

import { GitHubError } from './github-error';
import {
  anyListSchema,
  connectedRepositorySchema,
  tokenUserSchema,
} from './github-response.schema';
import { mapWithLimit } from './map-with-limit';

interface ConnectionReaderOptions {
  client: GitHubClient;
  repositoryList: readonly RepositoryName[];
  /** Ends the check: what has no answer then is not known. */
  signal: AbortSignal;
  /** Gets each failure of a request that was sent, with the name of what it was about. */
  onFailure: (label: string, failure: GitHubError) => void;
}

interface FetchOptions<T> {
  label: string;
  path: string;
  schema: z.ZodType<T>;
}

interface ConnectionReading {
  login: string;
  repositoryList: ConnectedRepository[];
}

const NOT_FOUND = 404;
const REPOSITORIES_AT_A_TIME = 5;
/** Of the token itself. */
const LOGIN_LABEL = 'connection';
/** One entry of each kind that Docket reads. A repository without commits has a list of branches too. */
const PART_LIST = ['branches', 'issues', 'pulls'];
/** After one of them every other request would only get the same answer. */
const LAST_CODE_SET: ReadonlySet<RepositoryFailureCode> = new Set([
  REPOSITORY_FAILURE_CODE.LimitReached,
  REPOSITORY_FAILURE_CODE.TokenRefused,
]);

/** A refused token is about everything, so it is never the state of one repository. */
const getStateAfterFailure = (error: unknown): ReadingState => {
  if (!(error instanceof GitHubError) || error.code === REPOSITORY_FAILURE_CODE.TokenRefused) {
    throw error;
  }

  return error.code === REPOSITORY_FAILURE_CODE.AccessDenied || error.status === NOT_FOUND
    ? READING_STATE.NoAccess
    : READING_STATE.NotKnown;
};

const joinStates = (stateList: readonly ReadingState[]): ReadingState => {
  if (stateList.includes(READING_STATE.NoAccess)) {
    return READING_STATE.NoAccess;
  }

  return stateList.includes(READING_STATE.NotKnown) ? READING_STATE.NotKnown : READING_STATE.Works;
};

/** Finds out once what the token can do, only with reads. */
export class ConnectionReader {
  private readonly options: ConnectionReaderOptions;

  private isStopped = false;

  constructor(options: ConnectionReaderOptions) {
    this.options = options;
  }

  /** Throws a `GitHubError` without a login, and when the token is refused at any request. */
  async read(): Promise<ConnectionReading> {
    const { login } = await this.fetch({
      label: LOGIN_LABEL,
      path: '/user',
      schema: tokenUserSchema,
    });
    const entryList = await mapWithLimit({
      inputList: [...this.options.repositoryList.entries()],
      limit: REPOSITORIES_AT_A_TIME,
      convert: async ([place, repository]) => ({
        place,
        repository: await this.readRepository(repository),
      }),
    });

    return {
      login,
      repositoryList: entryList
        .toSorted((left, right) => left.place - right.place)
        .map(({ repository }) => repository),
    };
  }

  private async readRepository({ owner, name }: RepositoryName): Promise<ConnectedRepository> {
    const label = `${owner}/${name}`;
    const path = `/repos/${label}`;

    try {
      const { archived } = await this.fetch({ label, path, schema: connectedRepositorySchema });
      const stateList = await Promise.all(
        PART_LIST.map(async (part) => this.readPart(label, `${path}/${part}?per_page=1`)),
      );

      return {
        owner,
        name,
        reading: joinStates(stateList),
        writing: archived ? WRITING_STATE.NoAccess : WRITING_STATE.NotKnown,
      };
    } catch (error) {
      const isRefused = getStateAfterFailure(error) === READING_STATE.NoAccess;

      return {
        owner,
        name,
        reading: isRefused ? READING_STATE.NoAccess : READING_STATE.NotKnown,
        writing: isRefused ? WRITING_STATE.NoAccess : WRITING_STATE.NotKnown,
      };
    }
  }

  private async readPart(label: string, path: string): Promise<ReadingState> {
    try {
      await this.fetch({ label, path, schema: anyListSchema });

      return READING_STATE.Works;
    } catch (error) {
      return getStateAfterFailure(error);
    }
  }

  private async fetch<T>({ label, ...request }: FetchOptions<T>): Promise<T> {
    const { client, signal, onFailure } = this.options;

    if (this.isStopped || signal.aborted) {
      throw new GitHubError({ code: REPOSITORY_FAILURE_CODE.GitHubNotAnswering });
    }

    try {
      const { data } = await client.fetchAnswer({ ...request, stored: undefined, signal });

      return data;
    } catch (error) {
      if (error instanceof GitHubError) {
        this.isStopped ||= LAST_CODE_SET.has(error.code);
        onFailure(label, error);
      }

      throw error;
    }
  }
}
