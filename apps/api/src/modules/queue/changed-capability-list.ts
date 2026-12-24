import type { ChangedFile } from './queue-input.types';

const SPEC_PATH_PATTERN = /^docs\/specs\/(?<capability>[^/]+)\/spec\.md$/u;
const DOCS_DIRECTORY = 'docs/';
const IGNORED_CAPABILITY = 'operations';
const NEW_FILE_STATUS_SET = new Set(['added', 'copied']);

const getExistingPathList = ({ path, previousPath, status }: ChangedFile): string[] =>
  NEW_FILE_STATUS_SET.has(status) ? [] : [previousPath ?? path];

const checkIsOutsideDocs = ({ path, previousPath = path }: ChangedFile): boolean =>
  [path, previousPath].some((filePath) => !filePath.startsWith(DOCS_DIRECTORY));

export const getChangedCapabilityList = (fileList: readonly ChangedFile[]): string[] =>
  fileList.some((file) => checkIsOutsideDocs(file))
    ? fileList
        .flatMap((file) => getExistingPathList(file))
        .flatMap((path) => SPEC_PATH_PATTERN.exec(path)?.groups?.['capability'] ?? [])
        .filter((capability) => capability !== IGNORED_CAPABILITY)
        .toSorted()
    : [];
