## ADDED Requirements

### Requirement: Button for the shown commit

The page of an open pull request with the reason "approval needed" SHALL have the button "Approve commit <the first seven characters of the head>". It SHALL send the full SHA of the commit whose lines the page shows, and no other one. Next to it, from 1024 px on, the page SHALL say what the button does. A page without that reason SHALL have no such button, with two exceptions: while an approval of this pull request runs, and while the moved head of a pull request that is still open waits for its review.

#### Scenario: The recorded pull request

- GIVEN the recorded files
- WHEN the user opens `/owner/supertool/229` in English, and in Ukrainian
- THEN the page has the button "Approve commit 0bf46d3", and "Схвалити коміт 0bf46d3"
- AND next to it stands "Marks this commit as approved on GitHub. A new commit needs a new approval. Docket does not merge.", and "Позначає цей коміт на GitHub як схвалений. Новий коміт потребує нового схвалення. Docket не мерджить."

#### Scenario: What is sent

- GIVEN the page of a pull request with the head `0bf46d3116ff4eeddbb121e3c4e491e8f0200156`
- WHEN the user presses the button
- THEN the API gets one approval of this pull request with this full SHA, as JSON and with the header `X-Docket-Request: 1`

#### Scenario: No approval needed

- GIVEN open pull requests without a reason and with each of the reasons "deviation to accept", "agent stopped" and "question to answer", a merged pull request, an open issue and an item that is not known
- WHEN their pages are opened
- THEN none has a button to approve

### Requirement: Nothing is done before GitHub confirmed

While an approval runs, the button SHALL be disabled and say so, and the page SHALL NOT show the pull request as approved. No second approval of the same pull request SHALL be sent from this tab until the first one has ended, also when the user left the page and opened it again. The focus SHALL stay on the button. The page SHALL NOT repeat an approval by itself.

#### Scenario: Two clicks

- GIVEN an API that has not answered the approval yet
- WHEN the user clicks the button twice, and presses Enter on it
- THEN the API got one approval
- AND the button is disabled, has the focus and says "Approving commit 0bf46d3…", and in Ukrainian "Коміт 0bf46d3 схвалюється…"
- AND the page is still open and its heading is the reason

#### Scenario: The page is opened again

- GIVEN a running approval
- WHEN the user goes to the queue and opens the page again
- THEN the button is disabled, and a click sends nothing
- AND the queue still has the card

#### Scenario: Without a network

- GIVEN a machine that is offline and an API on it that answers
- WHEN the user presses the button
- THEN the approval is sent at once

### Requirement: After a success

When GitHub has confirmed the approval and its page is open, the queue SHALL open at its top without the card. This SHALL hold also when the tab was reloaded since an earlier approval. Below the main heading a message with the role `status` SHALL name the repository, the number and the commit. The focus SHALL be on the title of the card that followed the approved one; on the first card when the queue was not loaded before; and on the main heading when there is no such card, or when the queue was not loaded before and cannot be loaded now. A loaded queue that cannot be loaded again SHALL keep the rule of the following card. The focus SHALL be set once. The message SHALL be gone when the user leaves the queue and comes back. When the user has left the page before the answer, no page SHALL open by itself, and the card SHALL be gone from the queue.

After a reload of the queue, or of a page opened from it since the last approval, the queue SHALL use the place where the user left it after that approval, not one from before it. The place is applied once, while the queue still loads and its page is short. So a queue that loads again MAY open higher than the user left it, in a high window at its top. A page from before the approval that the user reaches with the back button and then reloads MAY lead to the place from before the approval.

#### Scenario: The recorded pull request

- GIVEN the recorded queue with #229 and #230, scrolled down
- WHEN the user opens #229 and approves it
- THEN the queue is open at its top with the heading "1 waits for you" and only the card of #230, whose title has the focus
- AND it says "Approved: supertool #229, commit 0bf46d3.", and in Ukrainian "Схвалено: supertool #229, коміт 0bf46d3."

#### Scenario: Reloaded between two approvals

- GIVEN a queue in a window 400 px high that opened after an approval and was then scrolled down by 60 px
- WHEN the user reloads it, and then opens #229, reloads its page and goes back with the link
- THEN the queue is at the same scroll position both times, without the message
- AND when the user then opens #229 and approves it, the queue opens at its top with the message

#### Scenario: With the keyboard only

- GIVEN the recorded queue
- WHEN the user opens #229 with Enter, moves to the button with Tab and presses Enter
- THEN the pull request is approved, the queue is open and the title of the card of #230 has the focus

#### Scenario: Opened by its address

- GIVEN a new tab with `/owner/supertool/229`
- WHEN the user approves it
- THEN the queue opens without its card, and the title of the first card has the focus

#### Scenario: No card follows

- GIVEN a queue in which the approved pull request is the last card, and one in which it is the only one
- WHEN it is approved
- THEN the main heading has the focus each time

#### Scenario: A reading at the same time

- GIVEN a request for the queue that was sent before the approval ended and is answered after it, with the card
- WHEN the queue opens
- THEN the card is not shown

#### Scenario: The queue cannot be loaded

- GIVEN a loaded queue, and an API that stops answering right after the approval
- WHEN the queue opens
- THEN it says that the API does not answer, and the card is not there
- AND the title of the card that followed it has the focus

#### Scenario: The queue was never loaded and cannot be loaded

- GIVEN a new tab with the page of a pull request, and an API that stops answering right after the approval
- WHEN the queue opens
- THEN it has the message of the approval and says that the API does not answer, and the main heading has the focus
- AND the focus stays there when a later refresh brings cards

#### Scenario: Message and page afterwards

- GIVEN the queue with the message
- WHEN the user opens another item and goes back, and then opens the page of the approved pull request
- THEN the queue has no message and does not move the focus
- AND the page never shows the button from before the approval

#### Scenario: The user left the page

- GIVEN a running approval, and a user who went back to the queue
- WHEN GitHub confirms
- THEN the card goes away and no other page opens

### Requirement: The head has moved

When the page learns that the head is another commit than the one that was read, from a refusal `HEAD_MOVED` or from a refresh of the page, it SHALL name both commits and link to their difference on GitHub. The commit that was read is the one of the last attempt that was refused with `HEAD_MOVED`, otherwise the first one that this page showed with the reason "approval needed" since it was opened. The button SHALL name the new commit and stay disabled until the page shows the lines of a commit whose review has passed and that needs approval. When the review of the new commit has passed and it needs no approval, the button SHALL go and the notice SHALL stay. When the answer is no longer an open pull request, because it was merged or closed or Docket does not know it any more, the button and the notice SHALL both go, whatever the review of the new commit is.

After a refusal `HEAD_MOVED` the notice SHALL also say when the approval label is on the pull request, and when it is not known whether it is set, each with a link to the pull request on GitHub. While the repository has a failure, the text of the button is the one of "Approving waits for GitHub", and the notice SHALL stay.

#### Scenario: Refused

- GIVEN a page that shows `0bf46d3`, and an API that answers `HEAD_MOVED` with the head `3b279fe`
- WHEN the user presses the button
- THEN the page says "There is a new commit, 3b279fe. The page showed 0bf46d3.", and in Ukrainian "Є новий коміт, 3b279fe. На сторінці був 0bf46d3."
- AND the link "What changed on GitHub", and "Що змінилося, на GitHub", leads to the direct comparison of the two full SHAs in this repository
- AND the button "Approve commit 3b279fe" is disabled, with "Wait for the review of this commit.", and "Зачекай на рев’ю цього коміту."

#### Scenario: The next answer is still the old one

- GIVEN the state after that refusal
- WHEN the page refreshes and the API still answers with `0bf46d3`
- THEN the notice stays and the button stays disabled

#### Scenario: Seen by a refresh

- GIVEN a page that shows `0bf46d3` with the reason "approval needed"
- WHEN a refresh brings `3b279fe` without a review, then with a review that asks for changes and the reason "agent stopped", and then with one that passed and the reason "approval needed"
- THEN the notice stands there each time
- AND the button is disabled the first two times, and the third time it can be pressed and sends the full SHA of `3b279fe`

#### Scenario: The new commit needs no approval

- GIVEN the same page
- WHEN a refresh brings `3b279fe` with a passed review and no reason
- THEN there is no button, and the notice stays

#### Scenario: Moved while the label was set

- GIVEN an API that answers `HEAD_MOVED` with `ACCESS_DENIED` and the label state `SET`
- WHEN the user presses the button
- THEN the notice also says "The approval label is on the pull request.", and "Мітка схвалення є на pull request.", with the link "Check on GitHub", and "Перевірити на GitHub", to the pull request

#### Scenario: Moved, and the label is not known

- GIVEN an API that answers `HEAD_MOVED` with the head `3b279fe`, `GITHUB_NOT_ANSWERING` and the label state `NOT_KNOWN`
- WHEN the user presses the button
- THEN the notice names both commits and also says "It is not known whether the approval label is set.", and "Невідомо, чи поставлено мітку схвалення.", with the link "Check on GitHub", and "Перевірити на GitHub", to the pull request
- AND the button "Approve commit 3b279fe" is disabled, and there is no "Try again"

#### Scenario: Moved, and then merged or closed

- GIVEN a page with the notice of the moved head and the disabled button "Approve commit 3b279fe"
- WHEN a refresh brings the merged pull request with the head `3b279fe` and no review of it, and in another case the answer `ITEM_NOT_KNOWN`
- THEN the page is the one of a merged pull request, and the one of an item that is not known
- AND neither has a button to approve or the notice

#### Scenario: Moved while GitHub does not answer

- GIVEN a page with the notice of the moved head
- WHEN a refresh brings the failure `GITHUB_NOT_ANSWERING` of the repository
- THEN the button is disabled and says "Approving waits for GitHub", and the notice stays

### Requirement: Why it was not approved

When an approval fails for another reason than a moved head, the page SHALL stay and show the reason as an alert next to the button. For `GITHUB_FAILED`, `APPROVAL_NOT_VALID` and a missing answer of the API the alert SHALL have the button "Try again", which sends the shown commit once more, unless approving waits for GitHub. The alert SHALL say whether the label is set when GitHub was asked to set it. When this is not known, or the label is there and not confirmed, it SHALL say so, whatever the code of the refusal is, and link to the pull request on GitHub. An answer of the API that is not a readable refusal, and no complete answer within 60 seconds, SHALL count as "not known". The alert SHALL go with the next attempt, and when the page shows another commit or needs no approval. After every failure the page SHALL ask the API for the item again.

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
- AND in the last three cases the first sentence is "The API does not answer.", and "API не відповідає."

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

### Requirement: Approving waits for GitHub

While the repository of the page has a failure, the pull request SHALL stay readable and the button SHALL be disabled and say that approving waits for GitHub. It SHALL work again after an answer without a failure.

#### Scenario: GitHub does not answer

- GIVEN stored data of a pull request that needs approval, and a repository with the failure `GITHUB_NOT_ANSWERING`
- WHEN its page is opened in English, and in Ukrainian
- THEN its lines are shown, and the button is disabled and says "Approving waits for GitHub", and "Схвалення чекає на GitHub"
- AND a click on it sends nothing

#### Scenario: GitHub answers again

- GIVEN that page
- WHEN a refresh brings the same pull request without a failure
- THEN the button "Approve commit 0bf46d3" can be pressed

#### Scenario: A limit met by the approval

- GIVEN an approval that fails with `LIMIT_REACHED`, after which the repository has this failure
- WHEN the page has refreshed
- THEN the button says that approving waits for GitHub, and the alert has no "Try again"
