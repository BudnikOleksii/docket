## MODIFIED Requirements

### Requirement: Reading GitHub on demand

In live mode the API SHALL ask GitHub about a repository only when the queue or an item of that repository is requested and the data of that repository is older than one minute. A request for an item SHALL read and wait for the repository of that item only, and it SHALL be the same reading as the one for the queue. Requests at the same time SHALL share one reading. An answer SHALL wait for a running reading at most 8 seconds; after that it SHALL be built from the stored data while the reading goes on. The data SHALL survive a restart of the API. Two other kinds of requests ask GitHub, whatever the age of the data: a decision, about its one item (`decisions`), and the adding of a repository (`repositories`). The first reading of a repository whose identity on GitHub is not known yet SHALL also ask for that.

#### Scenario: First request

- GIVEN no stored data and a repository with a pull request that was merged today
- WHEN the queue is requested
- THEN the answer has this pull request, computed by the same rules as the recorded ones
- AND the time of the repository is the beginning of this reading

#### Scenario: Nobody asks

- GIVEN data that is older than one minute
- WHEN no request for the queue or an item comes
- THEN nothing is sent to GitHub

#### Scenario: Data of the last minute

- GIVEN data that was read 60 seconds ago
- WHEN the queue is requested
- THEN nothing is sent to GitHub and the answer has the stored data

#### Scenario: Older data

- GIVEN data that was read 61 seconds ago, and a pull request that was merged since then
- WHEN the queue is requested
- THEN the answer has the new pull request

#### Scenario: Two requests at the same time

- GIVEN no stored data
- WHEN the queue is requested twice at the same time
- THEN GitHub gets each request once and both answers have the same rows

#### Scenario: A long reading

- GIVEN stored data that is older than one minute, and a GitHub that needs longer than the waiting time
- WHEN the queue is requested
- THEN the answer has the stored data with its old time and without a failure
- AND a request after the end of the reading has the new data

#### Scenario: A long first reading

- GIVEN no stored data and a GitHub that needs longer than the waiting time
- WHEN the queue is requested
- THEN the answer names the repository without a time and without a failure, and has no day

#### Scenario: After a restart

- GIVEN data that was read 30 seconds ago, and an API that was started again since then
- WHEN the queue is requested
- THEN nothing is sent to GitHub and the answer has the stored data

#### Scenario: An item is requested

- GIVEN two repositories with data older than one minute, the first with an open pull request and a merge of six days ago
- WHEN the open pull request is requested, and the queue within the next minute
- THEN the first request asks GitHub only about the first repository
- AND the queue asks only about the second one and still has the merge of six days ago

#### Scenario: Queue and item at the same time

- GIVEN no stored data
- WHEN the queue and an item are requested at the same time
- THEN GitHub gets each request once
