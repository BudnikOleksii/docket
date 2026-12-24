import { describe, expect, it } from 'vitest';

import { getPublicApiProblem } from './slice-public-api.mjs';

const APP_FILE = 'apps/money-tracker/src/app/page.tsx';

describe('getPublicApiProblem', () => {
  it('accepts exactly src/<slice>/<segment>/<file>', () => {
    expect(
      getPublicApiProblem({
        repoPath: APP_FILE,
        specifier: '@docket/features/src/transactions-export/ui/ExportMenu',
      }),
    ).toBeUndefined();
  });

  it('reports the package root, a slice root, a segment root and a private directory', () => {
    [
      '@docket/features',
      '@docket/features/src/transactions-export',
      '@docket/features/src/transactions-export/ui',
      '@docket/features/src/transactions-export/ui/export-menu/use-export-menu',
    ].forEach((specifier) => {
      expect(getPublicApiProblem({ repoPath: APP_FILE, specifier })).toBeDefined();
    });
  });

  it('ignores the unsliced packages and imports inside the same package', () => {
    expect(
      getPublicApiProblem({
        repoPath: APP_FILE,
        specifier: '@docket/core/src/primitives/money/format-amount',
      }),
    ).toBeUndefined();
    expect(
      getPublicApiProblem({
        repoPath: 'packages/features/src/a/ui/A.tsx',
        specifier: '@docket/features/src/a/ui/b/c',
      }),
    ).toBeUndefined();
  });
});
