import type { ReactElement } from 'react';

import { QueryClient } from '@tanstack/react-query';
import { cleanup, screen, within } from '@testing-library/react';

import { prepareAnswerDrafts } from '@docket/features/src/item-answer/lib/answer-drafts';

import type { RepositoryServer } from './repository-server';

import { ItemScreen } from '../src/item/ui/ItemScreen';
import { prepareOpenDays } from '../src/queue/lib/open-days';
import { QueueScreen } from '../src/queue/ui/QueueScreen';
import { SettingsScreen } from '../src/settings/ui/SettingsScreen';
import { ItemLink } from './ItemLink';
import { UNCHANGED_PREFERENCES } from './preferences';
import { renderScreen, waitForConnection } from './render-screen';
import { QueueLink, SettingsLink } from './screen-links';

/** The three screens of one tab. A screen that is opened takes the place of the one before it. */
export const prepareRepositoryTab = ({ backendApi }: RepositoryServer) => {
  const queryClient = new QueryClient();
  const linkProps = { QueueLink, SettingsLink };

  const open = async (screenElement: ReactElement): Promise<void> => {
    cleanup();
    await renderScreen({ queryClient, screenElement });
  };

  return {
    openQueue: async (): Promise<void> =>
      open(
        <QueueScreen
          {...linkProps}
          ItemLink={ItemLink}
          backendApi={backendApi}
          openDays={prepareOpenDays()}
        />,
      ),
    openSettings: async (): Promise<void> => {
      await open(
        <SettingsScreen {...linkProps} {...UNCHANGED_PREFERENCES} backendApi={backendApi} />,
      );
      await waitForConnection();
    },
    openItem: async (repo: string): Promise<void> =>
      open(
        <ItemScreen
          {...linkProps}
          ItemLink={ItemLink}
          backendApi={backendApi}
          drafts={prepareAnswerDrafts()}
          number="131"
          owner="owner"
          repo={repo}
          onAnswered={() => undefined}
          onApproved={() => undefined}
        />,
      ),
  };
};

export const getEntryList = (): string[] =>
  within(screen.getByRole('main'))
    .queryAllByRole('listitem')
    .map(({ textContent }) => textContent);
