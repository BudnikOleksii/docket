import { checkIsApiFile, getRelativeFile, prepareImportVisitor } from './api-import.mjs';

export const RULE_ID = 'api-boundaries/shared-imports';

const WORKSPACE_SCOPE = '@docket/';
const ALLOWED_PACKAGE_LIST = ['@docket/core', '@docket/config'];

const getPackageName = (specifier) => specifier.split('/').slice(0, 2).join('/');

export const getSharedImportsProblem = ({ file, specifier }) => {
  if (!checkIsApiFile(file) || !specifier.startsWith(WORKSPACE_SCOPE)) {
    return undefined;
  }

  if (ALLOWED_PACKAGE_LIST.includes(getPackageName(specifier))) {
    return undefined;
  }

  return `apps/api imports "${specifier}". The API may import only ${ALLOWED_PACKAGE_LIST.join(' and ')} (T-44).`;
};

export const sharedImports = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Forbids apps/api to import any @docket/* package except @docket/core and @docket/config (T-44).',
    },
    schema: [],
  },
  create(context) {
    const file = getRelativeFile(context);

    return prepareImportVisitor(({ node, specifier }) => {
      const message = getSharedImportsProblem({ file, specifier });

      if (message !== undefined) {
        context.report({ message, node });
      }
    });
  },
};
