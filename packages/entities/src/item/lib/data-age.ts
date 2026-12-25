interface ReadTime {
  readAt: string | null;
}

interface CheckIsJustReadOptions {
  readAt: Date;
  now: Date;
}

const MINUTE_MS = 60_000;
const EMPTY_LENGTH = 0;

/** A repository that was never read does not count. */
export const getOldestReadAt = (repositoryList: readonly ReadTime[]): Date | undefined => {
  const timeList = repositoryList.flatMap(({ readAt }) =>
    readAt === null ? [] : [new Date(readAt).getTime()],
  );

  return timeList.length === EMPTY_LENGTH ? undefined : new Date(Math.min(...timeList));
};

export const getLaterTime = (clock: Date, answeredAt: number): Date =>
  new Date(Math.max(clock.getTime(), answeredAt));

export const checkIsJustRead = ({ readAt, now }: CheckIsJustReadOptions): boolean =>
  now.getTime() - readAt.getTime() < MINUTE_MS;
