import type { RiskyFileGroup } from '@docket/config/src/item/risky-file-group';
import { RISKY_FILE_GROUP } from '@docket/config/src/item/risky-file-group';

import { checkIsMarkdown } from './check-is-markdown';

interface FilePaths {
  path: string;
  previousPath?: string | undefined;
}

const TEST_NAME_PATTERN = /\.(?:test|spec)\.[^/]*$/u;
const TEST_DIRECTORY_PATTERN = /(?:^|\/)(?:tests?|testing|__tests__)\//u;

const checkIsTest = (path: string): boolean =>
  TEST_NAME_PATTERN.test(path) || TEST_DIRECTORY_PATTERN.test(path);

/** Tests are folded on the page, so a file that was code is not one of them. */
export const getFileGroup = ({ path, previousPath = path }: FilePaths): RiskyFileGroup => {
  if (checkIsMarkdown(path)) {
    return RISKY_FILE_GROUP.Rules;
  }

  return checkIsTest(path) && checkIsTest(previousPath)
    ? RISKY_FILE_GROUP.Tests
    : RISKY_FILE_GROUP.Code;
};
