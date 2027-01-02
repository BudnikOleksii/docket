# Queue

## Purpose

What is in the attention queue and why: the open pull requests and issues that wait for the owner, the oldest first, and the pull requests that were merged, by day, with the reasons why the owner may want to look at one. One that the owner has looked at is quiet. Today it is an answer of the API, on recorded data or on repositories read from GitHub, and the page `/` that shows it. The owner can mark a row there as seen; how is in `decisions`. The gates of afk decide what may be merged.

## Requirements

### Requirement: Days with merges

`GET /api/queue` SHALL return the pull requests merged in the last seven calendar days, today included, in the time zone that the request names in `timeZone`. The answer SHALL have one entry for each day with at least one merge, the newest first, with the date, the number of merges, the rows and the quiet pull requests. Each pull request SHALL have its repository, number, title, address on GitHub and merge time. A request without a time zone or with an unknown one SHALL get 400.

#### Scenario: The recorded days

- GIVEN the recorded files, where today is 2026-12-24
- WHEN the queue is requested with the time zone `Europe/Kyiv`
- THEN 2026-12-24 has 4 merges: the rows #226 and #228 with only "a user can notice it", and #222 and #224 quiet
- AND 2026-12-23 has 7 merges: the rows #190 with 8 questions, #195 with 7, #196 with 10, #201 with 3 and #203 with 2, each also with "a user can notice it", then #204 with only "a user can notice it", and #219 quiet
- AND 2026-12-22 has 2 merges: the row #131 with only "merged past the review", and #165 quiet
- AND there is no other day

#### Scenario: Another time zone moves a merge to another day

- GIVEN #190 was merged at 2026-12-23T02:37:45Z
- WHEN the queue is requested with the time zone `America/New_York`
- THEN #190 is in the entry of 2026-12-22

#### Scenario: The edge of the seven days

- GIVEN today is 2026-12-24 in the time zone of the request
- AND one pull request was merged in the first minute of 2026-12-18 and one in the last minute of 2026-12-17, in that time zone
- WHEN the queue is computed
- THEN the first one is in the answer and the second one is not

#### Scenario: Unknown time zone

- GIVEN the API runs
- WHEN the queue is requested with the time zone `Mars/Base`
- THEN the answer is 400

#### Scenario: No time zone

- GIVEN the API runs
- WHEN the queue is requested without a time zone
- THEN the answer is 400

### Requirement: Question not answered

A merged pull request SHALL have the reason "question not answered" when its body has at least one unticked box outside the excluded sections. A section is excluded when its heading, or the heading of a section around it, contains "test plan", "visual qa", "checklist" or "evidence" in any case. The reason SHALL carry the number of these boxes and the text of the first one. Boxes in code blocks and in HTML comments SHALL NOT count.

#### Scenario: Unticked boxes

- GIVEN a merged pull request whose body has two unticked boxes and one ticked box under "What a user sees"
- WHEN the queue is computed
- THEN it has the reason "question not answered" with the number 2 and the text of the first unticked box

#### Scenario: Boxes about tests and evidence

- GIVEN a merged pull request whose unticked boxes are only under "Test plan", under "Release checklist" and under "Screens", a part of the section "EVIDENCE"
- WHEN the queue is computed
- THEN it does not have the reason "question not answered"

#### Scenario: A section after an excluded one

- GIVEN a merged pull request with an unticked box under "Found and left", which follows the section "Evidence" at the same level
- WHEN the queue is computed
- THEN the box counts as a question

#### Scenario: Boxes that GitHub does not show as boxes

- GIVEN a merged pull request whose unticked boxes are only in a code block and in an HTML comment
- WHEN the queue is computed
- THEN it does not have the reason "question not answered"

#### Scenario: A question over two lines

- GIVEN a merged pull request whose first unticked box goes on in the next line
- WHEN the queue is computed
- THEN the text in the reason has both lines, joined by a space

#### Scenario: No body

- GIVEN a merged pull request without a body
- WHEN the queue is computed
- THEN it does not have the reason "question not answered"

### Requirement: A user can notice it

A merged pull request SHALL have the reason "a user can notice it" when it changes a file `docs/specs/<name>/spec.md` that existed before, except the one of `operations`, and at least one file outside `docs/`. The reason SHALL carry the names of these specs in alphabetical order.

#### Scenario: Two specs and code

- GIVEN a merged pull request that modifies the specs `settings` and `categories` and a file in `packages/`
- WHEN the queue is computed
- THEN it has the reason "a user can notice it" with the names `categories` and `settings`

#### Scenario: A new spec

- GIVEN a merged pull request that adds the spec `auth`, modifies no other spec and changes code
- WHEN the queue is computed
- THEN it does not have the reason "a user can notice it"

#### Scenario: Only documents

- GIVEN a merged pull request that modifies a spec and only files in `docs/`
- WHEN the queue is computed
- THEN it does not have the reason "a user can notice it"

#### Scenario: Operations

- GIVEN a merged pull request that modifies only the spec `operations` and code
- WHEN the queue is computed
- THEN it does not have the reason "a user can notice it"

### Requirement: Differs from the story

A merged pull request SHALL have the reason "differs from the story" when the latest review of the merged commit has at least one item with the status `deviated`. The reason SHALL carry the ids of these items. The merged commit is the last commit of the branch of the pull request.

#### Scenario: A deviated item

- GIVEN a merged pull request whose review of the merged commit has the items B1 `done` and A2 `deviated`
- WHEN the queue is computed
- THEN it has the reason "differs from the story" with the id A2

#### Scenario: A newer review without the deviation

- GIVEN two reviews of the merged commit, the older with a `deviated` item and the newer without one
- WHEN the queue is computed
- THEN it does not have the reason "differs from the story"

### Requirement: Merged past the review

A merged pull request SHALL have the reason "merged past the review" when there is no review of the merged commit, or when the verdict of the latest one is `changes`.

#### Scenario: Only an older commit was reviewed

- GIVEN a merged pull request whose only review passed an earlier commit
- WHEN the queue is computed
- THEN it has the reason "merged past the review"

#### Scenario: Merged with requested changes

- GIVEN a merged pull request whose latest review of the merged commit has the verdict `changes`
- WHEN the queue is computed
- THEN it has the reason "merged past the review"

#### Scenario: The merged commit passed

- GIVEN a merged pull request whose latest review of the merged commit has the verdict `pass`
- WHEN the queue is computed
- THEN it does not have the reason "merged past the review"

### Requirement: The review cannot be read

A merged pull request SHALL have the reason "the review cannot be read" when the latest review of the merged commit has a verdict that is not known, or `afk-data` that has an unknown version, cannot be read or is missing although the review names a story. A review that names no story needs no `afk-data`.

#### Scenario: Unknown version

- GIVEN a merged pull request without any other reason, whose review of the merged commit has `afk-data` with the version 2
- WHEN the queue is computed
- THEN it is a row with the reason "the review cannot be read" and is not quiet

#### Scenario: Broken data

- GIVEN a merged pull request whose review of the merged commit has `afk-data` that is cut in the middle
- WHEN the queue is computed
- THEN it is a row with the reason "the review cannot be read"

#### Scenario: A story review without its data

- GIVEN a merged pull request whose review of the merged commit names a story and has no `afk-data`
- WHEN the queue is computed
- THEN it is a row with the reason "the review cannot be read"

#### Scenario: Unknown verdict

- GIVEN a merged pull request whose review of the merged commit has the verdict `maybe`
- WHEN the queue is computed
- THEN it is a row with the reason "the review cannot be read"

#### Scenario: A review outside a story

- GIVEN a merged pull request whose review of the merged commit passed, names no story and has no `afk-data`
- WHEN the queue is computed
- THEN it does not have the reason "the review cannot be read"

#### Scenario: A review written by the afk scripts

- GIVEN a review marker and a story review with a deviated item, formatted by the scripts in `scripts/afk`
- WHEN Docket reads them
- THEN it gets the commit, the verdict and the status of each item
- AND it knows every key of the data

### Requirement: Whose reviews count

A review SHALL count only when its author is in `humans` of the `afk.config.json` of the repository. A comment of anyone else that looks like a review SHALL be ignored.

#### Scenario: A foreign review

- GIVEN a merged pull request whose only review of the merged commit, with the verdict `pass`, was written by a login that is not in `humans`
- WHEN the queue is computed
- THEN it has the reason "merged past the review"

#### Scenario: A foreign review after a real one

- GIVEN a review of the merged commit with the verdict `pass` by a login in `humans`, and a later one with the verdict `changes` by another login
- WHEN the queue is computed
- THEN the pull request does not have the reason "merged past the review"

### Requirement: Rows and their order

A pull request with at least one reason that is not seen SHALL be one row with all its reasons in this order: question not answered, differs from the story or the review cannot be read, merged past the review, a user can notice it. The rows of a day SHALL be sorted by their first reason in the same order, then by number. A pull request without a reason and a seen one SHALL be quiet; quiet pull requests are sorted by number.

#### Scenario: Several reasons

- GIVEN a merged pull request with an unticked question, a `deviated` item, the verdict `changes` and a changed spec with code
- WHEN the queue is computed
- THEN it is one row with the reasons "question not answered", "differs from the story", "merged past the review" and "a user can notice it", in this order

#### Scenario: Order of the rows

- GIVEN on one day #5 with "a user can notice it", #6 with "merged past the review", #9 and #7 with "question not answered" and #8 with "differs from the story"
- WHEN the queue is computed
- THEN the rows are #7, #9, #8, #6, #5

### Requirement: Seen rows

A merged pull request with a reason SHALL count as seen when each of its questions is ticked or, when it has no question, when it is marked as a whole. It SHALL then stand among the quiet pull requests of its day and SHALL say there that it is seen; every other quiet one SHALL say that it is not. The number of merges of the day SHALL stay. How a mark is made is in `decisions`.

A tick SHALL belong to the text of its question. When the body of the pull request changes, the ticks of the unchanged questions SHALL stay. A question without a tick SHALL bring the row back, also one that was marked as a whole.

#### Scenario: The recorded questions

- GIVEN the recorded files
- WHEN the 10 questions of #196 are ticked and the queue is requested with the time zone `Europe/Kyiv`
- THEN 2026-12-23 still has 7 merges, and #196 is not among its rows
- AND its quiet pull requests are #196, which is seen, and #219, which is not

#### Scenario: All but one

- GIVEN the recorded files
- WHEN 9 of the 10 questions of #196 are ticked
- THEN #196 is a row

#### Scenario: Marked as a whole

- GIVEN the recorded #131, which has no question
- WHEN it is marked as a whole and the queue is requested
- THEN 2026-12-22 has no row, and its quiet pull requests are #131, which is seen, and #165, which is not

#### Scenario: A changed body

- GIVEN a merged pull request with the questions `Q1` and `Q2`, both ticked
- WHEN its body gets another order, `Q1` under another heading and the new question `Q3`
- THEN it is a row with 3 questions, of which 2 are ticked
- AND after `Q3` is ticked it is seen

#### Scenario: A changed question

- GIVEN a merged pull request with one question, which is ticked
- WHEN the text of the question changes
- THEN it is a row with 1 question, of which none is ticked

#### Scenario: A new question after the mark of the whole row

- GIVEN a merged pull request without a question that was marked as a whole
- WHEN its body gets a question
- THEN it is a row with 1 question, of which none is ticked

#### Scenario: The last open question is deleted

- GIVEN a merged pull request with the ticked question `Q1` and the question `Q2` without a tick
- WHEN `Q2` is deleted from its body
- THEN it is seen

### Requirement: Row with an issue

A question from which Docket created an issue SHALL count as ticked, and a row without questions from which it created one as marked as a whole, by the rules of "Seen rows". The owner SHALL be able to take this back like every other mark, and then the pull request is a row again, although the issue exists. How an issue is created is in `decisions`.

#### Scenario: The last question becomes an issue

- GIVEN the recorded #196 with 9 of its 10 questions ticked
- WHEN an issue is created from the last one and the queue is requested
- THEN #196 is not among the rows of 2026-12-23, and it is in the quiet list as seen

#### Scenario: One of several questions

- GIVEN the recorded #196 without a tick
- WHEN an issue is created from its first question
- THEN its row has 10 questions, of which 1 is ticked

#### Scenario: A row without questions

- GIVEN the recorded #131
- WHEN an issue is created from the row
- THEN 2026-12-22 has no row, and #131 is in its quiet list as seen

#### Scenario: Brought back

- GIVEN the recorded #131, from which an issue was created
- WHEN the row is brought back
- THEN #131 is a row of 2026-12-22 again

### Requirement: Progress of a row

The reason "question not answered" SHALL carry, next to the number of the questions, how many of them are ticked in Docket.

#### Scenario: No tick

- GIVEN the recorded files and no mark
- WHEN the queue is requested
- THEN #196 has 10 questions, of which none is ticked

#### Scenario: Some ticks

- GIVEN the recorded files
- WHEN two questions of #196 are ticked
- THEN its row has 10 questions, of which 2 are ticked, and its first question is the same as before

### Requirement: Dependency bots are quiet

A pull request opened by a dependency bot (`dependabot[bot]` or `renovate[bot]`) SHALL always be quiet.

#### Scenario: A bot with an unticked box and no review

- GIVEN a merged pull request of `dependabot[bot]` with an unticked box in its body and no review
- WHEN the queue is computed
- THEN it is quiet

### Requirement: Texts are returned as they are

A text of a pull request SHALL be returned as plain text in JSON, unchanged. Nothing in the API SHALL interpret the HTML or Markdown in it.

#### Scenario: HTML in a question

- GIVEN a merged pull request whose first question is `<img src=x onerror=alert(1)> **bold** &amp;`
- WHEN the queue is computed
- THEN the text in the reason is exactly `<img src=x onerror=alert(1)> **bold** &amp;`

### Requirement: Checked repositories

The answer of `GET /api/queue` SHALL name every repository that Docket reads, with its owner, its name, the time when its data was read and what is wrong with it, if anything is. The time is the beginning of the last successful reading; a repository that was never read completely SHALL have none. A repository without a merge in the seven days SHALL be in the list too. For the recorded data the time SHALL be the time of the recording, and nothing is wrong.

#### Scenario: The recorded repository

- GIVEN the recorded files
- WHEN the queue is requested
- THEN the list of repositories has only `supertool` of `owner`, read at 2026-12-24T13:00:00Z, without a failure

#### Scenario: A repository without merges

- GIVEN two repositories, read at different times, and only the first has a merge in the last seven days
- WHEN the queue is computed
- THEN both are in the list, each with its own time
- AND the days have only the merge of the first one

### Requirement: Reading GitHub on demand

In live mode the API SHALL ask GitHub about a repository only when the queue or an item of that repository is requested and the data of that repository is older than one minute. A request for an item SHALL read and wait for the repository of that item only, and it SHALL be the same reading as the one for the queue. Requests at the same time SHALL share one reading. An answer SHALL wait for a running reading at most 8 seconds; after that it SHALL be built from the stored data while the reading goes on. The data SHALL survive a restart of the API. Two other kinds of requests ask GitHub, whatever the age of the data: a decision, about its one item (`decisions`), and the adding of a repository (`repositories`). The first reading of a repository whose identity on GitHub is not known yet SHALL also ask for that.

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

A request to GitHub SHALL repeat the ETag of the stored answer to the same request, with three exceptions: the check of the head of an open pull request after its files were read, whose answer is not stored, the reads of the pull request itself during an approval, and the files that were stored before Docket kept diffs, until they are stored with them. An answer 304 SHALL keep the stored data and count as fresh. The files and comments of a pull request that did not change since they were read SHALL NOT be asked for again, when they were read at least a minute after its last change. Files of an open pull request that were stored without diffs are asked for all the same, and an approval asks for every part of its pull request. A 304 for a full page SHALL NOT hide a page that was added after it.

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

### Requirement: Repository that cannot be read

When a repository cannot be read, the queue SHALL be built from its last complete data, and the answer SHALL say for this repository what is wrong and since when. The reasons are: GitHub does not answer, the token is refused, the limit of requests is reached, no access to the repository, its `afk.config.json` is missing or not valid, and an answer that cannot be read. With the limit the answer SHALL also say when it ends, and GitHub SHALL NOT be asked about the repository before that. The one exception is the removal of a label that an approval has just added (`decisions`). When GitHub names no end, it SHALL be one minute after the failure. "Since" SHALL be the first failure with this reason after the last success. A successful reading SHALL remove the failure. The other repositories SHALL NOT be affected.

#### Scenario: GitHub does not answer

- GIVEN stored data with one merged pull request, and a GitHub that does not answer, or answers with 502
- WHEN the queue is requested
- THEN the answer has the stored pull request and the old time of the repository
- AND the failure is `GITHUB_NOT_ANSWERING` with the time of this attempt

#### Scenario: Still failing

- GIVEN a repository that fails with `GITHUB_NOT_ANSWERING` since 13:00
- WHEN the queue is requested at 13:05 and GitHub still does not answer
- THEN GitHub was asked again
- AND the failure still says 13:00

#### Scenario: Another reason

- GIVEN a repository that fails with `GITHUB_NOT_ANSWERING` since 13:00
- WHEN the queue is requested at 13:05 and GitHub refuses the token
- THEN the failure is `TOKEN_REFUSED` since 13:05

#### Scenario: GitHub works again

- GIVEN a repository with a failure
- WHEN the queue is requested and GitHub answers
- THEN the repository has a new time and no failure

#### Scenario: Token refused

- GIVEN stored data and a GitHub that answers 401
- WHEN the queue is requested
- THEN the answer has the stored rows and the failure `TOKEN_REFUSED`

#### Scenario: No requests left

- GIVEN stored data and a GitHub that answers 403 with no requests left and a limit that ends at 13:40
- WHEN the queue is requested at 13:10
- THEN the answer has the stored rows and the failure `LIMIT_REACHED` with the end 13:40
- AND a request at 13:39 sends nothing to GitHub, and one at 13:41 does

#### Scenario: A limit without an end

- GIVEN stored data and a GitHub that answers 403 with a message about a rate limit, without `retry-after`, with requests remaining and an hourly window that ends at 13:50
- WHEN the queue is requested at 13:10
- THEN the failure is `LIMIT_REACHED` with the end 13:11
- AND a request at 13:12 asks GitHub again

#### Scenario: One of two repositories fails

- GIVEN two repositories without stored data, where the `afk.config.json` of the second one is not valid
- WHEN the queue is requested
- THEN the answer has the merges of the first one, with its time and no failure
- AND the second one has no time and the failure `CONFIG_NOT_READABLE`

#### Scenario: A repository that does not exist

- GIVEN a repository for which GitHub answers 404
- WHEN the queue is requested
- THEN it has the failure `ACCESS_DENIED`

#### Scenario: A reading that stops in the middle

- GIVEN stored data, and a GitHub that gives a new list of pull requests and then fails for the files of one
- WHEN the queue is requested
- THEN the rows and the time are the ones of the stored data, with the failure `GITHUB_NOT_ANSWERING`
- AND the next successful reading has the new pull requests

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

An open issue with the label `needs human`, and an open pull request with it that has neither "approval needed" nor "deviation to accept", SHALL have the reason "agent stopped". A pull request with a valid `approved` that is newer than the last time `needs human` was set SHALL NOT have it, because afk then removes the label itself. It waits since the last time the label was set. The reason SHALL carry:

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

#### Scenario: Approved after the agent stopped

- GIVEN two pull requests that touch a risky path and passed the review, each with `needs human` set at 12:10 and a valid `approved`, one set at 12:30 and one at 12:05
- WHEN the queue is computed
- THEN the first does not wait, and the second has the reason "agent stopped"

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

The page `/` SHALL start with the waiting items, above the merged pull requests. The main heading SHALL give their number, and "Merged without you" SHALL be a section heading below them with the days as headings under it. Each item SHALL be one card in the order of the answer, with its number, its reason as the title, its title on GitHub in the detail line, and the time it waits. The title of the card SHALL be a link to the page of the pull request or the issue in Docket, whatever the reason is. For "agent stopped" the sentence of the report SHALL follow in quotes, as a line of Markdown without links, because the whole card is a link. When the answer names two or more repositories, the name of the repository SHALL stand before the number. A card SHALL offer no other action.

#### Scenario: The recorded cards

- GIVEN the recorded files and a browser in English whose clock shows 13:02 UTC on 2026-12-24
- WHEN the user opens `/`
- THEN the main heading is "2 wait for you"
- AND the first card has #229, "Approval needed: 325 lines of agent rules and scripts", linked to `/owner/supertool/229`, and "44 min"
- AND the second card has #230, "The agent stopped: A2 differs from the story", linked to `/owner/supertool/230`, the title of the issue, the sentence of the report in quotes with `A2` as code and without a backtick, and "20 min"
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

- GIVEN a pull request with each of the four reasons, and an issue with "agent stopped" and one with "question to answer"
- WHEN their cards are shown
- THEN each links to `/<owner>/<repository>/<number>` in Docket

#### Scenario: Markdown in the sentence of a report

- GIVEN a stopped item with the report sentence ``**Stop:** *read* [the plan](https://a.example/x) for `A2`.``
- WHEN its card is shown
- THEN the sentence reads "Stop: read the plan for A2.", with "Stop:" bold, "read" italic and "A2" as code
- AND the only link of the card is its title

### Requirement: Nothing waits

When no item waits, at least one repository is in the list and every one was read, the page SHALL say "Nothing waits for you", when it was checked and in which repositories. When no item waits and at least one repository was never read or has a failure, the page SHALL NOT say that nothing waits; it SHALL say that this is not known and name the repositories that could not be read.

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

### Requirement: Queue without a repository

When the answer names no repository, the page `/` SHALL have the main heading "No repository yet" ("Ще немає репозиторію"), below it the sentence "Docket reads repositories that have an afk.config.json." ("Docket читає репозиторії, у яких є afk.config.json.") and the link "Add a repository" ("Додати репозиторій") to `/settings`, with the look of the main button. It SHALL NOT say that nothing waits or that nothing was merged, and the top bar SHALL have no age. When the next request fails, all this SHALL stay below the message about the API.

#### Scenario: No repository

- GIVEN an answer without repositories, items and days
- WHEN the user opens `/` in English, and in Ukrainian
- THEN the page has this heading, this sentence and this link, and no other heading
- AND it does not say that nothing waits or that nothing was merged, and has no age

#### Scenario: To the settings

- GIVEN the queue without a repository
- WHEN the user clicks "Add a repository"
- THEN `/settings` is open, without a new load of the app

#### Scenario: A refresh fails without a repository

- GIVEN the queue without a repository on the screen
- WHEN the next request gets no answer, and in another case the status 500
- THEN the page says "The API does not answer.", and "The API answered with the error 500.", and offers "Try again", and the sentence and the link stay

#### Scenario: A repository was added

- GIVEN the queue without a repository on the screen
- WHEN the next answer names `owner/demo`, read a moment ago, without items
- THEN the main heading is "Nothing waits for you", and the link "Add a repository" is gone

### Requirement: List of merged pull requests

The page `/` SHALL show the days of `GET /api/queue`, requested with the time zone of the browser, in the order of the answer. Each day SHALL be a heading with the date in the language of the screen and the number of merges next to it. The heading of the current day SHALL start with "Today" and the one of the day before with "Yesterday"; both are judged by the clock and the time zone of the browser. The page SHALL offer no control for something that is not built.

#### Scenario: Names of the days

- GIVEN a browser in English whose clock shows 2026-12-24 in its time zone
- AND an answer with the days 2026-12-24, 2026-12-23 and 2026-12-22
- WHEN the user opens `/`
- THEN the headings are "Today, December 24", "Yesterday, December 23" and "December 22", in this order

#### Scenario: Names of the days in Ukrainian

- GIVEN the same clock and answer, and a browser in Ukrainian
- WHEN the user opens `/`
- THEN the headings are "Сьогодні, 24 грудня", "Учора, 23 грудня" and "22 грудня"

#### Scenario: Old data

- GIVEN a browser whose clock shows 2026-12-30
- AND an answer whose newest day is 2026-12-24
- WHEN the user opens `/`
- THEN no heading contains "Today" or "Yesterday"

#### Scenario: Number of merges

- GIVEN a day with 2 rows and 2 quiet pull requests
- WHEN the day is shown
- THEN it says "4 merged"

#### Scenario: Only what is built

- GIVEN the recorded data
- WHEN the user opens `/`
- THEN the only buttons are the quiet lines and one "Seen" for each row without questions
- AND there is no button for several rows at once and no "Issue"

### Requirement: Row of a merged pull request

A row SHALL show the number of the pull request, its first reason as the title and a detail line. The title SHALL be a link to the page of the pull request in Docket. The detail line SHALL start with the first question in quotes when the first reason is "question not answered", and with the title of the pull request otherwise; the other reasons SHALL follow in their order. The whole detail SHALL be readable without an action. A row with "question not answered" SHALL show how many of its questions are ticked, as "2 / 10", and SHALL have no button. Any other row SHALL have the button "Seen", whose name for assistive technology also has the number of the pull request, and the repository when it stands before the number. What the button does is in `decisions`. When the answer names two or more repositories, the name of the repository SHALL stand before each number, also in a quiet line.

#### Scenario: A row with questions

- GIVEN #190 with 8 questions and then "a user can notice it" with `dashboard`
- WHEN the row is shown in English
- THEN its title is "8 questions to you, not answered" and links to `/owner/supertool/190`
- AND its detail line has the first question in quotes, then "A user can notice it: dashboard"
- AND it shows "0 / 8", has no button and does not show the title of the pull request

#### Scenario: A row without questions

- GIVEN #131 with only "merged past the review"
- WHEN the row is shown in English, and in Ukrainian
- THEN its title is "Merged past the review", and "Змерджено в обхід рев’ю", and its detail line is the title of the pull request
- AND it has the button "Seen", and "Бачив", with the name "Seen: #131", and "Бачив: #131", and no progress

#### Scenario: Some questions are ticked

- GIVEN #196 with 10 questions, of which 2 are ticked
- WHEN the row is shown
- THEN it shows "2 / 10", and its title and its first question are the same as without a tick

#### Scenario: The title of each reason

- GIVEN one row for each reason: 1 question, a difference in A2 and B3, a review that cannot be read, a merge past the review, and a change that a user can notice in `categories` and `settings`
- WHEN the rows are shown in English and in Ukrainian
- THEN the English titles are "1 question to you, not answered", "Differs from the story: A2, B3", "The review cannot be read", "Merged past the review" and "A user can notice it: categories, settings"
- AND the Ukrainian ones are "1 питання до тебе без відповіді", "Відрізняється від story: A2, B3", "Рев’ю не вдалося прочитати", "Змерджено в обхід рев’ю" and "Користувач це помітить: categories, settings"

#### Scenario: Number of questions in Ukrainian

- GIVEN rows with 1, 3, 10 and 21 questions
- WHEN they are shown in Ukrainian
- THEN the titles start with "1 питання", "3 питання", "10 питань" and "21 питання"

#### Scenario: Two repositories

- GIVEN an answer that names the repositories `supertool` and `docket`
- WHEN #12 of `docket`, a row without questions, is shown in English
- THEN its number reads "docket #12", and its button has the name "Seen: docket #12"

### Requirement: Quiet line

A day with quiet pull requests SHALL end with one line that shows their number and is closed at first. It SHALL open and close with the mouse and with the keyboard. Its content SHALL be a list with the number and the title of each quiet pull request, and the title SHALL be a link to its page in Docket. One that is seen SHALL say so and have the button "Bring back", whose name for assistive technology names the pull request as the one of "Seen" does; one that never was a row SHALL have neither. A day without quiet pull requests SHALL have no such line. The number SHALL use the plural rules of the language.

#### Scenario: Open with the keyboard

- GIVEN the recorded data with the quiet pull requests #222 and #224 on 2026-12-24
- WHEN the user moves the focus to the quiet line of that day with Tab and presses Enter
- THEN the list with #222 and #224 becomes visible, and the titles are links to `/owner/supertool/222` and `/owner/supertool/224`

#### Scenario: Ukrainian plural

- GIVEN days with 1, 2, 5, 21 and 26 quiet merges
- WHEN the quiet lines are shown in Ukrainian
- THEN they say "1 тихий мердж", "2 тихі мерджі", "5 тихих мерджів", "21 тихий мердж" and "26 тихих мерджів"

#### Scenario: No quiet pull request

- GIVEN a day with rows and no quiet pull request
- WHEN the day is shown
- THEN it has no quiet line

#### Scenario: A seen one and one that never was a row

- GIVEN the recorded data, in which #131 was marked as a whole
- WHEN the quiet line of 2026-12-22 is opened in English, and in Ukrainian
- THEN it says "2 quiet merges", and "2 тихі мерджі", and has #131 and #165
- AND #131 has the word "Seen" and the button "Bring back", and "Бачив" and "Повернути", with the name "Bring back: #131", and "Повернути: #131"
- AND #165 has no such word and no button

### Requirement: Loading, empty and failed queue

Until the first answer the page SHALL show a skeleton that tells assistive technology that the queue is loading. When no day has a merge and the answer names a repository, the page SHALL say so and name the repositories that were read. A repository that was never read SHALL be named in a line "Not read yet" above the days, and the page SHALL NOT say that nothing was merged when no listed repository was read. When a request fails, the page SHALL say why, as "Failure of the API" of the design system says, and offer "Try again"; an answer that was loaded before SHALL stay on the screen, together with the time of its data, if any of its repositories has one. A request that has no complete answer after 10 seconds SHALL be given up and count as "does not answer".

#### Scenario: First load

- GIVEN the API has not answered yet
- WHEN the user opens `/`
- THEN the page shows a skeleton with the status "Loading the queue" and no age of the data

#### Scenario: Nothing merged

- GIVEN an answer without days that names `supertool` and `docket`, both read 2 minutes ago
- WHEN the user opens `/` in English
- THEN the page says "Nothing was merged in the last seven days" and "Checked 2 minutes ago in supertool and docket."

#### Scenario: One repository was never read

- GIVEN an answer without days that names `supertool`, read 2 minutes ago, and `docket` without a time
- WHEN the user opens `/` in English, and in Ukrainian
- THEN the page says "Not read yet: docket.", and "Ще не прочитано: docket."
- AND it says that nothing was merged, checked 2 minutes ago in `supertool` only

#### Scenario: No repository was read

- GIVEN an answer without days that names only `docket`, without a time
- WHEN the user opens `/` in English
- THEN the page says "Not read yet: docket."
- AND it does not say that nothing was merged

#### Scenario: Never read next to rows

- GIVEN an answer with a day of `supertool` that also names `docket` without a time
- WHEN the user opens `/` in English
- THEN "Not read yet: docket." stands above the rows of the day

#### Scenario: The first answer fails

- GIVEN the API answers with the status 500
- WHEN the user opens `/` in English, and in Ukrainian
- THEN the page says "The API answered with the error 500.", and "API відповів помилкою 500.", and has the button "Try again"
- AND after the API works again, a click on it shows the queue

#### Scenario: The first request stays open

- GIVEN the API takes the request and never answers
- WHEN the user opens `/` and 10 seconds pass
- THEN the page says that the API does not answer and has the button "Try again"

#### Scenario: A refresh fails

- GIVEN a queue on the screen
- WHEN the next request gets no answer, and in other cases the status 500 and an answer that cannot be read
- THEN the rows stay, and a message above them says which of the three it is, gives the date and time of the data and offers "Try again"
- AND the message goes away after the next successful answer

#### Scenario: A refresh stays open

- GIVEN a queue on the screen
- WHEN the API takes the next request and never answers, and 10 seconds pass
- THEN the rows stay with the message that the API does not answer and "Try again"
- AND the page asks again with the next refresh

#### Scenario: A refresh fails without any time

- GIVEN an answer on the screen that names only `docket`, without a time
- WHEN the next request gets the status 500
- THEN "Not read yet: docket." stays, and the message says "The API answered with the error 500.", gives no time and offers "Try again"

### Requirement: Age and refresh of the data

The top bar SHALL show how old the data is, counted from the time when it was read; with several repositories the oldest time counts. A repository without a time SHALL NOT count, and without any time there SHALL be no age. The age SHALL grow while the page is open, also when requests fail. The page SHALL ask the API again once a minute while the tab is visible and never while it is hidden. When a tab becomes visible with an answer older than a minute, it SHALL ask at once.

#### Scenario: Age

- GIVEN two repositories, read 2 and 5 minutes ago
- WHEN the queue is shown in English, and in Ukrainian
- THEN the top bar says "Updated 5 minutes ago", and "Оновлено 5 хвилин тому"

#### Scenario: Age with a repository that was never read

- GIVEN `supertool`, read 5 minutes ago, and `docket` without a time
- WHEN the queue is shown in English
- THEN the top bar says "Updated 5 minutes ago"

#### Scenario: Fresh data

- GIVEN data that was read less than a minute ago
- WHEN the queue is shown
- THEN the top bar says "Updated just now"

#### Scenario: The age grows

- GIVEN a queue whose top bar says "Updated 2 minutes ago", and an API that has stopped answering
- WHEN three minutes pass
- THEN the top bar says "Updated 5 minutes ago"

#### Scenario: Visible tab

- GIVEN a visible tab with a loaded queue
- WHEN one minute passes
- THEN the page has asked the API one more time and shows the new answer

#### Scenario: Hidden tab

- GIVEN a tab with a loaded queue that becomes hidden
- WHEN ten minutes pass
- THEN the page has not asked the API again
- AND when the tab becomes visible, it asks at once

### Requirement: Texts from GitHub on the screen

Titles, questions, sentences of reports and names of specs SHALL be shown in their own language and marked with `lang="en"`, whatever the language of the screen. A question and the sentence of a report SHALL be a line of Markdown, as the design system describes it. Everything else SHALL be plain text, in which nothing interprets HTML or Markdown. In all of them, and in the ids and paths of a reason, each hidden character SHALL be a mark with its code, as "Hidden characters in a text" and "Hidden characters in Markdown" of the design system say.

#### Scenario: Ukrainian screen

- GIVEN a browser in Ukrainian
- WHEN a row with a question, a row without one and an open quiet line are shown
- THEN the question, the titles of the pull requests and the names of the specs are inside elements with `lang="en"`
- AND the Ukrainian words around them are not

#### Scenario: Markdown in a question on the screen

- GIVEN the recorded #195, whose first question starts with `**View by category:**`
- WHEN its row is shown
- THEN "View by category:" is bold and the detail line has no asterisk

#### Scenario: HTML in a question on the screen

- GIVEN a row whose first question is `<img src=x onerror=alert(1)> **bold**`
- WHEN it is shown
- THEN the detail line contains `<img src=x onerror=alert(1)>` as text and "bold" in bold, and the page has no such image

#### Scenario: Markdown in a title

- GIVEN a row without a question whose pull request has the title `fix: **bold** <b>x</b>`
- WHEN it is shown
- THEN the detail line contains exactly this text

#### Scenario: Hidden character in a title

- GIVEN a waiting card, a row of a merged pull request without a question and a quiet pull request, each with U+202E in its title
- WHEN the queue is shown and the quiet line is open
- THEN each title has the mark "U+202E" inside an element with `lang="en"`, and the character is nowhere in the page
- AND the name of the link of the quiet pull request has the code in the place of the character

#### Scenario: Hidden character in a reason

- GIVEN cards with "approval needed" for the directory `a`, U+200B, `b`, with "deviation to accept" and with "agent stopped" for the id `A`, U+200B, `2`, and rows with "differs from the story" for the same id and with "a user can notice it" for the spec `c`, U+200B, `d`
- WHEN they are shown in English, and in Ukrainian
- THEN each of these ids, paths and names has the mark "U+200B"
- AND the words around them are those of a reason without a hidden character

#### Scenario: Hidden character in a question and in a sentence

- GIVEN a row whose first question is `**a`, U+200B, `b** c`, and a card whose report sentence is `See [x`, U+200B, `y](https://a.example/x)`
- WHEN they are shown
- THEN the question reads "**aU+200Bb** c" and the sentence "See [xU+200By](https://a.example/x)", each with the code in a mark
- AND nothing in them is bold, and the sentence has no link of its own

#### Scenario: Emoji in a title

- GIVEN a card with the title "⚠️ 👩‍💻"
- WHEN it is shown
- THEN the title is unchanged and has no mark

### Requirement: Answered pull request

An open pull request with a reason SHALL NOT wait in the queue while the last comment on it by a login in `humans` is unmarked and newer than the time since when it waits: the owner has spoken, and the agent has the next turn. It SHALL wait again as soon as a marked comment by a login in `humans`, for example a new review, follows, or the reason has a newer time. While it is answered it SHALL count as a pull request without a reason for the card of its story. The answer for its page and the rule of what may be approved SHALL stay as they are, so the owner can still approve it there. An issue with `needs human` SHALL wait until the label is removed, whatever the comments on it are.

#### Scenario: Comment on a pull request that needs approval

- GIVEN a pull request with "approval needed" since 12:17 and an unmarked comment of the owner on it at 12:30
- WHEN the queue is computed
- THEN it does not wait
- AND the answer for its page still has the reason "approval needed", and an approval of its head is a success

#### Scenario: The reviewer has answered

- GIVEN the same pull request with a review of the same commit with the verdict `pass` at 12:50
- WHEN the queue is computed
- THEN it waits with "approval needed" since 12:50

#### Scenario: Other reasons

- GIVEN a pull request with "deviation to accept" and one with "agent stopped", each with an unmarked comment of the owner as its last one, newer than the reason
- WHEN the queue is computed, and again after a marked comment of an agent on each
- THEN neither waits the first time, and both wait the second time

#### Scenario: Comments that do not count

- GIVEN pull requests that need approval since 12:17, one with an unmarked comment of the owner at 12:10, one with an unmarked comment of a login that is not in `humans` at 12:30, and one with a comment of the owner at 12:30 on its story only
- WHEN the queue is computed
- THEN all three wait

#### Scenario: Its story is stopped

- GIVEN an issue with `needs human`, and its pull request, which needs approval and is answered
- WHEN the queue is computed
- THEN the issue waits with "agent stopped"

#### Scenario: A comment on a stopped issue

- GIVEN an issue with `needs human` and a later unmarked comment of the owner
- WHEN the queue is computed
- THEN it waits with "agent stopped"
