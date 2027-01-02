import type { QueryKey } from '@tanstack/react-query';

import { QueryClient } from '@tanstack/react-query';
import { vi } from 'vitest';

import type {
  CheckedRepositoryDto,
  RepositoryListResponseDto,
  RepositoryRefusalDto,
} from '@docket/core/src/api-contract/types.gen';
import type {
  AddRepositoryAnswer,
  BackendApi,
  RemovalRefusal,
  RemoveRepositoryAnswer,
} from '@docket/core/src/ports/backend-api';
import { prepareItemKey } from '@docket/entities/src/item/api/prepare-item-query';
import { QUEUE_KEY_START } from '@docket/entities/src/item/api/prepare-queue-query';
import { prepareConnectionQuery } from '@docket/entities/src/repository/api/prepare-connection-query';
import {
  prepareRepositoryListQuery,
  REPOSITORY_LIST_KEY,
} from '@docket/entities/src/repository/api/prepare-repository-list-query';

interface Held<Answer> {
  resolve: (answer: Answer) => void;
  reject: (error: Error) => void;
}

const NO_DELAY = 0;
const LAST = -1;

export const DEMO = { owner: 'owner', name: 'demo' };
export const OTHER = { owner: 'owner', name: 'other' };

export const QUEUE_KEY = [...QUEUE_KEY_START, 'Europe/Kyiv'];

/** The page of one item of the repository, stored under this case of its name. */
export const getItemKey = ({ owner, name }: typeof DEMO): QueryKey =>
  prepareItemKey({ owner, repo: name, number: '5' });

const fetchConnection: BackendApi['fetchConnection'] = async () => ({
  isRecorded: false,
  login: 'owner',
  failureCode: null,
  repositoryList: [],
});

/** Of the connection of this list and of another one from before. */
const CONNECTION_KEY_LIST = [[DEMO, OTHER], [OTHER]].map(
  (nameList) => prepareConnectionQuery({ fetchConnection }, nameList).queryKey,
);

export const prepareEntry = (entry: Partial<CheckedRepositoryDto> = {}): CheckedRepositoryDto => ({
  ...DEMO,
  readAt: '2026-12-24T13:00:00Z',
  failure: null,
  ...entry,
});

export const prepareRefusal = (
  refusal: Partial<RepositoryRefusalDto> = {},
): RepositoryRefusalDto => ({
  code: 'GITHUB_FAILED',
  repository: null,
  gitHubFailureCode: null,
  ...refusal,
});

export const waitForAnswers = async (): Promise<void> => {
  await new Promise((resolve) => {
    setTimeout(resolve, NO_DELAY);
  });
};

/** An API that ends an adding or a removal when the test says so. The test changes its list. */
export class RepositoryServer {
  repositoryList: CheckedRepositoryDto[];

  isRecorded = false;

  readonly addingList: Held<AddRepositoryAnswer>[] = [];

  readonly removalList: Held<RemoveRepositoryAnswer>[] = [];

  readonly fetchRepositoryList = vi.fn<BackendApi['fetchRepositoryList']>(async () =>
    this.getAnswer(),
  );

  readonly addRepository = vi.fn<BackendApi['addRepository']>(
    async () =>
      new Promise((resolve, reject) => {
        this.addingList.push({ resolve, reject });
      }),
  );

  readonly removeRepository = vi.fn<BackendApi['removeRepository']>(
    async () =>
      new Promise((resolve, reject) => {
        this.removalList.push({ resolve, reject });
      }),
  );

  constructor(repositoryList: CheckedRepositoryDto[]) {
    this.repositoryList = repositoryList;
  }

  /** Puts the entry at the end of the list and says so. */
  endAdding(entry = prepareEntry()): void {
    this.repositoryList = [...this.repositoryList, entry];
    this.addingList.at(LAST)?.resolve(entry);
  }

  /** With a refusal, or with an error, which is no answer of the API by default. */
  failAdding(refusal?: RepositoryRefusalDto, error = new Error('no answer')): void {
    const held = this.addingList.at(LAST);

    if (refusal === undefined) {
      held?.reject(error);
    } else {
      held?.resolve(refusal);
    }
  }

  failRemoval(refusal?: RemovalRefusal, error = new Error('no answer')): void {
    const held = this.removalList.at(LAST);

    if (refusal === undefined) {
      held?.reject(error);
    } else {
      held?.resolve(refusal);
    }
  }

  getAnswer(): RepositoryListResponseDto {
    return { isRecorded: this.isRecorded, repositoryList: this.repositoryList };
  }
}

/** The one refusal of a removal. */
export const RECORDED_DATA_REFUSAL: RemovalRefusal = {
  ...prepareRefusal(),
  code: 'RECORDED_DATA',
};

/** A tab that has the list, the queue and an item of each repository, and shows none of them. */
export const prepareTab = async (server: RepositoryServer) => {
  const queryClient = new QueryClient();
  const itemKeyList = [DEMO, { owner: 'OWNER', name: 'Demo' }, OTHER].map((name) =>
    getItemKey(name),
  );
  await queryClient.query(prepareRepositoryListQuery(server));
  [QUEUE_KEY, ...itemKeyList, ...CONNECTION_KEY_LIST].forEach((queryKey) => {
    queryClient.setQueryData<unknown>(queryKey, 'an answer from before');
  });

  return {
    queryClient,
    getNameList: (): string[] | undefined =>
      queryClient
        .getQueryData<RepositoryListResponseDto>(REPOSITORY_LIST_KEY)
        ?.repositoryList.map(({ owner, name }) => `${owner}/${name}`),
    /** Whether the next look at the settings asks for the connection, for each stored answer. */
    getConnectionList: (): (boolean | undefined)[] =>
      CONNECTION_KEY_LIST.map((queryKey) => queryClient.getQueryState(queryKey)?.isInvalidated),
    /** What the next look at the queue or at an item would still show. */
    getKeptList: (): string[] =>
      [QUEUE_KEY, ...itemKeyList]
        .filter((queryKey) => queryClient.getQueryData(queryKey) !== undefined)
        .map((queryKey) => queryKey.join('/')),
  };
};

export const ALL_KEPT_LIST = [
  'queue/Europe/Kyiv',
  'item/owner/demo/5',
  'item/OWNER/Demo/5',
  'item/owner/other/5',
];

export const KEPT_WITHOUT_DEMO_LIST = ['item/owner/other/5'];
