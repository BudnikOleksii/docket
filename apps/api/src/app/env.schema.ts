import { z } from 'zod';

const DEFAULT_PORT = 4001;
const MAX_PORT = 65_535;
const LIVE_PORT = 4100;
const WEB_PORT = 4000;
const LOOPBACK_HOST = '127.0.0.1';
const ALL_INTERFACES_HOST = '0.0.0.0';
const TOKEN_PATTERN = /^[\u0021-\u007E]+$/u;
const REPOSITORY_PATTERN = /^(?<owner>[\w-]+)\/(?!\.{1,2}$)(?<name>[\w.-]+)$/u;

export const ENV = Symbol('ENV');

export const GITHUB_SOURCE = { Fixture: 'fixture', Live: 'live' } as const;

export const LIVE_HOST = `${LOOPBACK_HOST}:${LIVE_PORT}`;

export interface RepositoryName {
  owner: string;
  name: string;
}

interface ListenAddress {
  host: string;
  port: number;
}

const parseRepositoryName = (entry: string): RepositoryName[] => {
  const { owner, name } = REPOSITORY_PATTERN.exec(entry.trim())?.groups ?? {};

  return owner === undefined || name === undefined ? [] : [{ owner, name }];
};

const repositoryListSchema = z.string().transform((value, context) => {
  const entryList = value.split(',');
  const repositoryList = entryList.flatMap(parseRepositoryName);
  const uniqueNameSet = new Set(
    repositoryList.map(({ owner, name }) => `${owner}/${name}`.toLowerCase()),
  );

  if (uniqueNameSet.size !== entryList.length) {
    context.addIssue({ code: 'custom', message: 'Not a list of different repositories' });
  }

  return repositoryList;
});

const databaseUrlSchema = z.url({ protocol: /^postgres(?:ql)?$/u });

const envSchema = z.discriminatedUnion('DOCKET_GITHUB', [
  z.object({
    DOCKET_GITHUB: z.literal(GITHUB_SOURCE.Fixture),
    PORT: z.coerce.number().int().min(1).max(MAX_PORT).default(DEFAULT_PORT),
    DATABASE_URL: databaseUrlSchema,
  }),
  z.object({
    DOCKET_GITHUB: z.literal(GITHUB_SOURCE.Live),
    DATABASE_URL: databaseUrlSchema,
    DOCKET_GITHUB_TOKEN: z.string().trim().regex(TOKEN_PATTERN),
    DOCKET_REPOSITORIES: repositoryListSchema,
    DOCKET_LISTEN_HOST: z.enum([LOOPBACK_HOST, ALL_INTERFACES_HOST]).default(LOOPBACK_HOST),
  }),
]);

export type Env = z.infer<typeof envSchema>;

/** The message names the variables, never their values. */
export const parseEnv = (source: Record<string, string | undefined> = process.env): Env => {
  const result = envSchema.safeParse({
    ...source,
    DOCKET_GITHUB: source['DOCKET_GITHUB'] ?? GITHUB_SOURCE.Fixture,
  });

  if (!result.success) {
    const nameList = result.error.issues.map(({ path }) => path.join('.'));

    throw new Error(`Invalid environment: ${[...new Set(nameList)].join(', ')}`);
  }

  return result.data;
};

export const getListenAddress = (env: Env): ListenAddress =>
  env.DOCKET_GITHUB === GITHUB_SOURCE.Live
    ? { host: env.DOCKET_LISTEN_HOST, port: LIVE_PORT }
    : { host: LOOPBACK_HOST, port: env.PORT };

/** Where the browser has the web app from: only its pages may write. */
export const getWebOriginList = (env: Env): string[] =>
  env.DOCKET_GITHUB === GITHUB_SOURCE.Live
    ? [`http://${LIVE_HOST}`]
    : [`http://localhost:${WEB_PORT}`, `http://${LOOPBACK_HOST}:${WEB_PORT}`];
