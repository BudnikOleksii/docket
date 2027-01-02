# Repositories

## MODIFIED Requirements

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
