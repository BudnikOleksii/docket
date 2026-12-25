import type { ChangedFile } from './queue-input.types';

const SPEC_PATH_PATTERN = /^docs\/specs\/(?<capability>[^/]+)\/spec\.md$/u;
const DOCS_DIRECTORY = 'docs/';
const IGNORED_CAPABILITY = 'operations';
const NEW_FILE_STATUS_SET = new Set(['added', 'copied']);

export interface ChangedSpec {
  /** For a moved spec the old name. */
  capability: string;
  /** Where the file is now. */
  path: string;
}

const getChangedSpec = ({
  path,
  previousPath = path,
  status,
}: ChangedFile): ChangedSpec | undefined => {
  const capability = NEW_FILE_STATUS_SET.has(status)
    ? undefined
    : SPEC_PATH_PATTERN.exec(previousPath)?.groups?.['capability'];

  return capability === undefined || capability === IGNORED_CAPABILITY
    ? undefined
    : { capability, path };
};

const compareCapability = (left: ChangedSpec, right: ChangedSpec): number =>
  Number(left.capability > right.capability) - Number(left.capability < right.capability);

const checkIsOutsideDocs = ({ path, previousPath = path }: ChangedFile): boolean =>
  [path, previousPath].some((filePath) => !filePath.startsWith(DOCS_DIRECTORY));

export const getChangedSpecList = (fileList: readonly ChangedFile[]): ChangedSpec[] =>
  fileList.some((file) => checkIsOutsideDocs(file))
    ? fileList
        .map((file) => getChangedSpec(file))
        .filter((spec) => spec !== undefined)
        .toSorted(compareCapability)
    : [];
