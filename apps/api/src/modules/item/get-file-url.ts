import { getBlobUrl } from './get-blob-url';

interface GetFileUrlOptions {
  repository: { owner: string; name: string };
  pullRequest: { url: string; headSha: string };
  file: { path: string; status: string };
}

const DELETED_STATUS = 'removed';

/** The head commit does not have a deleted file, so that one is shown in the diff on GitHub. */
export const getFileUrl = ({
  repository,
  pullRequest: { url, headSha },
  file: { path, status },
}: GetFileUrlOptions): string =>
  status === DELETED_STATUS ? `${url}/files` : getBlobUrl({ repository, sha: headSha, path });
