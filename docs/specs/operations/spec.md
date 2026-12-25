# Operations

## Purpose

What starting and running the API depends on: where the GitHub data comes from, the environment, the live mode with its address and its web app, and the tables at the start. It is no screen; it is written down because the owner's token and data depend on it.

## Requirements

### Requirement: Source of the GitHub data

`DOCKET_GITHUB` SHALL choose where the data comes from: `fixture`, the recorded files, or `live`, GitHub. Without the variable it SHALL be `fixture`. With `fixture` the API SHALL send nothing to GitHub. With `live` the API SHALL NOT start without a token in `DOCKET_GITHUB_TOKEN` and a list of repositories in `DOCKET_REPOSITORIES`. The message SHALL name the variable and never its value.

#### Scenario: The default

- GIVEN an environment without `DOCKET_GITHUB`
- WHEN the API starts and the queue is requested
- THEN the answer has the recorded data

#### Scenario: Live without a token

- GIVEN `DOCKET_GITHUB` is `live` and `DOCKET_GITHUB_TOKEN` is missing or empty
- WHEN the API starts
- THEN it stops with a message that names `DOCKET_GITHUB_TOKEN`

#### Scenario: Live with a wrong list of repositories

- GIVEN `DOCKET_GITHUB` is `live` and `DOCKET_REPOSITORIES` is missing, or has an entry that is not `owner/name`
- WHEN the API starts
- THEN it stops with a message that names `DOCKET_REPOSITORIES` and does not repeat the entry

#### Scenario: Unknown source

- GIVEN `DOCKET_GITHUB` is `other-value`
- WHEN the API starts
- THEN it stops with a message that names `DOCKET_GITHUB` and does not contain `other-value`

### Requirement: Docket only reads GitHub

The API SHALL send only `GET` requests to GitHub.

#### Scenario: A complete reading

- GIVEN a server that plays GitHub and records the requests
- WHEN the queue is requested, first without stored data and then again after the data is old
- THEN every recorded request is a `GET`

#### Scenario: Another method is refused

- GIVEN the HTTP client that the live mode uses for GitHub
- WHEN a request with the method `POST` is made with it
- THEN it fails before anything is sent

### Requirement: The token stays in the API

The token SHALL NOT be in an answer, a log line or an error of the API, also when GitHub or the network layer repeats it in its own error.

#### Scenario: Search for the token after failures

- GIVEN the live mode with a known token, and a GitHub that refuses it with 401 and repeats it in the message, then breaks the connection, then answers with 500
- WHEN the queue, the health and an unknown address are requested during each of them
- THEN neither the output of the process nor any answer contains the token

#### Scenario: A malformed token

- GIVEN `DOCKET_GITHUB` is `live` and the token has a line break inside
- WHEN the API starts
- THEN it stops with a message that names `DOCKET_GITHUB_TOKEN` and contains no part of the value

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
- THEN the tables `repository` and `item_snapshot` exist

#### Scenario: Database of the skeleton

- GIVEN a database on which the version without any table has run
- WHEN the migrations run
- THEN the tables `repository` and `item_snapshot` exist
- AND a second run changes nothing
