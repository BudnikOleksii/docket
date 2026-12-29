# Repositories

## ADDED Requirements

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
| not known | The API does not answer. It is not known whether owner/demo is added. If it is, it appears in the list. | API не відповідає. Невідомо, чи додано owner/demo. Якщо так, він з’явиться в списку. |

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
- THEN the field says that it is not known whether `owner/demo` is added, the text stays, and the list was asked for again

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

When the API refuses a removal, or gives no answer that can be read within 10 seconds, the repository SHALL stay in the list until an answer for the list does not have it. Its entry SHALL say why as an alert: after a refusal with `RECORDED_DATA` "Repositories can be added and removed only in the live mode." ("Додавати й прибирати репозиторії можна лише в живому режимі."), otherwise that it is not known whether the repository is removed. Its button SHALL work again, and the page SHALL ask for the list again. The alert SHALL go away with the next attempt. When the repository leaves the list, the alert SHALL go too, and it SHALL NOT come back when the repository is added again. The queue and the pages of its items SHALL then be loaded again as after a success, also when the user has left the page.

#### Scenario: No answer

- GIVEN an API that answers the removal of `owner/demo` with 500, one that breaks the connection, and one that has not answered after 10 seconds, while the list still has `owner/demo`
- WHEN the user removes it in English, and in Ukrainian
- THEN its entry stays and says "The API does not answer. It is not known whether owner/demo is removed.", and "API не відповідає. Невідомо, чи прибрано owner/demo."
- AND the entries of other repositories say nothing about it
- AND the user can remove it again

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

## MODIFIED Requirements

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
