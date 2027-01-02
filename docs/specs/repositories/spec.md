# Repositories

## Purpose

Which repositories Docket reads. The list is kept by Docket and changed by the owner while it runs: read it, add a repository, remove one. The queue, the pages of items and every decision use exactly this list. The page `/settings` shows it: when each repository was read and what is wrong with it. There the owner also adds and removes repositories, unless the data is recorded. It also shows the state of the connection to GitHub: whose token it is, and what is known about reading and writing each repository.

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

### Requirement: The state of the connection to GitHub

`GET /api/connection` SHALL say what the token can do: its login, and for each repository of the list, in the order of the list, whether Docket can read it and whether it can write to it. It SHALL ask GitHub at every request and SHALL send only `GET` requests. It SHALL change neither the list nor what is stored of a repository.

Reading SHALL be `WORKS` only when GitHub answered for the repository, its contents, its issues and its pull requests. It SHALL be `NO_ACCESS` when GitHub refuses one of them, and otherwise `NOT_KNOWN`. Writing SHALL be `NO_ACCESS` only when GitHub refuses the repository or when the repository is archived. Otherwise it SHALL be `NOT_KNOWN`, whatever `permissions` GitHub names, and it SHALL never be said that it works.

When GitHub does not give the login, the answer SHALL have the code of the failure that the queue uses, no login and no repository. A token that is refused at any request of the check SHALL give `TOKEN_REFUSED` in the same way. While a limit of requests lasts that Docket has met since its start, or that is stored for a repository in the list, the code SHALL be `LIMIT_REACHED` and GitHub SHALL NOT be asked. The answer SHALL wait at most 8 seconds for GitHub; what is open then SHALL NOT be known.

With recorded data the answer SHALL say that the data is recorded, without a login, a failure or a repository, and SHALL need neither GitHub nor the database. The token SHALL be neither in an answer nor in the output of the process.

#### Scenario: A token that can read

- GIVEN a token of `owner`, and a list with `owner/demo` and `owner/other`, which GitHub lets it read
- WHEN the connection is requested
- THEN the login is `owner`, and both repositories, in this order, have the reading `WORKS` and the writing `NOT_KNOWN`
- AND GitHub got only `GET` requests, and the list is as it was

#### Scenario: No access to a repository

- GIVEN `owner/demo`, for which GitHub answers 404, or 403, and `owner/other`, which can be read
- WHEN the connection is requested
- THEN `owner/demo` has `NO_ACCESS` for reading and for writing
- AND `owner/other` has the reading `WORKS`

#### Scenario: One right is missing

- GIVEN a repository that GitHub answers for, and a 403, or a 404, for its contents, its issues or its pull requests
- WHEN the connection is requested
- THEN its reading is `NO_ACCESS`, whichever of the three it is

#### Scenario: Writing is not possible

- GIVEN a repository that is archived and can be read
- WHEN the connection is requested
- THEN it has the reading `WORKS` and the writing `NO_ACCESS`

#### Scenario: The permissions of a repository decide nothing

- GIVEN a repository that can be read and is not archived, and whose `permissions` say that `push` and `triage` are false
- WHEN the connection is requested
- THEN it has the reading `WORKS` and the writing `NOT_KNOWN`

#### Scenario: One part does not answer

- GIVEN a repository whose issues get a 500, and one for which the connection breaks
- WHEN the connection is requested
- THEN the first has the reading `NOT_KNOWN`, the second has `NOT_KNOWN` for reading and for writing
- AND the login is there

#### Scenario: A refused token

- GIVEN a GitHub that answers 401 to every request, and one that does so only after it gave the login
- WHEN the connection is requested
- THEN the answer is 200 with `TOKEN_REFUSED`, without a login and without a repository

#### Scenario: GitHub does not answer

- GIVEN a GitHub that breaks the connection, one that answers 500, and one that takes longer than 8 seconds for the login
- WHEN the connection is requested
- THEN the answer has `GITHUB_NOT_ANSWERING`, without a login and without a repository

#### Scenario: A slow repository

- GIVEN a GitHub that gives the login at once and answers for `owner/demo` but not for `owner/slow` within 8 seconds
- WHEN the connection is requested
- THEN the answer comes after at most 8 seconds, with the login, the state of `owner/demo` and `NOT_KNOWN` for `owner/slow`

#### Scenario: During a limit

- GIVEN a limit of requests that a repository in the list met and that has not ended, and one that an earlier check met
- WHEN the connection is requested
- THEN the answer has `LIMIT_REACHED`, and nothing is sent to GitHub

#### Scenario: A limit after the login

- GIVEN a GitHub that gives the login and answers for `owner/demo`, and then answers for `owner/other` with a limit of requests
- WHEN the connection is requested
- THEN the answer has the login, the state of `owner/demo`, and `NOT_KNOWN` for reading and writing of `owner/other`
- AND while the limit lasts, the next request for the connection gets `LIMIT_REACHED`, and nothing is sent to GitHub

#### Scenario: The first repository answers last

- GIVEN a list with `owner/demo` and then `owner/other`, and a GitHub that answers for `owner/demo` last
- WHEN the connection is requested
- THEN `owner/demo` comes before `owner/other` in the answer

#### Scenario: An empty list

- GIVEN an empty list and a valid token
- WHEN the connection is requested
- THEN the answer has the login and no repository

#### Scenario: Recorded connection

- GIVEN the recorded data and a database that does not answer
- WHEN the connection is requested
- THEN the answer says that the data is recorded and has neither a login nor a failure nor a repository

#### Scenario: Search for the token

- GIVEN the live mode with a known token, and a GitHub that accepts it, and one that answers 401, 403, 404 or 500 or breaks the connection and repeats the token in its message and in a header
- WHEN the connection, the list of repositories and the queue are requested
- THEN neither any answer nor the output of the process contains the token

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

Until the first answer the page SHALL show a skeleton that tells assistive technology that the repositories are loading. When the list is empty, the page SHALL say so. When a request for the list fails, also because it has no complete answer after 10 seconds, the page SHALL say why, as "Failure of the API" of the design system says, and offer "Try again"; a list that was loaded before SHALL stay, together with the time of its oldest data if there is any.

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

- GIVEN an API that answers with the status 500
- WHEN the user opens `/settings`
- THEN the page says "The API answered with the error 500.", has the button "Try again" and does not say that the list is empty
- AND after the API works again, a click on the button shows the list

#### Scenario: The first request stays open

- GIVEN the API takes the request and never answers
- WHEN the user opens `/settings` and 10 seconds pass
- THEN the page says that the API does not answer and has the button "Try again"

#### Scenario: A refresh fails

- GIVEN a list on the screen
- WHEN the next request gets no answer, and in another case the status 500
- THEN the list stays, and a message above it says which of the two it is, gives the date and time of the oldest data and offers "Try again"
- AND the message goes away after the next successful answer

### Requirement: Age and refresh of the settings

The top bar of the settings SHALL show the age of the data by the rules of the queue: the oldest time of the list counts, and without any time there is no age. The list of repositories SHALL refresh as the queue does: once a minute while the tab is visible, never while it is hidden, and at once when a tab becomes visible with an answer older than a minute. The ages SHALL grow while the page is open, also when requests fail.

#### Scenario: Two ages

- GIVEN two repositories, read 2 and 5 minutes ago
- WHEN the user opens `/settings` in English
- THEN the top bar says "Updated 5 minutes ago"
- AND after three minutes without a new reading it says "Updated 8 minutes ago", and the entries say "Read 5 minutes ago" and "Read 8 minutes ago"

#### Scenario: Refresh

- GIVEN a loaded page in a visible tab
- WHEN one minute passes
- THEN the API was asked for the list one more time and the page shows the new answer

#### Scenario: Hidden tab

- GIVEN a loaded page in a tab that becomes hidden
- WHEN ten minutes pass
- THEN the page has not asked the API for the list again
- AND when the tab becomes visible, it asks at once

### Requirement: Settings with recorded data

When the answer says that the data is recorded, the page SHALL say above the list that this is demo data and that repositories can be added and removed only in the live mode. It SHALL then have no field to add a repository and no button to add or remove one. Otherwise it SHALL say neither.

#### Scenario: Recorded data

- GIVEN the recorded data, and a clock at 2026-12-24T13:02:00Z
- WHEN the user opens `/settings` in English, and in Ukrainian
- THEN the page says "This is demo data: Docket reads recorded files, not GitHub.", and "Це демодані: Docket читає записані файли, а не GitHub."
- AND it says "Repositories can be added and removed only in the live mode.", and "Додавати й прибирати репозиторії можна лише в живому режимі."
- AND the list has only `owner/supertool`, "Read 2 minutes ago", and "Прочитано 2 хвилини тому"

#### Scenario: Nothing to change

- GIVEN the recorded data
- WHEN the user opens `/settings`
- THEN its content has no text field and no button

#### Scenario: Data of GitHub

- GIVEN an answer that says that the data is not recorded
- WHEN the user opens `/settings`
- THEN the page mentions neither demo data nor the live mode

### Requirement: The settings show the connection

The page `/settings` SHALL have the section "GitHub" below the repositories and above the theme, as soon as the list of repositories is there. It SHALL say "Connected as owner." ("Підключено як owner.") with the login of the token, and name each repository as `owner/name` with what is known about reading and writing:

| State | English | Ukrainian |
|---|---|---|
| reading `WORKS` | Read: works | Читання: працює |
| reading `NO_ACCESS` | Read: no access | Читання: немає доступу |
| reading `NOT_KNOWN` | Read: not known | Читання: невідомо |
| writing `NO_ACCESS` | Write: no access | Запис: немає доступу |
| writing `NOT_KNOWN` | Write: not known | Запис: невідомо |

When the writing of a repository is not known, the section SHALL say once why: "Docket sends nothing to GitHub just to try whether it can write." ("Docket нічого не надсилає на GitHub лише для того, щоб перевірити, чи може писати."). The login and the names SHALL be plain text inside an element with `lang="en"`, with a mark in the place of each hidden character.

With recorded data the section SHALL only say "This is demo data: Docket uses no token." ("Це демодані: Docket не використовує токен."). The page SHALL never show the token or a part of it, and SHALL have no field for it.

#### Scenario: Connected

- GIVEN a connection of `owner` with `owner/demo`, reading `WORKS` and writing `NOT_KNOWN`, and `owner/other`, reading and writing `NO_ACCESS`
- WHEN the user opens `/settings` in English, and in Ukrainian
- THEN the section "GitHub" says who is connected, and has both repositories with the words of the table
- AND it says once why writing is not known

#### Scenario: Reading is not known

- GIVEN a connection with one repository, reading `NOT_KNOWN` and writing `NO_ACCESS`
- WHEN the user opens `/settings` in English, and in Ukrainian
- THEN it has "Read: not known" and "Write: no access", and "Читання: невідомо" and "Запис: немає доступу"
- AND the section does not say why writing is not known

#### Scenario: Demo data

- GIVEN the recorded data
- WHEN the user opens `/settings` in English, and in Ukrainian
- THEN the section "GitHub" says "This is demo data: Docket uses no token.", and "Це демодані: Docket не використовує токен."
- AND it has no login, no repository and no button

#### Scenario: Connected without a repository

- GIVEN a connection of `owner` and an empty list
- WHEN the user opens `/settings`
- THEN the section says "Connected as owner." and nothing about reading or writing

#### Scenario: A hidden character

- GIVEN a repository of the connection whose name has U+200B
- WHEN the user opens `/settings`
- THEN the section has a mark with "U+200B" in its place, inside an element with `lang="en"`

### Requirement: A connection that does not work

When the connection has no login, the section SHALL say why and have the button "Check again" ("Перевірити ще раз"). It SHALL then name no repository. A refused token SHALL be an alert for assistive technology.

| Why | English | Ukrainian |
|---|---|---|
| `TOKEN_REFUSED` | GitHub refused the token. Create a new one and put it into `apps/api/.env`, then restart Docket. | GitHub відхилив токен. Створи новий і запиши його в `apps/api/.env`, а потім перезапусти Docket. |
| `GITHUB_NOT_ANSWERING` | GitHub does not answer. The state of the connection is not known. | GitHub не відповідає. Стан підключення невідомий. |
| `LIMIT_REACHED` | The limit of requests to GitHub is reached. The state of the connection is not known. | Ліміт запитів до GitHub вичерпано. Стан підключення невідомий. |
| any other code | GitHub did not say whose token this is. The state of the connection is not known. | GitHub не повідомив, чий це токен. Стан підключення невідомий. |
| the API gives no answer, or nothing within 10 seconds | The API does not answer. The state of the connection is not known. | API не відповідає. Стан підключення невідомий. |
| the API answers with an error, here 500 | The API answered with the error 500. The state of the connection is not known. | API відповів помилкою 500. Стан підключення невідомий. |
| the answer of the API cannot be read | The answer of the API cannot be read. The state of the connection is not known. | Відповідь API не вдалося прочитати. Стан підключення невідомий. |

Until the first answer the section SHALL have the status "Checking the connection" ("Підключення перевіряється"). The connection SHALL be asked for when the page opens or its tab becomes visible with an answer older than a minute, when a repository was added or removed, and after a click on "Check again", but not once a minute. Until the answer to such a click the button SHALL say "Checking…" ("Перевіряється…") and send nothing more. When the button goes away and had the focus, the focus SHALL go to the heading "GitHub". When a later request to the API fails, its sentence SHALL replace the older answer. This sentence SHALL stay, with its reason, while the connection is checked again, also when the user left the page and came back. The state of the connection SHALL change nothing in the rest of the page.

#### Scenario: Refused token

- GIVEN a connection with `TOKEN_REFUSED`
- WHEN the user opens `/settings` in English, and in Ukrainian
- THEN an alert in the section has the sentence of the table, with where to put a new token and to restart Docket
- AND the section names no repository, and the page has no field for a token

#### Scenario: Each other reason

- GIVEN a connection with each other failure code, and an API that fails in each of the three ways for the connection but not for the list
- WHEN the user opens `/settings` in English, and in Ukrainian
- THEN the section has the sentence of the table and the button, and the list of repositories stays as it is

#### Scenario: Check again

- GIVEN a connection with `TOKEN_REFUSED`, and an API that gives a login from now on
- WHEN the user clicks "Check again" twice before the answer
- THEN one request is sent, and the button says "Checking…" until the answer
- AND after it the section says who is connected, the button is gone, and the heading "GitHub" has the focus

#### Scenario: Check again after an error

- GIVEN an API that answered 500 for the connection and does not answer the next request yet
- WHEN the user clicks "Check again", and in another case leaves the page and opens it again
- THEN both times the section still says "The API answered with the error 500. The state of the connection is not known."

#### Scenario: First check

- GIVEN an API that has answered for the list but not for the connection
- WHEN the user opens `/settings` in English, and in Ukrainian
- THEN the section has the status "Checking the connection", and "Підключення перевіряється", and the list and the theme can be used
- AND after 10 seconds without an answer it says that the API does not answer

#### Scenario: No list yet

- GIVEN an API that answers neither for the list nor for the connection
- WHEN the user opens `/settings`
- THEN the page has no section "GitHub"

#### Scenario: Not every minute

- GIVEN a loaded page in a visible tab
- WHEN ten minutes pass
- THEN the connection was asked for once
- AND when the tab is hidden and becomes visible again, it is asked for once more

#### Scenario: The list changes

- GIVEN a loaded page with `owner/demo`
- WHEN the user adds `owner/other`, and then removes `owner/demo`
- THEN after each the connection is asked for again, and the section names exactly the repositories of the new list

#### Scenario: Added and removed within a minute

- GIVEN a loaded page with `owner/demo`
- WHEN the user adds `owner/other` and removes it again, all within one minute
- THEN the connection is asked for again after the adding, and again after the removal
- AND the section names only `owner/demo`

### Requirement: Add a repository on the page

Below the list, also below an empty one, the page `/settings` SHALL have a field "Add a repository" ("Додати репозиторій") with the note "As owner/name or as its address on GitHub. It needs an afk.config.json." ("Як owner/name або як адреса на GitHub. Потрібен файл afk.config.json.") and the button "Add" ("Додати"). They SHALL be there only after an answer of `GET /api/repositories` that says that the data is not recorded. The button and Enter in the field SHALL send the repository with `POST /api/repositories`.

Until the answer the page SHALL say which repository Docket reads, as a status for assistive technology. The field SHALL then be read only, the button SHALL say "Adding…" ("Додається…"), and neither it nor Enter SHALL send another request. This SHALL also be so when the user left the page and came back. The page SHALL wait at most 60 seconds.

After a success the repository SHALL be in the list on the page at once, with the name of the answer, and the field SHALL be empty. The focus SHALL stay where it is. The queue SHALL then be loaded again, so that the next look at it shows no answer from before the change. All this SHALL also happen when the user has left the page.

#### Scenario: Added by name and by address

- GIVEN a list with `owner/other`, in English, and in Ukrainian
- WHEN the user types `owner/demo` and clicks "Add", or types `https://github.com/owner/demo` and presses Enter
- THEN one request is sent, and until its answer the page says "Docket reads owner/demo now. This can take a minute.", and "Docket зараз читає owner/demo. Це може тривати хвилину."
- AND after the success the list has `owner/other` and `owner/demo` in this order, the field is empty and the status is gone

#### Scenario: Only one request

- GIVEN an adding of `owner/demo` that has no answer yet
- WHEN the user clicks the button twice more, then presses Enter in the field and types
- THEN no other request was sent, and the field still has the text and the focus

#### Scenario: The page is left while Docket reads

- GIVEN an adding of `owner/demo` that has no answer yet
- WHEN the user opens the queue and comes back to the settings
- THEN the page says that Docket reads `owner/demo`, and the button does nothing
- AND after the success the list has `owner/demo`

#### Scenario: Another name

- GIVEN an API that answers the adding of `owner/old` with the entry `owner/new`
- WHEN the user adds `owner/old`
- THEN the list has `owner/new` and not `owner/old`

#### Scenario: The queue after an adding

- GIVEN a queue without a repository that was on the screen a moment ago
- WHEN the user adds `owner/demo` with success and opens the queue
- THEN the page never says that there is no repository, and it shows the items of `owner/demo`

#### Scenario: Before the first answer

- GIVEN an API that has not answered yet, and one whose first answer is an error
- WHEN the user opens `/settings`
- THEN the page has neither the field nor a button "Add"

### Requirement: Why a repository was not added

When the repository is not added, the typed text SHALL stay, and the reason SHALL stand at the field instead of its note. The reason SHALL be the description of the field, and assistive technology SHALL get it at once, without a move of the focus. It SHALL stand there for as long as the field has the text that was typed for this attempt, also when that was an address. A text that is neither `owner/name` nor the address of a repository on GitHub, also an empty one, SHALL NOT be sent, and only it SHALL mark the field as not valid.

An answer that cannot be read, and none within 60 seconds, SHALL count as not known. After every refusal and every such answer the page SHALL ask for the list again. When the list then has a repository whose adding was not known, the reason and the text SHALL go away, and the reason SHALL NOT come back. The queue SHALL then be loaded again as after a success, also when the user has left the page.

| Why | English | Ukrainian |
|---|---|---|
| not a repository | This is neither owner/name nor the address of a repository on GitHub. | Це не owner/name і не адреса репозиторію на GitHub. |
| `ALREADY_LISTED`, with the name in the list | owner/demo is in the list already. | owner/demo уже є в списку. |
| `RECORDED_DATA` | Repositories can be added and removed only in the live mode. | Додавати й прибирати репозиторії можна лише в живому режимі. |
| `GITHUB_NOT_ANSWERING` | GitHub does not answer. | GitHub не відповідає. |
| `TOKEN_REFUSED` | GitHub refuses the token. | GitHub відхиляє токен. |
| `LIMIT_REACHED` | The limit of requests to GitHub is reached. | Ліміт запитів до GitHub вичерпано. |
| `ACCESS_DENIED` | The token has no access to owner/demo, or there is no such repository. | Токен не має доступу до owner/demo, або такого репозиторію немає. |
| `CONFIG_NOT_READABLE` | The afk.config.json of owner/demo is missing or not valid. | Файл afk.config.json у owner/demo відсутній або неправильний. |
| `ANSWER_NOT_READABLE` | An answer of GitHub cannot be read. | Відповідь GitHub не вдалося прочитати. |
| not known, without an answer | The API does not answer. It is not known whether owner/demo is added. If it is, it appears in the list. | API не відповідає. Невідомо, чи додано owner/demo. Якщо так, він з’явиться в списку. |
| not known, after an error, here 500 | The API answered with the error 500. It is not known whether owner/demo is added. If it is, it appears in the list. | API відповів помилкою 500. Невідомо, чи додано owner/demo. Якщо так, він з’явиться в списку. |
| not known, the answer cannot be read | The answer of the API cannot be read. It is not known whether owner/demo is added. If it is, it appears in the list. | Відповідь API не вдалося прочитати. Невідомо, чи додано owner/demo. Якщо так, він з’явиться в списку. |

#### Scenario: Each reason

- GIVEN an API that refuses `owner/demo` once with each code of the table
- WHEN the user adds it in English, and in Ukrainian, and the list is still not recorded
- THEN the field has the sentence of the table as its description, the text `owner/demo` stays, and the list is as it was
- AND the button can be pressed again

#### Scenario: Not a repository

- GIVEN the page with an empty field
- WHEN the user presses "Add" with an empty field, and with `demo`, `https://example.com/owner/demo` and `https://github.com/owner/demo/pull/5`
- THEN nothing is sent, the text stays, the field is marked as not valid and says that this is not a repository

#### Scenario: In the list under another name

- GIVEN an API that refuses `owner/old` with `ALREADY_LISTED` and `owner/new`
- WHEN the user adds `owner/old`
- THEN the field says "owner/new is in the list already."

#### Scenario: Another text

- GIVEN a reason at the field
- WHEN the user changes the text
- THEN the reason is gone and the note is there again

#### Scenario: The reason for an address

- GIVEN an API that refuses `owner/demo` with `ACCESS_DENIED`
- WHEN the user adds `https://github.com/owner/demo`
- THEN the field keeps the address and says "The token has no access to owner/demo, or there is no such repository."

#### Scenario: Not known

- GIVEN an API that answers 500 without a refusal, one that breaks the connection, one whose success has no repository, and one that has not answered after 60 seconds
- WHEN the user adds `owner/demo`
- THEN the field says what went wrong, with the sentence of the table for each, and that it is not known whether `owner/demo` is added, the text stays, and the list was asked for again

#### Scenario: Added after all

- GIVEN `owner/demo`, of which it is not known whether it is added
- WHEN the next answer for the list has it
- THEN the reason and the text are gone
- AND they do not come back when `owner/demo` is removed after that

#### Scenario: The queue when it was added after all

- GIVEN a queue without a repository that was on the screen a moment ago, and an adding of `owner/demo` that is not known
- WHEN an answer for the list has `owner/demo`, the first one after the failure or a later one, and the user opens the queue
- THEN the page never says that there is no repository, and it shows the items of `owner/demo`

### Requirement: Remove a repository on the page

When the data is not recorded, each repository in the list SHALL have a button "Remove" ("Прибрати") whose name for assistive technology also has its `owner/name`. It SHALL open a dialog that names the repository and says that nothing changes on GitHub. Only the button "Remove" in the dialog SHALL send `DELETE /api/repositories/{owner}/{name}`; "Cancel" ("Скасувати") and Escape SHALL send nothing. The dialog SHALL close when the request is sent. Until the answer the repository SHALL stay in the list, its button SHALL say "Removing…" ("Прибирається…") and do nothing, also when the user left the page and came back.

After a success the repository SHALL leave the list on the page at once. The queue and the pages of its items SHALL then be loaded again, so that none of them shows an answer from before the removal. All this SHALL also happen when the user has left the page. When the focus was on the entry that goes away, it SHALL go to the heading "Repositories".

#### Scenario: The question

- GIVEN a list with `owner/demo` and `owner/other`
- WHEN the user clicks "Remove" of `owner/demo` in English, and in Ukrainian
- THEN a dialog "Remove a repository", and "Прибрати репозиторій", says "owner/demo leaves the list, and its items leave the queue. Nothing changes on GitHub.", and "owner/demo зникне зі списку, а його pull requests та issues з черги. На GitHub нічого не зміниться."
- AND its button "Remove" has the focus, and nothing is sent

#### Scenario: Cancelled

- GIVEN the open dialog
- WHEN the user clicks "Cancel", or presses Escape
- THEN the dialog is closed, nothing was sent, and the button of the entry has the focus

#### Scenario: Removed

- GIVEN the open dialog for `owner/demo`, and `owner/other` in the list
- WHEN the user clicks "Remove" in it
- THEN one request is sent, the dialog is closed, and the entry stays with "Removing…" until the answer
- AND after the success the list has only `owner/other`, and the heading "Repositories" has the focus

#### Scenario: The last one

- GIVEN a list with only `owner/demo`
- WHEN it is removed
- THEN the page says that Docket reads no repository yet, and the field to add one is there

#### Scenario: The queue after a removal

- GIVEN a queue with items of `owner/demo` and `owner/other`, and the page of an item of `owner/demo`, both opened a moment ago
- WHEN the user removes `owner/demo` with success and opens the queue, and the page of the item
- THEN the queue never shows an item or the name of `owner/demo`, and it has the items of `owner/other`
- AND the page of the item says that Docket does not know it

#### Scenario: A hidden character in the name to remove

- GIVEN a repository whose name in the answer has U+200B
- WHEN the user looks at its button and opens the dialog
- THEN the name of the button and the sentence of the dialog have "U+200B" in its place

### Requirement: A removal that fails

When the API refuses a removal, or gives no answer that can be read within 10 seconds, the repository SHALL stay in the list until an answer for the list does not have it. Its entry SHALL say why as an alert: after a refusal with `RECORDED_DATA` "Repositories can be added and removed only in the live mode." ("Додавати й прибирати репозиторії можна лише в живому режимі."), otherwise what went wrong, as "Failure of the API" of the design system says, and that it is not known whether the repository is removed. Its button SHALL work again, and the page SHALL ask for the list again. The alert SHALL go away with the next attempt. When the repository leaves the list, the alert SHALL go too, and it SHALL NOT come back when the repository is added again. The queue and the pages of its items SHALL then be loaded again as after a success, also when the user has left the page.

#### Scenario: No answer

- GIVEN an API that breaks the connection at the removal of `owner/demo`, and one that has not answered after 10 seconds, while the list still has `owner/demo`
- WHEN the user removes it in English, and in Ukrainian
- THEN its entry stays and says "The API does not answer. It is not known whether owner/demo is removed.", and "API не відповідає. Невідомо, чи прибрано owner/demo."
- AND the entries of other repositories say nothing about it
- AND the user can remove it again

#### Scenario: An error at the removal

- GIVEN an API that answers the removal of `owner/demo` with 500, while the list still has `owner/demo`
- WHEN the user removes it in English, and in Ukrainian
- THEN its entry stays and says "The API answered with the error 500. It is not known whether owner/demo is removed.", and "API відповів помилкою 500. Невідомо, чи прибрано owner/demo."

#### Scenario: Removed after all

- GIVEN this alert at `owner/demo`
- WHEN the next answer for the list does not have `owner/demo`
- THEN the entry and the alert are gone
- AND the alert is not there when `owner/demo` is added again

#### Scenario: The queue when it was removed after all

- GIVEN a queue with items of `owner/demo` and `owner/other`, and the page of an item of `owner/demo`, both opened a moment ago, and a removal of `owner/demo` that got no answer
- WHEN an answer for the list does not have `owner/demo`, the first one after the failure or a later one, and the user opens the queue, and the page of the item
- THEN the queue never shows an item or the name of `owner/demo`, and it has the items of `owner/other`
- AND the page of the item says that Docket does not know it

#### Scenario: The API has recorded data now

- GIVEN a page with a list that is not recorded, and an API that refuses the removal with `RECORDED_DATA` and then answers with recorded data
- WHEN the user removes a repository
- THEN until the answer for the list its entry says that repositories can be added and removed only in the live mode
- AND after it the page shows the recorded list and says that repositories can be added and removed only in the live mode
