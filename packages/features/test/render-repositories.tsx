import type { FC } from 'react';

import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { IntlProvider } from 'use-intl';

import { I18N_NAMESPACE } from '@docket/config/src/i18n/i18n-namespace';
import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { CheckedRepositoryDto } from '@docket/core/src/api-contract/types.gen';
import { GithubNames } from '@docket/entities/src/item/ui/GithubNames';
import { prepareRepositoryListQuery } from '@docket/entities/src/repository/api/prepare-repository-list-query';

import type { RepositoryServer } from './prepare-repositories';

import { RemovalAlert } from '../src/repository-manage/ui/RemovalAlert';
import { RemovalControl } from '../src/repository-manage/ui/RemovalControl';
import { RepositoryAdding } from '../src/repository-manage/ui/RepositoryAdding';
import { useRemoval } from '../src/repository-manage/ui/use-removal';
import { useSettledAttempts } from '../src/repository-manage/ui/use-settled-attempts';
import { waitForAnswers } from './prepare-repositories';
import { readMessages } from './read-messages';

interface PageProps {
  server: RepositoryServer;
}

interface EntryProps extends PageProps {
  repository: CheckedRepositoryDto;
}

const Entry: FC<EntryProps> = ({ server, repository }) => {
  const removal = useRemoval({ backendApi: server, repository });
  const nameId = `${repository.owner}/${repository.name}`;

  return (
    <li>
      <span id={nameId}>
        <GithubNames nameList={[nameId]} />
      </span>
      <RemovalControl removal={removal} repositoryNameId={nameId} />
      {removal.failure && <RemovalAlert failure={removal.failure} repository={repository} />}
    </li>
  );
};

/** What a surface puts together. */
const Page: FC<PageProps> = ({ server }) => {
  const { data } = useQuery(prepareRepositoryListQuery(server));
  useSettledAttempts(data);

  return (
    data && (
      <main>
        <ul>
          {data.repositoryList.map((repository) => (
            <Entry
              key={`${repository.owner}/${repository.name}`}
              repository={repository}
              server={server}
            />
          ))}
        </ul>
        <RepositoryAdding backendApi={server} repositoryList={data.repositoryList} />
      </main>
    )
  );
};

export const settle = async (): Promise<void> => {
  await act(waitForAnswers);
};

/** `refresh` is the next answer for the list, `leave` and `open` are the way to the queue and back. */
export const openRepositories = async (server: RepositoryServer, locale: LocaleCode = 'en') => {
  const queryClient = new QueryClient();
  const open = async (): Promise<() => void> => {
    const { unmount } = render(
      <StrictMode>
        <IntlProvider
          locale={locale}
          messages={{
            ...readMessages(locale, I18N_NAMESPACE.item),
            ...readMessages(locale, I18N_NAMESPACE.repositoryManage),
          }}
          timeZone="Europe/Kyiv"
        >
          <QueryClientProvider client={queryClient}>
            <Page server={server} />
          </QueryClientProvider>
        </IntlProvider>
      </StrictMode>,
    );
    await settle();

    return unmount;
  };
  let unmount = await open();

  return {
    refresh: async (): Promise<void> => {
      await act(async () => {
        await queryClient.invalidateQueries();
      });
      await settle();
    },
    leave: (): void => {
      unmount();
    },
    comeBack: async (): Promise<void> => {
      unmount = await open();
    },
  };
};

export const getField = (): HTMLElement => screen.getByRole('textbox');

export const typeText = (value: string): void => {
  fireEvent.change(getField(), { target: { value } });
};

/** Focuses it too, as a browser does. */
export const press = async (name: string): Promise<HTMLElement> => {
  const button = screen.getByRole('button', { name });
  act(() => {
    button.focus();
  });
  fireEvent.click(button);
  await settle();

  return button;
};

/** The browser of the tests sends no form for the key itself. The key is pressed in Storybook and e2e. */
export const pressEnter = async (): Promise<void> => {
  fireEvent.submit(getField());
  await settle();
};

export const getEntryList = (): string[] =>
  screen.queryAllByRole('listitem').map(({ textContent }) => textContent);
