import { createHash } from 'node:crypto';

export const MANIFEST_PATH = 'setup-manifest.json';
export const MODE = { SAME: 'same', RENAMED: 'renamed', EDITED: 'edited', OWN: 'own' };

const LOCKED_MODE_LIST = [MODE.SAME, MODE.RENAMED];
const MODE_LIST = Object.values(MODE);
const JSON_INDENT = 2;

export const hashContent = (content) => createHash('sha256').update(content).digest('hex');

export const applyRename = (text, renameList) =>
  renameList.reduce((result, { from, to }) => result.replaceAll(from, to), text);

export const formatManifest = (manifest) => `${JSON.stringify(manifest, undefined, JSON_INDENT)}\n`;

const checkIsInDirectory = (directoryList) => (path) =>
  directoryList.some((directory) => path.startsWith(`${directory}/`));

const getEntryProblem = ({ path, entry, readFile }) => {
  if (!MODE_LIST.includes(entry.mode)) {
    return `${path}: unknown mode ${entry.mode}`;
  }

  if (entry.mode === MODE.OWN || entry.mode === MODE.EDITED) {
    return entry.reason ? undefined : `${path}: mode ${entry.mode} needs a reason`;
  }

  const content = readFile(path);

  if (content === undefined) {
    return `${path}: the file is missing`;
  }

  return hashContent(content) === entry.hash
    ? undefined
    : `${path}: edited here. Change it in supertool and pull it, or give the entry the mode "edited" and a reason`;
};

/** `readFile` returns undefined for a missing file; `pathList` holds the files of the repository. */
export const checkManifest = ({ manifest, readFile, pathList }) => {
  const entryList = Object.entries(manifest.fileMap);
  const unlistedList = pathList
    .filter(checkIsInDirectory(manifest.completeDirectoryList))
    .filter((path) => manifest.fileMap[path] === undefined);

  return {
    problemList: [
      ...entryList
        .map(([path, entry]) => getEntryProblem({ path, entry, readFile }))
        .filter((problem) => problem !== undefined),
      ...unlistedList.map((path) => `${path}: not in ${MANIFEST_PATH}`),
    ],
    lockedCount: entryList.filter(([, { mode }]) => LOCKED_MODE_LIST.includes(mode)).length,
    differenceList: entryList
      .filter(([, { mode }]) => !LOCKED_MODE_LIST.includes(mode))
      .map(([path, { mode, reason }]) => `${path} (${mode}): ${reason}`),
  };
};

const prepareEntry = ({ path, entry, source, renameList }) => {
  if (source === undefined) {
    return { path, action: 'removed', entry };
  }

  const sourceHash = hashContent(source);

  if (entry.mode === MODE.EDITED) {
    return {
      path,
      action: sourceHash === entry.sourceHash ? 'unchanged' : 'merge',
      entry: { ...entry, sourceHash },
    };
  }

  const content = entry.mode === MODE.RENAMED ? applyRename(source, renameList) : source;
  const hash = hashContent(content);

  return {
    path,
    action: hash === entry.hash ? 'unchanged' : 'update',
    entry: { ...entry, hash },
    content,
  };
};

/** What a newer commit of the source changes: files to write, to remove and to merge by hand. */
export const preparePull = ({ manifest, commit, readSource, sourcePathList }) => {
  const { renameList, completeDirectoryList, fileMap } = manifest;
  const knownStepList = Object.entries(fileMap)
    .filter(([, { mode }]) => mode !== MODE.OWN)
    .map(([path, entry]) => prepareEntry({ path, entry, source: readSource(path), renameList }));
  const newStepList = sourcePathList
    .filter(checkIsInDirectory(completeDirectoryList))
    .filter((path) => fileMap[path] === undefined)
    .map((path) => {
      const content = readSource(path);

      return {
        path,
        action: 'add',
        entry: { mode: MODE.SAME, hash: hashContent(content) },
        content,
      };
    });
  const stepList = [...knownStepList, ...newStepList];
  const removedPathList = stepList
    .filter(({ action }) => action === 'removed')
    .map(({ path }) => path);
  const nextFileMap = Object.fromEntries(
    [...Object.entries(fileMap), ...stepList.map(({ path, entry }) => [path, entry])].filter(
      ([path]) => !removedPathList.includes(path),
    ),
  );

  return {
    stepList: stepList.filter(({ action }) => action !== 'unchanged'),
    manifest: { ...manifest, commit, fileMap: nextFileMap },
  };
};
