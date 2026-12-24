import { describe, expect, it } from 'vitest';

import { getSharedImportsProblem } from './shared-imports.mjs';

const FILE = 'apps/api/src/modules/users/users.service.ts';

const check = (specifier, file = FILE) => getSharedImportsProblem({ file, specifier });

describe('getSharedImportsProblem', () => {
  it('allows @docket/core and @docket/config with any sub-path', () => {
    expect(check('@docket/core/src/currency')).toBeUndefined();
    expect(check('@docket/config')).toBeUndefined();
  });

  it('forbids every other workspace package', () => {
    expect(check('@docket/ui/src/button/Button')).toContain('T-44');
    expect(check('@docket/adapter-env')).toBeDefined();
    expect(check('@docket/core-extra/src/x')).toBeDefined();
  });

  it('forbids every other workspace package in an API test file', () => {
    expect(check('@docket/ui/src/button/Button', 'apps/api/test/e2e/users.e2e.ts')).toContain(
      'T-44',
    );
    expect(
      check('@docket/shell', 'apps/api/src/modules/users/users.service.spec.ts'),
    ).toBeDefined();
    expect(check('@docket/adapter-backend-api', 'apps/api/test/setup.ts')).toBeDefined();
  });

  it('applies to apps/api only and ignores other packages', () => {
    expect(check('@docket/ui/src/button/Button', 'apps/money-tracker/src/a.ts')).toBe(undefined);
    expect(check('@nestjs/common')).toBeUndefined();
  });
});
