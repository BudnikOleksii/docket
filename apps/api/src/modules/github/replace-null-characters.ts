const NULL_CHARACTER = '\0';
const REPLACEMENT_CHARACTER = '\uFFFD';

/** `jsonb` cannot store U+0000, and one such character would stop every reading. */
export const replaceNullCharacters = (value: unknown): unknown => {
  if (typeof value === 'string') {
    return value.replaceAll(NULL_CHARACTER, REPLACEMENT_CHARACTER);
  }

  if (Array.isArray(value)) {
    return value.map((entry) => replaceNullCharacters(entry));
  }

  return typeof value === 'object' && value !== null
    ? Object.fromEntries(
        Object.entries(value).map(([key, entry]) => [key, replaceNullCharacters(entry)]),
      )
    : value;
};
