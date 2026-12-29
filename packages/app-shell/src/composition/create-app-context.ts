import type { Ports } from './create-ports';
import type { PreferenceState } from './create-preference-state';

import { createPorts } from './create-ports';
import { createPreferenceState } from './create-preference-state';

/** What the routes get. The port of the preferences is not in it: a change goes through the state. */
export interface AppContext extends Omit<Ports, 'preferences'> {
  preferenceState: PreferenceState;
}

export const createAppContext = (languageTagList: readonly string[]): AppContext => {
  const { preferences, ...ports } = createPorts();

  return { ...ports, preferenceState: createPreferenceState({ preferences, languageTagList }) };
};
