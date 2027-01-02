# Decisions

## Purpose

What the owner decides in Docket and what it changes on GitHub. Today it is the approval of a pull request on the page of the pull request that needs it, and a comment on an issue that waits or on an open pull request, which on an issue also lets a stopped agent continue. From a question of a merged pull request, or from a row without questions, the owner creates an issue on GitHub in a dialog on the page of the pull request. The marks of what the owner has looked at stay in Docket: a ticked question of a merged pull request, and a row without questions that is seen. The owner sets them on the page of the pull request and in the queue, and can take them back.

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

### Requirement: Post a comment of the owner

`POST /api/items/:owner/:repo/:number/comments` with `{ body, resume }` SHALL post `body` as a comment on an open issue or an open pull request, character by character as it was sent and without a marker of afk. With `resume` it SHALL then remove the label `needs human` from an issue, never before GitHub confirmed the comment. A label that is gone already SHALL be no failure. What it may send is in `operations`, "What Docket sends to GitHub".

An item that is closed or merged SHALL be refused with `CLOSED`, one that Docket does not know with 404 and `ITEM_NOT_KNOWN`, and `resume` for a pull request with `NOT_AN_ISSUE`, each before anything is written.

#### Scenario: A stopped issue

- GIVEN an open issue with `needs human`
- WHEN `  Accept both.\r\n\r\n**Go on.** ` is posted with `resume`
- THEN GitHub gets exactly two writes: the comment with exactly this text, and then the removal of `needs human`
- AND the answer is a success that says that the label is gone

#### Scenario: A question

- GIVEN an open issue with `needs input`
- WHEN a comment is posted without `resume`
- THEN GitHub gets one write, the comment, and the label stays

#### Scenario: A pull request

- GIVEN an open pull request with `needs human`
- WHEN a comment is posted without `resume`, and another one with it
- THEN the first is posted and the label stays
- AND the second gets `NOT_AN_ISSUE` and is not posted

#### Scenario: The label is gone already

- GIVEN an issue whose `needs human` somebody removes right after the comment
- WHEN the comment is posted with `resume`
- THEN the answer is a success

#### Scenario: Not possible here

- GIVEN a closed issue, a merged pull request, a number that does not exist, the number `abc` and an item of a repository that Docket does not read
- WHEN a comment is posted on each
- THEN the answers are `CLOSED` twice and `ITEM_NOT_KNOWN` with 404 three times, and GitHub gets no write

### Requirement: The word of the owner

afk SHALL count the comment as one of the owner. So a text that begins with the start of a marker, `<!-- afk:`, also after spaces or empty lines, SHALL get 400, and so SHALL an empty text and one of more than 65,536 characters. A text is empty when it has nothing but white space, control characters and invisible format characters such as U+200B. The length is counted in UTF-16 code units, so an emoji counts as two or more. The API and the page SHALL use the same rules. When GitHub names an author who is not in `humans`, the answer SHALL be `COMMENT_NOT_VALID`, and the label SHALL stay.

#### Scenario: Counted by the scripts of afk

- GIVEN an issue labelled `needs input`
- WHEN a comment is posted through the API and `scripts/afk` reads the issue
- THEN `listHumanCommentList` has the comment, and `checkIsInputAnswered` says yes

#### Scenario: Refused texts

- GIVEN an issue with `needs human`
- WHEN the texts `<!-- afk:role=x -->`, `<!-- afk:` after an empty line and two spaces, an empty one, one of spaces and line breaks, one of only U+200B, one of 65,537 characters and one of 32,769 times U+1F44D are posted, and a request without `resume`
- THEN every answer is 400, and GitHub gets no request

#### Scenario: Allowed texts

- GIVEN an issue with `needs human`
- WHEN a text with `<!-- afk:` in its second sentence, one that begins with `<!-- note -->` and one of 65,536 Cyrillic letters are posted
- THEN each is posted as it was sent

#### Scenario: A token of another login

- GIVEN a token of a login that is not in `humans`
- WHEN a comment is posted with `resume`
- THEN the answer is `COMMENT_NOT_VALID` and says that the comment is posted and the label is set, and the removal is not sent

### Requirement: What happened to a comment

A failure of GitHub SHALL be answered with `GITHUB_FAILED`, the code of what GitHub refused, and with two states: the comment is `POSTED`, `NOT_POSTED` or `NOT_KNOWN`, and `needs human` is `SET`, `NOT_SET` or `NOT_KNOWN`. After a clear refusal the comment is not posted. After a missing or unreadable answer it is not known; the API SHALL then neither send the comment again nor remove the label.

#### Scenario: The comment is refused

- GIVEN a GitHub that answers 403 to the comment
- WHEN it is posted with `resume`
- THEN the answer is `GITHUB_FAILED` with `ACCESS_DENIED`, `NOT_POSTED` and `SET`, and the removal is not sent

#### Scenario: No answer to the comment

- GIVEN a GitHub that breaks the connection at the comment, and one that answers 502
- WHEN a comment is posted with `resume`
- THEN each time the comment is `NOT_KNOWN`, it was sent once, and the removal is not sent

#### Scenario: The label stays

- GIVEN a GitHub that takes the comment and answers 403 to the removal, and one that breaks the connection there
- WHEN a comment is posted with `resume`
- THEN the answers are `GITHUB_FAILED` with `POSTED`, and the label is `SET` the first time and `NOT_KNOWN` the second time

#### Scenario: During a limit of requests

- GIVEN a repository whose limit of requests ends in ten minutes
- WHEN a comment is posted
- THEN the answer is `GITHUB_FAILED` with `LIMIT_REACHED` and `NOT_POSTED`, and nothing is sent to GitHub

#### Scenario: The reading before the comment fails

- GIVEN a GitHub that does not answer
- WHEN a comment is posted
- THEN the answer is `GITHUB_FAILED` with `NOT_POSTED`, and no write is sent

### Requirement: Remove only the label

With `body: null` and `resume` the API SHALL post nothing and only remove `needs human` from the issue. While the label is set, it SHALL do this only when an unmarked comment by a login in `humans` is newer than the last time the label was set, and otherwise answer `NOT_ANSWERED` without a write. When the open issue does not have the label any more, the answer SHALL be a success that says that the label is gone, without a write and whatever the comments are. `body: null` without `resume` SHALL get 400.

#### Scenario: The second attempt

- GIVEN an issue whose comment was posted and whose label could not be removed
- WHEN the request is sent with `body: null` and `resume`
- THEN GitHub gets one write, the removal, and the issue has the comment once

#### Scenario: The label is gone before the second attempt

- GIVEN an issue whose comment was posted and whose `needs human` GitHub removed without an answer, and one where the owner removed it on GitHub after the comment
- WHEN the request is sent for each with `body: null` and `resume`
- THEN both answers are a success that says that the label is gone, and GitHub gets no write
- AND neither has a card in the next answer of the queue

#### Scenario: The agent stopped again

- GIVEN an issue with a comment of the owner, and `needs human` set again after it
- WHEN the request is sent with `body: null` and `resume`
- THEN the answer is `NOT_ANSWERED`, and GitHub gets no write

#### Scenario: Nothing to do

- GIVEN any open issue
- WHEN `body: null` is sent without `resume`
- THEN the answer is 400

### Requirement: An answered item leaves the queue at once

After a success the next answer of `GET /api/queue` SHALL NOT have a card of this item for a reason from before the comment, whatever the age of the stored data and whether GitHub answers or not. The one exception is a comment without `resume` on an issue that has `needs human`, for example from an old page: it is a success, and the card stays, because the agent is still stopped. A reading that began before the comment SHALL NOT bring the card back.

#### Scenario: A stopped issue within the minute

- GIVEN a queue that was read 10 seconds ago with an issue that has `needs human`
- WHEN it is answered with `resume` and the queue is requested
- THEN its card is not in the answer, and the queue sent nothing to GitHub

#### Scenario: A question and a pull request

- GIVEN an issue with "question to answer" and a pull request with "approval needed"
- WHEN a comment is posted on each and the queue is requested
- THEN neither is in the answer

#### Scenario: A comment without `resume` on a stopped issue

- GIVEN an issue with `needs human`
- WHEN a comment is posted without `resume` and the queue is requested
- THEN the comment is a success, and the issue still waits with "agent stopped"

#### Scenario: A reading of the queue during the comment

- GIVEN a reading that got the open issues before the comment and ends after it
- WHEN the queue is requested after that
- THEN the card is not in the answer

#### Scenario: The label stayed

- GIVEN a comment that was posted while the removal of the label was refused
- WHEN the queue is requested
- THEN the issue still waits with "agent stopped"

### Requirement: Comment on recorded data

With recorded data a comment SHALL follow the same rules and change only the memory of the running API. It SHALL NOT send anything to the network of GitHub or change a recorded file. A comment and an approval of the same item SHALL both stay.

#### Scenario: The recorded story

- GIVEN the recorded files
- WHEN #230 is answered with `resume` and the queue is requested
- THEN the answer is a success, and only #229 waits

#### Scenario: The recorded pull request gets a comment

- GIVEN the recorded files
- WHEN a comment is posted on #229 and the queue is requested, and then #229 is approved with its head
- THEN only #230 waits after the comment, and the approval is a success

#### Scenario: After a restart of the API

- GIVEN #230 was answered on recorded data
- WHEN the API starts again and the queue is requested
- THEN #230 waits with "agent stopped"

### Requirement: Record of the comments

Each attempt to comment on an item of a repository that Docket reads SHALL be one row in the table `decision` with the kind `COMMENT`, the item, the time and the result, and without a SHA. The result of a success SHALL be `POSTED` when a comment was posted and `RESUMED` for a request with `body: null`, also when the label was gone already; otherwise it SHALL be the code of the refusal. It SHALL be written before anything is sent to GitHub. The text SHALL NOT be stored there and SHALL NOT be logged. A request that got 400 or 403 is no attempt.

#### Scenario: Results

- GIVEN two open issues with `needs human`
- WHEN one is answered with `resume`, and the comment on the other is refused by GitHub
- THEN there are two rows of the kind `COMMENT` with the results `POSTED` and `GITHUB_FAILED`
- AND no row and no line of the log has the text

#### Scenario: Result of the second attempt

- GIVEN an issue whose comment was posted and whose label could not be removed
- WHEN the request is sent with `body: null` and `resume`, and GitHub confirms
- THEN the rows of the issue have the results `GITHUB_FAILED` and `RESUMED`

#### Scenario: The database cannot be reached

- GIVEN a database that does not answer
- WHEN a comment is posted
- THEN the answer is an error, and GitHub gets no write

### Requirement: Answer on the page

The page of an open issue with a reason SHALL have a text field "Your answer" and one button: "Send and let the agent continue" when the reason is "agent stopped", and "Send" when it is "question to answer". The page of every open pull request SHALL have the field "Your comment" and the button "Comment", below the approval when there is one; it never asks to remove a label. From 1024 px on the page SHALL say next to the button what it does. A merged pull request, an item that is not known and an issue without a reason SHALL have no field, except that an issue keeps it with "Send" while a typed text is there.

#### Scenario: The recorded story

- GIVEN the recorded files
- WHEN the user opens `/owner/supertool/230` in English, and in Ukrainian
- THEN the page has the field "Your answer" and the button "Send and let the agent continue", and "Твоя відповідь" and "Надіслати і дати агенту продовжити"
- AND next to it stands "Posts your comment and removes the label that stops the agent.", and "Публікує твій коментар і знімає мітку, яка зупиняє агента."

#### Scenario: A question to answer

- GIVEN an issue with the reason "question to answer"
- WHEN its page is opened in English, and in Ukrainian
- THEN the button is "Send", and "Надіслати", next to "Posts your comment as the answer to the agent.", and "Публікує твій коментар як відповідь агенту."
- AND it sends the text without `resume`

#### Scenario: Pull requests

- GIVEN an open pull request with each of the four reasons and one without a reason
- WHEN its page is opened in English, and in Ukrainian
- THEN it has the field "Your comment" and the button "Comment", and "Твій коментар" and "Прокоментувати", next to "Posts your comment. No label changes.", and "Публікує твій коментар. Мітки не змінюються."
- AND it sends the text without `resume`

#### Scenario: Nothing to answer

- GIVEN a merged pull request, an item that is not known and an issue without a reason
- WHEN their pages are opened
- THEN none has a text field

#### Scenario: What is sent

- GIVEN the page of a stopped issue with the text ` Yes.\n\nGo on. ` in the field
- WHEN the user presses the button twice, and Enter on it, while the API does not answer yet
- THEN the API gets one request, with exactly this text, `resume`, as JSON and with the header `X-Docket-Request: 1`
- AND the button is disabled, keeps the focus and says "Sending…", and "Надсилається…", the text cannot be changed, and the page is still open

#### Scenario: Texts that cannot be sent

- GIVEN the page of a stopped issue
- WHEN the field is empty, has only spaces, line breaks and U+200B, begins with `<!-- afk:` after an empty line, or has 65,537 characters
- THEN the button is disabled and a click sends nothing
- AND in the third case the page says "A text that begins with “<!-- afk:” would count as one of an agent.", and "Текст, що починається з «<!-- afk:», вважався б текстом агента."
- AND in the fourth "The text has more than 65,536 characters.", and "Текст має понад 65 536 символів."

#### Scenario: GitHub cannot be reached

- GIVEN a repository with the failure `GITHUB_NOT_ANSWERING`
- WHEN the page of its stopped issue is opened in English, and in Ukrainian
- THEN the user can type, and the button is disabled and says "Sending waits for GitHub", and "Надсилання чекає на GitHub"
- AND it can be pressed again after an answer without a failure, and the text is still there

### Requirement: The comment is posted and the label stays

When the comment is posted and the label is not confirmed as removed, the page SHALL say exactly that, with a link to the issue on GitHub and the button "Try again". There are two exceptions without "Try again", because removing the label would be wrong: `NOT_ANSWERED`, when the agent has stopped again, and `COMMENT_NOT_VALID`, when the comment does not count. "Try again" SHALL ask only for the removal of the label. The posted text SHALL no longer be in the field. The message SHALL stay also after a visit to the queue, until an attempt succeeds, the issue is no longer stopped, or a later attempt says something else about the comment.

#### Scenario: The label could not be removed

- GIVEN an API that answers `GITHUB_FAILED` with `ACCESS_DENIED`, `POSTED` and `SET`
- WHEN the user sends an answer in English, and in Ukrainian
- THEN the page says "The token may not do this." and "Your comment is posted. The label that stops the agent is still there.", and "Токен не має на це права." and "Твій коментар опубліковано. Мітка, яка зупиняє агента, досі стоїть."
- AND the link "Check on GitHub", and "Перевірити на GitHub", leads to the issue, and the field is empty

#### Scenario: Only the label the second time

- GIVEN that message
- WHEN the user presses "Try again" and GitHub confirms
- THEN the API got the text once, and the second request had `body: null` and `resume`
- AND the queue opens without the card

#### Scenario: The label was gone after all

- GIVEN the message that it is not known whether the label is gone, and a GitHub where it is gone
- WHEN the user presses "Try again"
- THEN the queue opens without the card and says that the agent can continue

#### Scenario: The second attempt fails too

- GIVEN that message
- WHEN the user presses "Try again" and the API answers `GITHUB_FAILED` with `SET`, and once does not answer at all
- THEN the page still says that the comment is posted, the first time that the label is still there, and the second time that it is not known
- AND each time "Try again" is there

#### Scenario: Not known whether the label is gone

- GIVEN an API that answers `GITHUB_FAILED` with `POSTED` and `NOT_KNOWN`
- WHEN the user sends an answer
- THEN the page says "Your comment is posted. It is not known whether the label that stops the agent is gone.", and "Твій коментар опубліковано. Невідомо, чи знято мітку, яка зупиняє агента.", with "Try again"

#### Scenario: The agent has stopped again

- GIVEN that message, and an API that answers "Try again" with `NOT_ANSWERED`
- WHEN the user presses it
- THEN the page says "The agent has stopped again since your comment. Write a new answer.", and "Після твого коментаря агент зупинився знову. Напиши нову відповідь.", without "Try again"

#### Scenario: The comment does not count

- GIVEN an API that answers `COMMENT_NOT_VALID` with `POSTED` and `SET`
- WHEN the user sends an answer
- THEN the page says "Your comment is posted, but it does not count as yours. Check that the token belongs to a login in “humans” of afk.config.json.", and "Твій коментар опубліковано, але він не вважається твоїм. Перевір, чи токен належить логіну з «humans» у afk.config.json.", without "Try again"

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

### Requirement: The typed text stays

The text in the field SHALL survive a refresh of the data, the way to the queue and back, and the change between the field and the dialog, for as long as the tab is open and not loaded again. Each item SHALL have its own text. It SHALL go only when its comment is posted.

#### Scenario: Refresh and queue

- GIVEN a text in the field of #230
- WHEN the page refreshes its data, and then the user goes to the queue, opens #229 and then #230 again
- THEN the field of #229 is empty, and the one of #230 has the text

#### Scenario: The reason goes away

- GIVEN a text in the field of a stopped issue
- WHEN a refresh brings the issue without a reason
- THEN the field and the text are still there, and the button is "Send"

#### Scenario: Left while it is sent

- GIVEN an attempt that runs
- WHEN the user goes to the queue and opens the page again, and then the API answers `NOT_POSTED`
- THEN the button was disabled until then, and the page shows the text and the reason

### Requirement: After an answer

When GitHub has confirmed everything that was asked for and the page is open, the queue SHALL open as after an approval: at its top, without the card, with the focus on the title of the card that followed, by the same rules when there is none. The card comes back only in the exception of "An answered item leaves the queue at once". A message with the role `status` SHALL name the repository and the number, and say that the agent can continue only when the label was removed. It SHALL be gone when the user leaves the queue and comes back. When the user has left the page before the answer, no page SHALL open by itself, and the card SHALL be gone from the queue.

#### Scenario: The recorded story is answered

- GIVEN the recorded queue with #229 and #230, scrolled down
- WHEN the user opens #230, types an answer and sends it
- THEN the queue is open at its top with the heading "1 waits for you" and only the card of #229
- AND it says "Posted: supertool #230. The agent can continue.", and in Ukrainian "Опубліковано: supertool #230. Агент може продовжити."
- AND the main heading has the focus, because no card followed

#### Scenario: A comment on the recorded pull request

- GIVEN the recorded queue
- WHEN the user opens #229 and sends a comment
- THEN the queue has only the card of #230, whose title has the focus
- AND it says "Posted: supertool #229.", and in Ukrainian "Опубліковано: supertool #229."

#### Scenario: The user left before the answer

- GIVEN an attempt that runs, and a user who went back to the queue
- WHEN GitHub confirms
- THEN the card goes away and no other page opens

### Requirement: Answer in a dialog

Below 1024 px the bar SHALL have the button "Answer" on an issue and "Comment" on a pull request, beside the button to approve when there is one, and no text field. It SHALL open a dialog with the field, the button that sends, and what is said about the last attempt. The focus SHALL go to the field, and back to the button that opened the dialog when it is closed. After an attempt that failed, the bar SHALL say the same as the dialog.

#### Scenario: Open and close

- GIVEN the page of #230 in a window 412 px wide
- WHEN the user presses "Answer", and "Відповісти" in Ukrainian, types a text and presses Escape
- THEN the dialog was named "Your answer", and "Твоя відповідь", and the field in it had the focus
- AND after Escape the dialog is closed, "Answer" has the focus, and the text is there when it is opened again

#### Scenario: Send from the dialog

- GIVEN the open dialog with a text
- WHEN the user sends it and GitHub confirms
- THEN the dialog is gone and the queue is open with the message

#### Scenario: A failure in the dialog

- GIVEN the open dialog and an API that answers `POSTED` with the label `SET`
- WHEN the user sends the text and closes the dialog
- THEN the dialog said that the comment is posted and the label is still there, with "Try again"
- AND the bar says the same, with "Try again"

#### Scenario: Two buttons in the bar

- GIVEN the page of #229 in a window 412 px wide, in Ukrainian
- WHEN it is shown
- THEN "Схвалити коміт 0bf46d3" and "Прокоментувати" are both in the bar, each at least 44 px high, and there is no sideways scroll

### Requirement: Time to end before a stop

When Docker stops the live instance, a running approval, answer or creation of an issue SHALL have 70 seconds to end: the 60 seconds that the page waits for it, and 10 more. The API SHALL end only after it. The 70 seconds are a limit and not a delay: without one of them the instance ends at once.

#### Scenario: The time that Docker gives

- GIVEN the compose file of the live mode and the time that the page waits for an approval or an answer
- WHEN the time to stop of the service `live` is read
- THEN it is 10 seconds longer than the time that the page waits

#### Scenario: Stopped during an approval or an answer

- GIVEN an approval that runs, and an answer that runs
- WHEN the API is asked to stop
- THEN each ends as without the stop, with its answer and its result in the record of the attempts
- AND the API ends only after that

#### Scenario: Stopped during the creation of an issue

- GIVEN the creation of an issue that waits for GitHub
- WHEN the API is asked to stop, and GitHub then confirms
- THEN the answer has the number of the issue, and the number, the mark and the result of the attempt are stored
- AND the API ends only after that

### Requirement: Mark what the owner has looked at

`PUT /api/items/:owner/:repo/:number/seen/:itemKey` SHALL tick the question of a merged pull request that has this key, or, with the key `row`, mark a row without questions as a whole. `DELETE` SHALL take the tick back; with the key `row` it SHALL bring the row back and remove all marks of the pull request, also its ticks. A request that changes nothing SHALL be a success too. What a mark does to a row is in `queue`, "Seen rows".

#### Scenario: Tick and take back

- GIVEN the recorded files
- WHEN a question of #196 is ticked, and then the tick is taken back
- THEN both answers are a success, and #196 has first 1 and then 0 ticked questions

#### Scenario: Bring back a row with questions

- GIVEN the recorded #196 with its 10 questions ticked
- WHEN `DELETE` is sent with the key `row`
- THEN #196 is a row of 2026-12-23 with 10 questions, of which none is ticked

#### Scenario: Bring back a row without questions

- GIVEN the recorded #131, which was marked as a whole
- WHEN `DELETE` is sent with the key `row`
- THEN #131 is a row again

#### Scenario: One tick of a seen row

- GIVEN the recorded #196 with its 10 questions ticked
- WHEN one tick is taken back
- THEN #196 is a row with 10 questions, of which 9 are ticked

#### Scenario: Twice

- GIVEN the recorded files
- WHEN a question is ticked twice, one after the other and at the same time, and then its tick is taken back twice
- THEN every answer is a success
- AND after the ticks there is one mark, with the time of the first request

#### Scenario: Another case of the address

- GIVEN the recorded files
- WHEN `/api/items/Owner/SuperTool/131/seen/row` gets `PUT`
- THEN #131 is seen in the queue

### Requirement: What cannot be marked

A mark SHALL be refused with a code, and nothing SHALL be stored: `ITEM_NOT_KNOWN` with 404 when Docket does not keep a pull request with the number; `NOT_MERGED` with 409 for an open one; `NOT_A_ROW` with 409 for a merged one without a reason; `KEY_NOT_KNOWN` with 404 for a key that it does not have; and `HAS_QUESTIONS` with 409 for the mark of a whole row that has questions. The first four SHALL hold for `DELETE` too.

#### Scenario: Causes

- GIVEN the recorded files
- WHEN `PUT` is sent with the key `row` for #999, `abc`, the issue #230, #131 of `owner/other`, the open #229, the quiet #219 and #196, and with the key `unknown` for #196
- THEN the codes are `ITEM_NOT_KNOWN` four times, `NOT_MERGED`, `NOT_A_ROW`, `HAS_QUESTIONS` and `KEY_NOT_KNOWN`
- AND there is no mark in the database

#### Scenario: Taking back what cannot be marked

- GIVEN the recorded #196 with one ticked question
- WHEN `DELETE` is sent with the key `row` for #999, #229 and #219, and with the key `unknown` for #196
- THEN the codes are `ITEM_NOT_KNOWN`, `NOT_MERGED`, `NOT_A_ROW` and `KEY_NOT_KNOWN`
- AND the tick is still there

#### Scenario: A merge that is too old

- GIVEN a pull request that was merged 9 days ago
- WHEN it is marked
- THEN the answer is 404 with `ITEM_NOT_KNOWN`

#### Scenario: A dependency bot

- GIVEN a merged pull request of `renovate[bot]` with an unticked box
- WHEN it is marked as a whole
- THEN the answer is `NOT_A_ROW`

### Requirement: Marks stay in Docket

The marks SHALL be stored in the database of Docket, also with recorded data, and SHALL NOT depend on what is stored about GitHub. A request with `PUT` or `DELETE` SHALL send nothing to GitHub, also when the stored data is old. The rule "Who may write" SHALL hold for it.

#### Scenario: After a restart

- GIVEN the recorded #131, which was marked as a whole, and one ticked question of #196
- WHEN the API starts again and the queue is requested
- THEN #131 is seen, and #196 has 1 ticked question

#### Scenario: The stored data is read again

- GIVEN a repository read from GitHub with a seen row and a row with one of two questions ticked
- WHEN everything stored about the repository is deleted and it is read again
- THEN the first is seen, and the second has 1 ticked question

#### Scenario: Old data

- GIVEN stored data that is older than one minute, and a GitHub that does not answer
- WHEN a row is marked
- THEN the answer is a success, and no request was sent to GitHub

#### Scenario: Not from Docket

- GIVEN a merged pull request without questions that is a row
- WHEN `PUT` and `DELETE` are sent without the media type JSON, without the header `X-Docket-Request` and with the origin `https://example.com`
- THEN every answer is 403, and nothing in the database has changed

#### Scenario: The database does not answer

- GIVEN a database that cannot be reached
- WHEN a row is marked, and when the queue is requested
- THEN both answers are an error

### Requirement: Create an issue from a question

`POST /api/items/:owner/:repo/:number/issues` with `{ itemKey, title, body }` SHALL create an issue in the repository of a merged pull request, from the question with this key or, with the key `row`, from a row without questions as a whole. The issue SHALL have exactly this title and this text, and Docket SHALL give it no label. What it may send is in `operations`, "What Docket sends to GitHub". Only after GitHub has confirmed the issue SHALL the answer be a success; it SHALL have the number of the issue, and the question SHALL be ticked or the row marked as a whole. It SHALL work on the stored data, however old it is, and SHALL NOT read GitHub.

#### Scenario: From a question

- GIVEN a merged pull request with two questions
- WHEN an issue is created from the first with the title ` Fix "it" ` and the text `  Broken.\r\n\r\n**See** #5. `
- THEN GitHub gets exactly one request, the creation of an issue in this repository with exactly this title and this text and no other field
- AND the answer is a success with the number that GitHub gave, and only the first question is ticked

#### Scenario: From a row without questions

- GIVEN a merged pull request without questions that is a row
- WHEN an issue is created with the key `row`
- THEN the answer is a success with the number of the issue, and the pull request is seen

#### Scenario: From a question that is ticked

- GIVEN a merged pull request with a ticked question that has no issue
- WHEN an issue is created from it
- THEN the answer is a success, and the question is still ticked

### Requirement: One issue for a question

A question that has an issue, and a row that has one, SHALL NOT get another. The answer SHALL then be `ISSUE_EXISTS` with 409 and the number of the issue, nothing SHALL be sent to GitHub, and no mark SHALL change. Taking a tick back or bringing the row back SHALL leave the number. A request that comes while another one for the same question or row runs SHALL wait for it and send nothing, however the first one ends: after a success it SHALL get `ISSUE_EXISTS` with the number, otherwise the same refusal as the first.

#### Scenario: A second request

- GIVEN a question with the issue #12, whose tick was taken back, and a row without questions with the issue #13 that was brought back
- WHEN an issue is created from each again
- THEN the answers are `ISSUE_EXISTS` with 12 and with 13, and GitHub gets no request
- AND the question is still not ticked, and the row is still a row

#### Scenario: Two requests at the same time

- GIVEN a question without an issue
- WHEN two issues are created from it at the same time
- THEN GitHub gets one request
- AND one answer is a success and the other `ISSUE_EXISTS`, both with the same number

#### Scenario: The first one fails

- GIVEN a GitHub that breaks the connection at the first creation of an issue
- WHEN two issues are created from one question at the same time
- THEN GitHub gets one request, and both answers are `GITHUB_FAILED` and say that it is not known whether the issue exists

#### Scenario: Two questions at the same time

- GIVEN a merged pull request with two questions
- WHEN an issue is created from each at the same time
- THEN both answers are a success with two different numbers, and both questions are ticked

#### Scenario: Another case of the address of an issue

- GIVEN the recorded #131, from whose row an issue was created
- WHEN an issue is created with `/api/items/Owner/SuperTool/131/issues` and the key `row`
- THEN the answer is `ISSUE_EXISTS` with the number of the first

### Requirement: What cannot become an issue

What cannot be marked SHALL be refused with the same code and status as in "What cannot be marked". A request without one of the three fields, an empty title or text, a title of more than 256 characters, a text of more than 65,536 characters and a text that begins with the start of a marker, `<!-- afk:`, also after spaces or empty lines, SHALL get 400. What is empty and how the length is counted SHALL be as in "The word of the owner". In each case nothing SHALL be sent to GitHub and nothing marked.

#### Scenario: Refused as a mark

- GIVEN the recorded files
- WHEN an issue is created with the key `row` for #999, `abc`, the issue #230, #131 of `owner/other`, the open #229, the quiet #219 and #196, and with the key `unknown` for #196
- THEN the codes are `ITEM_NOT_KNOWN` four times, `NOT_MERGED`, `NOT_A_ROW`, `HAS_QUESTIONS` and `KEY_NOT_KNOWN`, with the statuses of a mark, and each says that no issue was created
- AND there is no mark in the database

#### Scenario: Refused titles and texts

- GIVEN a merged pull request without questions that is a row
- WHEN issues are created with an empty title, one of only U+200B and one of 257 characters; with an empty text, one of spaces and line breaks, one of 65,537 characters, `<!-- afk:role=x -->` and `<!-- afk:` after an empty line and two spaces; and without each of the three fields
- THEN every answer is 400, GitHub gets no request, and nothing is marked

#### Scenario: Allowed titles and texts

- GIVEN merged pull requests without questions that are rows
- WHEN issues are created with a title of 256 Cyrillic letters, with a text of 65,536 Cyrillic letters, and with `<!-- afk:` in the second sentence of the text
- THEN each is created with the title and the text as they were sent

### Requirement: What happened to an issue

A refusal SHALL say what the request did: the issue is `CREATED`, `NOT_CREATED` or `NOT_KNOWN`. A failure of GitHub SHALL be answered with `GITHUB_FAILED` and the code of what GitHub refused. After a clear refusal the issue is not created. After a missing or unreadable answer it is not known, and the API SHALL NOT send it again. When GitHub has confirmed the issue and Docket cannot store its number, the answer SHALL be `NOT_STORED` with `CREATED` and the number. In all of these cases nothing SHALL be marked.

#### Scenario: GitHub refuses the issue

- GIVEN a GitHub that answers the creation with 401, 403, 404, 410 and 422
- WHEN an issue is created
- THEN the answers are `GITHUB_FAILED` with `NOT_CREATED` and `TOKEN_REFUSED`, `ACCESS_DENIED` twice and `ANSWER_NOT_READABLE` twice
- AND the question is not ticked and has no number

#### Scenario: Not known whether the issue exists

- GIVEN a GitHub that breaks the connection at the creation, one that answers 502, one that does not answer in time, and one that answers 201 without a number
- WHEN an issue is created
- THEN each time the answer is `GITHUB_FAILED` with `NOT_KNOWN`, the creation was sent once, and nothing is marked

#### Scenario: The number cannot be stored

- GIVEN a GitHub that creates the issue #12, and a database that fails when its number is stored
- WHEN an issue is created
- THEN the answer is `NOT_STORED` with the status 500, `CREATED` and 12, and nothing is marked

#### Scenario: An issue during a limit of requests

- GIVEN a repository whose limit of requests ends in ten minutes
- WHEN an issue is created
- THEN the answer is `GITHUB_FAILED` with `LIMIT_REACHED` and `NOT_CREATED`, and nothing is sent to GitHub

#### Scenario: The creation meets the limit

- GIVEN a GitHub that refuses the creation with a limit of ten minutes
- WHEN an issue is created and the queue is requested
- THEN the answer is `GITHUB_FAILED` with `LIMIT_REACHED` and `NOT_CREATED`
- AND the queue says `LIMIT_REACHED` for the repository and asks GitHub nothing before the end

### Requirement: Record of the issues

Each attempt to create an issue from a pull request of a repository that Docket reads SHALL be one row in the table `decision` with the kind `ISSUE`, the item, the time and the result, and without a SHA. The result of a success SHALL be `CREATED`; otherwise it SHALL be the code of the refusal. It SHALL be written before anything is sent to GitHub. The title and the text SHALL NOT be stored and SHALL NOT be logged. A request that got 400 or 403 is no attempt. The rule "Who may write" SHALL hold for this request.

#### Scenario: Results of issues

- GIVEN two merged pull requests without questions that are rows
- WHEN an issue is created from the first, then once more from the first, and GitHub refuses the one from the second
- THEN there are three rows of the kind `ISSUE` with the results `CREATED`, `ISSUE_EXISTS` and `GITHUB_FAILED`
- AND no row and no line of the log has a title or a text

#### Scenario: No database before the issue

- GIVEN a database that cannot be reached
- WHEN an issue is created
- THEN the answer is an error, and GitHub gets no request

#### Scenario: An issue that is not asked for by Docket

- GIVEN a merged pull request without questions that is a row
- WHEN an issue is created without the media type JSON, without the header `X-Docket-Request` and with the origin `https://example.com`
- THEN every answer is 403, GitHub gets no request, and nothing in the database has changed

### Requirement: Issue on recorded data

With recorded data the creation of an issue SHALL follow the same rules and give the same answers. It SHALL NOT send anything to the network of GitHub or change a recorded file. The number SHALL be one more than the highest one that is recorded or was given since the API started. The number and the mark SHALL be in the database, as in live mode.

#### Scenario: The recorded merges

- GIVEN the recorded files, whose highest number is 231
- WHEN an issue is created from the first question of #196, and then one from the row #131
- THEN the answers are a success with 232 and with 233
- AND nothing was sent to the network

#### Scenario: Issues after a restart

- GIVEN the recorded #131, from whose row the issue #232 was created
- WHEN the API starts again and #131 is requested
- THEN it is seen and has the number 232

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

### Requirement: Tick the questions on the page

On the page of a merged pull request with questions the owner SHALL tick each question with its checkbox and take the tick back in the same way. The page SHALL show the change at once, before the API has answered, and SHALL say how many of the questions are ticked. No request SHALL hold up another question, and several changes of one question SHALL reach the API in the order in which they were made. A double click on a checkbox SHALL act as two clicks. A refresh SHALL NOT undo a change that is not answered yet. The page SHALL stay open after the last tick, and SHALL have no "Seen" button and no way to tick several questions at once. After the API has confirmed, the queue SHALL show the same number of ticks, and a row whose questions are all ticked SHALL be in the quiet line of its day, also when the user has left the page before the answer.

#### Scenario: Progress on the page

- GIVEN the recorded #196 with 10 questions
- WHEN the user ticks two of them, in English, and in Ukrainian
- THEN the page says first "0 of 10 looked at" and then "2 of 10 looked at", and "Переглянуто 0 з 10" and "Переглянуто 2 з 10"
- AND from 1024 px on it also says "Kept in Docket only. GitHub does not change. The row leaves the queue when every question is ticked.", and "Лише в Docket. На GitHub нічого не змінюється. Рядок зникне з черги, коли кожне питання буде позначено."

#### Scenario: Shown at once

- GIVEN an API that has not answered the mark yet
- WHEN the user ticks a question
- THEN its checkbox is ticked and the progress counts it
- AND both stay so when a refresh answers without this tick before the mark is confirmed

#### Scenario: Two questions at the same time

- GIVEN a request for the first question that has no answer yet
- WHEN the user ticks the second one
- THEN its request is sent without waiting for the first one
- AND both are ticked after the two answers, in whatever order they come

#### Scenario: Ticked and taken back quickly

- GIVEN an API that answers slowly
- WHEN the user ticks a question and takes the tick back before the first answer
- THEN the API gets first `PUT` and, after its answer, `DELETE`
- AND the question is not ticked from the second click on

#### Scenario: Double click on a checkbox

- GIVEN a question that is not ticked
- WHEN the user makes a double click on its checkbox
- THEN the API gets first `PUT` and then `DELETE`, and the question is not ticked

#### Scenario: Back in the queue with some ticks

- GIVEN the recorded queue, from which the user opened #196
- WHEN two questions are ticked and the user goes back
- THEN the row of #196 shows "2 / 10"

#### Scenario: The last tick

- GIVEN #196 with 9 of 10 questions ticked
- WHEN the user ticks the last one
- THEN the page stays open and says "10 of 10 looked at"
- AND after the way back the queue has no row #196, and it stands in the quiet line of 2026-12-23 as seen

#### Scenario: The user leaves before the answer

- GIVEN the last tick of #196, which the API has not confirmed yet
- WHEN the user goes back to the queue and the API then confirms
- THEN the row moves into the quiet line, and no page opens

#### Scenario: A tick of a seen row is taken back

- GIVEN #196 with all 10 questions ticked
- WHEN the user takes one tick back on its page and goes back to the queue
- THEN #196 is a row again with "9 / 10"

### Requirement: Mark a row as seen

"Seen" SHALL mark a row without questions as a whole, in the queue and on the page of the pull request. While the request runs, the button SHALL be disabled without losing the focus, and another press SHALL send nothing. The row SHALL change only after the API has confirmed: in the queue it then SHALL move into the quiet line of its day, which stays open or closed as it was. The page SHALL stay open, SHALL say that the pull request is seen and SHALL have "Bring back" in the place of "Seen". From 1024 px on the page SHALL say beside "Seen" what it does; beside "Bring back" there is no explanation. The second click of a double click on "Seen" SHALL NOT mark a row and SHALL NOT bring one back, in the queue and on the page.

#### Scenario: Seen in the queue

- GIVEN the recorded queue
- WHEN the user presses "Seen" of #131
- THEN 2026-12-22 has no row, still says "2 merged" and has the quiet line "2 quiet merges"
- AND after a reload of the page it is the same

#### Scenario: Seen on the page

- GIVEN the page of the recorded #131, opened from the queue, in English, and in Ukrainian
- WHEN the user presses "Seen", and "Бачив"
- THEN the page stays open, says "Seen", and "Бачив", and has the button "Bring back", and "Повернути", which has the focus
- AND after the way back the queue has #131 in the quiet line of 2026-12-22

#### Scenario: What "Seen" does

- GIVEN the page of the recorded #131 on a window 1024 px wide, in English, and in Ukrainian
- WHEN it is shown
- THEN it says "Kept in Docket only. GitHub does not change. The row moves to the quiet merges of its day.", and "Лише в Docket. На GitHub нічого не змінюється. Рядок перейде до тихих мерджів свого дня."
- AND it says nothing about questions

#### Scenario: While it runs

- GIVEN an API that has not answered yet
- WHEN the user presses "Seen" twice, and Enter on it
- THEN one request was sent, the row is still there, and its button is disabled and has the focus

#### Scenario: Double click

- GIVEN the recorded 2026-12-24 with the rows #226 and #228 below each other
- WHEN the user makes a double click on "Seen" of #226
- THEN #226 is seen and #228 is still a row

#### Scenario: Double click on the page

- GIVEN the page of the recorded #131
- WHEN the user makes a double click on "Seen", whose second click comes after the API has confirmed the first
- THEN #131 is seen, the page has the button "Bring back", and no `DELETE` was sent

#### Scenario: GitHub cannot be read

- GIVEN a repository with the failure `GITHUB_NOT_ANSWERING` and stored data with a row
- WHEN the user marks the row
- THEN it is marked as in "Seen in the queue"

#### Scenario: An older answer of the queue

- GIVEN a request for the queue that was sent before the mark and is answered after it, with the row
- WHEN the mark is confirmed
- THEN the row does not come back

### Requirement: Bring a row back

"Bring back" in the quiet line SHALL remove every mark of the pull request, with one request. The row SHALL be in its day again as soon as the API has given the queue with it; until then the button SHALL be disabled without losing the focus. The page of a seen pull request without questions SHALL have the same button; on the page of one with questions the owner takes back the ticks one by one. The second click of a double click on "Bring back" SHALL NOT mark a row and SHALL NOT bring one back, in the quiet line and on the page.

#### Scenario: A row without questions comes back

- GIVEN the recorded queue in which #131 is seen
- WHEN the user opens the quiet line of 2026-12-22 and presses "Bring back" of #131
- THEN #131 is a row of 2026-12-22 with the button "Seen", and the quiet line is open and says "1 quiet merge"

#### Scenario: A row with questions comes back without its ticks

- GIVEN #196 with its 10 questions ticked, whose page the user has seen
- WHEN the user presses "Bring back" of it in the quiet line, and then opens the page
- THEN the row shows "0 / 10", and no question on the page is ticked at any time

#### Scenario: Back on the page

- GIVEN the page of #131, which is seen
- WHEN the user presses "Bring back"
- THEN the page has the button "Seen", which has the focus, and the queue has the row #131

#### Scenario: Double click on "Bring back" on the page

- GIVEN the page of #131, which is seen
- WHEN the user makes a double click on "Bring back", whose second click comes after the page has "Seen" again
- THEN #131 is not seen, the page has the button "Seen", and no `PUT` was sent

#### Scenario: Double click on "Bring back" in the quiet line

- GIVEN the open quiet line of 2026-12-24 with the seen #226 and #228 below each other
- WHEN the user makes a double click on "Bring back" of #226
- THEN #226 is a row again, #228 is still seen, and one `DELETE` was sent

#### Scenario: The queue cannot be loaded after it

- GIVEN a seen row, and an API that confirms "Bring back" and then stops answering
- WHEN the user presses it
- THEN the queue says that the API does not answer, and the button can be pressed again
- AND the row is there after the next successful answer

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

### Requirement: Focus and place after a mark

When a row that has the focus leaves its place in the queue, the focus SHALL go to the title of the next row of the same day, and to the quiet line of the day when no row follows. When nothing of the day is left, the focus SHALL go to the heading "Merged without you", and "Змерджено без тебе". When an entry of the quiet line that has the focus becomes a row, the focus SHALL go to the title of this row. This SHALL hold for the mouse and the keyboard, and also when a refresh moves the row. A focus that is anywhere else SHALL stay there. What stands above the changed row SHALL stay at its place in the window, as far as the height of the page allows. The queue SHALL scroll only when the place with the new focus would be out of view, and then only until it is in view.

#### Scenario: A row follows

- GIVEN the recorded queue
- WHEN the user moves to "Seen" of #226 with Tab and presses Enter
- THEN #226 is gone, and the title of #228 has the focus

#### Scenario: No row follows

- GIVEN the recorded queue
- WHEN the user presses "Seen" of #131, the only row of its day
- THEN the quiet line of 2026-12-22 has the focus

#### Scenario: Nothing of the day is left

- GIVEN a day whose only pull request is a row without questions, which Docket has stopped keeping since the queue was loaded
- WHEN the user presses "Seen" of it, the API answers `ITEM_NOT_KNOWN`, and the new answer does not have the day
- THEN the heading "Merged without you" has the focus, whether the queue has other days or none
- AND the heading is in view below the top bar, also when it was above the window before

#### Scenario: The row that came back

- GIVEN the quiet line of 2026-12-22 with the seen #131, which is open
- WHEN the user presses "Bring back" of #131 with Enter
- THEN the title of the row #131 has the focus

#### Scenario: The last quiet pull request comes back

- GIVEN a day whose only quiet pull request is a seen row
- WHEN it is brought back
- THEN the day has no quiet line, and the title of the row has the focus

#### Scenario: The focus went on

- GIVEN a "Seen" that the API has not confirmed yet
- WHEN the user moves the focus to another row and the API then confirms
- THEN the focus stays where the user has put it

#### Scenario: Place of the queue

- GIVEN the recorded queue in a window 400 px high, scrolled so that the heading of 2026-12-24 and its rows #226 and #228 are in view, with the quiet line of that day open
- WHEN the user presses "Seen" of #226, and then brings it back from the quiet line
- THEN after "Seen" the heading of the day is at the same place in the window as before
- AND after each of the two the place with the focus is in view below the top bar
