import { join } from 'node:path';

/** The build of `apps/web`, seen from `apps/api/dist/app` and from `apps/api/src/app`. */
export const WEB_APP_DIRECTORY = join(__dirname, '..', '..', '..', 'web', 'dist');
