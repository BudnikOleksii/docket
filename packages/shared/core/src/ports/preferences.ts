/**
 * What the user chose. The values are texts as they are stored, so the caller checks whether it
 * knows them. A kind that is missing was never chosen.
 */
export interface StoredPreferences {
  theme?: string;
  locale?: string;
}

export interface Preferences {
  /** Never throws: what cannot be read counts as not chosen. */
  read: () => StoredPreferences;
  /** Keeps the choices of the other kind. Never throws: without storage the tab keeps the choice. */
  save: (choice: StoredPreferences) => void;
}
