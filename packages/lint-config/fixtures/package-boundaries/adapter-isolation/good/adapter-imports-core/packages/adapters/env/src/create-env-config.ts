import { z } from 'zod';

import type { EnvConfig } from '@docket/core/src/ports/env-config';

export const createEnvConfig = (): EnvConfig =>
  z.object({ apiUrl: z.string() }).parse({ apiUrl: 'x' });
