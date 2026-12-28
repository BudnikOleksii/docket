import type { GitHubError } from './github-error';

/**
 * The end of the latest limit that any request met since the start. It is stored with a repository
 * too, but an adding that failed has none, and a removal empties it.
 */
export class LimitMemory {
  private endsAt: Date | undefined = undefined;

  keep({ limitEndsAt }: GitHubError): void {
    if (limitEndsAt !== undefined && (this.endsAt === undefined || limitEndsAt > this.endsAt)) {
      this.endsAt = limitEndsAt;
    }
  }

  checkIsLimited(now: Date): boolean {
    return this.endsAt !== undefined && this.endsAt > now;
  }
}
