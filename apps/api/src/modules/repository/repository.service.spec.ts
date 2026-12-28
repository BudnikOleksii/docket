import type { HttpException } from '@nestjs/common';

import { describe, expect, it, vi } from 'vitest';

import type { GitHubService } from '../github/github.service';

import { RepositoryService } from './repository.service';

const DEMO = { owner: 'owner', name: 'demo' };
const ADDED = { ...DEMO, readAt: '2026-12-24T13:00:00.000Z', failure: null };
const NOW = new Date('2026-12-24T13:00:00Z');
const EIGHT_DAYS_AGO = new Date('2026-12-16T13:00:00Z');
const NOTHING = { repository: null, gitHubFailureCode: null };

const createService = (changes: Partial<Record<keyof GitHubService, unknown>>): RepositoryService =>
  new RepositoryService({ getNow: () => NOW, ...changes } as unknown as GitHubService);

const getRefusal = async (change: Promise<unknown>) => {
  const error = await change.then(
    () => undefined,
    (error_: HttpException) => error_,
  );

  return { status: error?.getStatus(), answer: error?.getResponse() };
};

describe('RepositoryService', () => {
  it.each([true, false])('lists what is kept, recorded: %s', async (isRecorded) => {
    const service = createService({
      checkIsRecorded: () => isRecorded,
      findCheckedList: async () => [ADDED],
    });

    expect(await service.list()).toEqual({ isRecorded, repositoryList: [ADDED] });
  });

  it('adds with the window of the queue', async () => {
    const addRepository = vi.fn(async () => ({ repository: ADDED }));

    expect(await createService({ addRepository }).add(DEMO)).toBe(ADDED);
    expect(addRepository).toHaveBeenCalledWith({ ...DEMO, mergedSince: EIGHT_DAYS_AGO });
  });

  it.each([
    { status: 409, refusal: { ...NOTHING, code: 'RECORDED_DATA' } },
    { status: 409, refusal: { ...NOTHING, code: 'ALREADY_LISTED', repository: DEMO } },
    {
      status: 502,
      refusal: { ...NOTHING, code: 'GITHUB_FAILED', gitHubFailureCode: 'ACCESS_DENIED' },
    },
  ])('refuses an adding with $status and $refusal.code', async ({ status, refusal }) => {
    const service = createService({ addRepository: async () => ({ refusal }) });

    expect(await getRefusal(service.add(DEMO))).toEqual({ status, answer: refusal });
  });

  it('removes, or refuses it', async () => {
    const removeRepository = vi.fn(async () => undefined);
    const refusal = { ...NOTHING, code: 'RECORDED_DATA' };

    expect(await createService({ removeRepository }).remove(DEMO)).toBeUndefined();
    expect(removeRepository).toHaveBeenCalledWith(DEMO);
    expect(
      await getRefusal(createService({ removeRepository: async () => refusal }).remove(DEMO)),
    ).toEqual({ status: 409, answer: refusal });
  });
});
