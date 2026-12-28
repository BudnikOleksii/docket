## MODIFIED Requirements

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
