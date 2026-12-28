const EMPTY_TEXT = '';

/** What stands behind the words of a link or an image. `marked` gives no title as `null` or as nothing. */
export const formatTitle = (title: string | null | undefined): string =>
  title === null || title === undefined || title.trim() === EMPTY_TEXT ? EMPTY_TEXT : ` (${title})`;
