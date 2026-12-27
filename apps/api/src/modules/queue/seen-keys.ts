interface RepositoryKey {
  owner: string;
  name: string;
}

interface SeenMark extends RepositoryKey {
  number: number;
  itemKey: string;
}

export type SeenKeyFinder = (repository: RepositoryKey, number: number) => ReadonlySet<string>;

const getItemId = ({ owner, name }: RepositoryKey, number: number): string =>
  `${owner}/${name}#${number}`.toLowerCase();

export const prepareSeenKeyFinder =
  (markList: readonly SeenMark[]): SeenKeyFinder =>
  (repository, number) => {
    const itemId = getItemId(repository, number);

    return new Set(
      markList
        .filter((mark) => getItemId(mark, mark.number) === itemId)
        .map(({ itemKey }) => itemKey),
    );
  };
