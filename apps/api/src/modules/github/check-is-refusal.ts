import type { GitHubError } from './github-error';

const REDIRECT = 300;
const SERVER_ERROR = 500;

/** GitHub refused the write, so it changed nothing. After any other failure nobody knows. */
export const checkIsRefusal = ({ status }: GitHubError): boolean =>
  status !== undefined && status >= REDIRECT && status < SERVER_ERROR;
