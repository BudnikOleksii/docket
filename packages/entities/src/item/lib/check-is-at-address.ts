interface AddressedItem {
  repository: { owner: string; name: string };
  number: number;
}

export interface Address {
  owner: string;
  repo: string;
  number: string;
}

/** The API finds a repository in any case, so an address can have another one than its answer. */
export const checkIsAtAddress = (
  { repository, number }: AddressedItem,
  { owner, repo, number: addressNumber }: Address,
): boolean =>
  repository.owner.toLowerCase() === owner.toLowerCase() &&
  repository.name.toLowerCase() === repo.toLowerCase() &&
  `${number}` === addressNumber;
