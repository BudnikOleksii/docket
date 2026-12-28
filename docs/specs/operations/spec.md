# Operations

## Purpose

What starting and running the API depends on: where the GitHub data comes from, the environment, the live mode with its address and its web app, and the tables at the start. It is no screen; it is written down because the owner's token and data depend on it.

## Requirements

### Requirement: Source of the GitHub data

`DOCKET_GITHUB` SHALL choose where the data comes from: `fixture`, the recorded files, or `live`, GitHub. Without the variable it SHALL be `fixture`. With `fixture` the API SHALL send nothing to GitHub. With `live` the API SHALL NOT start without a token in `DOCKET_GITHUB_TOKEN`. `DOCKET_REPOSITORIES` is a list of repositories for the first start only (`repositories`): without it, or when it is empty, the API SHALL start; with an entry that is not `owner/name`, or with the same name twice, it SHALL NOT. The message SHALL name the variable and never its value.

#### Scenario: The default

- GIVEN an environment without `DOCKET_GITHUB`
- WHEN the API starts and the queue is requested
- THEN the answer has the recorded data

#### Scenario: Live without a token

- GIVEN `DOCKET_GITHUB` is `live` and `DOCKET_GITHUB_TOKEN` is missing or empty
- WHEN the API starts
- THEN it stops with a message that names `DOCKET_GITHUB_TOKEN`

#### Scenario: Live with a wrong list of repositories

- GIVEN `DOCKET_GITHUB` is `live` and `DOCKET_REPOSITORIES` has an entry that is not `owner/name`, or the same name twice, also in another letter case
- WHEN the API starts
- THEN it stops with a message that names `DOCKET_REPOSITORIES` and does not repeat the entry

#### Scenario: Live without a list of repositories

- GIVEN `DOCKET_GITHUB` is `live`, a token, and `DOCKET_REPOSITORIES` is missing or empty
- WHEN the API starts on an empty database and the queue is requested
- THEN the answer is a success without repositories, waiting items and days, and nothing is sent to GitHub

#### Scenario: Unknown source

- GIVEN `DOCKET_GITHUB` is `other-value`
- WHEN the API starts
- THEN it stops with a message that names `DOCKET_GITHUB` and does not contain `other-value`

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

The token SHALL NOT be in an answer, a log line, an error or a row of the tables `decision` and `repository`, also when GitHub or the network layer repeats it in its own error.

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

#### Scenario: Search for the token after adding a repository

- GIVEN the live mode with a known token, and a GitHub that repeats it in the message of every failure
- WHEN a repository is added and removed, and other addings fail with 401, 403, 404 and 500 and with a broken connection
- THEN neither the output of the process, nor any answer, nor any row of `repository` contains the token

### Requirement: Address of the live mode

In live mode the API SHALL be reachable on the machine at `127.0.0.1:4100` only, whatever `PORT` says. It SHALL answer only when the `Host` of the request is exactly `127.0.0.1:4100`; every other request, also one for a file, SHALL get 403. In fixture mode the API SHALL listen on `127.0.0.1` and the port of `PORT`.

#### Scenario: The right host

- GIVEN the live mode
- WHEN `/api/health` is requested with the host `127.0.0.1:4100`
- THEN the answer is the health of the API

#### Scenario: Another host

- GIVEN the live mode
- WHEN `/`, `/api/queue` and `/api/health` are requested with the hosts `localhost:4100`, `127.0.0.1` and `example.com:4100`
- THEN every answer is 403

#### Scenario: The port of the development

- GIVEN `DOCKET_GITHUB` is `live` and `PORT` is 4001
- WHEN the address to listen on is computed
- THEN it is `127.0.0.1` and 4100

#### Scenario: Published ports

- GIVEN the compose file of the live mode
- WHEN its published ports are read
- THEN the only one of the live services is `127.0.0.1:4100`
- AND the live database publishes none

### Requirement: The live mode serves the web app

In live mode the API SHALL serve the built web app: its files, and its page for every other address outside `/api`. An unknown address below `/api` SHALL get the 404 of the API. In fixture mode the API SHALL serve no web app.

#### Scenario: The page

- GIVEN the live mode and a built web app
- WHEN `/` is requested
- THEN the answer is the page of the web app

#### Scenario: Unknown address of the API

- GIVEN the live mode
- WHEN `/api/unknown` is requested
- THEN the answer is a 404 in JSON and not the page of the web app

#### Scenario: Fixture mode

- GIVEN the fixture mode
- WHEN `/` is requested from the API
- THEN the answer is 404

### Requirement: Tables at the start

The API SHALL bring the database to the current tables before it accepts requests, on an empty database and on one of an earlier version.

#### Scenario: Empty database

- GIVEN an empty database
- WHEN the migrations run
- THEN the tables `repository`, `item_snapshot`, `decision`, `seen_mark`, `created_issue` and `repository_import` exist

#### Scenario: Database of the skeleton

- GIVEN a database on which the version without any table has run
- WHEN the migrations run
- THEN the tables `repository`, `item_snapshot`, `decision`, `seen_mark`, `created_issue` and `repository_import` exist
- AND a second run changes nothing

#### Scenario: Database of the version before

- GIVEN a database with the tables `repository`, `item_snapshot`, `decision`, `seen_mark` and `created_issue` and stored data
- WHEN the migrations run
- THEN the table `repository_import` exists and the stored data is unchanged
- AND no stored repository is in the list before the first start has added the ones of `DOCKET_REPOSITORIES`
