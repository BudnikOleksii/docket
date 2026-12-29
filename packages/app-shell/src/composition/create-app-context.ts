import type { Ports } from './create-ports';
import type { PreferenceState } from './create-preference-state';

import { createPorts } from './create-ports';
import { createPreferenceState } from './create-preference-state';

/** What the routes get. The browser storage is not in it: a choice goes through the state. */
export interface AppContext extends Omit<Ports, 'keyValueStore'> {
  preferenceState: PreferenceState;
}

export const createAppContext = (languageTagList: readonly string[]): AppContext => {
  const { keyValueStore, ...ports } = createPorts();

  return { ...ports, preferenceState: createPreferenceState({ keyValueStore, languageTagList }) };
};
