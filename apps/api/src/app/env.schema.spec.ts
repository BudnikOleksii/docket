import { describe, expect, it } from 'vitest';

import { getListenAddress, parseEnv } from './env.schema';

const DATABASE_URL = 'postgres://docket:docket@localhost:5442/docket';
const TOKEN = 'github_pat_known';
const LIVE = {
  DATABASE_URL,
  DOCKET_GITHUB: 'live',
  DOCKET_GITHUB_TOKEN: TOKEN,
  DOCKET_REPOSITORIES: 'owner/supertool,owner/docket.js',
};

const getMessage = (source: Record<string, string | undefined>): string => {
  try {
    parseEnv(source);
  } catch (error) {
    return error instanceof Error ? error.message : '';
  }

  return '';
};

describe('parseEnv', () => {
  it('needs only the database address and takes the recorded files then', () => {
    expect(parseEnv({ DATABASE_URL })).toEqual({
      DOCKET_GITHUB: 'fixture',
      PORT: 4001,
      DATABASE_URL,
    });
  });

  it('names a wrong variable without its value', () => {
    expect(() => parseEnv({ DATABASE_URL: 'secret-value' })).toThrow(
      /^Invalid environment: DATABASE_URL$/u,
    );
  });

  it('does not take over a token in fixture mode', () => {
    expect(parseEnv({ DATABASE_URL, DOCKET_GITHUB_TOKEN: TOKEN })).not.toHaveProperty(
      'DOCKET_GITHUB_TOKEN',
    );
  });

  it('reads the live mode', () => {
    expect(parseEnv({ ...LIVE, DOCKET_GITHUB_TOKEN: ` ${TOKEN}\n` })).toEqual({
      DOCKET_GITHUB: 'live',
      DATABASE_URL,
      DOCKET_GITHUB_TOKEN: TOKEN,
      DOCKET_REPOSITORIES: [
        { owner: 'owner', name: 'supertool' },
        { owner: 'owner', name: 'docket.js' },
      ],
      DOCKET_LISTEN_HOST: '127.0.0.1',
    });
  });

  it.each(['other-value', ''])('refuses the source "%s" without repeating it', (value) => {
    expect(getMessage({ ...LIVE, DOCKET_GITHUB: value })).toBe(
      'Invalid environment: DOCKET_GITHUB',
    );
  });

  it.each([undefined, '', '  ', 'first-part\nsecond-part', 'first-part second-part', 'tökén'])(
    'refuses the token %j without repeating it',
    (value) => {
      expect(getMessage({ ...LIVE, DOCKET_GITHUB_TOKEN: value })).toBe(
        'Invalid environment: DOCKET_GITHUB_TOKEN',
      );
    },
  );

  it.each([undefined, '', '  '])('reads the live mode with the repositories %j', (value) => {
    expect(parseEnv({ ...LIVE, DOCKET_REPOSITORIES: value })).toMatchObject({
      DOCKET_REPOSITORIES: [],
    });
  });

  it.each([
    ',',
    'supertool',
    'owner/supertool,',
    'owner/supertool/pulls',
    'owner/..',
    '../supertool',
    'owner/super tool',
    'https://github.com/owner/supertool',
    'owner/supertool,Owner/Supertool',
  ])('refuses the repositories %j without repeating them', (value) => {
    expect(getMessage({ ...LIVE, DOCKET_REPOSITORIES: value })).toBe(
      'Invalid environment: DOCKET_REPOSITORIES',
    );
  });

  it('refuses an address to listen on that is not one of the two', () => {
    expect(getMessage({ ...LIVE, DOCKET_LISTEN_HOST: '192.168.0.7' })).toBe(
      'Invalid environment: DOCKET_LISTEN_HOST',
    );
  });
});

describe('getListenAddress', () => {
  it('is the port of the environment in fixture mode, on the loopback only', () => {
    const env = parseEnv({ DATABASE_URL, PORT: '4002', DOCKET_LISTEN_HOST: '0.0.0.0' });

    expect(getListenAddress(env)).toEqual({ host: '127.0.0.1', port: 4002 });
  });

  it.each(['4001', 'not-a-port'])('is 127.0.0.1:4100 in live mode with PORT=%s', (PORT) => {
    expect(getListenAddress(parseEnv({ ...LIVE, PORT }))).toEqual({
      host: '127.0.0.1',
      port: 4100,
    });
  });

  it('is every address only when the container asks for it', () => {
    const env = parseEnv({ ...LIVE, DOCKET_LISTEN_HOST: '0.0.0.0' });

    expect(getListenAddress(env)).toEqual({ host: '0.0.0.0', port: 4100 });
  });
});
