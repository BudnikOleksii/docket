import type {
  ConnectedRepositoryDto,
  ConnectionResponseDto,
} from '@docket/core/src/api-contract/types.gen';
import type { BackendApi } from '@docket/core/src/ports/backend-api';

export const prepareConnectedRepository = (
  repository: Partial<ConnectedRepositoryDto> = {},
): ConnectedRepositoryDto => ({
  owner: 'owner',
  name: 'demo',
  reading: 'WORKS',
  writing: 'NOT_KNOWN',
  ...repository,
});

export const prepareConnection = (
  connection: Partial<ConnectionResponseDto> = {},
): ConnectionResponseDto => ({
  isRecorded: false,
  login: 'owner',
  failureCode: null,
  repositoryList: [],
  ...connection,
});

export const RECORDED_CONNECTION = prepareConnection({ isRecorded: true, login: null });

/** For a test about another part of the page: the section then names no repository. */
export const fetchPlainConnection: BackendApi['fetchConnection'] = async () => prepareConnection();
