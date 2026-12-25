# Queue (delta)

## ADDED Requirements

### Requirement: Reading GitHub on demand

In live mode the API SHALL ask GitHub about a repository only when the queue is requested and the data of that repository is older than one minute. Requests at the same time SHALL share one reading. An answer SHALL wait for a running reading at most 8 seconds; after that it SHALL be built from the stored data while the reading goes on. The data SHALL survive a restart of the API.

#### Scenario: First request

- GIVEN no stored data and a repository with a pull request that was merged today
- WHEN the queue is requested
- THEN the answer has this pull request, computed by the same rules as the recorded ones
- AND the time of the repository is the beginning of this reading

#### Scenario: Nobody asks

- GIVEN data that is older than one minute
- WHEN no request for the queue comes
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

### Requirement: Only what may have changed

A request to GitHub SHALL repeat the ETag of the last answer to the same request. An answer 304 SHALL keep the stored data and count as fresh. The files and comments of a pull request that did not change since they were read SHALL NOT be asked for again, when they were read at least a minute after its last change. A 304 for a full page SHALL NOT hide a page that was added after it.

#### Scenario: Nothing changed

- GIVEN stored data that is older than one minute, and a GitHub that answers 304 to every known ETag
- WHEN the queue is requested
- THEN every request to GitHub has the ETag of the last answer
- AND the rows are the same, the time of the repository is new and there is no failure
- AND a request within the next minute sends nothing to GitHub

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

### Requirement: Repository that cannot be read

When a repository cannot be read, the queue SHALL be built from its last complete data, and the answer SHALL say for this repository what is wrong and since when. The reasons are: GitHub does not answer, the token is refused, the limit of requests is reached, no access to the repository, its `afk.config.json` is missing or not valid, and an answer that cannot be read. With the limit the answer SHALL also say when it ends, and GitHub SHALL NOT be asked about the repository before that. When GitHub names no end, it SHALL be one minute after the failure. "Since" SHALL be the first failure with this reason after the last success. A successful reading SHALL remove the failure. The other repositories SHALL NOT be affected.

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

## MODIFIED Requirements

### Requirement: Checked repositories

The answer of `GET /api/queue` SHALL name every repository that Docket reads, with its owner, its name, the time when its data was read and what is wrong with it, if anything is. The time is the beginning of the last successful reading; a repository that was never read completely SHALL have none. A repository without a merge in the seven days SHALL be in the list too. For the recorded data the time SHALL be the time of the recording, and nothing is wrong.

#### Scenario: The recorded repository

- GIVEN the recorded files
- WHEN the queue is requested
- THEN the list of repositories has only `supertool` of `owner`, read at 2026-12-24T13:00:00Z, without a failure

#### Scenario: A repository without merges

- GIVEN two repositories, read at different times, and only the first has a merge in the last seven days
- WHEN the queue is computed
- THEN both are in the list, each with its own time
- AND the days have only the merge of the first one

### Requirement: Loading, empty and failed queue

Until the first answer the page SHALL show a skeleton that tells assistive technology that the queue is loading. When no day has a merge, the page SHALL say so and name the repositories that were read. A repository that was never read SHALL be named in a line "Not read yet" above the days, and the page SHALL NOT say that nothing was merged when no listed repository was read. When the API does not answer or answers with an error, the page SHALL say so and offer "Try again"; an answer that was loaded before SHALL stay on the screen, together with the time of its data, if any of its repositories has one. A request that has no complete answer after 10 seconds SHALL be given up and count as "does not answer".

#### Scenario: First load

- GIVEN the API has not answered yet
- WHEN the user opens `/`
- THEN the page shows a skeleton with the status "Loading the queue" and no age of the data

#### Scenario: Nothing merged

- GIVEN an answer without days that names `supertool` and `docket`, both read 2 minutes ago
- WHEN the user opens `/` in English
- THEN the page says "Nothing was merged in the last seven days" and "Checked 2 minutes ago in supertool and docket."

#### Scenario: One repository was never read

- GIVEN an answer without days that names `supertool`, read 2 minutes ago, and `docket` without a time
- WHEN the user opens `/` in English, and in Ukrainian
- THEN the page says "Not read yet: docket.", and "Ще не прочитано: docket."
- AND it says that nothing was merged, checked 2 minutes ago in `supertool` only

#### Scenario: No repository was read

- GIVEN an answer without days that names only `docket`, without a time
- WHEN the user opens `/` in English
- THEN the page says "Not read yet: docket."
- AND it does not say that nothing was merged

#### Scenario: Never read next to rows

- GIVEN an answer with a day of `supertool` that also names `docket` without a time
- WHEN the user opens `/` in English
- THEN "Not read yet: docket." stands above the rows of the day

#### Scenario: The first answer fails

- GIVEN the API answers with an error
- WHEN the user opens `/`
- THEN the page says that the API does not answer and has the button "Try again"
- AND after the API works again, a click on it shows the queue

#### Scenario: The first request stays open

- GIVEN the API takes the request and never answers
- WHEN the user opens `/` and 10 seconds pass
- THEN the page says that the API does not answer and has the button "Try again"

#### Scenario: A refresh fails

- GIVEN a queue on the screen
- WHEN the next request fails
- THEN the rows stay, and a message above them says that the API does not answer, gives the date and time of the data and offers "Try again"
- AND the message goes away after the next successful answer

#### Scenario: A refresh stays open

- GIVEN a queue on the screen
- WHEN the API takes the next request and never answers, and 10 seconds pass
- THEN the rows stay with the message that the API does not answer and "Try again"
- AND the page asks again with the next refresh

#### Scenario: A refresh fails without any time

- GIVEN an answer on the screen that names only `docket`, without a time
- WHEN the next request fails
- THEN "Not read yet: docket." stays, and the message says that the API does not answer, gives no time and offers "Try again"

### Requirement: Age and refresh of the data

The top bar SHALL show how old the data is, counted from the time when it was read; with several repositories the oldest time counts. A repository without a time SHALL NOT count, and without any time there SHALL be no age. The age SHALL grow while the page is open, also when requests fail. The page SHALL ask the API again once a minute while the tab is visible and never while it is hidden. When a tab becomes visible with an answer older than a minute, it SHALL ask at once.

#### Scenario: Age

- GIVEN two repositories, read 2 and 5 minutes ago
- WHEN the queue is shown in English, and in Ukrainian
- THEN the top bar says "Updated 5 minutes ago", and "Оновлено 5 хвилин тому"

#### Scenario: Age with a repository that was never read

- GIVEN `supertool`, read 5 minutes ago, and `docket` without a time
- WHEN the queue is shown in English
- THEN the top bar says "Updated 5 minutes ago"

#### Scenario: Fresh data

- GIVEN data that was read less than a minute ago
- WHEN the queue is shown
- THEN the top bar says "Updated just now"

#### Scenario: The age grows

- GIVEN a queue whose top bar says "Updated 2 minutes ago", and an API that has stopped answering
- WHEN three minutes pass
- THEN the top bar says "Updated 5 minutes ago"

#### Scenario: Visible tab

- GIVEN a visible tab with a loaded queue
- WHEN one minute passes
- THEN the page has asked the API one more time and shows the new answer

#### Scenario: Hidden tab

- GIVEN a tab with a loaded queue that becomes hidden
- WHEN ten minutes pass
- THEN the page has not asked the API again
- AND when the tab becomes visible, it asks at once
