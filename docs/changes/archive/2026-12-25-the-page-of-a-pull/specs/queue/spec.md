# Queue: delta

## MODIFIED Requirements

### Requirement: Reading GitHub on demand

In live mode the API SHALL ask GitHub about a repository only when the queue or an item of that repository is requested and the data of that repository is older than one minute. A request for an item SHALL read and wait for the repository of that item only, and it SHALL be the same reading as the one for the queue. Requests at the same time SHALL share one reading. An answer SHALL wait for a running reading at most 8 seconds; after that it SHALL be built from the stored data while the reading goes on. The data SHALL survive a restart of the API.

#### Scenario: First request

- GIVEN no stored data and a repository with a pull request that was merged today
- WHEN the queue is requested
- THEN the answer has this pull request, computed by the same rules as the recorded ones
- AND the time of the repository is the beginning of this reading

#### Scenario: Nobody asks

- GIVEN data that is older than one minute
- WHEN no request for the queue or an item comes
- THEN nothing is sent to GitHub

#### Scenario: Data of the last minute

- GIVEN data that was read 60 seconds ago
- WHEN the queue is requested
- THEN nothing is sent to GitHub and the answer has the stored data

#### Scenario: Older data

- GIVEN data that was read 61 seconds ago, and a pull request that was merged since then
- WHEN the queue is requested
- THEN the answer has the new pull request

#### Scenario: Two requests at the same time

- GIVEN no stored data
- WHEN the queue is requested twice at the same time
- THEN GitHub gets each request once and both answers have the same rows

#### Scenario: A long reading

- GIVEN stored data that is older than one minute, and a GitHub that needs longer than the waiting time
- WHEN the queue is requested
- THEN the answer has the stored data with its old time and without a failure
- AND a request after the end of the reading has the new data

#### Scenario: A long first reading

- GIVEN no stored data and a GitHub that needs longer than the waiting time
- WHEN the queue is requested
- THEN the answer names the repository without a time and without a failure, and has no day

#### Scenario: After a restart

- GIVEN data that was read 30 seconds ago, and an API that was started again since then
- WHEN the queue is requested
- THEN nothing is sent to GitHub and the answer has the stored data

#### Scenario: An item is requested

- GIVEN two repositories with data older than one minute, the first with an open pull request and a merge of six days ago
- WHEN the open pull request is requested, and the queue within the next minute
- THEN the first request asks GitHub only about the first repository
- AND the queue asks only about the second one and still has the merge of six days ago

#### Scenario: Queue and item at the same time

- GIVEN no stored data
- WHEN the queue and an item are requested at the same time
- THEN GitHub gets each request once

### Requirement: Only what may have changed

A request to GitHub SHALL repeat the ETag of the stored answer to the same request, with two exceptions: the check of the head of an open pull request after its files were read, whose answer is not stored, and the files that were stored before Docket kept diffs, until they are stored with them. An answer 304 SHALL keep the stored data and count as fresh. The files and comments of a pull request that did not change since they were read SHALL NOT be asked for again, when they were read at least a minute after its last change. Files of an open pull request that were stored without diffs are asked for all the same. A 304 for a full page SHALL NOT hide a page that was added after it.

#### Scenario: Nothing changed

- GIVEN stored data that is older than one minute, and a GitHub that answers 304 to every known ETag
- WHEN the queue is requested
- THEN every request to GitHub has the ETag of the stored answer, except the check of the head of an open pull request whose files were asked for
- AND the rows are the same, the time of the repository is new and there is no failure
- AND a request within the next minute sends nothing to GitHub

#### Scenario: An open pull request that changed just before it was read

- GIVEN stored data with an open pull request that was read 30 seconds after its last change, its files with their diffs
- WHEN the queue is requested after a minute, nothing changed and GitHub answers 304 to every known ETag
- THEN its files and comments are asked for with the ETags of the stored answers
- AND its head is checked once, and this is the only request without an ETag
- AND the pull request has the same reason, head and lines as before

#### Scenario: A new comment on one pull request

- GIVEN stored data with two merged pull requests, both read more than a minute after their last change
- AND one of them got a review with the verdict `changes` since then
- WHEN the queue is requested after a minute
- THEN GitHub is asked for the comments of that one and not of the other one
- AND that one has the reason "merged past the review"

#### Scenario: More than one page

- GIVEN a pull request with 101 comments, the last one being the review of the merged commit with the verdict `pass`
- WHEN the queue is requested, and again when GitHub answers 304 to every page
- THEN both times it does not have the reason "merged past the review"

#### Scenario: A new page behind an unchanged one

- GIVEN stored data of a pull request with exactly 100 comments, none of them a review of the merged commit, and so with the reason "merged past the review"
- AND comment 101 since then, a review of the merged commit with the verdict `pass`
- WHEN the queue is requested after a minute and GitHub answers 304 to the first page of the comments
- THEN the pull request does not have the reason "merged past the review"

### Requirement: Reading of open items

In live mode the open pull requests and issues SHALL be a part of the same reading as the merged ones, with the same rules for age, ETags, failures and stored data. The comments, files and label events of an open item that did not change since they were read SHALL NOT be asked for again, when they were read at least a minute after its last change. The one exception: files that were stored before Docket kept diffs SHALL be read once more, without their ETag; until then the stored items SHALL stay in the queue.

#### Scenario: A live item

- GIVEN a live repository with an open pull request that needs approval and an open issue with `needs human`
- WHEN the queue is requested
- THEN both wait, computed by the same rules as the recorded ones

#### Scenario: Approved meanwhile

- GIVEN stored data in which a pull request needs approval, and a valid `approved` since then
- WHEN the queue is requested after a minute
- THEN it does not wait any more

#### Scenario: Merged meanwhile

- GIVEN stored data in which a pull request waits, and its merge since then
- WHEN the queue is requested after a minute
- THEN it does not wait any more and is among the merged ones

#### Scenario: Nothing changed for open items

- GIVEN stored data with an open pull request and an open issue that wait, both read more than a minute after their last change
- WHEN the queue is requested after a minute and nothing changed
- THEN GitHub is not asked for their comments, files or events, and both still wait

#### Scenario: A failure while open items are read

- GIVEN stored data with a waiting item, and a GitHub that fails for the comments of an open item
- WHEN the queue is requested
- THEN the waiting items and the time are the ones of the stored data, and the repository has the failure

#### Scenario: Files stored without diffs

- GIVEN stored data of the version before this one with an open pull request that waits, and a GitHub that would answer 304 to the ETag of its files
- WHEN the queue is requested after a minute, and once more after another minute
- THEN the first reading gets the files with their diffs, and the second does not ask for them

#### Scenario: Files stored without diffs and a failure

- GIVEN the same stored data and a GitHub that does not answer
- WHEN the queue is requested
- THEN the pull request still waits, with the old time of the repository and the failure

### Requirement: Cards of waiting items

The page `/` SHALL start with the waiting items, above the merged pull requests. The main heading SHALL give their number, and "Merged without you" SHALL be a section heading below them with the days as headings under it. Each item SHALL be one card in the order of the answer, with its number, its reason as the title, its title on GitHub in the detail line, and the time it waits. The title of the card SHALL be a link: with the reason "approval needed" to the page of the pull request in Docket, with every other reason to GitHub. For "agent stopped" the sentence of the report SHALL follow in quotes. When the answer names two or more repositories, the name of the repository SHALL stand before the number. A card SHALL offer no other action.

#### Scenario: The recorded cards

- GIVEN the recorded files and a browser in English whose clock shows 13:02 UTC on 2026-12-24
- WHEN the user opens `/`
- THEN the main heading is "2 wait for you"
- AND the first card has #229, "Approval needed: 325 lines of agent rules and scripts", linked to `/owner/supertool/229`, and "44 min"
- AND the second card has #230, "The agent stopped: A2 differs from the story", linked to its page on GitHub, the title of the issue, the sentence of the report in quotes, and "20 min"
- AND "Merged without you" with its days stands below

#### Scenario: Number in the heading

- GIVEN answers with 1, 2 and 5 waiting items
- WHEN they are shown in English and in Ukrainian
- THEN the headings are "1 waits for you", "2 wait for you" and "5 wait for you", and "1 чекає на тебе", "2 чекають на тебе" and "5 чекають на тебе"

#### Scenario: The title of each waiting reason

- GIVEN cards with 104 lines of agent rules and scripts, a database migration and `.github/workflows`; with a deviation in B2 and B3; with a stopped agent without ids, with A2, and with A2 and B1; and with a question
- WHEN they are shown in English and in Ukrainian
- THEN the English titles are "Approval needed: 104 lines of agent rules and scripts, database migration, .github/workflows", "Deviation to accept: B2, B3", "The agent stopped", "The agent stopped: A2 differs from the story", "The agent stopped: A2, B1 differ from the story" and "Question to answer"
- AND the Ukrainian ones are "Потрібне схвалення: 104 рядки правил і скриптів агентів, міграції бази даних, .github/workflows", "Відхилення, яке треба прийняти: B2, B3", "Агент зупинився", "Агент зупинився: A2 відрізняється від story", "Агент зупинився: A2, B1 відрізняються від story" and "Питання чекає на твою відповідь"

#### Scenario: The time a card waits

- GIVEN items that wait for 30 seconds, 9 minutes, 2 hours and 40 minutes, 3 hours, and 2 days and 5 hours
- WHEN they are shown in English and in Ukrainian
- THEN the times are "just now", "9 min", "2 h 40 min", "3 h" and "2 d 5 h", and "щойно", "9 хв", "2 год 40 хв", "3 год" and "2 дн 5 год"

#### Scenario: Two repositories on the cards

- GIVEN an answer that names `supertool` and `docket`
- WHEN the waiting item #12 of `docket` is shown
- THEN its number reads "docket #12"

#### Scenario: Texts of GitHub on a card

- GIVEN a browser in Ukrainian and a stopped item whose title and report sentence contain `<img src=x onerror=alert(1)>`
- WHEN its card is shown
- THEN both texts are shown exactly as they are, inside elements with `lang="en"`, and the page has no such image

#### Scenario: Before the first answer

- GIVEN the API has not answered yet, or the first answer failed
- WHEN the user opens `/`
- THEN the main heading is "Queue", and nothing says how many items wait

#### Scenario: Where a card leads

- GIVEN cards with each of the four reasons
- WHEN they are shown
- THEN the one with "approval needed" links to `/<owner>/<repository>/<number>` in Docket, and the other three to GitHub
