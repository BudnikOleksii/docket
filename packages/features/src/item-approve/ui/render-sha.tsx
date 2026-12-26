import type { ReactNode } from 'react';

import classes from './ItemApproval.module.scss';

const SHA_START = 0;
const SHORT_SHA_LENGTH = 7;

export const getShortSha = (sha: string): string => sha.slice(SHA_START, SHORT_SHA_LENGTH);

/** For the tag `code` of a message. */
export const renderSha = (text: ReactNode): ReactNode => (
  <code className={classes['sha']}>{text}</code>
);
