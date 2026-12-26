# Queue: delta

## MODIFIED Requirements

### Requirement: Reading GitHub on demand

In live mode the API SHALL ask GitHub about a repository only when the queue or an item of that repository is requested and the data of that repository is older than one minute. A request for an item SHALL read and wait for the repository of that item only, and it SHALL be the same reading as the one for the queue. Requests at the same time SHALL share one reading. An answer SHALL wait for a running reading at most 8 seconds; after that it SHALL be built from the stored data while the reading goes on. The data SHALL survive a restart of the API. An approval is the one other request that asks GitHub: it reads the one pull request it is about, whatever the age of the data (`decisions`).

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

### Requirement: Only what may have changed

A request to GitHub SHALL repeat the ETag of the stored answer to the same request, with three exceptions: the check of the head of an open pull request after its files were read, whose answer is not stored, the reads of the pull request itself during an approval, and the files that were stored before Docket kept diffs, until they are stored with them. An answer 304 SHALL keep the stored data and count as fresh. The files and comments of a pull request that did not change since they were read SHALL NOT be asked for again, when they were read at least a minute after its last change. Files of an open pull request that were stored without diffs are asked for all the same, and an approval asks for every part of its pull request. A 304 for a full page SHALL NOT hide a page that was added after it.

#### Scenario: Nothing changed

- GIVEN stored data that is older than one minute, and a GitHub that answers 304 to every known ETag
- WHEN the queue is requested
- THEN every request to GitHub has the ETag of the stored answer, except the check of the head of an open pull request whose files were asked for
- AND the rows are the same, the time of the repository is new and there is no failure
- AND a request within the next minute sends nothing to GitHub

#### Scenario: An open pull request that changed just before it was read

- GIVEN stored data with an open pull request that was read 30 seconds after its last change, its files with their diffs
- WHEN the queue is requested after a minute, nothing changed and GitHub answers 304 to every known ETag
- THEN its files and comments are asked for with the ETags of the stored answers
- AND its head is checked once, and this is the only request without an ETag
- AND the pull request has the same reason, head and lines as before

#### Scenario: A new comment on one pull request

- GIVEN stored data with two merged pull requests, both read more than a minute after their last change
- AND one of them got a review with the verdict `changes` since then
- WHEN the queue is requested after a minute
- THEN GitHub is asked for the comments of that one and not of the other one
- AND that one has the reason "merged past the review"

#### Scenario: More than one page

- GIVEN a pull request with 101 comments, the last one being the review of the merged commit with the verdict `pass`
- WHEN the queue is requested, and again when GitHub answers 304 to every page
- THEN both times it does not have the reason "merged past the review"

#### Scenario: A new page behind an unchanged one

- GIVEN stored data of a pull request with exactly 100 comments, none of them a review of the merged commit, and so with the reason "merged past the review"
- AND comment 101 since then, a review of the merged commit with the verdict `pass`
- WHEN the queue is requested after a minute and GitHub answers 304 to the first page of the comments
- THEN the pull request does not have the reason "merged past the review"

### Requirement: Agent stopped

An open issue with the label `needs human`, and an open pull request with it that has neither "approval needed" nor "deviation to accept", SHALL have the reason "agent stopped". A pull request with a valid `approved` that is newer than the last time `needs human` was set SHALL NOT have it, because afk then removes the label itself. It waits since the last time the label was set. The reason SHALL carry:

- the ids of the story items with an open deviation, in the order of the comments and each once. A deviation is a comment of the kind `deviation` on the story, and it is open while no unmarked comment by a login in `humans` follows it on the story or on its pull request;
- the first sentence of the last comment of the kind `report`, without its marker and headings, or nothing when there is none. The note of a claim that was released is not a report.

For a pull request the comments of its open story SHALL count together with its own. Only comments by a login in `humans` SHALL count.

#### Scenario: A stopped story

- GIVEN the recorded #230, with the label `needs human`, a deviation of A2 and a later report
- WHEN the queue is computed
- THEN its reason carries the id A2 and the sentence "This story waits for the owner's decision on `A2`."

#### Scenario: The owner has answered the deviation

- GIVEN an issue with `needs human`, a deviation of A2, then an unmarked comment of the owner, then a deviation of B1
- WHEN the queue is computed
- THEN the reason carries only the id B1

#### Scenario: No deviation and no report

- GIVEN an issue with `needs human` that has only a released claim and a report of a login that is not in `humans`
- WHEN the queue is computed
- THEN it has the reason "agent stopped" without ids and without a sentence

#### Scenario: A stopped pull request

- GIVEN an open pull request with `needs human` that touches no risky path, and whose open story has a deviation of A1 and no label
- WHEN the queue is computed
- THEN the pull request has the reason "agent stopped" with the id A1

#### Scenario: The label on a pull request that needs approval

- GIVEN a pull request with the label `needs human` that needs approval
- WHEN the queue is computed
- THEN its only reason is "approval needed"

#### Scenario: A sentence over two lines

- GIVEN a report that starts with a heading, then a sentence that goes on in the next line, then another one
- WHEN the queue is computed
- THEN the text in the reason is only the first sentence, its lines joined by a space

#### Scenario: Approved after the agent stopped

- GIVEN two pull requests that touch a risky path and passed the review, each with `needs human` set at 12:10 and a valid `approved`, one set at 12:30 and one at 12:05
- WHEN the queue is computed
- THEN the first does not wait, and the second has the reason "agent stopped"

### Requirement: Repository that cannot be read

When a repository cannot be read, the queue SHALL be built from its last complete data, and the answer SHALL say for this repository what is wrong and since when. The reasons are: GitHub does not answer, the token is refused, the limit of requests is reached, no access to the repository, its `afk.config.json` is missing or not valid, and an answer that cannot be read. With the limit the answer SHALL also say when it ends, and GitHub SHALL NOT be asked about the repository before that. The one exception is the removal of a label that an approval has just added (`decisions`). When GitHub names no end, it SHALL be one minute after the failure. "Since" SHALL be the first failure with this reason after the last success. A successful reading SHALL remove the failure. The other repositories SHALL NOT be affected.

#### Scenario: GitHub does not answer

- GIVEN stored data with one merged pull request, and a GitHub that does not answer, or answers with 502
- WHEN the queue is requested
- THEN the answer has the stored pull request and the old time of the repository
- AND the failure is `GITHUB_NOT_ANSWERING` with the time of this attempt

#### Scenario: Still failing

- GIVEN a repository that fails with `GITHUB_NOT_ANSWERING` since 13:00
- WHEN the queue is requested at 13:05 and GitHub still does not answer
- THEN GitHub was asked again
- AND the failure still says 13:00

#### Scenario: Another reason

- GIVEN a repository that fails with `GITHUB_NOT_ANSWERING` since 13:00
- WHEN the queue is requested at 13:05 and GitHub refuses the token
- THEN the failure is `TOKEN_REFUSED` since 13:05

#### Scenario: GitHub works again

- GIVEN a repository with a failure
- WHEN the queue is requested and GitHub answers
- THEN the repository has a new time and no failure

#### Scenario: Token refused

- GIVEN stored data and a GitHub that answers 401
- WHEN the queue is requested
- THEN the answer has the stored rows and the failure `TOKEN_REFUSED`

#### Scenario: No requests left

- GIVEN stored data and a GitHub that answers 403 with no requests left and a limit that ends at 13:40
- WHEN the queue is requested at 13:10
- THEN the answer has the stored rows and the failure `LIMIT_REACHED` with the end 13:40
- AND a request at 13:39 sends nothing to GitHub, and one at 13:41 does

#### Scenario: A limit without an end

- GIVEN stored data and a GitHub that answers 403 with a message about a rate limit, without `retry-after`, with requests remaining and an hourly window that ends at 13:50
- WHEN the queue is requested at 13:10
- THEN the failure is `LIMIT_REACHED` with the end 13:11
- AND a request at 13:12 asks GitHub again

#### Scenario: One of two repositories fails

- GIVEN two repositories without stored data, where the `afk.config.json` of the second one is not valid
- WHEN the queue is requested
- THEN the answer has the merges of the first one, with its time and no failure
- AND the second one has no time and the failure `CONFIG_NOT_READABLE`

#### Scenario: A repository that does not exist

- GIVEN a repository for which GitHub answers 404
- WHEN the queue is requested
- THEN it has the failure `ACCESS_DENIED`

#### Scenario: A reading that stops in the middle

- GIVEN stored data, and a GitHub that gives a new list of pull requests and then fails for the files of one
- WHEN the queue is requested
- THEN the rows and the time are the ones of the stored data, with the failure `GITHUB_NOT_ANSWERING`
- AND the next successful reading has the new pull requests
