## MODIFIED Requirements

### Requirement: Time to end before a stop

When Docker stops the live instance, a running approval, answer or creation of an issue SHALL have 70 seconds to end: the 60 seconds that the page waits for it, and 10 more. The API SHALL end only after it. The 70 seconds are a limit and not a delay: without one of them the instance ends at once.

#### Scenario: The time that Docker gives

- GIVEN the compose file of the live mode and the time that the page waits for an approval or an answer
- WHEN the time to stop of the service `live` is read
- THEN it is 10 seconds longer than the time that the page waits

#### Scenario: Stopped during an approval or an answer

- GIVEN an approval that runs, and an answer that runs
- WHEN the API is asked to stop
- THEN each ends as without the stop, with its answer and its result in the record of the attempts
- AND the API ends only after that

#### Scenario: Stopped during the creation of an issue

- GIVEN the creation of an issue that waits for GitHub
- WHEN the API is asked to stop, and GitHub then confirms
- THEN the answer has the number of the issue, and the number, the mark and the result of the attempt are stored
- AND the API ends only after that

### Requirement: Marks stay in Docket

The marks SHALL be stored in the database of Docket, also with recorded data, and SHALL NOT depend on what is stored about GitHub. A request with `PUT` or `DELETE` SHALL send nothing to GitHub, also when the stored data is old. The rule "Who may write" SHALL hold for it.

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

## ADDED Requirements

### Requirement: Create an issue from a question

`POST /api/items/:owner/:repo/:number/issues` with `{ itemKey, title, body }` SHALL create an issue in the repository of a merged pull request, from the question with this key or, with the key `row`, from a row without questions as a whole. The issue SHALL have exactly this title and this text, and Docket SHALL give it no label. What it may send is in `operations`, "What Docket sends to GitHub". Only after GitHub has confirmed the issue SHALL the answer be a success; it SHALL have the number of the issue, and the question SHALL be ticked or the row marked as a whole. It SHALL work on the stored data, however old it is, and SHALL NOT read GitHub.

#### Scenario: From a question

- GIVEN a merged pull request with two questions
- WHEN an issue is created from the first with the title ` Fix "it" ` and the text `  Broken.\r\n\r\n**See** #5. `
- THEN GitHub gets exactly one request, the creation of an issue in this repository with exactly this title and this text and no other field
- AND the answer is a success with the number that GitHub gave, and only the first question is ticked

#### Scenario: From a row without questions

- GIVEN a merged pull request without questions that is a row
- WHEN an issue is created with the key `row`
- THEN the answer is a success with the number of the issue, and the pull request is seen

#### Scenario: From a question that is ticked

- GIVEN a merged pull request with a ticked question that has no issue
- WHEN an issue is created from it
- THEN the answer is a success, and the question is still ticked

### Requirement: One issue for a question

A question that has an issue, and a row that has one, SHALL NOT get another. The answer SHALL then be `ISSUE_EXISTS` with 409 and the number of the issue, nothing SHALL be sent to GitHub, and no mark SHALL change. Taking a tick back or bringing the row back SHALL leave the number. A request that comes while another one for the same question or row runs SHALL wait for it and send nothing, however the first one ends: after a success it SHALL get `ISSUE_EXISTS` with the number, otherwise the same refusal as the first.

#### Scenario: A second request

- GIVEN a question with the issue #12, whose tick was taken back, and a row without questions with the issue #13 that was brought back
- WHEN an issue is created from each again
- THEN the answers are `ISSUE_EXISTS` with 12 and with 13, and GitHub gets no request
- AND the question is still not ticked, and the row is still a row

#### Scenario: Two requests at the same time

- GIVEN a question without an issue
- WHEN two issues are created from it at the same time
- THEN GitHub gets one request
- AND one answer is a success and the other `ISSUE_EXISTS`, both with the same number

#### Scenario: The first one fails

- GIVEN a GitHub that breaks the connection at the first creation of an issue
- WHEN two issues are created from one question at the same time
- THEN GitHub gets one request, and both answers are `GITHUB_FAILED` and say that it is not known whether the issue exists

#### Scenario: Two questions at the same time

- GIVEN a merged pull request with two questions
- WHEN an issue is created from each at the same time
- THEN both answers are a success with two different numbers, and both questions are ticked

#### Scenario: Another case of the address of an issue

- GIVEN the recorded #131, from whose row an issue was created
- WHEN an issue is created with `/api/items/Owner/SuperTool/131/issues` and the key `row`
- THEN the answer is `ISSUE_EXISTS` with the number of the first

### Requirement: What cannot become an issue

What cannot be marked SHALL be refused with the same code and status as in "What cannot be marked". A request without one of the three fields, an empty title or text, a title of more than 256 characters, a text of more than 65,536 characters and a text that begins with the start of a marker, `<!-- afk:`, also after spaces or empty lines, SHALL get 400. What is empty and how the length is counted SHALL be as in "The word of the owner". In each case nothing SHALL be sent to GitHub and nothing marked.

#### Scenario: Refused as a mark

- GIVEN the recorded files
- WHEN an issue is created with the key `row` for #999, `abc`, the issue #230, #131 of `owner/other`, the open #229, the quiet #219 and #196, and with the key `unknown` for #196
- THEN the codes are `ITEM_NOT_KNOWN` four times, `NOT_MERGED`, `NOT_A_ROW`, `HAS_QUESTIONS` and `KEY_NOT_KNOWN`, with the statuses of a mark, and each says that no issue was created
- AND there is no mark in the database

#### Scenario: Refused titles and texts

- GIVEN a merged pull request without questions that is a row
- WHEN issues are created with an empty title, one of only U+200B and one of 257 characters; with an empty text, one of spaces and line breaks, one of 65,537 characters, `<!-- afk:role=x -->` and `<!-- afk:` after an empty line and two spaces; and without each of the three fields
- THEN every answer is 400, GitHub gets no request, and nothing is marked

#### Scenario: Allowed titles and texts

- GIVEN merged pull requests without questions that are rows
- WHEN issues are created with a title of 256 Cyrillic letters, with a text of 65,536 Cyrillic letters, and with `<!-- afk:` in the second sentence of the text
- THEN each is created with the title and the text as they were sent

### Requirement: What happened to an issue

A refusal SHALL say what the request did: the issue is `CREATED`, `NOT_CREATED` or `NOT_KNOWN`. A failure of GitHub SHALL be answered with `GITHUB_FAILED` and the code of what GitHub refused. After a clear refusal the issue is not created. After a missing or unreadable answer it is not known, and the API SHALL NOT send it again. When GitHub has confirmed the issue and Docket cannot store its number, the answer SHALL be `NOT_STORED` with `CREATED` and the number. In all of these cases nothing SHALL be marked.

#### Scenario: GitHub refuses the issue

- GIVEN a GitHub that answers the creation with 401, 403, 404, 410 and 422
- WHEN an issue is created
- THEN the answers are `GITHUB_FAILED` with `NOT_CREATED` and `TOKEN_REFUSED`, `ACCESS_DENIED` twice and `ANSWER_NOT_READABLE` twice
- AND the question is not ticked and has no number

#### Scenario: Not known whether the issue exists

- GIVEN a GitHub that breaks the connection at the creation, one that answers 502, one that does not answer in time, and one that answers 201 without a number
- WHEN an issue is created
- THEN each time the answer is `GITHUB_FAILED` with `NOT_KNOWN`, the creation was sent once, and nothing is marked

#### Scenario: The number cannot be stored

- GIVEN a GitHub that creates the issue #12, and a database that fails when its number is stored
- WHEN an issue is created
- THEN the answer is `NOT_STORED` with the status 500, `CREATED` and 12, and nothing is marked

#### Scenario: An issue during a limit of requests

- GIVEN a repository whose limit of requests ends in ten minutes
- WHEN an issue is created
- THEN the answer is `GITHUB_FAILED` with `LIMIT_REACHED` and `NOT_CREATED`, and nothing is sent to GitHub

#### Scenario: The creation meets the limit

- GIVEN a GitHub that refuses the creation with a limit of ten minutes
- WHEN an issue is created and the queue is requested
- THEN the answer is `GITHUB_FAILED` with `LIMIT_REACHED` and `NOT_CREATED`
- AND the queue says `LIMIT_REACHED` for the repository and asks GitHub nothing before the end

### Requirement: Record of the issues

Each attempt to create an issue from a pull request of a repository that Docket reads SHALL be one row in the table `decision` with the kind `ISSUE`, the item, the time and the result, and without a SHA. The result of a success SHALL be `CREATED`; otherwise it SHALL be the code of the refusal. It SHALL be written before anything is sent to GitHub. The title and the text SHALL NOT be stored and SHALL NOT be logged. A request that got 400 or 403 is no attempt. The rule "Who may write" SHALL hold for this request.

#### Scenario: Results of issues

- GIVEN two merged pull requests without questions that are rows
- WHEN an issue is created from the first, then once more from the first, and GitHub refuses the one from the second
- THEN there are three rows of the kind `ISSUE` with the results `CREATED`, `ISSUE_EXISTS` and `GITHUB_FAILED`
- AND no row and no line of the log has a title or a text

#### Scenario: No database before the issue

- GIVEN a database that cannot be reached
- WHEN an issue is created
- THEN the answer is an error, and GitHub gets no request

#### Scenario: An issue that is not asked for by Docket

- GIVEN a merged pull request without questions that is a row
- WHEN an issue is created without the media type JSON, without the header `X-Docket-Request` and with the origin `https://example.com`
- THEN every answer is 403, GitHub gets no request, and nothing in the database has changed

### Requirement: Issue on recorded data

With recorded data the creation of an issue SHALL follow the same rules and give the same answers. It SHALL NOT send anything to the network of GitHub or change a recorded file. The number SHALL be one more than the highest one that is recorded or was given since the API started. The number and the mark SHALL be in the database, as in live mode.

#### Scenario: The recorded merges

- GIVEN the recorded files, whose highest number is 231
- WHEN an issue is created from the first question of #196, and then one from the row #131
- THEN the answers are a success with 232 and with 233
- AND nothing was sent to the network

#### Scenario: Issues after a restart

- GIVEN the recorded #131, from whose row the issue #232 was created
- WHEN the API starts again and #131 is requested
- THEN it is seen and has the number 232
