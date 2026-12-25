import { createBackendApi } from '@docket/adapter-backend-api/src/create-backend-api';
import type { BackendApi } from '@docket/core/src/ports/backend-api';

export interface Ports {
  backendApi: BackendApi;
}

export const createPorts = (): Ports => ({ backendApi: createBackendApi() });
