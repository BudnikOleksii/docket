import type { RiskyKind } from '@docket/config/src/queue/risky-kind';
import { RISKY_KIND } from '@docket/config/src/queue/risky-kind';

import type { ReviewedFile } from './queue-input.types';

interface GetRiskyPathListOptions {
  pathList: readonly string[];
  riskyPathList: readonly string[];
}

interface GetRiskySummaryOptions {
  fileList: readonly ReviewedFile[];
  riskyPathList: readonly string[];
}

interface RiskySummary {
  riskyLineCount: number;
  riskyKindList: RiskyKind[];
  riskyDirectoryList: string[];
}

const GLOB_TOKEN_PATTERN = /\*\*\/|\*\*|\*|[.+?^${}()|[\]\\]/gu;
const PATTERN_BY_GLOB_TOKEN: Partial<Record<string, string>> = {
  '**/': '(?:.*/)?',
  '**': '.*',
  '*': '[^/]*',
};
const AGENT_RULES_PATH_LIST = ['.claude/**', 'scripts/afk/**', 'afk.config.json', '.mcp.json'];
const MIGRATION_PATH_LIST = ['**/migrations/**'];

const convertGlobToPattern = (glob: string): RegExp =>
  new RegExp(
    `^${glob.replaceAll(GLOB_TOKEN_PATTERN, (token) => PATTERN_BY_GLOB_TOKEN[token] ?? `\\${token}`)}$`,
    'u',
  );

/** The same rule as `listRiskyFileList` of `scripts/afk/gates.mjs`; a contract test compares them. */
export const getRiskyPathList = ({
  pathList,
  riskyPathList,
}: GetRiskyPathListOptions): string[] => {
  const patternList = riskyPathList.map((glob) => convertGlobToPattern(glob));

  return pathList.filter((path) => patternList.some((pattern) => pattern.test(path)));
};

const getKind = (path: string): RiskyKind | undefined => {
  if (getRiskyPathList({ pathList: [path], riskyPathList: AGENT_RULES_PATH_LIST }).length > 0) {
    return RISKY_KIND.AgentRules;
  }

  return getRiskyPathList({ pathList: [path], riskyPathList: MIGRATION_PATH_LIST }).length > 0
    ? RISKY_KIND.DatabaseMigration
    : undefined;
};

const getDirectory = (path: string): string => path.slice(0, path.lastIndexOf('/'));

const getDirectoryOrFileName = (path: string): string =>
  path.includes('/') ? getDirectory(path) : path;

const getUniqueList = (valueList: readonly string[]): string[] =>
  [...new Set(valueList)].toSorted();

export const getRiskySummary = ({
  fileList,
  riskyPathList,
}: GetRiskySummaryOptions): RiskySummary | undefined => {
  const riskyFileList = fileList.flatMap(({ path, previousPath, lineCount }) => {
    const pathList = previousPath === undefined ? [path] : [path, previousPath];
    const [riskyPath] = getRiskyPathList({ pathList, riskyPathList });

    return riskyPath === undefined
      ? []
      : [{ path: riskyPath, lineCount, kind: getKind(riskyPath) }];
  });

  return riskyFileList.length === 0
    ? undefined
    : {
        riskyLineCount: riskyFileList.reduce((sum, { lineCount }) => sum + lineCount, 0),
        riskyKindList: Object.values(RISKY_KIND).filter((kind) =>
          riskyFileList.some((file) => file.kind === kind),
        ),
        riskyDirectoryList: getUniqueList(
          riskyFileList
            .filter(({ kind }) => kind === undefined)
            .map(({ path }) => getDirectoryOrFileName(path)),
        ),
      };
};
