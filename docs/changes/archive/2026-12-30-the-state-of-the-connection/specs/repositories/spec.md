# Repositories

## ADDED Requirements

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
| the API gives no answer, an error, or nothing within 10 seconds | The API does not answer. The state of the connection is not known. | API не відповідає. Стан підключення невідомий. |

Until the first answer the section SHALL have the status "Checking the connection" ("Підключення перевіряється"). The connection SHALL be asked for when the page opens or its tab becomes visible with an answer older than a minute, when a repository was added or removed, and after a click on "Check again", but not once a minute. Until the answer to such a click the button SHALL say "Checking…" ("Перевіряється…") and send nothing more. When the button goes away and had the focus, the focus SHALL go to the heading "GitHub". When a later request to the API fails, its sentence SHALL replace the older answer. The state of the connection SHALL change nothing in the rest of the page.

#### Scenario: Refused token

- GIVEN a connection with `TOKEN_REFUSED`
- WHEN the user opens `/settings` in English, and in Ukrainian
- THEN an alert in the section has the sentence of the table, with where to put a new token and to restart Docket
- AND the section names no repository, and the page has no field for a token

#### Scenario: Each other reason

- GIVEN a connection with each other failure code, and an API that answers an error for the connection but not for the list
- WHEN the user opens `/settings` in English, and in Ukrainian
- THEN the section has the sentence of the table and the button, and the list of repositories stays as it is

#### Scenario: Check again

- GIVEN a connection with `TOKEN_REFUSED`, and an API that gives a login from now on
- WHEN the user clicks "Check again" twice before the answer
- THEN one request is sent, and the button says "Checking…" until the answer
- AND after it the section says who is connected, the button is gone, and the heading "GitHub" has the focus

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

## MODIFIED Requirements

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
