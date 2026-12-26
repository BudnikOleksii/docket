import { formatHiddenCharacters } from '@docket/ui/src/hidden-characters/hidden-characters';

interface ItemAddress {
  repo: string;
  number: string;
}

/** The values of the message; an interface would not fit there. */
type ShownAddress = Record<'repository' | 'number', string>;

/** For the title of the tab, which is plain text. The request takes the address as it is. */
export const getShownAddress = ({ repo, number }: ItemAddress): ShownAddress => ({
  repository: formatHiddenCharacters(repo),
  number: formatHiddenCharacters(number),
});
