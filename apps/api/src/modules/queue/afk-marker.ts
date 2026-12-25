const MARKER_PREFIX = '<!-- afk:';
const MARKER_LINE_PATTERN = /^<!-- afk:(?<entries>[^\n]*?) -->(?:\r?\n|$)/u;

const parseMarkerEntry = (token: string): [string, string] => {
  const [key = '', ...valuePartList] = token.split('=');

  return [key, valuePartList.join('=')];
};

export const parseMarker = (body: string): Partial<Record<string, string>> | undefined => {
  const entryText = MARKER_LINE_PATTERN.exec(body)?.groups?.['entries'];

  return entryText === undefined
    ? undefined
    : Object.fromEntries(
        entryText
          .split(/\s+/u)
          .map((token) => parseMarkerEntry(token))
          .filter(([, value]) => value !== ''),
      );
};

/** A marker that cannot be read still says that the owner did not type the comment. */
export const checkIsMarked = (body: string): boolean => body.startsWith(MARKER_PREFIX);

export const removeMarker = (body: string): string => body.replace(MARKER_LINE_PATTERN, '');
