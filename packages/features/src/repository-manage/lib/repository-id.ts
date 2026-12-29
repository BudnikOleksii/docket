import type { RepositoryName } from '@docket/config/src/repository/repository-name';

/** The API finds a repository in any case, so the id is the same for each. */
export const getRepositoryId = ({ owner, name }: RepositoryName): string =>
  `${owner}/${name}`.toLowerCase();

export const checkIsListed = (
  repository: RepositoryName,
  repositoryList: readonly RepositoryName[],
): boolean =>
  repositoryList.some((entry) => getRepositoryId(entry) === getRepositoryId(repository));
