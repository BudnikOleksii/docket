import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SeenRepository } from './seen.repository';

import { SeenService } from './seen.service';

const NOW = new Date('2026-12-24T13:00:00Z');
const ITEM = { owner: 'owner', name: 'demo', number: 5 };
const ISSUE = { itemKey: 'row', issueNumber: 12 };
const MARK = { ...ITEM, itemKey: 'row' };

const prepareService = () => {
  const seenRepository = {
    findMarkList: vi.fn(async () => [MARK]),
    findIssueList: vi.fn(async () => [ISSUE]),
    add: vi.fn(),
    addIssue: vi.fn(),
    remove: vi.fn(),
    removeAll: vi.fn(),
    move: vi.fn(),
  };

  return { seenRepository, service: new SeenService(seenRepository as unknown as SeenRepository) };
};

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('SeenService', () => {
  it('stores a mark with the time of the API', async () => {
    const { seenRepository, service } = prepareService();
    await service.add(MARK);

    expect(seenRepository.add).toHaveBeenCalledWith(MARK, NOW);
  });

  it('lists marks, and removes one or all of an item', async () => {
    const { seenRepository, service } = prepareService();

    expect(await service.findMarkList([ITEM])).toEqual([MARK]);

    await service.remove(MARK);

    expect(seenRepository.remove).toHaveBeenCalledWith(MARK);
    expect(seenRepository.removeAll).not.toHaveBeenCalled();

    await service.removeAll(ITEM);

    expect(seenRepository.removeAll).toHaveBeenCalledWith(ITEM);
  });

  it('moves what is kept of a repository to its other name', async () => {
    const { seenRepository, service } = prepareService();
    const renamed = { owner: 'owner', name: 'renamed' };
    await service.move(ITEM, renamed);

    expect(seenRepository.move).toHaveBeenCalledWith(ITEM, renamed);
  });

  it('stores an issue with the time of the API and lists the ones of an item', async () => {
    const { seenRepository, service } = prepareService();
    await service.addIssue({ ...ITEM, ...ISSUE });

    expect(seenRepository.addIssue).toHaveBeenCalledWith({ ...ITEM, ...ISSUE }, NOW);
    expect(await service.findIssueList(ITEM)).toEqual([ISSUE]);
    expect(seenRepository.findIssueList).toHaveBeenCalledWith(ITEM);
  });
});
