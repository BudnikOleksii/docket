import { describe, expect, it } from 'vitest';

import type { OpenPullRequest } from './queue-input.types';

import { getApprovalCase } from './approval-case';

const HEAD_SHA = '98b3f4cbbbeb24f8336597e57186ec8e37f265f7';
const OLD_SHA = '9af65c453c1fc78398359d525e5137d1abd23091';
const RULES = {
  humanLoginList: ['owner'],
  labelNames: { approved: 'approved', needsHuman: 'needs human', needsInput: 'needs input' },
  riskyPathList: ['scripts/afk/**'],
  branchPrefix: null,
};

const FIRST_ID = 1;
const LATER_ID = 2;

const prepareReview = (verdict: string, sha = HEAD_SHA, id = FIRST_ID) => ({
  id,
  authorLogin: 'owner',
  createdAt: `2026-12-24T10:0${id}:00Z`,
  body: `<!-- afk:role=code-reviewer agent=code-reviewer-1 kind=review sha=${sha} verdict=${verdict} mustfix=0 -->`,
});

const prepareApproved = (createdAt: string, actorLogin = 'owner') => ({
  labelNameList: ['approved'],
  labelEventList: [{ labelName: 'approved', actorLogin, createdAt }],
});

const preparePull = (pull: Partial<OpenPullRequest>): OpenPullRequest => ({
  number: 5,
  title: 'feat: a change',
  url: 'https://github.com/owner/demo/pull/5',
  body: null,
  createdAt: '2026-12-24T08:00:00Z',
  labelNameList: [],
  labelEventList: [],
  commentList: [prepareReview('pass')],
  authorLogin: 'Owner',
  isDraft: false,
  isFromFork: false,
  branch: 'DOCKET-4/a-story',
  headSha: HEAD_SHA,
  headPushedAt: '2026-12-24T09:00:00Z',
  fileList: [
    {
      path: 'scripts/afk/a.mjs',
      status: 'modified',
      addedCount: 2,
      deletedCount: 1,
      lineCount: 3,
      patch: null,
    },
  ],
  ...pull,
});

const NEW_LABEL = prepareApproved('2026-12-24T11:00:00Z');

describe('getApprovalCase', () => {
  it.each<{ name: string; pull: Partial<OpenPullRequest>; expected: string }>([
    { name: 'a risky path and a passed review', pull: {}, expected: 'NEEDED' },
    { name: 'a draft', pull: { isDraft: true }, expected: 'NOTHING' },
    { name: 'a fork', pull: { isFromFork: true }, expected: 'NOTHING' },
    { name: 'another author', pull: { authorLogin: 'stranger' }, expected: 'NOTHING' },
    { name: 'no risky path', pull: { fileList: [] }, expected: 'NOTHING' },
    {
      name: 'neither a risky path nor a review',
      pull: { fileList: [], commentList: [] },
      expected: 'NOTHING',
    },
    { name: 'no review', pull: { commentList: [] }, expected: 'NOT_REVIEWED' },
    {
      name: 'a review of an older commit',
      pull: { commentList: [prepareReview('pass', OLD_SHA)] },
      expected: 'NOT_REVIEWED',
    },
    {
      name: 'a later review that asks for changes',
      pull: { commentList: [prepareReview('pass'), prepareReview('changes', HEAD_SHA, LATER_ID)] },
      expected: 'NOT_REVIEWED',
    },
    {
      name: 'a valid label without a review',
      pull: { ...NEW_LABEL, commentList: [] },
      expected: 'NOT_REVIEWED',
    },
    { name: 'a valid label', pull: NEW_LABEL, expected: 'APPROVED' },
    {
      name: 'a label older than the push',
      pull: prepareApproved('2026-12-24T08:30:00Z'),
      expected: 'NEEDED',
    },
    {
      name: 'a label of another login',
      pull: prepareApproved('2026-12-24T11:00:00Z', 'stranger'),
      expected: 'NEEDED',
    },
    { name: 'an unknown push', pull: { ...NEW_LABEL, headPushedAt: null }, expected: 'NEEDED' },
    {
      name: 'the event of a label that is gone',
      pull: { ...NEW_LABEL, labelNameList: [] },
      expected: 'NEEDED',
    },
  ])('of $name is $expected', ({ pull, expected }) => {
    expect(getApprovalCase(preparePull(pull), RULES)).toBe(expected);
  });
});
