import { createBackendApi } from '@docket/adapter-backend-api/src/create-backend-api';
import { createEnvConfig } from '@docket/adapter-env/src/create-env-config';

export const createServerPorts = () => ({ backendApi: createBackendApi(createEnvConfig()) });
