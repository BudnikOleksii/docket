/** Runs the tasks of one key one after the other. */
export class TaskQueue {
  private readonly lastByKey = new Map<string, Promise<void>>();

  async run<T>(key: string, task: () => Promise<T>): Promise<T> {
    const running = TaskQueue.runAfter(this.lastByKey.get(key), task);
    const ended = running.then(
      () => undefined,
      () => undefined,
    );
    this.lastByKey.set(key, ended);

    try {
      return await running;
    } finally {
      if (this.lastByKey.get(key) === ended) {
        this.lastByKey.delete(key);
      }
    }
  }

  /** The last task of each key waits for the ones before it. */
  async waitForAll(): Promise<void> {
    await Promise.all(this.lastByKey.values());
  }

  private static async runAfter<T>(
    previous: Promise<void> | undefined,
    task: () => Promise<T>,
  ): Promise<T> {
    await previous;

    return task();
  }
}
