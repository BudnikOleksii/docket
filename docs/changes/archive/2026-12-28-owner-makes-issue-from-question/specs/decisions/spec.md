## ADDED Requirements

### Requirement: Dialog for an issue

On the page of a merged pull request each question without an issue SHALL have the button "Issue", ticked or not, and so SHALL a pull request with a reason and without questions that has no issue, seen or not, next to "Seen" or "Bring back". The name of the button of a question SHALL be "Issue" and the question. The button SHALL open a dialog with the fields "Title" and "Text", the button "Create issue" and a sentence about what it does. The title SHALL be empty at first and have the focus, because a question alone does not say what is wrong. The text SHALL name the pull request, its merge commit with the full SHA when the API knows it, and the question word for word as a quote; it is in English in both languages, because it goes to GitHub. Both fields can be changed. Enter in the title SHALL send nothing.

#### Scenario: From a recorded question

- GIVEN the page of the recorded #196
- WHEN the user presses "Issue" of the first question, in English, and in Ukrainian
- THEN a dialog "New issue", and "Новий issue", has the empty field "Title", and "Заголовок", with the focus
- AND the field "Text", and "Текст", has `Pull request #196, merge commit 6ac359535809a1bb5ac02feb70741d8b1225a4da`, an empty line and `> The form of a category offers only main categories as parents.` in both languages
- AND it says "Creates an issue on GitHub, without a label. The question is then ticked.", and "Створює issue на GitHub, без міток. Питання після цього буде позначено."

#### Scenario: From a recorded row

- GIVEN the page of the recorded #131, once as a row and once seen
- WHEN the user presses "Issue", in English, and in Ukrainian
- THEN the text is `Pull request #131, merge commit 2ee4df6e00f1ae6067c13fbc6d2392339a842600` and nothing else
- AND it says "Creates an issue on GitHub, without a label. The pull request is then seen.", and "Створює issue на GitHub, без міток. Pull request після цього вважатиметься переглянутим."

#### Scenario: A question as it is written

- GIVEN a merged pull request #5 without a known merge commit and with the ticked question `**Works** with <b> and [link](https://example.com)?`
- WHEN the user opens its dialog
- THEN the text is `Pull request #5`, an empty line and `> **Works** with <b> and [link](https://example.com)?`

#### Scenario: Name of the button

- GIVEN a pull request with the questions `Q1` and `Q2`
- WHEN its page is shown
- THEN it has the buttons "Issue Q1" and "Issue Q2", and none for the whole pull request

#### Scenario: Titles and texts that cannot be sent

- GIVEN an open dialog
- WHEN the title is empty, only U+200B, or has 257 characters; and, with a good title, when the text is empty, begins with `<!-- afk:`, or has 65,537 characters
- THEN each time "Create issue" is disabled and a click sends nothing
- AND with the long title it says "The title has more than 256 characters.", and "Заголовок має понад 256 символів."
- AND with the last two texts it says "A text that begins with “<!-- afk:” would count as one of an agent." and "The text has more than 65,536 characters.", and in Ukrainian the sentences of "Answer on the page"

#### Scenario: Issues wait for GitHub

- GIVEN a repository with the failure `GITHUB_NOT_ANSWERING`
- WHEN the user opens the dialog and types a title, in English, and in Ukrainian
- THEN the button is disabled and says "Creating waits for GitHub", and "Створення чекає на GitHub"
- AND it can be pressed after an answer without a failure, and the title is still there

### Requirement: One request for an issue

"Create issue" SHALL send one request with exactly the title and the text of the fields. Until it has ended, the button SHALL be disabled without losing the focus, the fields SHALL NOT be changeable, and nothing SHALL send another request for the same question or row, also after the dialog was closed and opened again or the page was left and opened again. The page SHALL show no issue and no tick before the API has confirmed. Issues from different questions SHALL NOT wait for each other.

#### Scenario: Pressed twice

- GIVEN an open dialog with the title ` Fix "it" ` and a changed text, and an API that does not answer yet
- WHEN the user presses "Create issue" twice, and Enter on it, in English, and in Ukrainian
- THEN the API gets one request, with the key of the question, exactly this title and this text, as JSON and with the header `X-Docket-Request: 1`
- AND the button is disabled, has the focus and says "Creating…", and "Створюється…", and the question is not ticked and has no issue

#### Scenario: Opened again while it runs

- GIVEN a request that has no answer yet
- WHEN the user closes the dialog and opens it again, and also goes to the queue, comes back and opens it
- THEN each time the dialog has the title and the text that were sent and the disabled button "Creating…"

#### Scenario: Issues from two questions

- GIVEN a request for the first question that has no answer yet
- WHEN the user closes the dialog and creates an issue from the second question
- THEN its request is sent at once, and after both answers each question has its own issue

### Requirement: After the creation of an issue

After the API has confirmed, the dialog SHALL close and the page SHALL stay open. A question SHALL be ticked and SHALL have the link "Issue #" with the number in the place of the button; a pull request without questions SHALL be seen and have the link in the panel. The link SHALL lead to the issue on GitHub. It SHALL stay when the tick is taken back or the row is brought back, and wherever the API gives a number, also for the whole pull request when it has got questions or lost its reasons since then. The queue SHALL change as after a mark, also when the user has left the page before the answer; then no page SHALL open.

#### Scenario: The recorded question

- GIVEN the recorded #196, opened from the queue
- WHEN the user creates an issue from its first question
- THEN the dialog is gone, the question is ticked, the page says "1 of 10 looked at", and the link "Issue #232" leads to `https://github.com/owner/supertool/issues/232`
- AND after a reload it is the same, and the row in the queue shows "1 / 10"

#### Scenario: The recorded row

- GIVEN the page of the recorded #131
- WHEN the user creates an issue from it
- THEN the page says "Seen" and has "Bring back" and the link "Issue #232", and no button "Issue"
- AND in the queue #131 is in the quiet line of 2026-12-22

#### Scenario: Taken back after the issue

- GIVEN a question and a row without questions that each have an issue
- WHEN the tick is taken back, and the row is brought back
- THEN both still have the link and no button "Issue"

#### Scenario: The last question

- GIVEN a pull request with two questions, of which one is ticked
- WHEN an issue is created from the other one
- THEN the page says "2 of 2 looked at", and in the queue the pull request is in the quiet line of its day

#### Scenario: The issue of a row that changed

- GIVEN a pull request that has the issue #12 as a whole, once with questions that came later and once without a reason
- WHEN its page is shown
- THEN it has the link "Issue #12" both times, and the questions have their own buttons

#### Scenario: The user left before the issue was there

- GIVEN a request that has no answer yet, and a user who went back to the queue
- WHEN the API confirms
- THEN the row shows the new state, and no page opens

### Requirement: An issue that is not confirmed

When the API does not confirm the issue, the dialog SHALL stay open with the title, the text and an alert. The alert SHALL give the reason and say whether the issue is not created or whether this is not known. An answer that cannot be read, and none within 60 seconds, SHALL count as not known; the alert SHALL then link to the issues of the repository. When the API gives the number of an issue that exists, the alert SHALL link to this issue and "Create issue" SHALL be gone. Nothing SHALL be sent again by itself, and the page SHALL ask the API for the pull request again. The alert SHALL go with the next attempt. While the dialog is closed, the alert SHALL stand at the button "Issue" that opens it, also after a visit to the queue, for as long as this button is there.

#### Scenario: GitHub refuses to create

- GIVEN an API that answers `GITHUB_FAILED` with `NOT_CREATED` and each failure code
- WHEN the user creates an issue in English, and in Ukrainian
- THEN the alert has the sentence that a failed approval has for this code, and "The issue is not created.", and "Issue не створено."
- AND the title and the text are there, and "Create issue" sends them again

#### Scenario: Not known whether it exists

- GIVEN an API that answers `GITHUB_FAILED` with `NOT_KNOWN`, one that answers 500 without a code, one that breaks the connection, and one that has not answered after 60 seconds
- WHEN the user creates an issue from #196
- THEN each time the alert says "It is not known whether the issue exists. Check before you create it again.", and "Невідомо, чи існує issue. Перевір, перш ніж створювати знову.", with the link "Issues on GitHub", and "Issues на GitHub", to `https://github.com/owner/supertool/issues`
- AND one request was sent, the title and the text are there, and the question is not ticked

#### Scenario: The pull request has changed

- GIVEN an API that answers `KEY_NOT_KNOWN`, `HAS_QUESTIONS`, `NOT_A_ROW`, `NOT_MERGED` and `ITEM_NOT_KNOWN`, and whose next answer for the pull request has no such question or row
- WHEN the user creates an issue
- THEN the dialog is still open with the title and the text, and says "The pull request has changed." and "The issue is not created.", and "Pull request змінився." and "Issue не створено."

#### Scenario: The number was not kept

- GIVEN an API that answers `NOT_STORED` with the number 12
- WHEN the user creates an issue, in English, and in Ukrainian
- THEN the alert says "The issue is created, but Docket could not keep its number.", and "Issue створено, але Docket не зміг зберегти його номер.", with the link "Issue #12"
- AND there is no "Create issue", also after the dialog is closed and opened again, and the question is not ticked

#### Scenario: There is an issue already

- GIVEN a question from which another tab has created the issue #12
- WHEN the user creates an issue from it and the API answers `ISSUE_EXISTS` with 12, and also when a refresh brings the number while the dialog is open
- THEN the dialog says "There is an issue already.", and "Issue вже існує.", with the link "Issue #12" and without "Create issue"
- AND the question behind it has the link and no alert

#### Scenario: Closed before the failure

- GIVEN a request that has no answer yet
- WHEN the user closes the dialog, and once also visits the queue, and the API then answers `NOT_KNOWN`
- THEN the alert stands at the question
- AND after "Issue" the dialog has the alert and the title and the text that were sent

### Requirement: The typed issue stays

What the user has typed in the dialog SHALL stay when the dialog is closed and when the data is refreshed, for as long as the page is open. Each question SHALL have its own title and text. When the page is left, only what was sent and not confirmed SHALL stay.

#### Scenario: Closed and opened

- GIVEN a typed title and a changed text for the first question
- WHEN the user closes the dialog with Escape, the page refreshes, and the user opens the dialog of the second question and then the one of the first
- THEN the second has an empty title and its own question in the text, and the first has what was typed

### Requirement: Focus after the dialog of an issue

When the dialog closes, the focus SHALL go back to the button that opened it. When this button is gone, it SHALL go to the link that took its place, and without such a link to the main content of the page. A focus that is anywhere else SHALL stay there.

#### Scenario: With the keyboard only

- GIVEN the page of the recorded #196
- WHEN the user opens the dialog of the first question with Enter, closes it with Escape, opens it again, types a title, moves to "Create issue" with Tab and presses Enter
- THEN "Issue" has the focus after Escape, and the link "Issue #232" after the creation

#### Scenario: Nothing took its place

- GIVEN a dialog whose question is gone from the page
- WHEN the user closes it
- THEN the main content of the page has the focus

#### Scenario: Working on

- GIVEN a request that has no answer yet, and a closed dialog
- WHEN the user moves the focus to another question and the API confirms
- THEN the focus stays there
