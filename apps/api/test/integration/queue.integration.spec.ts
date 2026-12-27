import { describe, expect, it } from 'vitest';

import type { QueueResponseDto } from '../../src/modules/queue/dtos/queue-response.dto';

import { useLiveApp } from '../helpers/live-app';

const CLOSED_PORT_URL = 'postgres://test:test@127.0.0.1:1/test';
const NOTICE = 'USER_CAN_NOTICE';
const QUESTION = 'QUESTION_NOT_ANSWERED';

const RECORDED_WAITING_LIST = [
  {
    repository: { owner: 'owner', name: 'supertool' },
    number: 229,
    title: "fix(afk): carry out the owner's comments on the pull request of a story (SDD-12)",
    url: 'https://github.com/owner/supertool/pull/229',
    waitingSince: '2026-12-24T12:17:17Z',
    reason: {
      code: 'APPROVAL_NEEDED',
      riskyLineCount: 325,
      riskyKindList: ['AGENT_RULES'],
      riskyDirectoryList: [],
    },
  },
  {
    repository: { owner: 'owner', name: 'supertool' },
    number: 230,
    title: 'The import screen reads well on a phone',
    url: 'https://github.com/owner/supertool/issues/230',
    waitingSince: '2026-12-24T12:41:38Z',
    reason: {
      code: 'AGENT_STOPPED',
      itemIdList: ['A2'],
      reportSentence: "This story waits for the owner's decision on `A2`.",
    },
  },
];

const summarize = ({ dayList }: QueueResponseDto) =>
  dayList.map(({ date, mergedCount, rowList, quietList }) => ({
    date,
    mergedCount,
    rowList: rowList.map(({ number, reasonList }) => ({
      number,
      reasonList: reasonList.map((reason) =>
        'questionCount' in reason ? `${reason.code} ${reason.questionCount}` : reason.code,
      ),
    })),
    quietList: quietList.map(({ number, isSeen }) => ({ number, isSeen })),
  }));

const { startRecorded } = useLiveApp();

const fetchQueue = async (timeZone: string): Promise<QueueResponseDto> => {
  const app = await startRecorded();

  return app.fetchQueue(timeZone);
};

describe('GET /api/queue', () => {
  it('returns the recorded days', async () => {
    expect(summarize(await fetchQueue('Europe/Kyiv'))).toEqual([
      {
        date: '2026-12-24',
        mergedCount: 4,
        rowList: [
          { number: 226, reasonList: [NOTICE] },
          { number: 228, reasonList: [NOTICE] },
        ],
        quietList: [
          { number: 222, isSeen: false },
          { number: 224, isSeen: false },
        ],
      },
      {
        date: '2026-12-23',
        mergedCount: 7,
        rowList: [
          { number: 190, reasonList: [`${QUESTION} 8`, NOTICE] },
          { number: 195, reasonList: [`${QUESTION} 7`, NOTICE] },
          { number: 196, reasonList: [`${QUESTION} 10`, NOTICE] },
          { number: 201, reasonList: [`${QUESTION} 3`, NOTICE] },
          { number: 203, reasonList: [`${QUESTION} 2`, NOTICE] },
          { number: 204, reasonList: [NOTICE] },
        ],
        quietList: [{ number: 219, isSeen: false }],
      },
      {
        date: '2026-12-22',
        mergedCount: 2,
        rowList: [{ number: 131, reasonList: ['MERGED_PAST_REVIEW'] }],
        quietList: [{ number: 165, isSeen: false }],
      },
    ]);
  });

  it('returns the pull request and the values of its reasons', async () => {
    const { dayList } = await fetchQueue('Europe/Kyiv');

    expect(dayList[1]?.rowList[2]).toEqual({
      repository: { owner: 'owner', name: 'supertool' },
      number: 196,
      title: expect.any(String),
      url: 'https://github.com/owner/supertool/pull/196',
      mergedAt: '2026-12-23T07:08:04Z',
      reasonList: [
        {
          code: QUESTION,
          questionCount: 10,
          tickedCount: 0,
          firstQuestion: 'The form of a category offers only main categories as parents.',
        },
        { code: NOTICE, capabilityList: ['categories', 'settings'] },
      ],
    });
  });

  it('names the recorded repository, the time of the recording and what waits, the oldest first', async () => {
    const { repositoryList, waitingList } = await fetchQueue('Europe/Kyiv');

    expect(waitingList).toEqual(RECORDED_WAITING_LIST);

    expect(repositoryList).toEqual([
      { owner: 'owner', name: 'supertool', readAt: '2026-12-24T13:00:00Z', failure: null },
    ]);
  });

  it('puts a merge on the day of the time zone of the request', async () => {
    const dayList = summarize(await fetchQueue('America/New_York'));
    const day = dayList.find(({ date }) => date === '2026-12-22');

    expect(day?.rowList).toContainEqual({ number: 190, reasonList: [`${QUESTION} 8`, NOTICE] });
  });

  it.each(['?timeZone=Mars/Base', '?timeZone=', '', '?timeZone=UTC&timeZone=UTC'])(
    'answers 400 to the query "%s"',
    async (query) => {
      const app = await startRecorded();

      expect(await app.fetchPath({ path: `/api/queue${query}` })).toMatchObject({ status: 400 });
    },
  );

  it('answers with an error when the database does not', async () => {
    const app = await startRecorded(CLOSED_PORT_URL);

    expect(await app.fetchPath({ path: '/api/queue?timeZone=UTC' })).toMatchObject({ status: 500 });
  });
});
