import type { NestExpressApplication } from '@nestjs/platform-express';

import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { QueueResponseDto } from '../../src/modules/queue/dtos/queue-response.dto';

import { AppModule } from '../../src/app/app.module';
import { configureApplication } from '../../src/app/configure-application';
import { ENV } from '../../src/app/env.schema';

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
    quietList: quietList.map(({ number }) => ({ number })),
  }));

describe('GET /api/queue', () => {
  let app: NestExpressApplication | undefined = undefined;
  let url = '';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ENV)
      .useValue({ DOCKET_GITHUB: 'fixture', PORT: 0, DATABASE_URL: CLOSED_PORT_URL })
      .compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApplication(app);
    await app.listen(0, '127.0.0.1');
    url = `${await app.getUrl()}/api/queue`;
  });

  afterAll(async () => {
    await app?.close();
  });

  const fetchQueue = async (timeZone: string): Promise<QueueResponseDto> => {
    const response = await fetch(`${url}?${new URLSearchParams({ timeZone })}`);

    expect(response).toMatchObject({ status: 200 });

    return (await response.json()) as QueueResponseDto;
  };

  it('returns the recorded days', async () => {
    expect(summarize(await fetchQueue('Europe/Kyiv'))).toEqual([
      {
        date: '2026-12-24',
        mergedCount: 4,
        rowList: [
          { number: 226, reasonList: [NOTICE] },
          { number: 228, reasonList: [NOTICE] },
        ],
        quietList: [{ number: 222 }, { number: 224 }],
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
        quietList: [{ number: 219 }],
      },
      {
        date: '2026-12-22',
        mergedCount: 2,
        rowList: [{ number: 131, reasonList: ['MERGED_PAST_REVIEW'] }],
        quietList: [{ number: 165 }],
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
      const response = await fetch(`${url}${query}`);

      expect(response).toMatchObject({ status: 400 });
    },
  );
});
