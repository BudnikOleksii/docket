import { createBackendApi } from '@docket/adapter-backend-api/src/create-backend-api';
import { localStore } from '@docket/adapter-key-value-store/src/stores';
import type { BackendApi } from '@docket/core/src/ports/backend-api';
import type { KeyValueStore } from '@docket/core/src/ports/key-value-store';

export interface Ports {
  backendApi: BackendApi;
  keyValueStore: KeyValueStore;
}

export const createPorts = (): Ports => ({
  backendApi: createBackendApi(),
  keyValueStore: localStore,
});
