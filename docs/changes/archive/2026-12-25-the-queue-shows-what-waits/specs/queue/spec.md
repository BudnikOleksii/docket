# Queue (delta)

## ADDED Requirements

### Requirement: Waiting items

`GET /api/queue` SHALL return the open pull requests and issues that wait for the owner. Each entry SHALL have its repository, number, title, address on GitHub, exactly one reason and the time since when it waits. The entries SHALL be sorted by that time, the oldest first, then by number. The time zone of the request SHALL NOT change them. Texts of GitHub in them SHALL be returned unchanged.

#### Scenario: The recorded items

- GIVEN the recorded files
- WHEN the queue is requested
- THEN the waiting items are #229 with "approval needed" since 2026-12-24T12:17:17Z and #230 with "agent stopped" since 2026-12-24T12:41:38Z, in this order
- AND #231, the pull request of #230, is not among them

#### Scenario: Two repositories

- GIVEN an item of `docket` that waits since 10:00 and one of `supertool` that waits since 09:00
- WHEN the queue is computed
- THEN the item of `supertool` is the first

#### Scenario: Merged or closed

- GIVEN a merged pull request and a closed issue, both with the label `needs human`
- WHEN the queue is computed
- THEN neither is a waiting item

### Requirement: Approval needed

An open pull request SHALL have the reason "approval needed" when all of this is true: it is not a draft; its author is in `humans`; its branch is not in a fork; its diff touches `riskyPaths`, where a renamed file counts with its old and its new name; the latest review of its head commit by a login in `humans` has the verdict `pass`; it has no valid `approved`. It waits since this review. The reason SHALL carry the number of added and deleted lines in the files on risky paths, and what they are: agent rules and scripts, database migration, or the directory of the file when it is neither. A file in the root of the repository that is neither SHALL be named by its file name.

#### Scenario: Agent rules

- GIVEN the recorded #229, which changes 325 lines of 12 files in `.claude/` and `scripts/afk/`, and 23 lines of documents
- WHEN the queue is computed
- THEN its reason carries 325 lines and only the kind "agent rules and scripts"

#### Scenario: Several kinds

- GIVEN a passed pull request that changes 3 lines in `scripts/afk/`, 5 in `apps/api/src/database/migrations/`, 2 in `.github/workflows/` and 40 outside the risky paths
- WHEN the queue is computed
- THEN its reason carries 10 lines, the kinds "agent rules and scripts" and "database migration", and the directory `.github/workflows`

#### Scenario: Moved out of a risky path

- GIVEN a passed pull request that moves a file from `scripts/afk/` to `docs/`
- WHEN the queue is computed
- THEN it has the reason "approval needed"

#### Scenario: Not for the owner to approve

- GIVEN pull requests that touch a risky path and passed the review, but one is a draft, one is by a login that is not in `humans` and one comes from a fork
- WHEN the queue is computed
- THEN none of them has the reason "approval needed"

#### Scenario: Not reviewed yet

- GIVEN pull requests that touch a risky path, where the head commit of one has no review, the review of one passed only an earlier commit, the latest review of the head commit of one has the verdict `changes`, and the only `pass` of one is by a login that is not in `humans`
- WHEN the queue is computed
- THEN none of them has the reason "approval needed"

#### Scenario: No risky path

- GIVEN a passed pull request that touches no risky path
- WHEN the queue is computed
- THEN it does not wait

#### Scenario: The same files as the gates of afk

- GIVEN a list of changed files and a list of `riskyPaths` with `*`, `**` in the middle and at the end, a dot and a plain file name
- WHEN `listRiskyFileList` of `scripts/afk/gates.mjs` and the rule of Docket get both
- THEN they return the same files

### Requirement: Valid approval

The label `approved` SHALL be valid only when it is on the pull request, its last label event is by a login in `humans`, and that event is newer than the push of the head commit. When the time of the push is unknown, the label SHALL NOT be valid.

#### Scenario: Approved after the push

- GIVEN a pull request that needs approval, whose head was pushed at 12:00 and which the owner labelled `approved` at 12:30
- WHEN the queue is computed
- THEN it does not wait

#### Scenario: Not valid

- GIVEN pull requests that need approval and have the label `approved`, where one was labelled before the push of the head, one at the same second, one last by a login that is not in `humans`, one has no label event and one has a head whose push is not known
- WHEN the queue is computed
- THEN each of them has the reason "approval needed"

### Requirement: Deviation to accept

An open pull request SHALL have the reason "deviation to accept" when the latest review of its head commit by a login in `humans` says `wait=human`. It waits since this review. The reason SHALL carry the ids of the behaviours with the status `deviated` in that review; an acceptance criterion with this status does not wait for the owner. When the data of the review cannot be read, the reason SHALL stay and carry no id.

#### Scenario: A deviated behaviour

- GIVEN an open pull request whose latest review of the head commit has the verdict `changes`, `wait=human`, and the items B2 and A1 `deviated`
- WHEN the queue is computed
- THEN it has the reason "deviation to accept" with only the id B2, since the time of the review

#### Scenario: A newer review

- GIVEN a review of the head commit with `wait=human` and a later one of the same commit without it
- WHEN the queue is computed
- THEN it does not have the reason "deviation to accept"

#### Scenario: Data that cannot be read

- GIVEN a latest review of the head commit with `wait=human` and `afk-data` of the version 2
- WHEN the queue is computed
- THEN the pull request has the reason "deviation to accept" without ids

#### Scenario: Written by the afk scripts

- GIVEN a review whose only open point is a deviated behaviour, written by the scripts in `scripts/afk`
- WHEN Docket reads it
- THEN it knows that the review waits for the owner

### Requirement: Agent stopped

An open issue with the label `needs human`, and an open pull request with it that has neither "approval needed" nor "deviation to accept", SHALL have the reason "agent stopped". It waits since the last time the label was set. The reason SHALL carry:

- the ids of the story items with an open deviation, in the order of the comments and each once. A deviation is a comment of the kind `deviation` on the story, and it is open while no unmarked comment by a login in `humans` follows it on the story or on its pull request;
- the first sentence of the last comment of the kind `report`, without its marker and headings, or nothing when there is none. The note of a claim that was released is not a report.

For a pull request the comments of its open story SHALL count together with its own. Only comments by a login in `humans` SHALL count.

#### Scenario: A stopped story

- GIVEN the recorded #230, with the label `needs human`, a deviation of A2 and a later report
- WHEN the queue is computed
- THEN its reason carries the id A2 and the sentence "This story waits for the owner's decision on `A2`."

#### Scenario: The owner has answered the deviation

- GIVEN an issue with `needs human`, a deviation of A2, then an unmarked comment of the owner, then a deviation of B1
- WHEN the queue is computed
- THEN the reason carries only the id B1

#### Scenario: No deviation and no report

- GIVEN an issue with `needs human` that has only a released claim and a report of a login that is not in `humans`
- WHEN the queue is computed
- THEN it has the reason "agent stopped" without ids and without a sentence

#### Scenario: A stopped pull request

- GIVEN an open pull request with `needs human` that touches no risky path, and whose open story has a deviation of A1 and no label
- WHEN the queue is computed
- THEN the pull request has the reason "agent stopped" with the id A1

#### Scenario: The label on a pull request that needs approval

- GIVEN a pull request with the label `needs human` that needs approval
- WHEN the queue is computed
- THEN its only reason is "approval needed"

#### Scenario: A sentence over two lines

- GIVEN a report that starts with a heading, then a sentence that goes on in the next line, then another one
- WHEN the queue is computed
- THEN the text in the reason is only the first sentence, its lines joined by a space

### Requirement: Question to answer

An open issue or pull request with the label `needs input` SHALL have the reason "question to answer" while it has no unmarked comment by a login in `humans` that is newer than the last time the label was set. It waits since that time.

#### Scenario: No answer yet

- GIVEN an open issue labelled `needs input` at 12:00, with an unmarked comment of the owner at 11:00, a marked one at 12:30 and one of another login at 12:40
- WHEN the queue is computed
- THEN it has the reason "question to answer" since 12:00

#### Scenario: Answered

- GIVEN an open pull request labelled `needs input` at 12:00, with an unmarked comment of the owner at 12:30
- WHEN the queue is computed
- THEN it does not wait

#### Scenario: Asked again

- GIVEN an issue labelled `needs input` at 12:00, answered at 12:30 and labelled again at 13:00
- WHEN the queue is computed
- THEN it has the reason "question to answer" since 13:00

### Requirement: One card for a story and its pull request

An item SHALL have only the first of its reasons in the order: approval needed, deviation to accept, agent stopped, question to answer. When an issue and its pull request both have a reason, only the one with the earlier reason SHALL be in the answer, and the issue when the reasons are the same. The pull request of an issue is the one whose branch is not in a fork and is named `<branch prefix of afk.config.json><number of the issue>/…`.

#### Scenario: The pull request comes first

- GIVEN an issue with `needs human` and its pull request, which needs approval
- WHEN the queue is computed
- THEN only the pull request waits, with "approval needed" and the time of its review

#### Scenario: The issue comes first

- GIVEN an issue with `needs human` and its pull request with `needs input`
- WHEN the queue is computed
- THEN only the issue waits, with "agent stopped"

#### Scenario: The same reason

- GIVEN an issue and its pull request, both with `needs human`
- WHEN the queue is computed
- THEN only the issue waits, with the time of its own label

#### Scenario: Two labels on one issue

- GIVEN an issue with `needs human` and an unanswered `needs input`
- WHEN the queue is computed
- THEN its reason is "agent stopped"

#### Scenario: Another branch

- GIVEN an issue #23 with `needs human`, and a pull request that needs approval from the branch `DOCKET-230/x` of a repository with the prefix `DOCKET-`
- WHEN the queue is computed
- THEN both wait

### Requirement: Names from the config of the repository

The names of the labels and the risky paths SHALL come from `afk.config.json` of the repository that is read. The names of labels and logins SHALL be compared without regard to case. A config without them SHALL count as not valid.

#### Scenario: Renamed labels

- GIVEN a repository whose config calls the labels `ok to merge`, `owner needed` and `question`
- WHEN the queue is computed for items with these labels
- THEN they have the same effect as `approved`, `needs human` and `needs input` with the default names

#### Scenario: No risky paths in the config

- GIVEN a live repository whose config has no `riskyPaths`
- WHEN the queue is requested
- THEN the repository has the failure `CONFIG_NOT_READABLE`

### Requirement: Reading of open items

In live mode the open pull requests and issues SHALL be a part of the same reading as the merged ones, with the same rules for age, ETags, failures and stored data. The comments, files and label events of an open item that did not change since they were read SHALL NOT be asked for again, when they were read at least a minute after its last change.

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

### Requirement: Cards of waiting items

The page `/` SHALL start with the waiting items, above the merged pull requests. The main heading SHALL give their number, and "Merged without you" SHALL be a section heading below them with the days as headings under it. Each item SHALL be one card in the order of the answer, with its number, its reason as the title, its title on GitHub in the detail line, and the time it waits. The title of the card SHALL be a link to GitHub. For "agent stopped" the sentence of the report SHALL follow in quotes. When the answer names two or more repositories, the name of the repository SHALL stand before the number. A card SHALL offer no other action.

#### Scenario: The recorded cards

- GIVEN the recorded files and a browser in English whose clock shows 13:02 UTC on 2026-12-24
- WHEN the user opens `/`
- THEN the main heading is "2 wait for you"
- AND the first card has #229, "Approval needed: 325 lines of agent rules and scripts", linked to its page on GitHub, and "44 min"
- AND the second card has #230, "The agent stopped: A2 differs from the story", the title of the issue, the sentence of the report in quotes, and "20 min"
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

### Requirement: Nothing waits

When no item waits and every repository was read, the page SHALL say "Nothing waits for you", when it was checked and in which repositories. When no item waits and at least one repository was never read or has a failure, the page SHALL NOT say that nothing waits; it SHALL say that this is not known and name the repositories that could not be read.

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
