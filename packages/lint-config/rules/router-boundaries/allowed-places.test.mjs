import { describe, expect, it } from 'vitest';

import { getFrontendLocation } from '../support/frontend-location.mjs';
import { getModuleProblem } from '../support/module-allow-list.mjs';
import { ROUTER_MODULE_RULE_LIST } from './allowed-places.mjs';

const check = (file, source = '@tanstack/react-router') =>
  getModuleProblem({
    source,
    location: getFrontendLocation(file),
    moduleRuleList: ROUTER_MODULE_RULE_LIST,
  });

describe('router-boundaries/allowed-places', () => {
  it.each(['apps/web/src/routes/index.tsx', 'packages/shared/lib/src/navigation/link.tsx'])(
    'allows the router in %s',
    (file) => {
      expect(check(file)).toBeUndefined();
    },
  );

  it.each([
    'packages/surfaces/src/queue/ui/Queue.tsx',
    'packages/shared/lib/src/strict-context/index.ts',
    'packages/shared/ui/src/components/button/Button.tsx',
    'packages/app-shell/src/composition/router.ts',
  ])('forbids the router in %s', (file) => {
    expect(check(file)).toContain('@docket/lib/src/navigation');
  });

  it('leaves the query client alone', () => {
    expect(
      check('packages/surfaces/src/queue/ui/Queue.tsx', '@tanstack/react-query'),
    ).toBeUndefined();
  });
});
