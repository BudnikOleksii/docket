interface ReadTime {
  readAt: string;
}

interface CheckIsJustReadOptions {
  readAt: Date;
  now: Date;
}

const MINUTE_MS = 60_000;
const EMPTY_LENGTH = 0;

export const getOldestReadAt = (repositoryList: readonly ReadTime[]): Date | undefined =>
  repositoryList.length === EMPTY_LENGTH
    ? undefined
    : new Date(Math.min(...repositoryList.map(({ readAt }) => new Date(readAt).getTime())));

export const getLaterTime = (clock: Date, answeredAt: number): Date =>
  new Date(Math.max(clock.getTime(), answeredAt));

export const checkIsJustRead = ({ readAt, now }: CheckIsJustReadOptions): boolean =>
  now.getTime() - readAt.getTime() < MINUTE_MS;
