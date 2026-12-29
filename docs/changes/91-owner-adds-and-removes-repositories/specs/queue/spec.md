# Queue

## ADDED Requirements

### Requirement: Queue without a repository

When the answer names no repository, the page `/` SHALL have the main heading "No repository yet" ("Ще немає репозиторію"), below it the sentence "Docket reads repositories that have an afk.config.json." ("Docket читає репозиторії, у яких є afk.config.json.") and the link "Add a repository" ("Додати репозиторій") to `/settings`, with the look of the main button. It SHALL NOT say that nothing waits or that nothing was merged, and the top bar SHALL have no age. When the next request fails, all this SHALL stay below the message that the API does not answer.

#### Scenario: No repository

- GIVEN an answer without repositories, items and days
- WHEN the user opens `/` in English, and in Ukrainian
- THEN the page has this heading, this sentence and this link, and no other heading
- AND it does not say that nothing waits or that nothing was merged, and has no age

#### Scenario: To the settings

- GIVEN the queue without a repository
- WHEN the user clicks "Add a repository"
- THEN `/settings` is open, without a new load of the app

#### Scenario: A refresh fails without a repository

- GIVEN the queue without a repository on the screen
- WHEN the next request fails
- THEN the page says that the API does not answer and offers "Try again", and the sentence and the link stay

#### Scenario: A repository was added

- GIVEN the queue without a repository on the screen
- WHEN the next answer names `owner/demo`, read a moment ago, without items
- THEN the main heading is "Nothing waits for you", and the link "Add a repository" is gone

## MODIFIED Requirements

### Requirement: Nothing waits

When no item waits, at least one repository is in the list and every one was read, the page SHALL say "Nothing waits for you", when it was checked and in which repositories. When no item waits and at least one repository was never read or has a failure, the page SHALL NOT say that nothing waits; it SHALL say that this is not known and name the repositories that could not be read.

#### Scenario: Nothing waits anywhere

- GIVEN an answer without waiting items that names `supertool` and `docket`, both read 2 minutes ago without a failure
- WHEN the user opens `/` in English, and in Ukrainian
- THEN the main heading is "Nothing waits for you", and "Нічого не чекає на тебе"
- AND below it stands "Checked 2 minutes ago in supertool and docket.", and "Перевірено 2 хвилини тому в supertool і docket."

#### Scenario: One repository fails

- GIVEN an answer without waiting items, where `docket` has older data and a failure
- WHEN the user opens `/` in English, and in Ukrainian
- THEN the main heading is "What waits for you is not known", and "Невідомо, що чекає на тебе"
- AND below it stands "Could not be read: docket.", and "Не вдалося прочитати: docket."

#### Scenario: One repository without any data

- GIVEN an answer without waiting items, where `docket` was never read
- WHEN the user opens `/` in English
- THEN the main heading is "What waits for you is not known", and "Not read yet: docket." stands below it

#### Scenario: Nothing waits and something was merged

- GIVEN an answer without waiting items and with a day of merges
- WHEN the user opens `/`
- THEN the day stands below "Nothing waits for you" as before

### Requirement: Loading, empty and failed queue

Until the first answer the page SHALL show a skeleton that tells assistive technology that the queue is loading. When no day has a merge and the answer names a repository, the page SHALL say so and name the repositories that were read. A repository that was never read SHALL be named in a line "Not read yet" above the days, and the page SHALL NOT say that nothing was merged when no listed repository was read. When the API does not answer or answers with an error, the page SHALL say so and offer "Try again"; an answer that was loaded before SHALL stay on the screen, together with the time of its data, if any of its repositories has one. A request that has no complete answer after 10 seconds SHALL be given up and count as "does not answer".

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
