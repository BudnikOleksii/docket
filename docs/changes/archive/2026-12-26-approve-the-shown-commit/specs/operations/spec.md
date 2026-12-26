# Operations: delta

## ADDED Requirements

### Requirement: What Docket sends to GitHub

The API SHALL read GitHub with `GET` only. The only other requests it may send are the two of an approval: removing the label `approved` from one pull request and adding it to the same one. Any other method, address or content SHALL be refused before it leaves the API, and a write SHALL NOT follow a redirect.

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

## MODIFIED Requirements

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

### Requirement: Tables at the start

The API SHALL bring the database to the current tables before it accepts requests, on an empty database and on one of an earlier version.

#### Scenario: Empty database

- GIVEN an empty database
- WHEN the migrations run
- THEN the tables `repository`, `item_snapshot` and `decision` exist

#### Scenario: Database of the skeleton

- GIVEN a database on which the version without any table has run
- WHEN the migrations run
- THEN the tables `repository`, `item_snapshot` and `decision` exist
- AND a second run changes nothing

#### Scenario: Database of the version before

- GIVEN a database with the tables `repository` and `item_snapshot` and stored data
- WHEN the migrations run
- THEN the table `decision` exists and the stored data is unchanged

## REMOVED Requirements

### Requirement: Docket only reads GitHub

Replaced by "What Docket sends to GitHub": an approval writes a label.
