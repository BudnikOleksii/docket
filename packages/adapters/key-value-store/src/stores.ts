import { createKeyValueStore } from './create-key-value-store';

export const localStore = createKeyValueStore(() => globalThis.localStorage);
