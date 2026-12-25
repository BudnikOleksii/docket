import { setTimeout as wait } from 'node:timers/promises';
import { describe, expect, it } from 'vitest';

import { mapWithLimit } from './map-with-limit';

const LIMIT = 2;
const INPUT_LIST = ['a', 'b', 'c', 'd', 'e'];
const STEP_MS = 20;

describe('mapWithLimit', () => {
  it('converts everything and never runs more than the limit at a time', async () => {
    let running = 0;
    let mostRunning = 0;
    const outputList = await mapWithLimit({
      inputList: INPUT_LIST,
      limit: LIMIT,
      convert: async (input) => {
        running += 1;
        mostRunning = Math.max(mostRunning, running);
        await wait(1);
        running -= 1;

        return input;
      },
    });

    expect(outputList.toSorted()).toEqual(INPUT_LIST);
    expect(mostRunning).toBe(LIMIT);
  });

  it('throws the first failure after the running ones ended and starts no other one', async () => {
    const endedList: string[] = [];
    const startedList: string[] = [];
    const mapped = mapWithLimit({
      inputList: INPUT_LIST,
      limit: LIMIT,
      convert: async (input) => {
        startedList.push(input);
        await wait(INPUT_LIST.indexOf(input) * STEP_MS);
        endedList.push(input);

        throw new Error(`failure ${input}`);
      },
    });

    await expect(mapped).rejects.toThrow('failure a');
    expect(startedList).toEqual(['a', 'b']);
    expect(endedList).toEqual(['a', 'b']);
  });
});
