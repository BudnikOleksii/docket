import { UNIT } from '../support/frontend-location.mjs';
import { prepareModuleAllowListRule } from '../support/module-allow-list.mjs';
import { checkIsModuleOf } from '../support/visitor.mjs';

export const RULE_ID = 'router-boundaries/allowed-places';

const ROUTER_PACKAGE = '@tanstack/react-router';
const NAVIGATION_LIB = 'navigation';

export const ROUTER_MODULE_RULE_LIST = [
  {
    match: (source) => checkIsModuleOf(source, ROUTER_PACKAGE),
    allowed: (location) =>
      location.unit === UNIT.APP ||
      (location.unit === UNIT.LIB && location.libName === NAVIGATION_LIB),
    where: 'apps/web and @docket/lib/src/navigation; elsewhere navigate through that lib',
  },
];

export const allowedPlaces = prepareModuleAllowListRule({
  description: 'Keeps the router in the app and in one directory of lib.',
  moduleRuleList: ROUTER_MODULE_RULE_LIST,
});
