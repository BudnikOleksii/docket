## MODIFIED Requirements

### Requirement: What Docket sends to GitHub

The API SHALL read GitHub with `GET` only. The only other requests it may send are five: the two of an approval, which remove the label `approved` from one pull request and add it to the same one, the two of an answer, which post the comment of the owner on one item and remove the label `needs human` from it when it is an issue, and the one that creates an issue in the repository of a merged pull request, with a title and a text and nothing else. An approval, an answer and the creation of an issue SHALL NOT be able to send a write of one another. Any other method, address or content SHALL be refused before it leaves the API, and a write SHALL NOT follow a redirect.

#### Scenario: A complete reading

- GIVEN a server that plays GitHub and records the requests
- WHEN the queue is requested, first without stored data and then again after the data is old
- THEN every recorded request is a `GET`

#### Scenario: Another method is refused

- GIVEN the HTTP client that the live mode uses to read GitHub
- WHEN a request with the method `POST` is made with it
- THEN it fails before anything is sent

#### Scenario: Another write during an approval

- GIVEN the HTTP client for the approval of `owner/demo` #5
- WHEN it is asked to add another label, two labels, a label to #6 or to another repository, to remove all labels, to post a comment, to merge, to call GraphQL or to write to another host
- THEN each fails before anything is sent

#### Scenario: A redirect

- GIVEN a GitHub that answers the addition of the label with a redirect to another address
- WHEN a pull request is approved
- THEN nothing is sent to that address, and the answer is a failure

#### Scenario: A label name that changes the address

- GIVEN a repository whose config gives `approved` an empty name, `.` or `..`
- WHEN a pull request is approved
- THEN the answer is a failure with `CONFIG_NOT_READABLE`, and no write is sent

#### Scenario: Another write during an answer

- GIVEN the HTTP client for one answer to the issue #5 of `owner/demo`
- WHEN it is asked for a comment on #6 or in another repository, a comment with another text or with more fields, to change or delete a comment, to remove another label or all labels, to add a label, to merge, to call GraphQL or to write to another host
- THEN each fails before anything is sent
- AND the client for a comment on a pull request, or for an answer without `resume`, also refuses to remove `needs human`

#### Scenario: A redirect of a comment

- GIVEN a GitHub that answers the comment with a redirect to another address
- WHEN a comment is posted
- THEN nothing is sent to that address, and the answer is a failure that says that the comment is not posted

#### Scenario: A name of the stop label that changes the address

- GIVEN a repository whose config gives `needsHuman` an empty name, `.` or `..`
- WHEN an issue is answered with `resume`
- THEN the answer is a failure with `CONFIG_NOT_READABLE`, and neither the comment nor a removal is sent

#### Scenario: Another write during the creation of an issue

- GIVEN the HTTP client for one issue in `owner/demo` with a title and a text
- WHEN it is asked for an issue in another repository, with another title or text, without one of them, or with labels, assignees, a milestone or another field, to change or close an issue, to post a comment, to add or remove a label, to merge, to call GraphQL or to write to another host
- THEN each fails before anything is sent
- AND the client for an approval and the one for an answer refuse to create an issue

#### Scenario: A redirect of an issue

- GIVEN a GitHub that answers the creation of an issue with a redirect to another address
- WHEN an issue is created
- THEN nothing is sent to that address, and the answer is a failure that says that the issue is not created

### Requirement: The token stays in the API

The token SHALL NOT be in an answer, a log line, an error or a row of the table `decision`, also when GitHub or the network layer repeats it in its own error.

#### Scenario: Search for the token after failures

- GIVEN the live mode with a known token, and a GitHub that refuses it with 401 and repeats it in the message, then breaks the connection, then answers with 500
- WHEN the queue, the health and an unknown address are requested during each of them
- THEN neither the output of the process nor any answer contains the token

#### Scenario: A malformed token

- GIVEN `DOCKET_GITHUB` is `live` and the token has a line break inside
- WHEN the API starts
- THEN it stops with a message that names `DOCKET_GITHUB_TOKEN` and contains no part of the value

#### Scenario: Search for the token after an approval

- GIVEN the live mode with a known token, and a GitHub that repeats it in the message of every failure
- WHEN an approval succeeds, and others fail at the first read, at the removal, at the addition and at the check after it
- THEN neither the output of the process, nor any answer, nor any row of `decision` contains the token

#### Scenario: Search for the token after an issue

- GIVEN the live mode with a known token, and a GitHub that repeats it in the message of every failure
- WHEN the creation of an issue succeeds, and others fail with 401, 403, 422 and 500
- THEN neither the output of the process, nor any answer, nor any row of `decision` contains the token

### Requirement: Tables at the start

The API SHALL bring the database to the current tables before it accepts requests, on an empty database and on one of an earlier version.

#### Scenario: Empty database

- GIVEN an empty database
- WHEN the migrations run
- THEN the tables `repository`, `item_snapshot`, `decision`, `seen_mark` and `created_issue` exist

#### Scenario: Database of the skeleton

- GIVEN a database on which the version without any table has run
- WHEN the migrations run
- THEN the tables `repository`, `item_snapshot`, `decision`, `seen_mark` and `created_issue` exist
- AND a second run changes nothing

#### Scenario: Database of the version before

- GIVEN a database with the tables `repository`, `item_snapshot`, `decision` and `seen_mark` and stored data
- WHEN the migrations run
- THEN the table `created_issue` exists and the stored data is unchanged
