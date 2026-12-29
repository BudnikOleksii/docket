import { createBackendApi } from '@docket/adapter-backend-api/src/create-backend-api';
import { createPreferences } from '@docket/adapter-preferences/src/create-preferences';
import type { BackendApi } from '@docket/core/src/ports/backend-api';
import type { Preferences } from '@docket/core/src/ports/preferences';

export interface Ports {
  backendApi: BackendApi;
  preferences: Preferences;
}

export const createPorts = (): Ports => ({
  backendApi: createBackendApi(),
  preferences: createPreferences(),
});
