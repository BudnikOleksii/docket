import { Link } from '@tanstack/react-router';

import type { SettingsScreenProps } from '@docket/surfaces/src/settings/ui/SettingsScreen';

import { prepareHistoryState } from './queue-place';

export const QueueLink: SettingsScreenProps['QueueLink'] = ({ children, ...props }) => (
  <Link {...props} state={prepareHistoryState} to="/">
    {children}
  </Link>
);
