import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { SeenRepository } from '../../src/modules/seen/seen.repository';
import { useLiveApp } from '../helpers/live-app';

const DEMO = { owner: 'owner', name: 'demo' };
const MARK = { ...DEMO, number: 5, itemKey: 'row' };
const OTHER_CASE = { owner: 'Owner', name: 'DEMO' };
const EARLIER = new Date('2026-12-24T13:00:00Z');
const MARK_COUNT = 3;
const BOTH = 2;
const LATER = new Date('2026-12-24T13:00:01Z');

const context = useLiveApp();

let pool: Pool | undefined = undefined;

const createRepository = (): SeenRepository => {
  if (pool === undefined) {
    throw new Error('There is no database');
  }

  return new SeenRepository(drizzle(pool));
};

beforeAll(() => {
  pool = new Pool({ connectionString: context.getDatabaseUrl() });
});

afterAll(async () => {
  await pool?.end();
});

describe('the marks of SeenRepository', () => {
  it('keeps the time of the first of two equal marks, whatever the case of the address is', async () => {
    const repository = createRepository();
    await repository.add(MARK, EARLIER);
    await repository.add({ ...MARK, ...OTHER_CASE }, LATER);

    expect(await context.queryRows('select * from seen_mark')).toEqual([
      { ...DEMO, number: 5, item_key: 'row', marked_at: EARLIER },
    ]);
  });

  it('lists the marks of the given repositories only', async () => {
    const repository = createRepository();
    const second = { ...MARK, name: 'second', number: 6 };
    await repository.add(MARK, EARLIER);
    await repository.add(second, EARLIER);
    await repository.add({ ...MARK, name: 'third' }, EARLIER);
    await repository.add({ ...MARK, owner: 'stranger' }, EARLIER);

    expect(await repository.findMarkList([OTHER_CASE])).toEqual([MARK]);
    expect(await repository.findMarkList([DEMO, second])).toEqual(
      expect.arrayContaining([MARK, second]),
    );
    expect(await repository.findMarkList([])).toEqual([]);
  });

  it('removes one mark, also a second time', async () => {
    const repository = createRepository();
    const question = { ...MARK, itemKey: 'a' };
    await repository.add(MARK, EARLIER);
    await repository.add(question, EARLIER);
    await repository.remove({ ...MARK, ...OTHER_CASE });
    await repository.remove(MARK);

    expect(await repository.findMarkList([DEMO])).toEqual([question]);
  });

  it('removes all marks of one item', async () => {
    const repository = createRepository();
    const otherList = [
      { ...MARK, number: 6 },
      { ...MARK, name: 'second' },
    ];
    await repository.add(MARK, EARLIER);
    await repository.add({ ...MARK, itemKey: 'a' }, EARLIER);
    await Promise.all(otherList.map(async (mark) => repository.add(mark, EARLIER)));
    await repository.removeAll({ ...OTHER_CASE, number: 5 });

    expect(await repository.findMarkList(otherList)).toEqual(expect.arrayContaining(otherList));
    expect(await repository.findMarkList(otherList)).toHaveLength(otherList.length);
  });
});

describe('the issues of SeenRepository', () => {
  it('keeps the number of an issue together with its mark, whatever the case of the address is', async () => {
    const repository = createRepository();
    await repository.addIssue({ ...MARK, ...OTHER_CASE, issueNumber: 12 }, EARLIER);
    await repository.addIssue({ ...MARK, itemKey: 'a', issueNumber: 12 }, EARLIER);
    await repository.addIssue({ ...MARK, number: 6, issueNumber: 13 }, EARLIER);
    await repository.addIssue({ ...MARK, name: 'second', issueNumber: 14 }, EARLIER);

    expect(await context.queryRows('select * from created_issue where issue_number = 13')).toEqual([
      { ...DEMO, number: 6, item_key: 'row', issue_number: 13, created_at: EARLIER },
    ]);
    expect(await repository.findIssueList({ ...OTHER_CASE, number: 5 })).toEqual([
      { itemKey: 'a', issueNumber: 12 },
      { itemKey: 'row', issueNumber: 12 },
    ]);
    expect(await repository.findMarkList([DEMO])).toHaveLength(MARK_COUNT);
  });

  it('keeps the time of a tick that is there when its question gets an issue', async () => {
    const repository = createRepository();
    await repository.add(MARK, EARLIER);
    await repository.addIssue({ ...MARK, issueNumber: 12 }, LATER);

    expect(await context.queryRows('select marked_at from seen_mark')).toEqual([
      { marked_at: EARLIER },
    ]);
  });

  it('does not take a second number, and then there is no mark either', async () => {
    const repository = createRepository();
    await repository.addIssue({ ...MARK, issueNumber: 12 }, EARLIER);
    await repository.remove(MARK);

    await expect(repository.addIssue({ ...MARK, issueNumber: 13 }, LATER)).rejects.toThrow();
    expect(await repository.findIssueList(MARK)).toEqual([{ itemKey: 'row', issueNumber: 12 }]);
    expect(await repository.findMarkList([DEMO])).toEqual([]);
  });

  it('keeps no number when the mark cannot be stored', async () => {
    const repository = createRepository();
    await context.queryRows(
      "alter table seen_mark add constraint no_row check (item_key <> 'row') not valid",
    );

    try {
      await expect(repository.addIssue({ ...MARK, issueNumber: 12 }, EARLIER)).rejects.toThrow();
    } finally {
      await context.queryRows('alter table seen_mark drop constraint no_row');
    }

    expect(await repository.findIssueList(MARK)).toEqual([]);
  });

  it('keeps the numbers when the marks are removed', async () => {
    const repository = createRepository();
    await repository.addIssue({ ...MARK, itemKey: 'a', issueNumber: 12 }, EARLIER);
    await repository.addIssue({ ...MARK, issueNumber: 13 }, EARLIER);
    await repository.remove({ ...MARK, itemKey: 'a' });
    await repository.removeAll(MARK);

    expect(await repository.findMarkList([DEMO])).toEqual([]);
    expect(await repository.findIssueList(MARK)).toHaveLength(BOTH);
  });
});

describe('a repository with another name', () => {
  const RENAMED = { owner: 'Stranger', name: 'Renamed' };
  const MOVED = { owner: 'stranger', name: 'renamed' };

  it('has the marks and the numbers of its old name, also after a second move', async () => {
    const repository = createRepository();
    const untouched = { ...MARK, name: 'second' };
    await repository.addIssue({ ...MARK, issueNumber: 12 }, EARLIER);
    await repository.add({ ...MARK, number: 6, itemKey: 'a' }, LATER);
    await repository.add(untouched, EARLIER);
    await repository.move(OTHER_CASE, RENAMED);
    await repository.move(OTHER_CASE, RENAMED);

    expect(await context.queryRows('select * from seen_mark order by number, name')).toEqual([
      { ...MOVED, number: 5, item_key: 'row', marked_at: EARLIER },
      { ...DEMO, name: 'second', number: 5, item_key: 'row', marked_at: EARLIER },
      { ...MOVED, number: 6, item_key: 'a', marked_at: LATER },
    ]);
    expect(await context.queryRows('select * from created_issue')).toEqual([
      { ...MOVED, number: 5, item_key: 'row', issue_number: 12, created_at: EARLIER },
    ]);
  });

  it('keeps what it has already', async () => {
    const repository = createRepository();
    await repository.addIssue({ ...MARK, issueNumber: 12 }, EARLIER);
    await repository.addIssue({ ...MARK, ...RENAMED, issueNumber: 13 }, LATER);
    await repository.move(DEMO, RENAMED);

    expect(await context.queryRows('select owner, marked_at from seen_mark')).toEqual([
      { owner: 'stranger', marked_at: LATER },
    ]);
    expect(await context.queryRows('select owner, issue_number from created_issue')).toEqual([
      { owner: 'stranger', issue_number: 13 },
    ]);
  });

  it('keeps everything when only the letter case is another', async () => {
    const repository = createRepository();
    await repository.addIssue({ ...MARK, issueNumber: 12 }, EARLIER);
    await repository.move(DEMO, OTHER_CASE);

    expect(await repository.findMarkList([DEMO])).toEqual([MARK]);
    expect(await repository.findIssueList(MARK)).toHaveLength(1);
  });
});
