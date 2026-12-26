import { describe, expect, it } from 'vitest';

import {
  fetchWaiting,
  NEW_HEAD,
  OLD_LABEL,
  PULL_NUMBER,
  pushNewHead,
  PUSHED_AT,
  setApprovablePull,
} from '../helpers/approval';
import { formatTime, HEAD, prepareRiskyPull, setTime, useLiveQueue } from '../helpers/live-queue';
import { ADDITION, DEFAULT_CONFIG, REMOVAL, useWritableGitHub } from '../helpers/local-github';

const LIMIT = {
  status: 403,
  headers: { 'retry-after': '600' },
  body: { message: 'You have exceeded a secondary rate limit.' },
};
const FORBIDDEN = { status: 403, body: { message: 'Resource not accessible' } };
const SUCCESS = { status: 200, answer: { headSha: HEAD } };

const { github, start, queryRows } = useLiveQueue(useWritableGitHub());

const prepareFailure = (
  gitHubFailureCode: string,
  labelState: string,
  headSha: string | null = HEAD,
) => ({
  status: 502,
  answer: { code: 'GITHUB_FAILED', headSha, labelState, gitHubFailureCode },
});

const fetchResultList = async () => queryRows('select number, result from decision order by id');

const checkWasAdded = (): boolean => github.writeList.some(({ method }) => method === 'POST');

describe('a step that GitHub does not do', () => {
  it('is the addition: the token may not write', async () => {
    setApprovablePull(github);
    github.intercept = ({ method }) => (method === 'POST' ? FORBIDDEN : undefined);
    const app = await start();

    expect(await app.approve({ headSha: HEAD })).toEqual(
      prepareFailure('ACCESS_DENIED', 'NOT_SET'),
    );
    expect(github.writeList).toEqual([ADDITION]);
    expect(await fetchResultList()).toEqual([{ number: 5, result: 'GITHUB_FAILED' }]);
  });

  it('is the removal of an old label: the addition is not sent', async () => {
    setApprovablePull(github, OLD_LABEL);
    github.intercept = ({ method }) => (method === 'DELETE' ? FORBIDDEN : undefined);
    const app = await start();

    expect(await app.approve({ headSha: HEAD })).toEqual(prepareFailure('ACCESS_DENIED', 'SET'));
    expect(github.writeList).toEqual([REMOVAL]);
  });

  it('is not an old label that is gone in the meantime', async () => {
    setApprovablePull(github, OLD_LABEL);
    github.changeAfterRequest({ rest: 'activity' }, () => {
      github.getPull(PULL_NUMBER).labelNameList = [];
    });
    const app = await start();

    expect(await app.approve({ headSha: HEAD })).toEqual(SUCCESS);
    expect(github.writeList).toEqual([REMOVAL, ADDITION]);
  });

  it('is the addition and everything after it: nobody knows whether the label is there', async () => {
    setApprovablePull(github);
    github.intercept = ({ method }) =>
      method === 'POST' || checkWasAdded() ? { isBroken: true } : undefined;
    const app = await start();

    expect(await app.approve({ headSha: HEAD })).toEqual(
      prepareFailure('GITHUB_NOT_ANSWERING', 'NOT_KNOWN'),
    );
    expect(github.writeList).toEqual([ADDITION, REMOVAL]);
  });

  it('is an addition without an answer: a 404 to the removal does not say that it never comes', async () => {
    setApprovablePull(github);
    github.intercept = ({ method }) => (method === 'POST' ? { status: 502, body: {} } : undefined);
    const app = await start();

    expect(await app.approve({ headSha: HEAD })).toEqual(
      prepareFailure('GITHUB_NOT_ANSWERING', 'NOT_KNOWN'),
    );
    expect(github.writeList).toEqual([ADDITION, REMOVAL]);
  });

  it.each([
    { name: 'is lost', answer: { isBroken: true }, code: 'GITHUB_NOT_ANSWERING' },
    {
      name: 'is a 200 without a list of labels',
      answer: { status: 200, body: { message: 'fine' } },
      code: 'ANSWER_NOT_READABLE',
    },
  ])(
    'is an addition whose answer $name: the label is there, so it is removed',
    async ({ answer, code }) => {
      setApprovablePull(github);
      github.intercept = ({ method }) => {
        if (method !== 'POST') {
          return undefined;
        }

        github.getPull(PULL_NUMBER).labelNameList = ['approved'];

        return answer;
      };
      const app = await start();

      expect(await app.approve({ headSha: HEAD })).toEqual(prepareFailure(code, 'NOT_SET'));
      expect(github.writeList).toEqual([ADDITION, REMOVAL]);
      expect(github.getPull(PULL_NUMBER).labelNameList).toEqual([]);
    },
  );

  it('is the check of the head after the label: it is removed again', async () => {
    setApprovablePull(github);
    github.intercept = ({ method, path }) =>
      method === 'GET' && path.endsWith('/pulls/5') && checkWasAdded()
        ? { status: 500, body: {} }
        : undefined;
    const app = await start();

    expect(await app.approve({ headSha: HEAD })).toEqual(
      prepareFailure('GITHUB_NOT_ANSWERING', 'NOT_SET'),
    );
    expect(github.writeList).toEqual([ADDITION, REMOVAL]);
    expect(github.getPull(PULL_NUMBER).labelNameList).toEqual([]);
  });

  it('is the removal after a push', async () => {
    setApprovablePull(github);
    github.changeAfterRequest({ method: 'POST', rest: 'issues/5/labels' }, () => {
      pushNewHead(github);
    });
    github.intercept = ({ method }) => (method === 'DELETE' ? FORBIDDEN : undefined);
    const app = await start();

    expect(await app.approve({ headSha: HEAD })).toEqual({
      status: 409,
      answer: {
        code: 'HEAD_MOVED',
        headSha: NEW_HEAD,
        labelState: 'SET',
        gitHubFailureCode: 'ACCESS_DENIED',
      },
    });
  });

  it('is every request', async () => {
    setApprovablePull(github);
    github.intercept = () => ({ isBroken: true });
    const app = await start();

    expect(await app.approve({ headSha: HEAD })).toEqual(
      prepareFailure('GITHUB_NOT_ANSWERING', 'NOT_KNOWN', null),
    );
    expect(github.writeList).toEqual([]);
  });

  it('is a redirect of the addition, which is not followed', async () => {
    setApprovablePull(github);
    github.intercept = ({ method }) =>
      method === 'POST'
        ? { status: 307, headers: { location: `${github.baseUrl}/elsewhere` }, body: [] }
        : undefined;
    const app = await start();

    expect(await app.approve({ headSha: HEAD })).toEqual(
      prepareFailure('ANSWER_NOT_READABLE', 'NOT_SET'),
    );
    expect(github.pathList).not.toContain('/elsewhere');
  });
});

describe('a label that does not count', () => {
  it.each([
    {
      name: 'the token belongs to another login',
      tokenLogin: 'stranger',
      pull: { pushedAt: PUSHED_AT },
    },
    { name: 'the push is not known', tokenLogin: 'owner', pull: {} },
  ])('is removed again when $name', async ({ tokenLogin, pull }) => {
    github.repositoryByName.set('owner/demo', { pullList: [prepareRiskyPull(pull)] });
    github.tokenLogin = tokenLogin;
    const app = await start();

    expect(await app.approve({ headSha: HEAD })).toEqual({
      status: 409,
      answer: {
        code: 'APPROVAL_NOT_VALID',
        headSha: HEAD,
        labelState: 'NOT_SET',
        gitHubFailureCode: null,
      },
    });
    expect(github.writeList).toEqual([ADDITION, REMOVAL]);
  });
});

describe('the limit of requests', () => {
  it('sends nothing before its end', async () => {
    setApprovablePull(github);
    github.intercept = () => LIMIT;
    const app = await start();
    await app.fetchQueue();
    github.intercept = () => undefined;
    github.requestList = [];
    setTime('13:09:00');

    expect(await app.approve({ headSha: HEAD })).toMatchObject({
      status: 502,
      answer: { code: 'GITHUB_FAILED', gitHubFailureCode: 'LIMIT_REACHED' },
    });
    expect(github.requestList).toEqual([]);
  });

  it('is kept for the queue when an approval meets it, but the label is still removed', async () => {
    setApprovablePull(github);
    const app = await start();
    await app.fetchQueue();
    github.intercept = ({ method }) => (method === 'GET' && checkWasAdded() ? LIMIT : undefined);

    expect(await app.approve({ headSha: HEAD })).toEqual(
      prepareFailure('LIMIT_REACHED', 'NOT_SET'),
    );
    expect(github.writeList).toEqual([ADDITION, REMOVAL]);

    github.requestList = [];
    setTime('13:05:00');

    expect(await app.fetchQueue()).toMatchObject({
      repositoryList: [{ failure: { code: 'LIMIT_REACHED', limitEndsAt: formatTime('13:10:00') } }],
    });
    expect(github.requestList).toEqual([]);
  });
});

describe('the config of the repository', () => {
  it.each(['', '.', '..'])('is not readable with the label name %j', async (approved) => {
    github.repositoryByName.set('owner/demo', {
      pullList: [prepareRiskyPull()],
      config: { ...DEFAULT_CONFIG, labels: { ...DEFAULT_CONFIG.labels, approved } },
    });
    const app = await start();

    expect(await app.approve({ headSha: HEAD })).toEqual(
      prepareFailure('CONFIG_NOT_READABLE', 'NOT_KNOWN'),
    );
    expect(github.writeList).toEqual([]);
  });
});

describe('the record of the attempts', () => {
  it('has a row for a success and one for a refusal', async () => {
    setApprovablePull(github);
    const app = await start();
    await app.approve({ headSha: NEW_HEAD });
    setTime('13:00:30');
    await app.approve({ headSha: HEAD });

    expect(
      await queryRows(
        'select kind, owner, name, number, head_sha, started_at, result from decision order by id',
      ),
    ).toEqual([
      {
        kind: 'APPROVAL',
        owner: 'owner',
        name: 'demo',
        number: 5,
        head_sha: NEW_HEAD,
        started_at: new Date(formatTime('13:00:00')),
        result: 'HEAD_MOVED',
      },
      {
        kind: 'APPROVAL',
        owner: 'owner',
        name: 'demo',
        number: 5,
        head_sha: HEAD,
        started_at: new Date(formatTime('13:00:30')),
        result: 'APPROVED',
      },
    ]);
  });

  it('has none for a request that may not write', async () => {
    setApprovablePull(github);
    const app = await start();
    const answerList = await Promise.all(
      [
        { 'content-type': 'text/plain' },
        { 'x-docket-request': '' },
        { origin: 'null' },
        { origin: 'http://localhost:4100' },
        { origin: 'https://example.com' },
      ].map(async (headers) =>
        app.fetchPath({
          path: '/api/items/owner/demo/5/approvals',
          method: 'POST',
          headers: { ...app.getWritingHeaders(), ...headers },
          body: JSON.stringify({ headSha: HEAD }),
        }),
      ),
    );

    expect(new Set(answerList.map(({ status }) => status))).toEqual(new Set([FORBIDDEN.status]));
    expect(github.requestList).toEqual([]);
    expect(await fetchResultList()).toEqual([]);
  });

  it('comes before the first request: without the database nothing is sent', async () => {
    setApprovablePull(github);
    const app = await start();
    await queryRows('alter table decision rename to decision_gone');

    try {
      expect(await app.approve({ headSha: HEAD })).toMatchObject({ status: 500 });
      expect(github.requestList).toEqual([]);
    } finally {
      await queryRows('alter table decision_gone rename to decision');
    }
  });

  it('says that an attempt is not finished while it runs, and the shutdown waits for it', async () => {
    setApprovablePull(github);
    const app = await start();
    const { isReached, release } = github.holdAnswers('/contents/');
    const approval = app.approve({ headSha: HEAD });
    await isReached;

    expect(await fetchResultList()).toEqual([{ number: 5, result: 'UNFINISHED' }]);

    release();
    await Promise.all([app.close(), approval]);

    expect(await approval).toEqual(SUCCESS);
    expect(await fetchResultList()).toEqual([{ number: 5, result: 'APPROVED' }]);
  });
});

describe('a preflight', () => {
  it('allows no origin and no header', async () => {
    const app = await start();
    const { headers } = await app.fetchPath({
      path: '/api/items/owner/demo/5/approvals',
      method: 'OPTIONS',
      headers: {
        origin: 'https://example.com',
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'x-docket-request,content-type',
      },
    });

    expect(Object.keys(headers).filter((name) => name.startsWith('access-control-'))).toEqual([]);
  });
});

describe('the card after a failure', () => {
  it('still waits', async () => {
    setApprovablePull(github);
    github.intercept = ({ method }) => (method === 'POST' ? FORBIDDEN : undefined);
    const app = await start();
    await app.approve({ headSha: HEAD });

    expect(await fetchWaiting(app)).toBe('5 APPROVAL_NEEDED');
  });
});
