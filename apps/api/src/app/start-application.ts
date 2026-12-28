import type { NestExpressApplication } from '@nestjs/platform-express';

import type { ListenAddress } from './env.schema';

import { RepositoryImportService } from '../modules/github/repository-import.service';
import { configureApplication } from './configure-application';

/** The one way from a created application to one that accepts requests, for `main.ts` and the tests. */
export const startApplication = async (
  app: NestExpressApplication,
  { host, port }: ListenAddress,
): Promise<void> => {
  configureApplication(app);
  // Before the first request, so nobody sees the list before it is filled.
  await app.get(RepositoryImportService).importOnce();
  await app.listen(port, host);
};
