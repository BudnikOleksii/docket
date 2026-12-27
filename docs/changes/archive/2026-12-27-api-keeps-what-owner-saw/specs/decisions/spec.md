## ADDED Requirements

### Requirement: Mark what the owner has looked at

`PUT /api/items/:owner/:repo/:number/seen/:itemKey` SHALL tick the question of a merged pull request that has this key, or, with the key `row`, mark a row without questions as a whole. `DELETE` SHALL take the tick back; with the key `row` it SHALL bring the row back and remove all marks of the pull request, also its ticks. A request that changes nothing SHALL be a success too. What a mark does to a row is in `queue`, "Seen rows".

#### Scenario: Tick and take back

- GIVEN the recorded files
- WHEN a question of #196 is ticked, and then the tick is taken back
- THEN both answers are a success, and #196 has first 1 and then 0 ticked questions

#### Scenario: Bring back a row with questions

- GIVEN the recorded #196 with its 10 questions ticked
- WHEN `DELETE` is sent with the key `row`
- THEN #196 is a row of 2026-12-23 with 10 questions, of which none is ticked

#### Scenario: Bring back a row without questions

- GIVEN the recorded #131, which was marked as a whole
- WHEN `DELETE` is sent with the key `row`
- THEN #131 is a row again

#### Scenario: One tick of a seen row

- GIVEN the recorded #196 with its 10 questions ticked
- WHEN one tick is taken back
- THEN #196 is a row with 10 questions, of which 9 are ticked

#### Scenario: Twice

- GIVEN the recorded files
- WHEN a question is ticked twice, one after the other and at the same time, and then its tick is taken back twice
- THEN every answer is a success
- AND after the ticks there is one mark, with the time of the first request

#### Scenario: Another case of the address

- GIVEN the recorded files
- WHEN `/api/items/Owner/SuperTool/131/seen/row` gets `PUT`
- THEN #131 is seen in the queue

### Requirement: What cannot be marked

A mark SHALL be refused with a code, and nothing SHALL be stored: `ITEM_NOT_KNOWN` with 404 when Docket does not keep a pull request with the number; `NOT_MERGED` with 409 for an open one; `NOT_A_ROW` with 409 for a merged one without a reason; `KEY_NOT_KNOWN` with 404 for a key that it does not have; and `HAS_QUESTIONS` with 409 for the mark of a whole row that has questions. The first four SHALL hold for `DELETE` too.

#### Scenario: Causes

- GIVEN the recorded files
- WHEN `PUT` is sent with the key `row` for #999, `abc`, the issue #230, #131 of `owner/other`, the open #229, the quiet #219 and #196, and with the key `unknown` for #196
- THEN the codes are `ITEM_NOT_KNOWN` four times, `NOT_MERGED`, `NOT_A_ROW`, `HAS_QUESTIONS` and `KEY_NOT_KNOWN`
- AND there is no mark in the database

#### Scenario: Taking back what cannot be marked

- GIVEN the recorded #196 with one ticked question
- WHEN `DELETE` is sent with the key `row` for #999, #229 and #219, and with the key `unknown` for #196
- THEN the codes are `ITEM_NOT_KNOWN`, `NOT_MERGED`, `NOT_A_ROW` and `KEY_NOT_KNOWN`
- AND the tick is still there

#### Scenario: A merge that is too old

- GIVEN a pull request that was merged 9 days ago
- WHEN it is marked
- THEN the answer is 404 with `ITEM_NOT_KNOWN`

#### Scenario: A dependency bot

- GIVEN a merged pull request of `renovate[bot]` with an unticked box
- WHEN it is marked as a whole
- THEN the answer is `NOT_A_ROW`

### Requirement: Marks stay in Docket

The marks SHALL be stored in the database of Docket, also with recorded data, and SHALL NOT depend on what is stored about GitHub. A request that marks SHALL send nothing to GitHub, also when the stored data is old. The rule "Who may write" SHALL hold for it.

#### Scenario: After a restart

- GIVEN the recorded #131, which was marked as a whole, and one ticked question of #196
- WHEN the API starts again and the queue is requested
- THEN #131 is seen, and #196 has 1 ticked question

#### Scenario: The stored data is read again

- GIVEN a repository read from GitHub with a seen row and a row with one of two questions ticked
- WHEN everything stored about the repository is deleted and it is read again
- THEN the first is seen, and the second has 1 ticked question

#### Scenario: Old data

- GIVEN stored data that is older than one minute, and a GitHub that does not answer
- WHEN a row is marked
- THEN the answer is a success, and no request was sent to GitHub

#### Scenario: Not from Docket

- GIVEN a merged pull request without questions that is a row
- WHEN `PUT` and `DELETE` are sent without the media type JSON, without the header `X-Docket-Request` and with the origin `https://example.com`
- THEN every answer is 403, and nothing in the database has changed

#### Scenario: The database does not answer

- GIVEN a database that cannot be reached
- WHEN a row is marked, and when the queue is requested
- THEN both answers are an error
