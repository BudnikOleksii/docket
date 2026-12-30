import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { Theme } from '@docket/config/src/theme/theme';
import type { BackendApi } from '@docket/core/src/ports/backend-api';

import { fetchPlainConnection } from '../../../test/prepare-connection';
import { prepareRepository } from '../../../test/prepare-queue';
import { renderScreen } from '../../../test/render-screen';
import { QueueLink, SettingsLink } from '../../../test/screen-links';
import { SettingsScreen } from './SettingsScreen';

type FetchRepositoryList = BackendApi['fetchRepositoryList'];

const REPOSITORY_LIST = [prepareRepository({ name: 'demo' })];

const refuse = async (): Promise<never> => {
  throw new Error('no answer');
};

const answerWith =
  (isRecorded: boolean, repositoryList = REPOSITORY_LIST): FetchRepositoryList =>
  async () => ({ isRecorded, repositoryList });

interface OpenOptions {
  theme?: Theme;
  locale?: LocaleCode;
  fetchRepositoryList?: FetchRepositoryList;
}

const openSettings = async ({
  theme = 'system',
  locale = 'en',
  fetchRepositoryList = answerWith(false),
}: OpenOptions = {}) => {
  const handleThemeChange = vi.fn<(theme: Theme) => void>();
  const handleLocaleChange = vi.fn<(locale: LocaleCode) => void>();
  await renderScreen({
    locale,
    screenElement: (
      <SettingsScreen
        QueueLink={QueueLink}
        SettingsLink={SettingsLink}
        backendApi={{
          fetchRepositoryList,
          fetchConnection: fetchPlainConnection,
          addRepository: refuse,
          removeRepository: refuse,
        }}
        locale={locale}
        theme={theme}
        onLocaleChange={handleLocaleChange}
        onThemeChange={handleThemeChange}
      />
    ),
  });

  return { handleThemeChange, handleLocaleChange };
};

const getWords = (radio: HTMLElement) => radio.closest('label')?.textContent;

const getGroupList = () =>
  screen.getAllByRole('group').map((group) => ({
    title: group.querySelector('legend')?.textContent,
    optionList: within(group).getAllByRole('radio').map(getWords),
    chosenList: within(group).getAllByRole('radio', { checked: true }).map(getWords),
  }));

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-24T13:02:00Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the theme and the language', () => {
  it.each<{ locale: LocaleCode; theme: Theme; expected: ReturnType<typeof getGroupList> }>([
    {
      locale: 'en',
      theme: 'system',
      expected: [
        { title: 'Theme', optionList: ['System', 'Light', 'Dark'], chosenList: ['System'] },
        { title: 'Language', optionList: ['English', 'Українська'], chosenList: ['English'] },
      ],
    },
    {
      locale: 'uk',
      theme: 'dark',
      expected: [
        { title: 'Тема', optionList: ['Системна', 'Світла', 'Темна'], chosenList: ['Темна'] },
        { title: 'Мова', optionList: ['English', 'Українська'], chosenList: ['Українська'] },
      ],
    },
  ])('have their words and the current choice in $locale', async ({ locale, theme, expected }) => {
    await openSettings({ locale, theme });

    expect(getGroupList()).toEqual(expected);
  });

  it.each<LocaleCode>(['en', 'uk'])(
    'name each language in itself, on a page in %s',
    async (locale) => {
      await openSettings({ locale });

      expect(screen.getByText('English').closest('[lang]')).toHaveAttribute('lang', 'en');
      expect(screen.getByText('Українська').closest('[lang]')).toHaveAttribute('lang', 'uk');
    },
  );

  it('stand below the repositories, the theme first', async () => {
    await openSettings();
    const list = within(screen.getByRole('main')).getByRole('list');
    const theme = screen.getByRole('group', { name: 'Theme' });
    const language = screen.getByRole('group', { name: 'Language' });

    expect(list.compareDocumentPosition(theme)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(theme.compareDocumentPosition(language)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('hand over what was chosen, once, and nothing for the current choice', async () => {
    const { handleThemeChange, handleLocaleChange } = await openSettings();
    fireEvent.click(screen.getByText('System'));
    fireEvent.click(screen.getByText('Dark'));
    fireEvent.click(screen.getByText('English'));
    fireEvent.click(screen.getByText('Українська'));

    expect(handleThemeChange.mock.calls).toEqual([['dark']]);
    expect(handleLocaleChange.mock.calls).toEqual([['uk']]);
  });

  it.each<{ state: string; fetchRepositoryList: FetchRepositoryList }>([
    {
      state: 'while the list loads',
      fetchRepositoryList: async () => new Promise<never>(() => undefined),
    },
    { state: 'when the API does not answer', fetchRepositoryList: refuse },
    { state: 'when the list is empty', fetchRepositoryList: answerWith(false, []) },
    { state: 'with recorded data', fetchRepositoryList: answerWith(true) },
  ])('can be chosen $state', async ({ fetchRepositoryList }) => {
    const { handleThemeChange, handleLocaleChange } = await openSettings({ fetchRepositoryList });
    fireEvent.click(screen.getByText('Light'));
    fireEvent.click(screen.getByText('Українська'));

    expect(handleThemeChange).toHaveBeenCalledExactlyOnceWith('light');
    expect(handleLocaleChange).toHaveBeenCalledExactlyOnceWith('uk');
  });
});
