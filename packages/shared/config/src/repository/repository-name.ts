export interface RepositoryName {
  owner: string;
  name: string;
}

const NAME_PATTERN = /^(?<owner>[\w-]+)\/(?!\.{1,2}$)(?<name>[\w.-]+)$/u;
const ADDRESS_PATTERN = /^(?:https?:\/\/)?(?:www\.)?github\.com\/(?<path>[^?#]*)/iu;
const ADDRESS_END_PATTERN = /(?:\.git)?\/?$/u;

/** `owner/name`, or nothing. */
export const parseRepositoryName = (text: string): RepositoryName | undefined => {
  const { owner, name } = NAME_PATTERN.exec(text.trim())?.groups ?? {};

  return owner === undefined || name === undefined ? undefined : { owner, name };
};

/** `owner/name` or the address of the repository itself on GitHub, as a person copies it. */
export const parseRepositoryAddress = (text: string): RepositoryName | undefined => {
  const path = ADDRESS_PATTERN.exec(text.trim())?.groups?.['path'];

  return parseRepositoryName(path === undefined ? text : path.replace(ADDRESS_END_PATTERN, ''));
};
