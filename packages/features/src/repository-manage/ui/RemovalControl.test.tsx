import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { LocaleCode } from '@docket/config/src/i18n/locales';
import type { RemovalRefusal } from '@docket/core/src/ports/backend-api';

import { ERROR_500, NOT_READABLE } from '../../../test/api-problems';
import {
  DEMO,
  OTHER,
  prepareEntry,
  RECORDED_DATA_REFUSAL,
  RepositoryServer,
} from '../../../test/prepare-repositories';
import { getEntryList, openRepositories, press, settle } from '../../../test/render-repositories';

const FIRST = 0;
const TWO_REQUESTS = 2;
const NAME = 'Remove owner/demo';
const ALERT = 'The API does not answer. It is not known whether owner/demo is removed.';

const open = async (locale: LocaleCode = 'en') => {
  const server = new RepositoryServer([prepareEntry(), prepareEntry(OTHER)]);

  return { server, ...(await openRepositories(server, locale)) };
};

const getDialog = () => within(screen.getByRole('dialog'));

const confirm = async (name = 'Remove'): Promise<void> => {
  fireEvent.click(getDialog().getByRole('button', { name }));
  await settle();
};

interface Words {
  locale: LocaleCode;
  /** With the name of the repository. */
  button: string;
  remove: string;
}

const EN: Words = { locale: 'en', button: NAME, remove: 'Remove' };
const UK: Words = { locale: 'uk', button: 'Прибрати owner/demo', remove: 'Прибрати' };

const openAndRemove = async ({ locale, button, remove }: Words = EN) => {
  const page = await open(locale);
  await press(button);
  await confirm(remove);
  page.server.fetchRepositoryList.mockClear();

  return page;
};

const openFailed = async (words: Words = EN, refusal?: RemovalRefusal, error?: Error) => {
  const page = await openAndRemove(words);
  page.server.failRemoval(refusal, error);
  await settle();

  return page;
};

describe('the question', () => {
  it.each<{ locale: LocaleCode; button: string; title: string; text: string; remove: string }>([
    {
      locale: 'en',
      button: NAME,
      title: 'Remove a repository',
      text: 'owner/demo leaves the list, and its items leave the queue. Nothing changes on GitHub.',
      remove: 'Remove',
    },
    {
      locale: 'uk',
      button: 'Прибрати owner/demo',
      title: 'Прибрати репозиторій',
      text: 'owner/demo зникне зі списку, а його pull requests та issues з черги. На GitHub нічого не зміниться.',
      remove: 'Прибрати',
    },
  ])('names the repository in $locale', async ({ locale, button, title, text, remove }) => {
    const { server } = await open(locale);
    await press(button);

    expect(screen.getByRole('dialog', { name: title })).toHaveTextContent(text);
    expect(getDialog().getByRole('button', { name: remove })).toHaveFocus();
    expect(server.removeRepository).not.toHaveBeenCalled();
  });

  it('sends nothing when it is cancelled', async () => {
    const { server } = await open();
    await press(NAME);
    await confirm('Cancel');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(server.removeRepository).not.toHaveBeenCalled();
  });

  it('shows the code of a hidden character', async () => {
    const server = new RepositoryServer([prepareEntry({ name: 'de\u200Bmo' })]);
    await openRepositories(server);
    await press('Remove owner/deU+200Bmo');

    expect(screen.getByRole('dialog')).toHaveTextContent('owner/deU+200Bmo leaves the list');
  });
});

describe('a removal', () => {
  it.each([
    { ...EN, running: 'Removing…' },
    { ...UK, running: 'Прибирається…' },
  ])('is sent once and shown at its entry in $locale', async ({ running, ...words }) => {
    const { server, leave, comeBack } = await openAndRemove(words);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    leave();
    await comeBack();
    await press(`${running} owner/demo`);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(getEntryList()).toEqual([`owner/demo${running}`, `owner/other${words.remove}`]);
    expect(server.removeRepository).toHaveBeenCalledExactlyOnceWith(DEMO);
  });

  it('takes the entry away after the answer', async () => {
    const { server } = await openAndRemove();
    server.repositoryList = [prepareEntry(OTHER)];
    server.removalList.at(FIRST)?.resolve(undefined);
    await settle();

    expect(getEntryList()).toEqual(['owner/otherRemove']);
  });
});

describe('a removal that fails', () => {
  it.each([
    { ...EN, alert: ALERT },
    { ...UK, alert: 'API не відповідає. Невідомо, чи прибрано owner/demo.' },
  ])('says so at its entry in $locale', async ({ alert, ...words }) => {
    const { server } = await openFailed(words);

    expect(getEntryList()).toEqual([
      `owner/demo${words.remove}${alert}`,
      `owner/other${words.remove}`,
    ]);
    expect(screen.getByRole('alert')).toHaveTextContent(alert);
    expect(server.fetchRepositoryList).toHaveBeenCalledOnce();
  });

  it.each([
    {
      ...EN,
      error: ERROR_500,
      alert: 'The API answered with the error 500. It is not known whether owner/demo is removed.',
    },
    {
      ...UK,
      error: ERROR_500,
      alert: 'API відповів помилкою 500. Невідомо, чи прибрано owner/demo.',
    },
    {
      ...EN,
      error: NOT_READABLE,
      alert: 'The answer of the API cannot be read. It is not known whether owner/demo is removed.',
    },
    {
      ...UK,
      error: NOT_READABLE,
      alert: 'Відповідь API не вдалося прочитати. Невідомо, чи прибрано owner/demo.',
    },
  ])('says "$alert"', async ({ error, alert, ...words }) => {
    await openFailed(words, undefined, error);

    expect(screen.getByRole('alert').textContent).toBe(alert);
  });

  it('can be tried again, and says nothing until the answer', async () => {
    const { server } = await openFailed();
    await press(NAME);
    await confirm();

    expect(server.removeRepository).toHaveBeenCalledTimes(TWO_REQUESTS);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each([
    { ...EN, alert: 'Repositories can be added and removed only in the live mode.' },
    { ...UK, alert: 'Додавати й прибирати репозиторії можна лише в живому режимі.' },
  ])('says that the data is recorded in $locale', async ({ alert, ...words }) => {
    await openFailed(words, RECORDED_DATA_REFUSAL);

    expect(screen.getByRole('alert')).toHaveTextContent(alert);
  });

  it('says nothing more when the repository is gone, also when it is added again', async () => {
    const { server, refresh } = await openFailed();
    server.repositoryList = [prepareEntry(OTHER)];
    await refresh();

    expect(getEntryList()).toEqual(['owner/otherRemove']);

    server.repositoryList = [prepareEntry(OTHER), prepareEntry()];
    await refresh();

    expect(getEntryList()).toEqual(['owner/otherRemove', 'owner/demoRemove']);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
