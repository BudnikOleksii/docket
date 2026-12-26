# Decisions

## Purpose

What the owner decides in Docket and what it changes on GitHub. Today it is the approval of a pull request on the page of the pull request that needs it.

## Requirements

### Requirement: Approve the commit that was read

`POST /api/items/:owner/:repo/:number/approvals` SHALL set the label `approved` on the pull request for the commit in `headSha`. The API SHALL read the head from GitHub itself, whatever the age of its stored data. When the head is another commit, it SHALL write nothing and answer `HEAD_MOVED` with the new SHA. A body without a full SHA SHALL get 400.

#### Scenario: Approved

- GIVEN a pull request that needs approval, with the head A
- WHEN it is approved with A
- THEN GitHub gets exactly one write, which adds `approved` to it
- AND the answer is a success with A

#### Scenario: Another commit was read

- GIVEN stored data of the last minute with the head A, and a push of B since then
- WHEN the pull request is approved with A
- THEN the answer is `HEAD_MOVED` with B, and GitHub gets no write

#### Scenario: Not a full SHA

- GIVEN a pull request that needs approval
- WHEN it is approved without `headSha`, and with only the first 7 characters of it
- THEN both answers are 400, and GitHub gets no request

### Requirement: Only what needs approval

The API SHALL approve only an open pull request that has the reason "approval needed" at that moment, by the rule of the queue on data read for this request. Otherwise it SHALL write nothing and name the cause: `CLOSED` for a merged or closed one; `NOT_REVIEWED` when it would need approval but the latest review of the head is missing or did not pass; `NOTHING_TO_APPROVE` for every other one; `ITEM_NOT_KNOWN` with 404 when Docket does not read the repository or it has no such pull request.

#### Scenario: Causes

- GIVEN a merged pull request, one closed without a merge, one whose head has no review, one whose latest review of the head has the verdict `changes`, one without a risky path, a draft, one from a fork, and one with a valid `approved`
- WHEN each is approved with its head
- THEN the answers are `CLOSED` twice, `NOT_REVIEWED` twice and `NOTHING_TO_APPROVE` four times
- AND GitHub gets no write

#### Scenario: The review changed since the last reading

- GIVEN stored data of the last minute in which a pull request needs approval, and a later review of the same commit with the verdict `changes`
- WHEN it is approved
- THEN the answer is `NOT_REVIEWED`, and GitHub gets no write

#### Scenario: Not a known pull request

- GIVEN a repository that Docket reads, with an open issue #6
- WHEN #6, #999 and `abc` of it and #5 of another repository are approved
- THEN every answer is 404 with `ITEM_NOT_KNOWN`, and GitHub gets no write

#### Scenario: Two requests at the same time

- GIVEN a pull request that needs approval
- WHEN it is approved twice at the same time
- THEN one answer is a success and the other `NOTHING_TO_APPROVE`
- AND GitHub gets one write

### Requirement: A push during the approval

An old `approved` SHALL be removed before the label is added, so that the label always has a new event. After that the head SHALL be read again. When it moved, the label SHALL be removed and the answer SHALL be `HEAD_MOVED` with the new SHA.

#### Scenario: An old label

- GIVEN a pull request that needs approval and has an `approved` that is older than the push of its head
- WHEN it is approved
- THEN GitHub gets the removal and then the addition, and the event of the label is newer than the push

#### Scenario: A push before the label

- GIVEN a pull request with the head A and an old `approved`, and a push of B after the first read of the head, after the check of the reason, or after the removal of the old label
- WHEN it is approved with A
- THEN each time the answer is `HEAD_MOVED` with B
- AND `approved` is not on the pull request at the end, or it is the old one that is not valid

#### Scenario: A push after the label

- GIVEN a push of B right after the label was added, before the head is read again
- WHEN the pull request is approved with A
- THEN the label is removed again and the answer is `HEAD_MOVED` with B

#### Scenario: A push after the last check

- GIVEN a push of B right after the head was read for the last time
- WHEN the pull request is approved with A
- THEN the answer is a success with A
- AND neither afk nor the queue counts the label as an approval of B

### Requirement: Success only after GitHub confirmed

The answer SHALL be a success only when GitHub has confirmed the label, the head and that the label counts as an approval. When a step fails, the answer SHALL carry what GitHub refused as a code and whether `approved` is set now: `SET`, `NOT_SET` or `NOT_KNOWN`. Once the label may have been added, the API SHALL try once to remove it in every case but a success, also when the approval itself meets the limit of requests. After an addition that GitHub clearly refused there is nothing to remove. A limit that an approval meets SHALL be the failure of the repository in the queue.

#### Scenario: The token may not write

- GIVEN a GitHub that answers 403 to the addition
- WHEN a pull request without the label is approved
- THEN the answer is `GITHUB_FAILED` with `ACCESS_DENIED` and `NOT_SET`

#### Scenario: The removal of an old label is refused

- GIVEN a pull request with an old `approved` and a GitHub that answers 403 to the removal
- WHEN it is approved
- THEN the answer is `GITHUB_FAILED` with `ACCESS_DENIED` and `SET`, and the addition is not sent

#### Scenario: No answer to the addition

- GIVEN a GitHub that breaks the connection at the addition and at every request after it
- WHEN a pull request is approved
- THEN the answer is `GITHUB_FAILED` with `GITHUB_NOT_ANSWERING` and `NOT_KNOWN`

#### Scenario: The head cannot be read again

- GIVEN a GitHub that answers 500 to the read of the head after the label was added
- WHEN a pull request is approved
- THEN the label is removed, and the answer is `GITHUB_FAILED` with `GITHUB_NOT_ANSWERING` and `NOT_SET`

#### Scenario: The label cannot be removed

- GIVEN a push of B right after the label was added, and a GitHub that answers 403 to the removal
- WHEN the pull request is approved with A
- THEN the answer is `HEAD_MOVED` with B, `ACCESS_DENIED` and `SET`

#### Scenario: A label that does not count

- GIVEN a token of a login that is not in `humans`
- WHEN a pull request is approved
- THEN the label is removed and the answer is `APPROVAL_NOT_VALID`

#### Scenario: GitHub does not answer

- GIVEN a GitHub that does not answer
- WHEN a pull request is approved
- THEN the answer is `GITHUB_FAILED` with `GITHUB_NOT_ANSWERING`, and no write is sent

#### Scenario: During a limit

- GIVEN a repository whose limit of requests ends in ten minutes
- WHEN a pull request of it is approved
- THEN the answer is `GITHUB_FAILED` with `LIMIT_REACHED`, and nothing is sent to GitHub

#### Scenario: An approval meets the limit

- GIVEN a GitHub that refuses every read with a limit of ten minutes after the label was added
- WHEN a pull request is approved
- THEN the label is removed, and the answer is `GITHUB_FAILED` with `LIMIT_REACHED` and `NOT_SET`
- AND the queue says `LIMIT_REACHED` for the repository and asks GitHub nothing before the end

#### Scenario: The same rule as afk

- GIVEN a pull request that was approved through the API
- WHEN `getApprovalState` of `scripts/afk/labels.mjs` reads it
- THEN it calls the label valid

### Requirement: The card is gone at once

After a success the next answer of `GET /api/queue` SHALL NOT have a card of the pull request with "approval needed" or "agent stopped", whatever the age of the stored data and whether GitHub answers or not. A reading that began before the approval SHALL NOT bring the card back.

#### Scenario: Within the minute

- GIVEN a queue that was read 10 seconds ago with the card
- WHEN the pull request is approved and the queue is requested
- THEN the card is not in the answer, and the queue sent nothing to GitHub

#### Scenario: GitHub fails after the approval

- GIVEN stored data with the card, older than one minute
- WHEN the pull request is approved, GitHub stops answering and the queue is requested
- THEN the card is not in the answer

#### Scenario: A reading at the same time

- GIVEN a reading that got the open pull requests before the approval and ends after it
- WHEN the queue is requested after that
- THEN the card is not in the answer

#### Scenario: The agent has set its label

- GIVEN a pull request that needs approval and has the label `needs human`
- WHEN it is approved and the queue is requested
- THEN it does not wait, also not with "agent stopped"

### Requirement: Who may write

A writing request SHALL be answered with 403 unless it has the media type `application/json`, the header `X-Docket-Request: 1` and an `Origin` that is exactly the one of Docket. This SHALL hold for every method but `GET`, `HEAD` and `OPTIONS` and for every address. With 403 nothing SHALL be read from GitHub and nothing written, neither there nor in the database.

#### Scenario: One of the three is missing or wrong

- GIVEN a pull request that needs approval, in live mode
- WHEN it is approved with the media type `text/plain`, without the header, without an `Origin`, with the `Origin` `null`, with `http://localhost:4100` and with `https://example.com`
- THEN every answer is 403, GitHub gets no request and there is no attempt in the database

#### Scenario: A page of another origin asks first

- GIVEN the API
- WHEN a browser of another origin sends the preflight of the request
- THEN the answer allows no origin and no header

#### Scenario: Origins of the development

- GIVEN recorded data
- WHEN a pull request is approved with the origins `http://localhost:4000`, `http://127.0.0.1:4000` and `http://127.0.0.1:4100`
- THEN only the last answer is 403

### Requirement: Approval on recorded data

With recorded data an approval SHALL follow the same rules and change only the memory of the running API. It SHALL NOT send anything to the network of GitHub or change a recorded file.

#### Scenario: The recorded pull request

- GIVEN the recorded files
- WHEN #229 is approved with its head and the queue is requested
- THEN the answer is a success, and only #230 waits

#### Scenario: Refusals

- GIVEN the recorded files
- WHEN #229 is approved with another SHA, and the merged #226 with its head
- THEN the answers are `HEAD_MOVED` with the recorded head, and `CLOSED`

#### Scenario: After a restart

- GIVEN #229 was approved on recorded data
- WHEN the API starts again and the queue is requested
- THEN #229 waits with "approval needed"

### Requirement: Record of the attempts

Each attempt to approve a pull request of a repository that Docket reads SHALL be one row in the table `decision` with the kind, the item, the SHA of the request, the time and the result. It SHALL be written before anything is sent to GitHub. A request that got 400 or 403 is no attempt.

#### Scenario: A success and a refusal

- GIVEN two pull requests that need approval
- WHEN one is approved with its head and the other with an old SHA
- THEN there are two rows, with the results `APPROVED` and `HEAD_MOVED`, each with its item, the SHA of its request and its time

#### Scenario: A failure

- GIVEN a GitHub that refuses the addition
- WHEN a pull request is approved
- THEN there is one row with the result `GITHUB_FAILED`

#### Scenario: The database does not answer

- GIVEN a database that cannot be reached
- WHEN a pull request is approved
- THEN the answer is an error, and GitHub gets no write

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
