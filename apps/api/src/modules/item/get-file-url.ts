interface GetFileUrlOptions {
  repository: { owner: string; name: string };
  pullRequest: { url: string; headSha: string };
  file: { path: string; status: string };
}

const GITHUB_URL = 'https://github.com';
const DELETED_STATUS = 'removed';

/** The head commit does not have a deleted file, so that one is shown in the diff on GitHub. */
export const getFileUrl = ({
  repository: { owner, name },
  pullRequest: { url, headSha },
  file: { path, status },
}: GetFileUrlOptions): string =>
  status === DELETED_STATUS
    ? `${url}/files`
    : [GITHUB_URL, owner, name, 'blob', headSha, ...path.split('/').map(encodeURIComponent)].join(
        '/',
      );
