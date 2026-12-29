import { Link } from '@tanstack/react-router';

import type { SettingsScreenProps } from '@docket/surfaces/src/settings/ui/SettingsScreen';

import { prepareHistoryState } from './queue-place';

export const SettingsLink: SettingsScreenProps['SettingsLink'] = ({ children, ...props }) => (
  <Link {...props} state={prepareHistoryState} to="/settings">
    {children}
  </Link>
);
