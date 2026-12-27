import { HttpException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import type { QueueService } from '../queue/queue.service';
import type { SeenService } from '../seen/seen.service';

import { MarkService } from './mark.service';

const REPOSITORY = { owner: 'owner', name: 'demo', readAt: null, failure: null };
const ADDRESS = { owner: 'Owner', repo: 'Demo', number: '5' };
const ITEM = { owner: 'owner', name: 'demo', number: 5 };
const REASON_LIST = [{ code: 'MERGED_PAST_REVIEW' }];
const OPEN = { kind: 'OPEN' };
const QUIET = { kind: 'MERGED', pullRequest: { number: 5 }, reasonList: [], questionList: [] };
const ROW = { ...QUIET, reasonList: REASON_LIST };
const ROW_WITH_QUESTIONS = { ...ROW, questionList: [{ key: 'a' }, { key: 'b' }] };
const SHARED_REFUSAL_LIST = [
  {
    name: 'an unknown number',
    state: undefined,
    itemKey: 'row',
    status: 404,
    code: 'ITEM_NOT_KNOWN',
  },
  {
    name: 'an open issue',
    state: { kind: 'OPEN_ISSUE' },
    itemKey: 'row',
    status: 404,
    code: 'ITEM_NOT_KNOWN',
  },
  { name: 'an open one', state: OPEN, itemKey: 'unknown', status: 409, code: 'NOT_MERGED' },
  { name: 'a quiet one', state: QUIET, itemKey: 'row', status: 409, code: 'NOT_A_ROW' },
  {
    name: 'a quiet one with an unknown key',
    state: QUIET,
    itemKey: 'unknown',
    status: 409,
    code: 'NOT_A_ROW',
  },
  { name: 'an unknown key', state: ROW, itemKey: 'a', status: 404, code: 'KEY_NOT_KNOWN' },
  {
    name: 'an unknown key next to questions',
    state: ROW_WITH_QUESTIONS,
    itemKey: 'c',
    status: 404,
    code: 'KEY_NOT_KNOWN',
  },
];

const prepareService = (answer: unknown) => {
  const findStoredItem = vi.fn(async () => answer);
  const seenService = { add: vi.fn(), remove: vi.fn(), removeAll: vi.fn() };

  return {
    findStoredItem,
    seenService,
    service: new MarkService(
      { findStoredItem } as unknown as QueueService,
      seenService as unknown as SeenService,
    ),
  };
};

const getRefusal = async (promise: Promise<void>) => {
  const error = await promise.catch((error_: unknown) => error_);

  expect(error).toBeInstanceOf(HttpException);

  return {
    status: (error as HttpException).getStatus(),
    answer: (error as HttpException).getResponse(),
  };
};

describe('a mark', () => {
  it.each([
    { name: 'a question', state: ROW_WITH_QUESTIONS, itemKey: 'b' },
    { name: 'a whole row without questions', state: ROW, itemKey: 'row' },
  ])('is stored for $name', async ({ state, itemKey }) => {
    const { findStoredItem, seenService, service } = prepareService({
      repository: REPOSITORY,
      state,
    });
    await service.mark({ ...ADDRESS, itemKey });

    expect(findStoredItem).toHaveBeenCalledWith({ owner: 'Owner', name: 'Demo', number: '5' });
    expect(seenService.add).toHaveBeenCalledWith({ ...ITEM, itemKey });
  });

  it.each([
    ...SHARED_REFUSAL_LIST,
    {
      name: 'a whole row with questions',
      state: ROW_WITH_QUESTIONS,
      itemKey: 'row',
      status: 409,
      code: 'HAS_QUESTIONS',
    },
  ])('is refused for $name', async ({ state, itemKey, status, code }) => {
    const { seenService, service } = prepareService({ repository: REPOSITORY, state });

    expect(await getRefusal(service.mark({ ...ADDRESS, itemKey }))).toEqual({
      status,
      answer: { code },
    });
    expect(seenService.add).not.toHaveBeenCalled();
  });

  it('is refused in a repository that Docket does not read', async () => {
    expect(
      await getRefusal(prepareService(undefined).service.mark({ ...ADDRESS, itemKey: 'row' })),
    ).toEqual({ status: 404, answer: { code: 'ITEM_NOT_KNOWN' } });
  });
});

describe('taking a mark back', () => {
  it('removes the tick of one question', async () => {
    const { seenService, service } = prepareService({
      repository: REPOSITORY,
      state: ROW_WITH_QUESTIONS,
    });
    await service.unmark({ ...ADDRESS, itemKey: 'a' });

    expect(seenService.remove).toHaveBeenCalledWith({ ...ITEM, itemKey: 'a' });
    expect(seenService.removeAll).not.toHaveBeenCalled();
  });

  it.each([
    { name: 'with questions', state: ROW_WITH_QUESTIONS },
    { name: 'without questions', state: ROW },
  ])('of a whole row $name removes all its marks', async ({ state }) => {
    const { seenService, service } = prepareService({ repository: REPOSITORY, state });
    await service.unmark({ ...ADDRESS, itemKey: 'row' });

    expect(seenService.removeAll).toHaveBeenCalledWith(ITEM);
    expect(seenService.remove).not.toHaveBeenCalled();
  });

  it.each(SHARED_REFUSAL_LIST)('is refused for $name', async ({ state, itemKey, status, code }) => {
    const { seenService, service } = prepareService({ repository: REPOSITORY, state });

    expect(await getRefusal(service.unmark({ ...ADDRESS, itemKey }))).toEqual({
      status,
      answer: { code },
    });
    expect(seenService.remove).not.toHaveBeenCalled();
    expect(seenService.removeAll).not.toHaveBeenCalled();
  });
});
