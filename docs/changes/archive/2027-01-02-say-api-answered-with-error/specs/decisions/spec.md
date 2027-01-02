# Decisions

## MODIFIED Requirements

### Requirement: Why it was not approved

When an approval fails for another reason than a moved head, the page SHALL stay and show the reason as an alert next to the button. For `GITHUB_FAILED`, `APPROVAL_NOT_VALID` and when the API gave no refusal that Docket knows, the alert SHALL have the button "Try again", which sends the shown commit once more, unless approving waits for GitHub. The alert SHALL say whether the label is set when GitHub was asked to set it. When this is not known, or the label is there and not confirmed, it SHALL say so, whatever the code of the refusal is, and link to the pull request on GitHub. An answer of the API that is not a readable refusal, and no complete answer within 60 seconds, SHALL count as "not known", and the reason SHALL then be the one that "Failure of the API" of the design system gives. The alert SHALL go with the next attempt, and when the page shows another commit or needs no approval. After every failure the page SHALL ask the API for the item again.

#### Scenario: GitHub refuses

- GIVEN an API that answers `GITHUB_FAILED` and `NOT_SET` with each failure code
- WHEN the user presses the button in English, and in Ukrainian
- THEN the first sentences are "GitHub does not answer.", "GitHub refuses the token.", "The limit of requests to GitHub is reached.", "The token may not do this.", "The afk.config.json of the repository is missing or not valid." and "An answer of GitHub cannot be read."
- AND in Ukrainian "GitHub не відповідає.", "GitHub відхиляє токен.", "Ліміт запитів до GitHub вичерпано.", "Токен не має на це права.", "Файл afk.config.json у репозиторії відсутній або неправильний." and "Відповідь GitHub не вдалося прочитати."
- AND the second sentence is "The approval label is not set.", and "Мітку схвалення не поставлено."

#### Scenario: Try again

- GIVEN an alert after `GITHUB_FAILED`
- WHEN the user presses "Try again" and GitHub confirms
- THEN the API got the same SHA a second time, the alert was gone while it ran, and the queue opens

#### Scenario: Not known whether the label is set

- GIVEN an API that answers `GITHUB_FAILED` with `NOT_KNOWN`; one that answers 500 without a refusal; one that breaks the connection; and one that has not answered after 60 seconds
- WHEN the user presses the button
- THEN each time the page says "It is not known whether the approval label is set.", and "Невідомо, чи поставлено мітку схвалення.", with the link "Check on GitHub", and "Перевірити на GitHub", to the pull request
- AND it has "Try again"
- AND after the 500 the first sentence is "The API answered with the error 500.", and "API відповів помилкою 500."
- AND in the last two cases it is "The API does not answer.", and "API не відповідає."

#### Scenario: A slow approval

- GIVEN an API that confirms the approval after 30 seconds
- WHEN the user presses the button
- THEN the button stays disabled until then, and the queue opens

#### Scenario: The label is there and not confirmed

- GIVEN an API that answers `GITHUB_FAILED` with `SET`
- WHEN the user presses the button
- THEN the page says "The approval label is on the pull request, but Docket could not confirm it.", and "Мітка схвалення є на pull request, але Docket не зміг її підтвердити.", with the link to GitHub

#### Scenario: The approval would not count

- GIVEN an API that answers `APPROVAL_NOT_VALID` with `NOT_SET`
- WHEN the user presses the button
- THEN the page says "The label would not count as your approval. Check that the token belongs to a login in “humans” of afk.config.json.", and "Мітка не вважалася б твоїм схваленням. Перевір, чи токен належить логіну з «humans» у afk.config.json."

#### Scenario: Docket refuses

- GIVEN an API that answers `CLOSED`, `NOT_REVIEWED`, `NOTHING_TO_APPROVE` and `ITEM_NOT_KNOWN`, the last with the label state `NOT_KNOWN`
- WHEN the user presses the button
- THEN the page says "The pull request is closed.", "The review of this commit has not passed.", "This pull request needs no approval now." and "Docket does not know this pull request.", and "Pull request закрито.", "Рев’ю цього коміту не пройдено.", "Цей pull request зараз не потребує схвалення." and "Docket не знає цього pull request."
- AND it has no "Try again", and only in the last case it adds that it is not known whether the label is set, with the link to GitHub

### Requirement: Nothing was posted

When the comment is not posted, or this is not known, the typed text SHALL stay in the field and the reason SHALL stand as an alert next to the button. The alert SHALL say which of the two it is, and when it is not known, link to the item on GitHub. An answer of the API that cannot be read, and no complete answer within 60 seconds, SHALL count as not known, and the reason SHALL then be the one that "Failure of the API" of the design system gives. The page SHALL NOT send the text again by itself. The alert SHALL go with the next attempt. After every failure the page SHALL ask the API for the item again.

#### Scenario: GitHub refuses the comment

- GIVEN an API that answers `GITHUB_FAILED` with `NOT_POSTED` and each failure code
- WHEN the user sends a text in English, and in Ukrainian
- THEN the alert has the sentence that a failed approval has for this code, and "Your comment is not posted.", and "Твій коментар не опубліковано."
- AND the text is in the field, and the button sends it again

#### Scenario: Not known whether it is posted

- GIVEN an API that answers `GITHUB_FAILED` with `NOT_KNOWN` for the comment, one that answers 500, one that breaks the connection, and one that has not answered after 60 seconds
- WHEN the user sends a text
- THEN each time the page says "It is not known whether your comment is posted.", and "Невідомо, чи опубліковано твій коментар.", with the link "Check on GitHub" to the item
- AND after the 500 the first sentence is "The API answered with the error 500.", and "API відповів помилкою 500.", and in the last two cases "The API does not answer.", and "API не відповідає."
- AND the text is in the field

#### Scenario: Docket refuses the comment

- GIVEN an API that answers `CLOSED`, `ITEM_NOT_KNOWN` and `NOT_AN_ISSUE` with `NOT_POSTED`
- WHEN the user sends a text
- THEN the page says "It is closed on GitHub.", "Docket does not know this item." and "This is a pull request, its label stays.", and "На GitHub це вже закрито.", "Docket цього не знає." and "Це pull request, його мітка залишається."
- AND each time that the comment is not posted, with the text in the field for as long as the page has one

### Requirement: An issue that is not confirmed

When the API does not confirm the issue, the dialog SHALL stay open with the title, the text and an alert. The alert SHALL give the reason and say whether the issue is not created or whether this is not known. An answer that cannot be read, and none within 60 seconds, SHALL count as not known, and the reason SHALL then be the one that "Failure of the API" of the design system gives; the alert SHALL then link to the issues of the repository. When the API gives the number of an issue that exists, the alert SHALL link to this issue and "Create issue" SHALL be gone. Nothing SHALL be sent again by itself, and the page SHALL ask the API for the pull request again. The alert SHALL go with the next attempt. While the dialog is closed, the alert SHALL stand at the button "Issue" that opens it, also after a visit to the queue, for as long as this button is there.

#### Scenario: GitHub refuses to create

- GIVEN an API that answers `GITHUB_FAILED` with `NOT_CREATED` and each failure code
- WHEN the user creates an issue in English, and in Ukrainian
- THEN the alert has the sentence that a failed approval has for this code, and "The issue is not created.", and "Issue не створено."
- AND the title and the text are there, and "Create issue" sends them again

#### Scenario: Not known whether it exists

- GIVEN an API that answers `GITHUB_FAILED` with `NOT_KNOWN`, one that answers 500 without a code, one that breaks the connection, and one that has not answered after 60 seconds
- WHEN the user creates an issue from #196
- THEN each time the alert says "It is not known whether the issue exists. Check before you create it again.", and "Невідомо, чи існує issue. Перевір, перш ніж створювати знову.", with the link "Issues on GitHub", and "Issues на GitHub", to `https://github.com/owner/supertool/issues`
- AND after the 500 the first sentence is "The API answered with the error 500.", and "API відповів помилкою 500.", and in the last two cases "The API does not answer.", and "API не відповідає."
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

### Requirement: A mark that is not saved

When the API refuses a mark, answers with an error, or gives no answer within 10 seconds, the page SHALL show again what was there before, SHALL say with the role `alert` that the change was not saved and why, and SHALL ask the API again and show what it answers. After a refusal the reason SHALL be that the pull request has changed; after anything else it SHALL be the one that "Failure of the API" of the design system gives. A message SHALL go when the owner changes the same question or presses the button of the same pull request again. It SHALL also go when the API says that the question already is as the owner wanted, and, unless the API refused the change, that the pull request is. A failed change SHALL NOT give a message when the owner has made a newer change of the same question. On the page of the pull request the message SHALL be in view whatever the scroll position is; in the queue it SHALL stand in the row or in the entry of the quiet line.

The message SHALL stay when the new answer takes away the button or the checkbox that was used, also when the pull request has no reason for a row any more. In the queue it then SHALL move with the pull request into the quiet line, which SHALL open for it. When the new answer of the queue does not have the pull request at all, the queue SHALL show no message. When the API does not know the pull request any more, its page SHALL be the one of an item that Docket does not know, with the message and with nothing to mark. When the control that had the focus is gone but the row or the entry is still at its place, the focus SHALL go to its title; on the page of the pull request it SHALL go to the message. When the user has left the page of the pull request before the failure, the queue SHALL show the row as it is stored.

#### Scenario: A tick is not saved

- GIVEN the page of #196 with 1 tick, and an API that does not answer
- WHEN the user ticks another question, in English, and in Ukrainian
- THEN after the failure it is not ticked, the page says "1 of 10 looked at" and "The change was not saved. The API does not answer.", and "Зміну не збережено. API не відповідає."
- AND the first tick is still there, and the focus is still on the checkbox

#### Scenario: An error instead of a refusal

- GIVEN the page of #196 and the queue with a row without questions, and an API that answers a mark with the status 500
- WHEN the user ticks a question on the page, and presses "Seen" of the row in the queue, in English, and in Ukrainian
- THEN nothing is marked, and each place says "The change was not saved. The API answered with the error 500.", and "Зміну не збережено. API відповів помилкою 500."

#### Scenario: An answer to a mark that cannot be read

- GIVEN the page of #196, and an API that answers a mark with the status 200 in the place of 204
- WHEN the user ticks a question
- THEN it is not ticked, and the page says "The change was not saved. The answer of the API cannot be read."

#### Scenario: One of two is not saved

- GIVEN two questions ticked one after the other, of which the API refuses the first and confirms the second
- WHEN both answers are there
- THEN only the second is ticked, and the message stays until the first is ticked again

#### Scenario: The question has changed

- GIVEN a question whose text was changed on GitHub since the page was loaded
- WHEN it is ticked and the API answers `KEY_NOT_KNOWN`
- THEN the page says "The change was not saved. The pull request has changed.", and "Зміну не збережено. Pull request змінився.", and shows the new question without a tick
- AND the message has the focus, because the checkbox that had it is gone

#### Scenario: Taken back before the first answer, which is a failure

- GIVEN a question that was ticked and whose tick was taken back before the first answer
- WHEN the API fails for the `PUT` and confirms the `DELETE`
- THEN the question is not ticked, and there is no message at any time

#### Scenario: "Seen" is not saved

- GIVEN an API that does not answer the mark
- WHEN the user presses "Seen" of a row in the queue, and on the page of the pull request
- THEN the row stays, and both places have the message "The change was not saved. The API does not answer."
- AND the button can be pressed again and has the focus

#### Scenario: The row has questions now

- GIVEN the queue with a row without questions, whose pull request has got 1 question since the queue was loaded
- WHEN the user presses "Seen" of it, the API answers `HAS_QUESTIONS`, and the queue is loaded again
- THEN the row shows "0 / 1", has no button and still says "The change was not saved. The pull request has changed."
- AND the title of the row has the focus

#### Scenario: The page has questions now

- GIVEN the page of the same pull request, loaded before it got the question
- WHEN the user presses "Seen", the API answers `HAS_QUESTIONS`, and the page is loaded again
- THEN the page says "0 of 1 looked at" in the place of the button, and still "The change was not saved. The pull request has changed."
- AND the message has the focus

#### Scenario: No reason for a row any more

- GIVEN a row without questions whose pull request has lost its last reason since the queue and its page were loaded
- WHEN the user presses "Seen" in the queue, and on the page, and the API answers `NOT_A_ROW`
- THEN in the queue the pull request is in the quiet line of its day, which is open, without the word "Seen" and without a button, and its entry says "The change was not saved. The pull request has changed."
- AND the focus is where "Focus and place after a mark" puts it when a row leaves
- AND the page says that there was no reason for a row, has no button, and has the same message, which has the focus

#### Scenario: Docket does not know the pull request any more

- GIVEN a row without questions whose pull request Docket has stopped keeping since the queue and its page were loaded
- WHEN the user presses "Seen" on the page, and in the queue, the API answers `ITEM_NOT_KNOWN`, and the new answer does not have the pull request
- THEN the main heading of the page says that Docket does not know it, and the page has no button and says "The change was not saved. The pull request has changed.", and "Зміну не збережено. Pull request змінився."
- AND this message has the focus
- AND the queue has neither the pull request nor a message, and the focus is where "Focus and place after a mark" puts it when a row leaves

#### Scenario: "Bring back" is not saved

- GIVEN an open quiet line with a seen row, and an API that does not answer
- WHEN the user presses "Bring back"
- THEN the entry stays in the quiet line with the message, and its button can be pressed again

#### Scenario: The answer was lost

- GIVEN an API that saves a tick whose answer never arrives
- WHEN the page has asked again
- THEN the question is ticked, and there is no message
