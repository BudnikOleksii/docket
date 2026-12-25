export interface RepositoryCommit {
  repository: { owner: string; name: string };
  sha: string;
}

interface GetBlobUrlOptions extends RepositoryCommit {
  path: string;
}

const GITHUB_URL = 'https://github.com';

/** The file at the commit on GitHub. */
export const getBlobUrl = ({ repository: { owner, name }, sha, path }: GetBlobUrlOptions): string =>
  [GITHUB_URL, owner, name, 'blob', sha, ...path.split('/').map(encodeURIComponent)].join('/');
