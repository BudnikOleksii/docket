# Decisions

## Purpose

What the owner decides in Docket and what it changes on GitHub. Today it is the approval of a pull request through the API; no screen offers it yet.

## Requirements

### Requirement: Approve the commit that was read

`POST /api/items/:owner/:repo/:number/approvals` SHALL set the label `approved` on the pull request for the commit in `headSha`. The API SHALL read the head from GitHub itself, whatever the age of its stored data. When the head is another commit, it SHALL write nothing and answer `HEAD_MOVED` with the new SHA. A body without a full SHA SHALL get 400.

#### Scenario: Approved

- GIVEN a pull request that needs approval, with the head A
- WHEN it is approved with A
- THEN GitHub gets exactly one write, which adds `approved` to it
- AND the answer is a success with A

#### Scenario: Another commit was read

- GIVEN stored data of the last minute with the head A, and a push of B since then
- WHEN the pull request is approved with A
- THEN the answer is `HEAD_MOVED` with B, and GitHub gets no write

#### Scenario: Not a full SHA

- GIVEN a pull request that needs approval
- WHEN it is approved without `headSha`, and with only the first 7 characters of it
- THEN both answers are 400, and GitHub gets no request

### Requirement: Only what needs approval

The API SHALL approve only an open pull request that has the reason "approval needed" at that moment, by the rule of the queue on data read for this request. Otherwise it SHALL write nothing and name the cause: `CLOSED` for a merged or closed one; `NOT_REVIEWED` when it would need approval but the latest review of the head is missing or did not pass; `NOTHING_TO_APPROVE` for every other one; `ITEM_NOT_KNOWN` with 404 when Docket does not read the repository or it has no such pull request.

#### Scenario: Causes

- GIVEN a merged pull request, one closed without a merge, one whose head has no review, one whose latest review of the head has the verdict `changes`, one without a risky path, a draft, one from a fork, and one with a valid `approved`
- WHEN each is approved with its head
- THEN the answers are `CLOSED` twice, `NOT_REVIEWED` twice and `NOTHING_TO_APPROVE` four times
- AND GitHub gets no write

#### Scenario: The review changed since the last reading

- GIVEN stored data of the last minute in which a pull request needs approval, and a later review of the same commit with the verdict `changes`
- WHEN it is approved
- THEN the answer is `NOT_REVIEWED`, and GitHub gets no write

#### Scenario: Not a known pull request

- GIVEN a repository that Docket reads, with an open issue #6
- WHEN #6, #999 and `abc` of it and #5 of another repository are approved
- THEN every answer is 404 with `ITEM_NOT_KNOWN`, and GitHub gets no write

#### Scenario: Two requests at the same time

- GIVEN a pull request that needs approval
- WHEN it is approved twice at the same time
- THEN one answer is a success and the other `NOTHING_TO_APPROVE`
- AND GitHub gets one write

### Requirement: A push during the approval

An old `approved` SHALL be removed before the label is added, so that the label always has a new event. After that the head SHALL be read again. When it moved, the label SHALL be removed and the answer SHALL be `HEAD_MOVED` with the new SHA.

#### Scenario: An old label

- GIVEN a pull request that needs approval and has an `approved` that is older than the push of its head
- WHEN it is approved
- THEN GitHub gets the removal and then the addition, and the event of the label is newer than the push

#### Scenario: A push before the label

- GIVEN a pull request with the head A and an old `approved`, and a push of B after the first read of the head, after the check of the reason, or after the removal of the old label
- WHEN it is approved with A
- THEN each time the answer is `HEAD_MOVED` with B
- AND `approved` is not on the pull request at the end, or it is the old one that is not valid

#### Scenario: A push after the label

- GIVEN a push of B right after the label was added, before the head is read again
- WHEN the pull request is approved with A
- THEN the label is removed again and the answer is `HEAD_MOVED` with B

#### Scenario: A push after the last check

- GIVEN a push of B right after the head was read for the last time
- WHEN the pull request is approved with A
- THEN the answer is a success with A
- AND neither afk nor the queue counts the label as an approval of B

### Requirement: Success only after GitHub confirmed

The answer SHALL be a success only when GitHub has confirmed the label, the head and that the label counts as an approval. When a step fails, the answer SHALL carry what GitHub refused as a code and whether `approved` is set now: `SET`, `NOT_SET` or `NOT_KNOWN`. Once the label may have been added, the API SHALL try once to remove it in every case but a success, also when the approval itself meets the limit of requests. After an addition that GitHub clearly refused there is nothing to remove. A limit that an approval meets SHALL be the failure of the repository in the queue.

#### Scenario: The token may not write

- GIVEN a GitHub that answers 403 to the addition
- WHEN a pull request without the label is approved
- THEN the answer is `GITHUB_FAILED` with `ACCESS_DENIED` and `NOT_SET`

#### Scenario: The removal of an old label is refused

- GIVEN a pull request with an old `approved` and a GitHub that answers 403 to the removal
- WHEN it is approved
- THEN the answer is `GITHUB_FAILED` with `ACCESS_DENIED` and `SET`, and the addition is not sent

#### Scenario: No answer to the addition

- GIVEN a GitHub that breaks the connection at the addition and at every request after it
- WHEN a pull request is approved
- THEN the answer is `GITHUB_FAILED` with `GITHUB_NOT_ANSWERING` and `NOT_KNOWN`

#### Scenario: The head cannot be read again

- GIVEN a GitHub that answers 500 to the read of the head after the label was added
- WHEN a pull request is approved
- THEN the label is removed, and the answer is `GITHUB_FAILED` with `GITHUB_NOT_ANSWERING` and `NOT_SET`

#### Scenario: The label cannot be removed

- GIVEN a push of B right after the label was added, and a GitHub that answers 403 to the removal
- WHEN the pull request is approved with A
- THEN the answer is `HEAD_MOVED` with B, `ACCESS_DENIED` and `SET`

#### Scenario: A label that does not count

- GIVEN a token of a login that is not in `humans`
- WHEN a pull request is approved
- THEN the label is removed and the answer is `APPROVAL_NOT_VALID`

#### Scenario: GitHub does not answer

- GIVEN a GitHub that does not answer
- WHEN a pull request is approved
- THEN the answer is `GITHUB_FAILED` with `GITHUB_NOT_ANSWERING`, and no write is sent

#### Scenario: During a limit

- GIVEN a repository whose limit of requests ends in ten minutes
- WHEN a pull request of it is approved
- THEN the answer is `GITHUB_FAILED` with `LIMIT_REACHED`, and nothing is sent to GitHub

#### Scenario: An approval meets the limit

- GIVEN a GitHub that refuses every read with a limit of ten minutes after the label was added
- WHEN a pull request is approved
- THEN the label is removed, and the answer is `GITHUB_FAILED` with `LIMIT_REACHED` and `NOT_SET`
- AND the queue says `LIMIT_REACHED` for the repository and asks GitHub nothing before the end

#### Scenario: The same rule as afk

- GIVEN a pull request that was approved through the API
- WHEN `getApprovalState` of `scripts/afk/labels.mjs` reads it
- THEN it calls the label valid

### Requirement: The card is gone at once

After a success the next answer of `GET /api/queue` SHALL NOT have a card of the pull request with "approval needed" or "agent stopped", whatever the age of the stored data and whether GitHub answers or not. A reading that began before the approval SHALL NOT bring the card back.

#### Scenario: Within the minute

- GIVEN a queue that was read 10 seconds ago with the card
- WHEN the pull request is approved and the queue is requested
- THEN the card is not in the answer, and the queue sent nothing to GitHub

#### Scenario: GitHub fails after the approval

- GIVEN stored data with the card, older than one minute
- WHEN the pull request is approved, GitHub stops answering and the queue is requested
- THEN the card is not in the answer

#### Scenario: A reading at the same time

- GIVEN a reading that got the open pull requests before the approval and ends after it
- WHEN the queue is requested after that
- THEN the card is not in the answer

#### Scenario: The agent has set its label

- GIVEN a pull request that needs approval and has the label `needs human`
- WHEN it is approved and the queue is requested
- THEN it does not wait, also not with "agent stopped"

### Requirement: Who may write

A writing request SHALL be answered with 403 unless it has the media type `application/json`, the header `X-Docket-Request: 1` and an `Origin` that is exactly the one of Docket. This SHALL hold for every method but `GET`, `HEAD` and `OPTIONS` and for every address. With 403 nothing SHALL be read from GitHub and nothing written, neither there nor in the database.

#### Scenario: One of the three is missing or wrong

- GIVEN a pull request that needs approval, in live mode
- WHEN it is approved with the media type `text/plain`, without the header, without an `Origin`, with the `Origin` `null`, with `http://localhost:4100` and with `https://example.com`
- THEN every answer is 403, GitHub gets no request and there is no attempt in the database

#### Scenario: A page of another origin asks first

- GIVEN the API
- WHEN a browser of another origin sends the preflight of the request
- THEN the answer allows no origin and no header

#### Scenario: Origins of the development

- GIVEN recorded data
- WHEN a pull request is approved with the origins `http://localhost:4000`, `http://127.0.0.1:4000` and `http://127.0.0.1:4100`
- THEN only the last answer is 403

### Requirement: Approval on recorded data

With recorded data an approval SHALL follow the same rules and change only the memory of the running API. It SHALL NOT send anything to the network of GitHub or change a recorded file.

#### Scenario: The recorded pull request

- GIVEN the recorded files
- WHEN #229 is approved with its head and the queue is requested
- THEN the answer is a success, and only #230 waits

#### Scenario: Refusals

- GIVEN the recorded files
- WHEN #229 is approved with another SHA, and the merged #226 with its head
- THEN the answers are `HEAD_MOVED` with the recorded head, and `CLOSED`

#### Scenario: After a restart

- GIVEN #229 was approved on recorded data
- WHEN the API starts again and the queue is requested
- THEN #229 waits with "approval needed"

### Requirement: Record of the attempts

Each attempt to approve a pull request of a repository that Docket reads SHALL be one row in the table `decision` with the kind, the item, the SHA of the request, the time and the result. It SHALL be written before anything is sent to GitHub. A request that got 400 or 403 is no attempt.

#### Scenario: A success and a refusal

- GIVEN two pull requests that need approval
- WHEN one is approved with its head and the other with an old SHA
- THEN there are two rows, with the results `APPROVED` and `HEAD_MOVED`, each with its item, the SHA of its request and its time

#### Scenario: A failure

- GIVEN a GitHub that refuses the addition
- WHEN a pull request is approved
- THEN there is one row with the result `GITHUB_FAILED`

#### Scenario: The database does not answer

- GIVEN a database that cannot be reached
- WHEN a pull request is approved
- THEN the answer is an error, and GitHub gets no write
