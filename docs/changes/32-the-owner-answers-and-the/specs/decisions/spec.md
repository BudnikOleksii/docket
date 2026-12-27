## ADDED Requirements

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

When the comment is not posted, or this is not known, the typed text SHALL stay in the field and the reason SHALL stand as an alert next to the button. The alert SHALL say which of the two it is, and when it is not known, link to the item on GitHub. An answer of the API that cannot be read, and no complete answer within 60 seconds, SHALL count as not known. The page SHALL NOT send the text again by itself. The alert SHALL go with the next attempt. After every failure the page SHALL ask the API for the item again.

#### Scenario: GitHub refuses the comment

- GIVEN an API that answers `GITHUB_FAILED` with `NOT_POSTED` and each failure code
- WHEN the user sends a text in English, and in Ukrainian
- THEN the alert has the sentence that a failed approval has for this code, and "Your comment is not posted.", and "Твій коментар не опубліковано."
- AND the text is in the field, and the button sends it again

#### Scenario: Not known whether it is posted

- GIVEN an API that answers `GITHUB_FAILED` with `NOT_KNOWN` for the comment, one that answers 500, one that breaks the connection, and one that has not answered after 60 seconds
- WHEN the user sends a text
- THEN each time the page says "It is not known whether your comment is posted.", and "Невідомо, чи опубліковано твій коментар.", with the link "Check on GitHub" to the item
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
