import { vi } from 'vitest';

import type { CheckedRepositoryDto } from '@docket/core/src/api-contract/types.gen';
import type {
  AddRepositoryAnswer,
  BackendApi,
  RemoveRepositoryAnswer,
  RepositoryOptions,
} from '@docket/core/src/ports/backend-api';

import { NEVER_MARK, neverApprove, neverComment, neverCreateIssue } from './open-item';
import { fetchPlainConnection } from './prepare-connection';
import { prepareMergedItem, prepareNotKnown } from './prepare-item';
import { prepareAnswer, prepareRepository, prepareWaitingItem } from './prepare-queue';

type SendAdding = (apply: () => CheckedRepositoryDto) => Promise<AddRepositoryAnswer>;
type SendRemoval = (apply: () => void) => Promise<RemoveRepositoryAnswer>;

/** The list of the API, with one item that waits in each repository. A test can change the list. */
export class RepositoryServer {
  nameList: string[];

  isRecorded = false;

  /** Replace it for an API that waits or fails. */
  sendAdding: SendAdding = async (apply) => apply();

  /** Replace it for an API that waits or fails. */
  sendRemoval: SendRemoval = async (apply) => {
    apply();

    return undefined;
  };

  readonly addRepository = vi.fn<BackendApi['addRepository']>(async ({ name }) =>
    this.sendAdding(() => {
      this.nameList = [...this.nameList, name];

      return prepareRepository({ name });
    }),
  );

  readonly removeRepository = vi.fn<BackendApi['removeRepository']>(
    async ({ name }: RepositoryOptions) =>
      this.sendRemoval(() => {
        this.nameList = this.nameList.filter((listed) => listed !== name);
      }),
  );

  /** Replace it for a test about the connection. */
  readonly fetchConnection = vi.fn<BackendApi['fetchConnection']>(fetchPlainConnection);

  constructor(nameList: string[]) {
    this.nameList = nameList;
  }

  get backendApi(): BackendApi {
    return {
      fetchRepositoryList: async () => ({
        isRecorded: this.isRecorded,
        repositoryList: this.getRepositoryList(),
      }),
      fetchQueue: async () =>
        prepareAnswer({
          repositoryList: this.getRepositoryList(),
          waitingList: this.nameList.map((name) => prepareWaitingItem({ name })),
          dayList: [],
        }),
      fetchItem: async ({ repo }) =>
        this.nameList.includes(repo)
          ? prepareMergedItem({ repository: prepareRepository({ name: repo }) })
          : prepareNotKnown(null),
      fetchConnection: this.fetchConnection,
      addRepository: this.addRepository,
      removeRepository: this.removeRepository,
      approveItem: neverApprove,
      commentOnItem: neverComment,
      createIssue: neverCreateIssue,
      ...NEVER_MARK,
    };
  }

  private getRepositoryList(): CheckedRepositoryDto[] {
    return this.nameList.map((name) => prepareRepository({ name }));
  }
}
