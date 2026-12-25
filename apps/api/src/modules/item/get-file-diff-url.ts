import { createHash } from 'node:crypto';

interface GetFileDiffUrlOptions {
  /** The address of the pull request. */
  url: string;
  path: string;
}

/** GitHub does not document this form; if it changes, the address still opens the list of files. */
export const getFileDiffUrl = ({ url, path }: GetFileDiffUrlOptions): string =>
  `${url}/files#diff-${createHash('sha256').update(path).digest('hex')}`;
