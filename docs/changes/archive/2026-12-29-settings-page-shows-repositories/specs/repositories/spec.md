# Repositories

## ADDED Requirements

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
