import { describe, expect, it } from 'vitest';

import { parseEnv } from './env.schema';

const DATABASE_URL = 'postgres://docket:docket@localhost:5442/docket';

describe('parseEnv', () => {
  it('needs only the database address', () => {
    expect(parseEnv({ DATABASE_URL })).toEqual({ PORT: 4001, DATABASE_URL });
  });

  it('names a wrong variable without its value', () => {
    expect(() => parseEnv({ DATABASE_URL: 'secret-value' })).toThrow(
      /^Invalid environment: DATABASE_URL$/u,
    );
  });
});
