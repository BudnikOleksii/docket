import { z } from 'zod';

const DEFAULT_PORT = 4001;
const MAX_PORT = 65_535;

export const ENV = Symbol('ENV');

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(MAX_PORT).default(DEFAULT_PORT),
  DATABASE_URL: z.url({ protocol: /^postgres(?:ql)?$/u }),
});

export type Env = z.infer<typeof envSchema>;

/** The message names the variables, never their values. */
export const parseEnv = (source: Record<string, string | undefined> = process.env): Env => {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const nameList = result.error.issues.map(({ path }) => path.join('.'));

    throw new Error(`Invalid environment: ${nameList.join(', ')}`);
  }

  return result.data;
};
