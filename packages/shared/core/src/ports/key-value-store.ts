export interface KeyValueEntry {
  key: string;
  value: string;
}

/**
 * Texts that the browser keeps. It never throws: what the browser refuses to store or to remove is
 * kept for as long as the page is open, and wins there over what is stored.
 */
export interface KeyValueStore {
  /** `null` when there is no value, or when it cannot be read. */
  get: (key: string) => string | null;
  set: (entry: KeyValueEntry) => void;
  remove: (key: string) => void;
}
