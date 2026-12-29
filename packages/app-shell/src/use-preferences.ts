import { useSyncExternalStore } from 'react';

import type { CurrentPreferences, PreferenceState } from './composition/create-preference-state';

export const usePreferences = ({ subscribe, getCurrent }: PreferenceState): CurrentPreferences =>
  useSyncExternalStore(subscribe, getCurrent);
