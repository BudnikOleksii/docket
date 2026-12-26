import type { HttpException } from '@nestjs/common';

import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LabelState } from '@docket/config/src/decision/label-state';

import type { GitHubService } from '../github/github.service';
import type { QueueService } from '../queue/queue.service';
import type { DecisionRepository } from './decision.repository';

import { DecisionService } from './decision.service';

type ApprovalCase = ReturnType<QueueService['getApprovalCase']>;

const HEAD = '98b3f4cbbbeb24f8336597e57186ec8e37f265f7';
const NEW_HEAD = '9af65c453c1fc78398359d525e5137d1abd23091';
const REQUEST = { owner: 'Owner', repo: 'demo', number: '5', headSha: HEAD };
const REPOSITORY = { owner: 'owner', name: 'demo' };
const NOW = new Date('2026-12-24T13:00:00Z');
const DECISION_ID = 7;
const LAST_INDEX = -1;

class FailureError extends Error {
  override name = 'FailureError';
}

interface Reading {
  /** What is asked for the head gives; nothing for a pull request that is not there. */
  head?: string | undefined;
  isMissing?: boolean;
  isOpen?: boolean;
  /** What the read of the parts gives, when it is another one. */
  readHead?: string;
  approvalCase?: ApprovalCase;
  labelState?: LabelState;
  failure?: Error;
  partFailure?: Error;
}

interface Write {
  labelState: LabelState;
  failure?: Error;
}

interface Script {
  readingList: Reading[];
  removal?: Write;
  addition?: Write;
  store?: () => Promise<void>;
}

const FAILURE = new FailureError('ACCESS_DENIED');
const APPROVED: Reading = { approvalCase: 'APPROVED', labelState: 'SET' };

/** A pull request made by hand: its answers are given in advance, and it writes down each step. */
const startService = ({
  readingList,
  removal = { labelState: 'NOT_SET' },
  addition = { labelState: 'SET' },
  store = async () => undefined,
}: Script) => {
  const stepList: string[] = [];
  const restList = [...readingList];
  let reading: Reading = {};
  const pullRequest = {
    repository: REPOSITORY,
    headSha: null as string | null,
    labelState: 'NOT_KNOWN' as LabelState,
    readHead: async () => {
      stepList.push('head');
      reading = restList.shift() ?? {};
      const { head = HEAD, isOpen = true, labelState = 'NOT_SET', failure, isMissing } = reading;

      if (failure !== undefined) {
        throw failure;
      }

      if (isMissing === true) {
        return undefined;
      }

      Object.assign(pullRequest, { headSha: head, labelState });

      return { headSha: head, isOpen };
    },
    read: async () => {
      stepList.push('read');

      if (reading.partFailure !== undefined) {
        throw reading.partFailure;
      }

      pullRequest.headSha = reading.readHead ?? HEAD;

      return { pullRequest: { headSha: pullRequest.headSha }, rules: {} };
    },
    removeApproved: async () => {
      stepList.push('remove');
      pullRequest.labelState = removal.labelState;

      if (removal.failure !== undefined) {
        throw removal.failure;
      }
    },
    addApproved: async () => {
      stepList.push('add');
      pullRequest.labelState = addition.labelState;

      if (addition.failure !== undefined) {
        throw addition.failure;
      }
    },
    store: async () => {
      stepList.push('store');
      await store();
    },
  };
  const gitHubService = {
    changePullRequest: vi.fn(
      async ({ name }: { name: string }, change: (value: typeof pullRequest) => Promise<unknown>) =>
        name === REPOSITORY.name ? change(pullRequest) : undefined,
    ),
    getFailureCode: (error: unknown) => (error instanceof FailureError ? error.message : undefined),
  };
  const queueService = { getApprovalCase: () => reading.approvalCase ?? 'NEEDED' };
  const decisionRepository = {
    startApproval: vi.fn(async () => {
      stepList.push('start');

      return DECISION_ID;
    }),
    finishApproval: vi.fn(async () => undefined),
  };
  const service = new DecisionService(
    gitHubService as unknown as GitHubService,
    queueService as unknown as QueueService,
    decisionRepository as unknown as DecisionRepository,
  );

  return { service, stepList, decisionRepository, gitHubService };
};

const getRefusal = async (answer: Promise<unknown>) =>
  answer.then(
    () => undefined,
    (error: HttpException) => ({ status: error.getStatus(), body: error.getResponse() }),
  );

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('an approval', () => {
  it('adds the label, checks it and keeps the reading', async () => {
    const { service, stepList, decisionRepository } = startService({
      readingList: [{}, APPROVED],
    });

    expect(await service.approve(REQUEST)).toEqual({ headSha: HEAD });
    expect(stepList).toEqual(['start', 'head', 'read', 'add', 'head', 'read', 'store']);
    expect(decisionRepository.startApproval).toHaveBeenCalledWith({
      ...REPOSITORY,
      number: 5,
      headSha: HEAD,
      startedAt: NOW,
    });
    expect(decisionRepository.finishApproval).toHaveBeenCalledWith(DECISION_ID, undefined);
  });

  it('removes an old label first', async () => {
    const { service, stepList } = startService({ readingList: [{ labelState: 'SET' }, APPROVED] });
    await service.approve(REQUEST);

    expect(stepList).toEqual(['start', 'head', 'read', 'remove', 'add', 'head', 'read', 'store']);
  });
});

describe('a refusal before the first write', () => {
  it.each<{ name: string; reading: Reading; status: number; body: object; stepCount: number }>([
    {
      name: 'another head',
      reading: { head: NEW_HEAD, isOpen: false, labelState: 'SET' },
      status: 409,
      body: { code: 'HEAD_MOVED', headSha: NEW_HEAD, labelState: 'SET' },
      stepCount: 2,
    },
    {
      name: 'a closed one',
      reading: { isOpen: false },
      status: 409,
      body: { code: 'CLOSED' },
      stepCount: 2,
    },
    {
      name: 'a head that moved while the parts were read',
      reading: { readHead: NEW_HEAD },
      status: 409,
      body: { code: 'HEAD_MOVED', headSha: NEW_HEAD },
      stepCount: 3,
    },
    {
      name: 'no passed review',
      reading: { approvalCase: 'NOT_REVIEWED' },
      status: 409,
      body: { code: 'NOT_REVIEWED' },
      stepCount: 3,
    },
    {
      name: 'nothing to approve',
      reading: { approvalCase: 'NOTHING' },
      status: 409,
      body: { code: 'NOTHING_TO_APPROVE' },
      stepCount: 3,
    },
    {
      name: 'an approval that is there',
      reading: APPROVED,
      status: 409,
      body: { code: 'NOTHING_TO_APPROVE', labelState: 'SET' },
      stepCount: 3,
    },
    {
      name: 'no such pull request',
      reading: { isMissing: true },
      status: 404,
      body: { code: 'ITEM_NOT_KNOWN', headSha: null, labelState: 'NOT_KNOWN' },
      stepCount: 2,
    },
    {
      name: 'a head that cannot be read',
      reading: { failure: FAILURE },
      status: 502,
      body: {
        code: 'GITHUB_FAILED',
        headSha: null,
        labelState: 'NOT_KNOWN',
        gitHubFailureCode: 'ACCESS_DENIED',
      },
      stepCount: 2,
    },
    {
      name: 'parts that cannot be read',
      reading: { partFailure: FAILURE },
      status: 502,
      body: { code: 'GITHUB_FAILED', gitHubFailureCode: 'ACCESS_DENIED' },
      stepCount: 3,
    },
  ])('names $name', async ({ reading, status, body, stepCount }) => {
    const { service, stepList, decisionRepository } = startService({ readingList: [reading] });
    const expected = { headSha: HEAD, labelState: 'NOT_SET', gitHubFailureCode: null, ...body };

    expect(await getRefusal(service.approve(REQUEST))).toEqual({ status, body: expected });
    expect(stepList).toEqual(['start', 'head', 'read'].slice(0, stepCount));
    expect(decisionRepository.finishApproval).toHaveBeenCalledWith(
      DECISION_ID,
      'code' in body ? body.code : undefined,
    );
  });

  it.each([
    { number: 'abc' },
    { number: '0' },
    { number: '-5' },
    { number: '5.0' },
    { number: '05' },
    { number: '2147483648' },
    { repo: 'other' },
  ])('is no attempt for the address %j', async (address) => {
    const { service, stepList } = startService({ readingList: [] });

    expect(await getRefusal(service.approve({ ...REQUEST, ...address }))).toEqual({
      status: 404,
      body: {
        code: 'ITEM_NOT_KNOWN',
        headSha: null,
        labelState: 'NOT_KNOWN',
        gitHubFailureCode: null,
      },
    });
    expect(stepList).toEqual([]);
  });

  it('is the removal of an old label that GitHub refuses', async () => {
    const { service, stepList } = startService({
      readingList: [{ labelState: 'SET' }],
      removal: { labelState: 'SET', failure: FAILURE },
    });

    expect(await getRefusal(service.approve(REQUEST))).toMatchObject({
      status: 502,
      body: { code: 'GITHUB_FAILED', labelState: 'SET', gitHubFailureCode: 'ACCESS_DENIED' },
    });
    expect(stepList).toEqual(['start', 'head', 'read', 'remove']);
  });
});

describe('after the label was sent', () => {
  const WRITTEN_STEP_LIST = ['start', 'head', 'read', 'add'];

  it.each<{ name: string; reading: Reading; status: number; body: object; readCount: number }>([
    {
      name: 'the head moved',
      reading: { head: NEW_HEAD, labelState: 'SET' },
      status: 409,
      body: { code: 'HEAD_MOVED', headSha: NEW_HEAD },
      readCount: 1,
    },
    {
      name: 'the head moved while the parts were read',
      reading: { readHead: NEW_HEAD, labelState: 'SET' },
      status: 409,
      body: { code: 'HEAD_MOVED', headSha: NEW_HEAD },
      readCount: 2,
    },
    {
      name: 'it was merged',
      reading: { isOpen: false, labelState: 'SET' },
      status: 409,
      body: { code: 'CLOSED' },
      readCount: 1,
    },
    {
      name: 'the label does not count',
      reading: { approvalCase: 'NEEDED', labelState: 'SET' },
      status: 409,
      body: { code: 'APPROVAL_NOT_VALID' },
      readCount: 2,
    },
    {
      name: 'a later review asks for changes',
      reading: { approvalCase: 'NOT_REVIEWED', labelState: 'SET' },
      status: 409,
      body: { code: 'NOT_REVIEWED' },
      readCount: 2,
    },
    {
      name: 'the head cannot be read',
      reading: { failure: FAILURE },
      status: 502,
      body: { code: 'GITHUB_FAILED', gitHubFailureCode: 'ACCESS_DENIED' },
      readCount: 1,
    },
    {
      name: 'the parts cannot be read',
      reading: { labelState: 'SET', partFailure: FAILURE },
      status: 502,
      body: { code: 'GITHUB_FAILED', gitHubFailureCode: 'ACCESS_DENIED' },
      readCount: 2,
    },
  ])('removes it when $name', async ({ reading, status, body, readCount }) => {
    const { service, stepList } = startService({ readingList: [{}, reading] });
    const expected = { headSha: HEAD, labelState: 'NOT_SET', gitHubFailureCode: null, ...body };

    expect(await getRefusal(service.approve(REQUEST))).toEqual({ status, body: expected });
    expect(stepList).toEqual([
      ...WRITTEN_STEP_LIST,
      ...['head', 'read'].slice(0, readCount),
      'remove',
    ]);
  });

  it.each<{ name: string; addition: Write; removal?: Write; labelState: string; steps: string[] }>([
    {
      name: 'a clear refusal leaves nothing to remove',
      addition: { labelState: 'NOT_SET', failure: FAILURE },
      labelState: 'NOT_SET',
      steps: [],
    },
    {
      name: 'no answer: it is removed, because it may be there',
      addition: { labelState: 'NOT_KNOWN', failure: FAILURE },
      labelState: 'NOT_SET',
      steps: ['remove'],
    },
    {
      name: 'no answer to both',
      addition: { labelState: 'NOT_KNOWN', failure: FAILURE },
      removal: { labelState: 'NOT_KNOWN', failure: new FailureError('LIMIT_REACHED') },
      labelState: 'NOT_KNOWN',
      steps: ['remove'],
    },
  ])('says what GitHub refused: $name', async ({ addition, removal, labelState, steps }) => {
    const { service, stepList } = startService({
      readingList: [{}],
      addition,
      ...(removal === undefined ? {} : { removal }),
    });

    expect(await getRefusal(service.approve(REQUEST))).toMatchObject({
      status: 502,
      body: { code: 'GITHUB_FAILED', labelState, gitHubFailureCode: 'ACCESS_DENIED' },
    });
    expect(stepList).toEqual([...WRITTEN_STEP_LIST, ...steps]);
  });

  it('says that the removal was refused', async () => {
    const { service } = startService({
      readingList: [{}, { head: NEW_HEAD, labelState: 'SET' }],
      removal: { labelState: 'SET', failure: FAILURE },
    });

    expect(await getRefusal(service.approve(REQUEST))).toEqual({
      status: 409,
      body: {
        code: 'HEAD_MOVED',
        headSha: NEW_HEAD,
        labelState: 'SET',
        gitHubFailureCode: 'ACCESS_DENIED',
      },
    });
  });

  it('removes it after an error of its own too, which stays an error', async () => {
    const { service, stepList, decisionRepository } = startService({
      readingList: [{}, { partFailure: new Error('broken') }],
    });

    await expect(service.approve(REQUEST)).rejects.toThrow('broken');
    expect(stepList.at(LAST_INDEX)).toBe('remove');
    expect(decisionRepository.finishApproval).not.toHaveBeenCalled();
  });
});

const mockLog = () => vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

describe('the database', () => {
  it('stops the attempt when it cannot be written down', async () => {
    const { service, stepList, decisionRepository } = startService({ readingList: [{}] });
    decisionRepository.startApproval.mockRejectedValue(new Error('no database'));

    await expect(service.approve(REQUEST)).rejects.toThrow('no database');
    expect(stepList).toEqual([]);
  });

  it('does not change the answer of GitHub when the result cannot be written', async () => {
    const error = mockLog();
    const { service, decisionRepository } = startService({ readingList: [{}, APPROVED] });
    decisionRepository.finishApproval.mockRejectedValue(new Error('no database'));

    expect(await service.approve(REQUEST)).toEqual({ headSha: HEAD });
    expect(error).toHaveBeenCalledWith(
      'owner/demo#5: the result of the decision 7 cannot be stored',
    );
  });

  it('does not change the answer of GitHub when the reading cannot be stored', async () => {
    const error = mockLog();
    const { service, decisionRepository } = startService({
      readingList: [{}, APPROVED],
      store: async () => {
        throw new Error('no database');
      },
    });

    expect(await service.approve(REQUEST)).toEqual({ headSha: HEAD });
    expect(error).toHaveBeenCalledWith(
      'owner/demo#5: it is approved on GitHub, but the new state cannot be stored',
    );
    expect(decisionRepository.finishApproval).toHaveBeenCalledWith(DECISION_ID, undefined);
  });
});
