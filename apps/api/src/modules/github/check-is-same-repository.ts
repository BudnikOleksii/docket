interface RepositoryKey {
  owner: string;
  name: string;
}

/** GitHub does not tell names apart by their case. */
export const checkIsSameRepository = (left: RepositoryKey, right: RepositoryKey): boolean =>
  left.owner.toLowerCase() === right.owner.toLowerCase() &&
  left.name.toLowerCase() === right.name.toLowerCase();
