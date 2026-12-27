import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { SeenRepository } from '../../src/modules/seen/seen.repository';
import { useLiveApp } from '../helpers/live-app';

const DEMO = { owner: 'owner', name: 'demo' };
const MARK = { ...DEMO, number: 5, itemKey: 'row' };
const OTHER_CASE = { owner: 'Owner', name: 'DEMO' };
const EARLIER = new Date('2026-12-24T13:00:00Z');
const LATER = new Date('2026-12-24T13:00:01Z');

const context = useLiveApp();

describe('SeenRepository', () => {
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
