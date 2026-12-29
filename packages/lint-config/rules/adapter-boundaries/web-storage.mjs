import { getContextLocation, UNIT } from '../support/frontend-location.mjs';
import {
  checkIsGlobalObject,
  getPatternKeyNameList,
  getPropertyName,
} from '../support/visitor.mjs';

export const RULE_ID = 'adapter-boundaries/web-storage';

const PREFERENCES_ADAPTER = 'preferences';
const LOCAL_STORAGE = 'localStorage';
const SESSION_STORAGE = 'sessionStorage';

const MESSAGE_BY_STORAGE = {
  [LOCAL_STORAGE]:
    'localStorage is used only in @docket/adapter-preferences. Keep the state on the server, or a choice of the user behind the port Preferences.',
  [SESSION_STORAGE]:
    'sessionStorage is not used anywhere: no port has it. Keep the state on the server or in memory.',
};

export const getForbiddenStorageNameList = (location) =>
  location.unit === UNIT.ADAPTER && location.name === PREFERENCES_ADAPTER
    ? [SESSION_STORAGE]
    : [LOCAL_STORAGE, SESSION_STORAGE];

export const checkIsStorageReference = (node) => {
  const { parent } = node;

  if (parent?.type === 'MemberExpression' && parent.property === node && !parent.computed) {
    return false;
  }

  if (
    parent?.type === 'Property' &&
    (parent.parent?.type === 'ObjectPattern' || (parent.key === node && !parent.shorthand))
  ) {
    return false;
  }

  return !['TSPropertySignature', 'PropertyDefinition', 'MethodDefinition'].includes(parent?.type);
};

export const webStorage = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Forbids sessionStorage in every form, and localStorage outside adapter-preferences.',
    },
    schema: [],
  },
  create(context) {
    const location = getContextLocation(context);

    if (location === undefined) {
      return {};
    }

    const forbiddenNameList = getForbiddenStorageNameList(location);
    const report = (name, node) => context.report({ message: MESSAGE_BY_STORAGE[name], node });

    return {
      Identifier(node) {
        if (forbiddenNameList.includes(node.name) && checkIsStorageReference(node)) {
          report(node.name, node);
        }
      },
      MemberExpression(node) {
        const name = getPropertyName(node);

        if (forbiddenNameList.includes(name) && checkIsGlobalObject(node.object)) {
          report(name, node);
        }
      },
      VariableDeclarator(node) {
        if (node.init === null || !checkIsGlobalObject(node.init)) {
          return;
        }

        getPatternKeyNameList(node.id)
          .filter((name) => forbiddenNameList.includes(name))
          .forEach((name) => report(name, node));
      },
    };
  },
};
