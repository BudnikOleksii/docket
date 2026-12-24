import { describe, expect, it } from 'vitest';

import { getSegmentImportProblem, WHOLE_MODULE } from './segment-imports.mjs';

const check = ({ segment, specifier, typeOnly = false, valueNameList = [WHOLE_MODULE] }) =>
  getSegmentImportProblem({
    repoPath: `packages/features/src/transactions-export/${segment}/a.ts`,
    specifier,
    typeOnly,
    valueNameList,
  });

const checkTestFile = ({ segment, specifier }) =>
  getSegmentImportProblem({
    repoPath: `packages/features/src/transactions-export/${segment}/a.test.tsx`,
    specifier,
    typeOnly: false,
    valueNameList: [WHOLE_MODULE],
  });

describe('the allow-list of getSegmentImportProblem', () => {
  it.each([
    ['ui', '@dnd-kit/core'],
    ['ui', 'jotai'],
    ['ui', 'zod'],
    ['api', 'axios'],
    ['api', 'react-hook-form'],
    ['api', '@docket/lib/src/debounce/use-debounced-callback'],
    ['model', 'jotai'],
    ['model', '@docket/lib/src/action-state/action-state'],
    ['model', 'node:fs'],
  ])('rejects in %s the unlisted %s', (segment, specifier) => {
    expect(check({ segment, specifier })).toContain('not in the list');
  });

  it.each([
    ['ui', 'recharts'],
    ['ui', '@hookform/resolvers/zod'],
    ['ui', '@docket/core/src/api-contract/types.gen'],
    ['ui', '@docket/entities/src/session/ui/ActionErrorMessage'],
    ['ui', '@tanstack/react-query'],
    ['api', '@tanstack/react-query'],
    ['model', 'zod'],
    ['model', 'zustand'],
    ['model', '@docket/core/src/app-error/error-codes'],
  ])('accepts in %s the listed %s', (segment, specifier) => {
    expect(check({ segment, specifier })).toBeUndefined();
  });

  it('does not take a package for another one whose name it starts with', () => {
    expect(check({ segment: 'model', specifier: 'zod-to-json-schema' })).toBeDefined();
  });

  it('lets a test import the test tools of its segment', () => {
    expect(checkTestFile({ segment: 'ui', specifier: '@testing-library/react' })).toBeUndefined();
    expect(
      checkTestFile({ segment: 'api', specifier: '@docket/port-fakes/src/x' }),
    ).toBeUndefined();
    expect(checkTestFile({ segment: 'model', specifier: 'vitest' })).toBeUndefined();
    expect(checkTestFile({ segment: 'model', specifier: '@testing-library/react' })).toBeDefined();
    expect(check({ segment: 'ui', specifier: '@testing-library/react' })).toBeDefined();
  });
});

describe('getSegmentImportProblem', () => {
  it('keeps React, the router, the query client and use-intl out of model and lib', () => {
    [
      'react',
      'react-dom/client',
      '@tanstack/react-router',
      '@tanstack/react-query',
      'use-intl',
    ].forEach((specifier) => {
      expect(check({ segment: 'model', specifier })).toBeDefined();
      expect(check({ segment: 'lib', specifier })).toBeDefined();
    });
  });

  it('lets model name a port type but not import a port value', () => {
    const specifier = '@docket/core/src/ports/backend-api';

    expect(check({ segment: 'model', specifier, typeOnly: true })).toBeUndefined();
    expect(check({ segment: 'model', specifier })).toBeDefined();
  });

  it('lets lib import only primitives and config', () => {
    expect(check({ segment: 'lib', specifier: '@docket/core/src/primitives/x/y' })).toBeUndefined();
    expect(check({ segment: 'lib', specifier: '@docket/config/src/x/y' })).toBeUndefined();
    expect(check({ segment: 'lib', specifier: 'zod' })).toBeDefined();
  });

  it('lets only a test of lib import vitest, and nothing else on top', () => {
    const checkTest = (specifier) =>
      getSegmentImportProblem({
        repoPath: 'packages/features/src/transactions-export/lib/a.test.ts',
        specifier,
        typeOnly: false,
        valueNameList: [WHOLE_MODULE],
      });

    expect(checkTest('vitest')).toBeUndefined();
    expect(checkTest('react')).toBeDefined();
    expect(check({ segment: 'lib', specifier: 'vitest' })).toBeDefined();
  });

  it('lets api take cache from React and nothing else', () => {
    expect(check({ segment: 'api', specifier: 'react', valueNameList: ['cache'] })).toBeUndefined();
    expect(check({ segment: 'api', specifier: 'react', valueNameList: [] })).toBeUndefined();
    expect(
      check({ segment: 'api', specifier: 'react', valueNameList: ['cache', 'useState'] }),
    ).toBeDefined();
    expect(check({ segment: 'api', specifier: 'use-intl' })).toBeDefined();
    expect(check({ segment: 'api', specifier: '@docket/lib/src/ports-context/x' })).toBeDefined();
  });

  it('keeps adapters, the router and vendor SDKs out of ui', () => {
    ['@docket/adapter-auth/src/x', '@tanstack/react-router', '@hey-api/client-fetch'].forEach(
      (specifier) => {
        expect(check({ segment: 'ui', specifier })).toBeDefined();
      },
    );
    expect(check({ segment: 'ui', specifier: 'use-intl' })).toBeUndefined();
  });

  it('limits the lower-layer segments model and api may import', () => {
    expect(
      check({ segment: 'model', specifier: '@docket/entities/src/a/model/b' }),
    ).toBeUndefined();
    expect(check({ segment: 'model', specifier: '@docket/entities/src/a/ui/B' })).toBeDefined();
    expect(check({ segment: 'api', specifier: '@docket/entities/src/a/api/b' })).toBeUndefined();
    expect(check({ segment: 'api', specifier: '@docket/entities/src/a/ui/B' })).toBeDefined();
  });

  it('ignores relative imports, the own slice and files outside a segment', () => {
    expect(check({ segment: 'lib', specifier: './x' })).toBeUndefined();
    expect(
      check({ segment: 'lib', specifier: '@docket/features/src/transactions-export/lib/x' }),
    ).toBeUndefined();
    expect(
      getSegmentImportProblem({
        repoPath: 'apps/money-tracker/src/a.ts',
        specifier: 'react',
        typeOnly: false,
        valueNameList: [WHOLE_MODULE],
      }),
    ).toBeUndefined();
  });
});
