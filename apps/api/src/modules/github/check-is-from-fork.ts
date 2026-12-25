import type { OpenPull } from './github-response.schema';

export const checkIsFromFork = ({ head, base }: OpenPull): boolean =>
  head.repo?.full_name !== base.repo.full_name;
