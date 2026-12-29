import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getMainHeading, getMainText } from '../../../test/open-item';
import { getEntryList, prepareRepositoryTab } from '../../../test/open-repositories';
import { advanceTime } from '../../../test/render-screen';
import { RepositoryServer } from '../../../test/repository-server';

const NOW = new Date('2026-12-24T13:02:00Z');
const NO_REPOSITORY = 'No repository yet';
const DEMO_ENTRY = 'owner/demoRead 2 minutes agoRemove';
const OTHER_ENTRY = 'owner/otherRead 2 minutes agoRemove';
const NO_ANSWER = new Error('no answer');
const TEXT = 'owner/demo';

const getField = (): HTMLElement => screen.getByRole('textbox', { name: 'Add a repository' });

const press = async (button: HTMLElement): Promise<void> => {
  act(() => {
    button.focus();
  });
  fireEvent.click(button);
  await advanceTime();
};

const add = async (): Promise<void> => {
  fireEvent.change(getField(), { target: { value: TEXT } });
  await press(screen.getByRole('button', { name: 'Add' }));
};

const remove = async (): Promise<void> => {
  await press(screen.getByRole('button', { name: 'Remove owner/demo' }));
  await press(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove' }));
};

const failWithoutAnswer = async (): Promise<never> => {
  throw NO_ANSWER;
};

/** Ends what `hold` holds: what the API does, and its answer. */
const release = async (heldList: (() => void)[]): Promise<void> => {
  heldList.forEach((end) => {
    end();
  });
  await advanceTime();
};

const holdAdding = (server: RepositoryServer): (() => void)[] => {
  const heldList: (() => void)[] = [];
  server.sendAdding = async (apply) =>
    new Promise((resolve) => {
      heldList.push(() => {
        resolve(apply());
      });
    });

  return heldList;
};

const holdRemoval = (server: RepositoryServer): (() => void)[] => {
  const heldList: (() => void)[] = [];
  server.sendRemoval = async (apply) =>
    new Promise((resolve) => {
      heldList.push(() => {
        apply();
        resolve(undefined);
      });
    });

  return heldList;
};

const prepare = (...nameList: string[]) => {
  const server = new RepositoryServer(nameList);

  return { server, ...prepareRepositoryTab(server) };
};

/** Every text that the page has from now on. */
const watchText = () => {
  const textList: string[] = [];
  const observer = new MutationObserver(() => {
    textList.push(document.body.textContent);
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });

  return {
    stop: (): string => {
      observer.disconnect();

      return textList.join('\n');
    },
  };
};

/** Opens the queue, which never shows the text, not even for a moment. */
const expectQueueWithout = async (openQueue: () => Promise<void>, text: string): Promise<void> => {
  const watch = watchText();
  await openQueue();

  expect(getMainHeading()).toBe('1 waits for you');
  expect(watch.stop()).not.toContain(text);
};

type Tab = ReturnType<typeof prepare>;

const openItemAndQueue = async ({ openItem, openQueue }: Tab): Promise<void> => {
  await openItem('demo');
  await openQueue();

  expect(getMainHeading()).toBe('2 wait for you');
  expect(getMainText()).toContain('demo');
};

const expectForgotten = async ({ openItem, openQueue }: Tab): Promise<void> => {
  await expectQueueWithout(openQueue, 'demo');
  await openItem('demo');

  expect(getMainText()).toContain('Docket does not know demo #131');
};

/** The next answer for the list, after the one that the failure asked for. */
const showLater = async (server: RepositoryServer, nameList: string[]): Promise<void> => {
  expect(screen.getByRole('alert')).toBeVisible();
  server.nameList = nameList;
  await advanceTime({ minutes: 1 });
};

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the settings', () => {
  it.each([
    { state: 'a list', nameList: ['other'], above: 'owner/other' },
    { state: 'an empty list', nameList: [], above: 'Docket reads no repository yet.' },
  ])('have the field below $state', async ({ nameList, above }) => {
    const { openSettings } = prepare(...nameList);
    await openSettings();

    expect(screen.getByText(above).compareDocumentPosition(getField())).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it('show a running adding after the way to the queue and back', async () => {
    const { server, openSettings, openQueue } = prepare('other');
    holdAdding(server);
    await openSettings();
    await add();
    await openQueue();
    await openSettings();
    await press(screen.getByRole('button', { name: 'Adding…' }));

    expect(screen.getByRole('status')).toHaveTextContent('Docket reads owner/demo now.');
    expect(server.addRepository).toHaveBeenCalledOnce();
  });

  it('show the end of an adding after the way to the queue and back', async () => {
    const { server, openSettings, openQueue } = prepare('other');
    const heldList = holdAdding(server);
    await openSettings();
    await add();
    await openQueue();
    await openSettings();
    await release(heldList);

    expect(getEntryList()).toEqual([OTHER_ENTRY, DEMO_ENTRY]);
    expect(getField()).toHaveValue('');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('show a removal and its end, also after the way to the queue and back', async () => {
    const { server, openSettings, openQueue } = prepare('demo', 'other');
    const heldList = holdRemoval(server);
    await openSettings();
    await remove();
    await openQueue();
    await openSettings();

    expect(screen.getByRole('button', { name: 'Removing… owner/demo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );

    await release(heldList);

    expect(getEntryList()).toEqual([OTHER_ENTRY]);
  });

  it('move the focus to the heading when the entry that had it is gone', async () => {
    const { openSettings } = prepare('demo', 'other');
    await openSettings();
    await remove();

    expect(getEntryList()).toEqual([OTHER_ENTRY]);
    expect(screen.getByRole('heading', { name: 'Repositories' })).toHaveFocus();
  });

  it('leave the focus where the user has moved it', async () => {
    const { server, openSettings } = prepare('demo', 'other');
    const heldList = holdRemoval(server);
    await openSettings();
    await remove();
    act(() => {
      getField().focus();
    });
    await release(heldList);

    expect(getEntryList()).toEqual([OTHER_ENTRY]);
    expect(getField()).toHaveFocus();
  });

  it('have the empty list and the field after the last one', async () => {
    const { openSettings } = prepare('demo');
    await openSettings();
    await remove();

    expect(screen.getByText('Docket reads no repository yet.')).toBeVisible();
    expect(getField()).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Repositories' })).toHaveFocus();
  });

  it('show recorded data when the API has it now', async () => {
    const { server, openSettings } = prepare('demo');
    server.sendRemoval = async () => {
      server.isRecorded = true;
      server.nameList = ['supertool'];

      return { code: 'RECORDED_DATA', repository: null, gitHubFailureCode: null };
    };
    await openSettings();
    await remove();

    expect(getEntryList()).toEqual(['owner/supertoolRead 2 minutes ago']);
    expect(getMainText()).toContain('Repositories can be added and removed only in the live mode.');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
});

describe('the queue', () => {
  it('has the items of a repository that was added', async () => {
    const { openSettings, openQueue } = prepare();
    await openQueue();
    expect(getMainHeading()).toBe(NO_REPOSITORY);
    await openSettings();
    await add();
    await expectQueueWithout(openQueue, NO_REPOSITORY);
  });

  it('has them when the first list after the failure shows that it was added', async () => {
    const { server, openSettings, openQueue } = prepare();
    server.sendAdding = async (apply) => {
      apply();

      throw NO_ANSWER;
    };
    await openQueue();
    await openSettings();
    await add();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(getField()).toHaveValue('');
    await expectQueueWithout(openQueue, NO_REPOSITORY);
  });

  it('has them when a later list shows that it was added', async () => {
    const { server, openSettings, openQueue } = prepare();
    server.sendAdding = failWithoutAnswer;
    await openSettings();
    await add();
    // The queue is newer than the failure and still knows of no repository.
    await openQueue();
    await openSettings();
    await showLater(server, ['demo']);

    expect(getField()).toHaveValue('');
    await expectQueueWithout(openQueue, NO_REPOSITORY);
  });

  it.each([
    { way: 'was removed', isAnswered: true },
    { way: 'was removed after all', isAnswered: false },
  ])('and the page of an item forget a repository that $way', async ({ isAnswered }) => {
    const tab = prepare('demo', 'other');
    tab.server.sendRemoval = async (apply) => {
      apply();

      return isAnswered ? undefined : failWithoutAnswer();
    };
    await openItemAndQueue(tab);
    await tab.openSettings();
    await remove();

    expect(getEntryList()).toEqual([OTHER_ENTRY]);
    await expectForgotten(tab);
  });

  it('and the page of an item forget it when a later list shows the removal', async () => {
    const tab = prepare('demo', 'other');
    tab.server.sendRemoval = failWithoutAnswer;
    await openItemAndQueue(tab);
    await tab.openSettings();
    await remove();
    await showLater(tab.server, ['other']);

    expect(getEntryList()).toEqual(['owner/otherRead 3 minutes agoRemove']);
    await expectForgotten(tab);
  });
});
