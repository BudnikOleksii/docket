import { describe, expect, it } from 'vitest';

import { markRow } from './mark-row';

const MARKED = 5;
const BEFORE = 4;
const AFTER = 6;
const OF_OTHER_DAY = 3;
const ADDRESS = { owner: 'OWNER', repo: 'supertool', number: '5' };
const OTHER_REPOSITORY = { owner: 'owner', name: 'docket' };

const preparePullRequest = (
  number: number,
  repository = { owner: 'owner', name: 'supertool' },
) => ({
  repository,
  number,
  title: `title ${number}`,
});

const QUESTION_REASON = { code: 'QUESTION_NOT_ANSWERED', questionCount: 3, tickedCount: 0 };
const NOTICE = { code: 'USER_CAN_NOTICE' };
const ROW = { ...preparePullRequest(MARKED), reasonList: [QUESTION_REASON, NOTICE] };
const OTHER_ROW = {
  ...preparePullRequest(MARKED, OTHER_REPOSITORY),
  reasonList: [QUESTION_REASON],
};
const QUIET_BEFORE = { ...preparePullRequest(BEFORE), isSeen: false };
const QUIET_AFTER = { ...preparePullRequest(AFTER), isSeen: true };
const OTHER_DAY = {
  date: '2026-12-23',
  mergedCount: 1,
  rowList: [{ ...preparePullRequest(OF_OTHER_DAY), reasonList: [NOTICE] }],
  quietList: [],
};
const DAY = {
  date: '2026-12-24',
  mergedCount: 4,
  rowList: [ROW, OTHER_ROW],
  quietList: [QUIET_BEFORE, QUIET_AFTER],
};
const QUEUE = { waitingList: [], dayList: [DAY, OTHER_DAY] };

describe('markRow', () => {
  it('counts the ticks of this row only', () => {
    const queue = markRow(QUEUE, { address: ADDRESS, state: { isSeen: false, tickedCount: 2 } });

    expect(queue).toEqual({
      waitingList: [],
      dayList: [
        {
          ...DAY,
          rowList: [
            { ...ROW, reasonList: [{ ...QUESTION_REASON, tickedCount: 2 }, NOTICE] },
            OTHER_ROW,
          ],
        },
        OTHER_DAY,
      ],
    });
  });

  it('moves a seen row to its number in the quiet line of its day, without its reasons', () => {
    const queue = markRow(QUEUE, { address: ADDRESS, state: { isSeen: true, tickedCount: 3 } });

    expect(queue.dayList).toEqual([
      {
        date: '2026-12-24',
        mergedCount: 4,
        rowList: [OTHER_ROW],
        quietList: [QUIET_BEFORE, { ...preparePullRequest(MARKED), isSeen: true }, QUIET_AFTER],
      },
      OTHER_DAY,
    ]);
  });

  it.each([
    { name: 'that is not in the queue', number: '9', isSeen: true },
    { name: 'that comes back, which only the API can show', number: '6', isSeen: false },
  ])('changes nothing for a row $name', ({ number, isSeen }) => {
    expect(
      markRow(QUEUE, { address: { ...ADDRESS, number }, state: { isSeen, tickedCount: 0 } }),
    ).toEqual(QUEUE);
  });
});
