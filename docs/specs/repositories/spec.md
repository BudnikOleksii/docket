# Repositories

## Purpose

Which repositories Docket reads. The list is kept by Docket and changed by the owner while it runs: read it, add a repository, remove one. The queue, the pages of items and every decision use exactly this list. The page `/settings` shows it: when each repository was read and what is wrong with it.

## Requirements

### Requirement: The list of repositories

`GET /api/repositories` SHALL name every repository in the list of Docket, in the order in which they were added, with its owner, its name, the time of its last reading and what is wrong with it, if anything is, with the codes of the queue. A repository that was never read completely SHALL have no time. The answer SHALL say whether the data is recorded. The request SHALL NOT ask GitHub. A repository that is only stored from earlier readings SHALL NOT be in the list. In live mode the queue, the pages of items and every decision SHALL use exactly the repositories of this list.

#### Scenario: Read and failed

- GIVEN a list with `owner/demo`, read at 13:00, and `owner/other`, whose first reading failed because its config is missing
- WHEN the list is requested
- THEN it has `owner/demo` with this time and without a failure, and `owner/other` without a time and with `CONFIG_NOT_READABLE`
- AND it says that the data is not recorded
- AND nothing is sent to GitHub

#### Scenario: Not read yet

- GIVEN a repository in the list for which nobody requested the queue yet
- WHEN the list is requested
- THEN the repository has neither a time nor a failure

#### Scenario: Only stored

- GIVEN a stored reading of `owner/old`, which is not in the list
- WHEN the list and the queue are requested
- THEN neither names `owner/old`, and GitHub is not asked about it

### Requirement: Adding a repository

`POST /api/repositories` SHALL take a repository as `owner/name` or as its address on GitHub. Docket SHALL first read it completely once, and SHALL add it only after this reading succeeded, with the name that GitHub gives it now. Otherwise the list SHALL stay as it is and the answer SHALL say why, with the code of the failure that the queue uses. While a limit of requests lasts that Docket has met since its start, or that is stored for a repository in the list, an adding SHALL be refused without asking GitHub. A text that is neither a name nor an address of a repository on GitHub SHALL get 400. Nothing SHALL be written to GitHub.

#### Scenario: By name

- GIVEN a repository `owner/demo` with a valid `afk.config.json` and an open pull request that waits, and an empty list
- WHEN `owner/demo` is added
- THEN the answer names it with the time of this reading and without a failure
- AND the list has it, and the next answer for the queue has the pull request without asking GitHub again
- AND GitHub got only `GET` requests

#### Scenario: By address

- GIVEN a repository `owner/demo` that is not in the list
- WHEN it is added as `https://github.com/owner/demo`, `https://github.com/owner/demo/`, `https://github.com/owner/demo.git`, `github.com/owner/demo` or `https://github.com/owner/demo?tab=readme-ov-file#readme`
- THEN each adds `owner/demo`

#### Scenario: Not a repository

- GIVEN any list
- WHEN an empty text, `demo`, `owner/..`, `https://example.com/owner/demo`, `https://github.com/owner/demo/pull/5` or a value that is not a text is added
- THEN each gets 400, and nothing is sent to GitHub

#### Scenario: No access

- GIVEN a GitHub that answers 404 for `owner/secret`
- WHEN it is added
- THEN the answer is a refusal with `GITHUB_FAILED` and `ACCESS_DENIED`, and the list does not have it

#### Scenario: No config or a broken one

- GIVEN a repository without `afk.config.json`, and others whose file is not JSON or lacks `humans`
- WHEN each is added
- THEN each answer is a refusal with `GITHUB_FAILED` and `CONFIG_NOT_READABLE`, and the list has none of them

#### Scenario: A failure in the middle

- GIVEN a GitHub that answers for the config and then breaks the connection
- WHEN the repository is added
- THEN the answer is a refusal with `GITHUB_FAILED` and `GITHUB_NOT_ANSWERING`, and neither the list nor the queue has the repository

#### Scenario: During a limit

- GIVEN a repository in the list whose last reading met a limit of requests that has not ended
- WHEN another repository is added
- THEN the answer is a refusal with `GITHUB_FAILED` and `LIMIT_REACHED`, and nothing is sent to GitHub

#### Scenario: A limit that an adding met

- GIVEN an adding of `owner/demo` that GitHub refused because of a limit of requests that ends at 13:10
- WHEN `owner/demo` is added again before 13:10, and once more after it
- THEN the first of these is refused with `GITHUB_FAILED` and `LIMIT_REACHED`, and nothing is sent to GitHub
- AND the second is a success

#### Scenario: The limit of a removed repository

- GIVEN a repository whose last reading met a limit that has not ended, and which was removed after that
- WHEN a repository is added
- THEN the answer is a refusal with `GITHUB_FAILED` and `LIMIT_REACHED`, and nothing is sent to GitHub

### Requirement: A repository is in the list once

The same repository SHALL NOT be in the list twice: not in another letter case, and not under a name it had before. Adding it again SHALL be refused with `ALREADY_LISTED` and the name it has in the list. When two entries turn out to be the same repository, only one SHALL stay, and what was marked as seen SHALL stay with it.

#### Scenario: Another letter case

- GIVEN `owner/demo` in the list
- WHEN `Owner/DEMO` is added
- THEN the answer is a refusal with `ALREADY_LISTED` and `owner/demo`, and nothing is sent to GitHub

#### Scenario: A renamed repository

- GIVEN a repository that GitHub renamed from `owner/old` to `owner/new`, and an empty list
- WHEN `owner/old` is added
- THEN the list has `owner/new`
- AND adding `owner/old` again is refused with `ALREADY_LISTED` and `owner/new`

#### Scenario: Renamed after it was added

- GIVEN `owner/old` in the list, which GitHub has renamed to `owner/new` since then, whether it was added by the owner or came from `DOCKET_REPOSITORIES` and was never read
- WHEN `owner/new` is added
- THEN the answer is a refusal with `ALREADY_LISTED` and `owner/old`, and the list has one entry

#### Scenario: It is not known whether it is the same

- GIVEN `owner/other` in the list, never read, and a GitHub that breaks the connection for it but not for `owner/demo`
- WHEN `owner/demo` is added
- THEN the answer is a refusal with `GITHUB_FAILED` and `GITHUB_NOT_ANSWERING`, and the list does not have `owner/demo`

#### Scenario: Another repository is gone

- GIVEN `owner/other` in the list, never read, and a GitHub that answers 404 or 410 for it
- WHEN `owner/demo` is added
- THEN it is a success, and the list has both

#### Scenario: Two names in the environment

- GIVEN `DOCKET_REPOSITORIES` is `owner/old,owner/new` at the first start, and both are the same repository, which is called `owner/new` now
- WHEN the queue was requested and both were read
- THEN the list has only `owner/new`, and this answer for the queue names only `owner/new` and has each item once

#### Scenario: Two at the same time

- GIVEN `owner/demo`, which is not in the list
- WHEN it is added twice at the same time
- THEN one answer is the success, the other a refusal with `ALREADY_LISTED`, and the list has it once

### Requirement: Removing a repository

`DELETE /api/repositories/{owner}/{name}` SHALL take the repository out of the list, in any letter case. The next answer for the queue SHALL NOT name it or have an item of it, also when a reading of it was running, and the page of its items SHALL be not known. Nothing SHALL be sent to GitHub. What was marked as seen and the numbers of created issues SHALL be there again when the repository is added again, also when GitHub renamed it in between. Removing a repository that is not in the list SHALL succeed and change nothing.

#### Scenario: Its items are gone

- GIVEN `owner/demo` and `owner/other` in the list, each with an item in the queue
- WHEN `owner/demo` is removed
- THEN the next answer for the queue has only `owner/other` and its item
- AND an item of `owner/demo` gets 404 with `ITEM_NOT_KNOWN`
- AND the removal sent nothing to GitHub

#### Scenario: During a reading

- GIVEN a reading of `owner/demo` that is running, and a request for the queue that waits for it
- WHEN `owner/demo` is removed, the queue is requested again, and the reading ends after that
- THEN neither answer for the queue names `owner/demo`, and a later one does not either

#### Scenario: Added again during the old reading

- GIVEN a reading of `owner/demo` that began before it was removed and is still running
- WHEN `owner/demo` is added again, and the old reading then ends or fails
- THEN the queue has what the adding read, without a failure

#### Scenario: Marks come back

- GIVEN a merged pull request of `owner/demo` with a ticked question and an issue that was created from it
- WHEN `owner/demo` is removed and added again
- THEN the question is ticked and has the number of its issue

#### Scenario: Marks come back under a new name

- GIVEN the same, and GitHub renames the repository to `owner/new` after the removal
- WHEN `owner/new` is added
- THEN the question is ticked and has the number of its issue

#### Scenario: Not in the list

- GIVEN a list without `owner/unknown`
- WHEN `owner/unknown` is removed
- THEN the answer is the one of a success, and the list is unchanged

### Requirement: Repositories of the first start

At the first start in live mode with a database, the repositories of `DOCKET_REPOSITORIES` SHALL be added to the list once, in their order and without asking GitHub. After that only the list SHALL decide: a later start SHALL NOT add anything from the variable, also when the list is empty or the variable was missing at the first start.

#### Scenario: The first start

- GIVEN a database without a list, with a stored reading of `owner/demo` and one of `owner/old`, and `DOCKET_REPOSITORIES` is `owner/other,owner/demo`
- WHEN the API starts
- THEN the list has `owner/other` and `owner/demo` in this order, the second with the time of its stored reading
- AND it does not have `owner/old`

#### Scenario: A restart

- GIVEN a list that came from `owner/demo,owner/other`, from which `owner/demo` was removed and to which `owner/third` was added
- WHEN the API starts again with the same variable
- THEN the list has `owner/other` and `owner/third`

#### Scenario: A restart with an empty list

- GIVEN a list from which every repository was removed
- WHEN the API starts again with the same variable
- THEN the list is empty

#### Scenario: The variable comes later

- GIVEN a first start without `DOCKET_REPOSITORIES`
- WHEN the API starts again with `owner/demo` in it
- THEN the list is empty

### Requirement: The list with recorded data

With recorded data the list SHALL have the recorded repository with the time of the recording and SHALL say that the data is recorded. Adding and removing SHALL be refused with `RECORDED_DATA` and change nothing. None of it SHALL need the database.

#### Scenario: Reading the list

- GIVEN the recorded data and a database that does not answer
- WHEN the list is requested
- THEN it has only `owner/supertool`, read at 2026-12-24T13:00:00Z, without a failure, and says that the data is recorded

#### Scenario: Adding and removing

- GIVEN the recorded data
- WHEN `owner/demo` is added and `owner/supertool` is removed
- THEN both answers are a refusal with `RECORDED_DATA`, and the list is unchanged

### Requirement: Only the web app changes the list

Adding and removing SHALL pass the checks of every request that writes: the media type JSON, the header `X-Docket-Request: 1` and an `Origin` of the web app. Otherwise the answer SHALL be 403, and neither the list nor GitHub SHALL be touched.

#### Scenario: A request of another page

- GIVEN `owner/demo` in the list
- WHEN `owner/other` is added and `owner/demo` is removed, each without the media type, without the header, and with a foreign origin
- THEN every answer is 403, the list is unchanged, and nothing is sent to GitHub

### Requirement: The settings show the repositories

The page `/settings` SHALL have the main heading "Settings" ("Налаштування") and below it the section "Repositories" ("Репозиторії") with every repository of `GET /api/repositories`, in the order of the answer. Each SHALL have its owner and its name as `owner/name` and the age of its last complete reading, or that it was not read yet. When something is wrong with it, its entry SHALL say what, with the sentences of the page of an item, and from when the data is if there is any. The title of the browser tab SHALL be "Docket: settings", and "Docket: налаштування".

The `owner/name` of an entry SHALL be plain text inside an element with `lang="en"`, with a mark in the place of each hidden character. The sentence that says what is wrong SHALL be the same as on the page of an item, also for the name in it.

#### Scenario: Read and not read yet

- GIVEN a list with `owner/demo`, read 2 minutes ago, `owner/fresh`, read less than a minute ago, and `other/demo`, never read and without a failure
- WHEN the user opens `/settings` in English, and in Ukrainian
- THEN the list has `owner/demo`, `owner/fresh` and `other/demo` in this order
- AND they say "Read 2 minutes ago", "Read just now" and "Not read yet", and "Прочитано 2 хвилини тому", "Прочитано щойно" and "Ще не прочитано"
- AND none of them says that something is wrong

#### Scenario: A failure with older data

- GIVEN `owner/demo` with the failure `GITHUB_NOT_ANSWERING` and data of 14:50 on December 24, in the time zone of the browser, and `owner/other` without a failure
- WHEN the user opens `/settings` in English
- THEN the entry of `owner/demo` says "GitHub does not answer." and gives the date and time of the data
- AND the entry of `owner/other` says only when it was read

#### Scenario: A failure without data

- GIVEN `owner/demo`, never read, with the failure `CONFIG_NOT_READABLE`
- WHEN the user opens `/settings` in English, and in Ukrainian
- THEN its entry says "Not read yet" and "The afk.config.json of demo is missing or not valid.", and "Ще не прочитано" and "Файл afk.config.json у demo відсутній або неправильний."
- AND it gives no time

#### Scenario: Each kind of failure

- GIVEN a list with one repository for each failure code, the limit ending at 15:40
- WHEN the user opens `/settings`
- THEN each entry has the sentence that the page of an item has for this code

#### Scenario: A hidden character in a name

- GIVEN a repository whose name in the answer has U+200B
- WHEN the user opens `/settings`
- THEN the `owner/name` of its entry has a mark with "U+200B" in its place, inside an element with `lang="en"`

#### Scenario: Title of the tab

- GIVEN a browser in English, and one in Ukrainian
- WHEN the user opens `/settings` by its address
- THEN the title of the tab is "Docket: settings", and "Docket: налаштування"

### Requirement: Loading, empty and failed settings

Until the first answer the page SHALL show a skeleton that tells assistive technology that the repositories are loading. When the list is empty, the page SHALL say so. When the API does not answer, answers with an error or has given no complete answer after 10 seconds, the page SHALL say that the API does not answer and offer "Try again"; a list that was loaded before SHALL stay, together with the time of its oldest data if there is any.

#### Scenario: First load

- GIVEN the API has not answered yet
- WHEN the user opens `/settings` in English, and in Ukrainian
- THEN the page has its main heading and a skeleton with the status "Loading the repositories", and "Репозиторії завантажуються"
- AND it does not say that the list is empty

#### Scenario: No repository

- GIVEN an empty list that is not recorded
- WHEN the user opens `/settings` in English, and in Ukrainian
- THEN the page says "Docket reads no repository yet.", and "Docket ще не читає жодного репозиторію."
- AND the top bar has no age

#### Scenario: The first answer fails

- GIVEN an API that answers with an error
- WHEN the user opens `/settings`
- THEN the page says that the API does not answer, has the button "Try again" and does not say that the list is empty
- AND after the API works again, a click on the button shows the list

#### Scenario: The first request stays open

- GIVEN the API takes the request and never answers
- WHEN the user opens `/settings` and 10 seconds pass
- THEN the page says that the API does not answer and has the button "Try again"

#### Scenario: A refresh fails

- GIVEN a list on the screen
- WHEN the next request fails
- THEN the list stays, and a message above it says that the API does not answer, gives the date and time of the oldest data and offers "Try again"
- AND the message goes away after the next successful answer

### Requirement: Age and refresh of the settings

The top bar of the settings SHALL show the age of the data by the rules of the queue: the oldest time of the list counts, and without any time there is no age. The page SHALL refresh as the queue does: once a minute while the tab is visible, never while it is hidden, and at once when a tab becomes visible with an answer older than a minute. The ages SHALL grow while the page is open, also when requests fail.

#### Scenario: Two ages

- GIVEN two repositories, read 2 and 5 minutes ago
- WHEN the user opens `/settings` in English
- THEN the top bar says "Updated 5 minutes ago"
- AND after three minutes without a new reading it says "Updated 8 minutes ago", and the entries say "Read 5 minutes ago" and "Read 8 minutes ago"

#### Scenario: Refresh

- GIVEN a loaded page in a visible tab
- WHEN one minute passes
- THEN the API was asked one more time and the page shows the new answer

#### Scenario: Hidden tab

- GIVEN a loaded page in a tab that becomes hidden
- WHEN ten minutes pass
- THEN the page has not asked the API again
- AND when the tab becomes visible, it asks at once

### Requirement: Settings with recorded data

When the answer says that the data is recorded, the page SHALL say above the list that this is demo data. Otherwise it SHALL NOT say so.

#### Scenario: Recorded data

- GIVEN the recorded data, and a clock at 2026-12-24T13:02:00Z
- WHEN the user opens `/settings` in English, and in Ukrainian
- THEN the page says "This is demo data: Docket reads recorded files, not GitHub.", and "Це демодані: Docket читає записані файли, а не GitHub."
- AND the list has only `owner/supertool`, "Read 2 minutes ago", and "Прочитано 2 хвилини тому"

#### Scenario: Data of GitHub

- GIVEN an answer that says that the data is not recorded
- WHEN the user opens `/settings`
- THEN the page does not mention demo data
