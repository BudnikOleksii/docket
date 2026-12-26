import { setTimeout as wait } from 'node:timers/promises';
import { describe, expect, it } from 'vitest';

import { TaskQueue } from './task-queue';

const TASK_MS = 5;
const LAST_INDEX = -1;

const prepareTask = (stepList: string[], name: string) => async (): Promise<string> => {
  stepList.push(`${name} starts`);
  await wait(TASK_MS);
  stepList.push(`${name} ends`);

  return name;
};

describe('TaskQueue', () => {
  it('runs the tasks of one key one after the other and gives each its own answer', async () => {
    const queue = new TaskQueue();
    const stepList: string[] = [];

    expect(
      await Promise.all(
        ['a', 'b', 'c'].map(async (name) => queue.run('key', prepareTask(stepList, name))),
      ),
    ).toEqual(['a', 'b', 'c']);
    expect(stepList).toEqual(['a starts', 'a ends', 'b starts', 'b ends', 'c starts', 'c ends']);
  });

  it('does not wait for another key', async () => {
    const queue = new TaskQueue();
    const stepList: string[] = [];
    await Promise.all(['a', 'b'].map(async (name) => queue.run(name, prepareTask(stepList, name))));

    expect(stepList.filter((step) => step.endsWith('starts'))).toEqual(['a starts', 'b starts']);
  });

  it('goes on after a failure, which only its own caller gets', async () => {
    const queue = new TaskQueue();
    const failed = queue.run('key', async () => {
      throw new Error('broken');
    });
    const next = queue.run('key', async () => 'next');

    await expect(failed).rejects.toThrow('broken');
    expect(await next).toBe('next');
  });

  it('waits for everything that runs or waits for its turn', async () => {
    const queue = new TaskQueue();
    const stepList: string[] = [];
    const taskList = ['a', 'b'].map(async (name) => queue.run('key', prepareTask(stepList, name)));
    await queue.waitForAll();

    expect(stepList.at(LAST_INDEX)).toBe('b ends');

    await Promise.all(taskList);
    await queue.waitForAll();
  });
});
