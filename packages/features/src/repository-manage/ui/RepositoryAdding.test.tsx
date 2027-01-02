import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { RepositoryRefusalDto } from '@docket/core/src/api-contract/types.gen';

import { ERROR_500, NOT_READABLE } from '../../../test/api-problems';
import {
  DEMO,
  OTHER,
  prepareEntry,
  prepareRefusal,
  RepositoryServer,
} from '../../../test/prepare-repositories';
import {
  getEntryList,
  getField,
  openRepositories,
  press,
  pressEnter,
  settle,
  typeText,
} from '../../../test/render-repositories';

const ONE_ENTRY = 1;
const LAST = -1;
const TWO_REQUESTS = 2;
const NAME = 'owner/demo';
const ADDRESS = 'https://github.com/owner/demo';
const NOTE = 'As owner/name or as its address on GitHub. It needs an afk.config.json.';
const NOT_KNOWN =
  'The API does not answer. It is not known whether owner/demo is added. If it is, it appears in the list.';
const NOT_A_REPOSITORY = 'This is neither owner/name nor the address of a repository on GitHub.';
const READING = 'Docket reads owner/demo now. This can take a minute.';
const BUTTON_BY_LOCALE = { en: 'Add', uk: 'Додати' };

const open = async (locale: LocaleCode = 'en') => {
  const server = new RepositoryServer([prepareEntry(OTHER)]);

  return { server, ...(await openRepositories(server, locale)) };
};

const submit = async (text = NAME, locale: LocaleCode = 'en'): Promise<HTMLElement> => {
  typeText(text);

  return press(BUTTON_BY_LOCALE[locale]);
};

/** The page after an adding that failed. */
const openFailed = async (text = NAME, refusal?: Partial<RepositoryRefusalDto>) => {
  const page = await open();
  await submit(text);
  page.server.failAdding(refusal && prepareRefusal(refusal));
  await settle();

  return page;
};

const expectReason = (reason: string, text = NAME): void => {
  expect(screen.getByRole('alert')).toHaveTextContent(reason);
  expect(getField()).toHaveAccessibleDescription(reason);
  expect(getField()).toHaveValue(text);
};

const expectNoReason = (): void => {
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(getField()).toHaveAccessibleDescription(NOTE);
};

const expectOver = (): void => {
  expectNoReason();
  expect(getField()).toHaveValue('');
};

describe('the field', () => {
  it.each<{ locale: LocaleCode; label: string; note: string }>([
    { locale: 'en', label: 'Add a repository', note: NOTE },
    {
      locale: 'uk',
      label: 'Додати репозиторій',
      note: 'Як owner/name або як адреса на GitHub. Потрібен файл afk.config.json.',
    },
  ])('says what belongs into it in $locale', async ({ locale, label, note }) => {
    await open(locale);

    expect(screen.getByRole('textbox', { name: label })).toHaveAccessibleDescription(note);
    expect(getField()).toHaveValue('');
    expect(getField()).toBeValid();
    expect(screen.getByRole('button', { name: BUTTON_BY_LOCALE[locale] })).toBeVisible();
  });
});

describe('an adding', () => {
  it.each<{ locale: LocaleCode; running: string; reading: string }>([
    { locale: 'en', running: 'Adding…', reading: READING },
    {
      locale: 'uk',
      running: 'Додається…',
      reading: 'Docket зараз читає owner/demo. Це може тривати хвилину.',
    },
  ])('by name says what Docket reads until the answer in $locale', async (testCase) => {
    const { locale, running, reading } = testCase;
    await open(locale);
    const button = await submit(NAME, locale);

    expect(screen.getByRole('status')).toHaveTextContent(reading);
    expect(getField()).toHaveAccessibleDescription(reading);
    expect(button).toHaveTextContent(running);
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(getField()).toHaveAttribute('readonly');
    expect(getField()).toHaveValue(NAME);
  });

  it('is in the list after the answer, the field is empty and the focus stays', async () => {
    const { server } = await open();
    const button = await submit();
    server.endAdding();
    await settle();

    expect(getEntryList()).toEqual(['owner/otherRemove', 'owner/demoRemove']);
    expect(getField()).toHaveValue('');
    expect(getField()).not.toHaveAttribute('readonly');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(button).toHaveTextContent('Add');
    expect(button).toHaveFocus();
  });

  it('by address with Enter sends the name', async () => {
    const { server } = await open();
    typeText(ADDRESS);
    await pressEnter();

    expect(server.addRepository).toHaveBeenCalledExactlyOnceWith(DEMO);
    expect(getField()).toHaveValue(ADDRESS);
    expect(screen.getByRole('status')).toHaveTextContent(READING);
  });

  it('sends no other request until the answer, and the field keeps text and focus', async () => {
    const { server } = await open();
    const button = await submit();
    fireEvent.click(button);
    fireEvent.click(button);
    getField().focus();
    await pressEnter();

    expect(server.addRepository).toHaveBeenCalledOnce();
    expect(getField()).toHaveValue(NAME);
    expect(getField()).toHaveFocus();
  });

  it('is still there when the user comes back', async () => {
    const { server, leave, comeBack } = await open();
    await submit();
    leave();
    await comeBack();

    expect(screen.getByRole('status')).toHaveTextContent(READING);
    await press('Adding…');
    expect(server.addRepository).toHaveBeenCalledOnce();
  });

  it('ends without the page', async () => {
    const { server, leave, comeBack } = await open();
    await submit();
    leave();
    server.endAdding();
    await settle();
    await comeBack();

    expect(getEntryList().at(LAST)).toBe('owner/demoRemove');
    expect(getField()).toHaveValue('');
  });

  it('of an old name shows the new one', async () => {
    const { server } = await open();
    await submit('owner/old');
    server.endAdding(prepareEntry({ name: 'new' }));
    await settle();

    expect(getEntryList().at(LAST)).toContain('owner/new');
    expect(document.body).not.toHaveTextContent('owner/old');
  });

  it('can be typed again after a success', async () => {
    const { server } = await open();
    await submit();
    server.endAdding();
    await settle();
    typeText(NAME);

    expect(getField()).toHaveValue(NAME);
    expectNoReason();
  });
});

const REASON_LIST: {
  refusal: Partial<RepositoryRefusalDto> | undefined;
  error?: Error;
  en: string;
  uk: string;
}[] = [
  {
    refusal: { code: 'ALREADY_LISTED', repository: DEMO },
    en: 'owner/demo is in the list already.',
    uk: 'owner/demo уже є в списку.',
  },
  {
    refusal: { code: 'RECORDED_DATA' },
    en: 'Repositories can be added and removed only in the live mode.',
    uk: 'Додавати й прибирати репозиторії можна лише в живому режимі.',
  },
  {
    refusal: { gitHubFailureCode: 'GITHUB_NOT_ANSWERING' },
    en: 'GitHub does not answer.',
    uk: 'GitHub не відповідає.',
  },
  {
    refusal: { gitHubFailureCode: 'TOKEN_REFUSED' },
    en: 'GitHub refuses the token.',
    uk: 'GitHub відхиляє токен.',
  },
  {
    refusal: { gitHubFailureCode: 'LIMIT_REACHED' },
    en: 'The limit of requests to GitHub is reached.',
    uk: 'Ліміт запитів до GitHub вичерпано.',
  },
  {
    refusal: { gitHubFailureCode: 'ACCESS_DENIED' },
    en: 'The token has no access to owner/demo, or there is no such repository.',
    uk: 'Токен не має доступу до owner/demo, або такого репозиторію немає.',
  },
  {
    refusal: { gitHubFailureCode: 'CONFIG_NOT_READABLE' },
    en: 'The afk.config.json of owner/demo is missing or not valid.',
    uk: 'Файл afk.config.json у owner/demo відсутній або неправильний.',
  },
  {
    refusal: { gitHubFailureCode: 'ANSWER_NOT_READABLE' },
    en: 'An answer of GitHub cannot be read.',
    uk: 'Відповідь GitHub не вдалося прочитати.',
  },
  {
    refusal: undefined,
    en: NOT_KNOWN,
    uk: 'API не відповідає. Невідомо, чи додано owner/demo. Якщо так, він з’явиться в списку.',
  },
  {
    refusal: undefined,
    error: ERROR_500,
    en: 'The API answered with the error 500. It is not known whether owner/demo is added. If it is, it appears in the list.',
    uk: 'API відповів помилкою 500. Невідомо, чи додано owner/demo. Якщо так, він з’явиться в списку.',
  },
  {
    refusal: undefined,
    error: NOT_READABLE,
    en: 'The answer of the API cannot be read. It is not known whether owner/demo is added. If it is, it appears in the list.',
    uk: 'Відповідь API не вдалося прочитати. Невідомо, чи додано owner/demo. Якщо так, він з’явиться в списку.',
  },
];

describe('a reason', () => {
  it.each(
    REASON_LIST.flatMap(({ refusal, error, en, uk }) => [
      { locale: 'en', refusal, error, reason: en } as const,
      { locale: 'uk', refusal, error, reason: uk } as const,
    ]),
  )('stands at the field: "$reason"', async ({ locale, refusal, error, reason }) => {
    const { server } = await open(locale);
    const button = await submit(NAME, locale);
    server.fetchRepositoryList.mockClear();
    server.failAdding(refusal && prepareRefusal(refusal), error);
    await settle();

    expectReason(reason);
    expect(getField()).toBeValid();
    expect(button).toHaveFocus();
    expect(getEntryList()).toHaveLength(ONE_ENTRY);
    expect(server.fetchRepositoryList).toHaveBeenCalledOnce();
  });

  it('is gone while the same text is sent again', async () => {
    const { server } = await openFailed();
    await press('Add');

    expect(server.addRepository).toHaveBeenCalledTimes(TWO_REQUESTS);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each(['', 'demo', 'https://example.com/owner/demo', `${ADDRESS}/pull/5`])(
    'is that "%s" is no repository, and nothing is sent',
    async (text) => {
      const { server } = await open();
      await submit(text);

      expectReason(NOT_A_REPOSITORY, text);
      expect(getField()).toBeInvalid();
      expect(server.addRepository).not.toHaveBeenCalled();
    },
  );

  it('is that text is no repository in Ukrainian', async () => {
    await open('uk');
    await press('Додати');

    expectReason('Це не owner/name і не адреса репозиторію на GitHub.', '');
  });

  it('names the repository as it is in the list', async () => {
    const repository = { owner: 'owner', name: 'new' };
    await openFailed('owner/old', { code: 'ALREADY_LISTED', repository });

    expectReason('owner/new is in the list already.', 'owner/old');
    expect(screen.getByText('owner/new')).toHaveAttribute('lang', 'en');
  });

  it('goes away with another text, and is there again with the same', async () => {
    await openFailed();
    typeText('owner/dem');

    expectNoReason();
    expect(getField()).toHaveValue('owner/dem');

    typeText(NAME);
    expectReason(NOT_KNOWN);
  });

  it('about a text that is no repository goes away with another text', async () => {
    await open();
    await submit('demo');
    typeText('demos');

    expectNoReason();
    expect(getField()).toBeValid();
  });

  it('stays for an address, also when the user comes back', async () => {
    const { leave, comeBack } = await openFailed(ADDRESS, { gitHubFailureCode: 'ACCESS_DENIED' });
    leave();
    await comeBack();

    expectReason('The token has no access to owner/demo, or there is no such repository.', ADDRESS);
  });
});

describe('an adding that is not known', () => {
  it('is over when the list has it, also when it is removed after that', async () => {
    const { server, refresh } = await openFailed();
    server.repositoryList = [prepareEntry(OTHER), prepareEntry()];
    await refresh();
    expectOver();

    server.repositoryList = [prepareEntry(OTHER)];
    await refresh();
    expectOver();
  });

  it('is over also when its text was typed again', async () => {
    const { server, refresh } = await openFailed();
    typeText('owner/dem');
    typeText(NAME);
    server.repositoryList = [prepareEntry(OTHER), prepareEntry()];
    await refresh();

    expectOver();
  });
});
