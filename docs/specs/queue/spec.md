# Queue

## Purpose

What is in the attention queue and why: the pull requests that were merged, by day, with the reasons why the owner may want to look at one. Today it is an answer of the API, on recorded data or on repositories read from GitHub, and the page `/` that shows it.

## Requirements

### Requirement: Days with merges

`GET /api/queue` SHALL return the pull requests merged in the last seven calendar days, today included, in the time zone that the request names in `timeZone`. The answer SHALL have one entry for each day with at least one merge, the newest first, with the date, the number of merges, the rows with a reason and the quiet pull requests. Each pull request SHALL have its repository, number, title, address on GitHub and merge time. A request without a time zone or with an unknown one SHALL get 400.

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

A pull request with at least one reason SHALL be one row with all its reasons in this order: question not answered, differs from the story or the review cannot be read, merged past the review, a user can notice it. The rows of a day SHALL be sorted by their first reason in the same order, then by number. A pull request without a reason SHALL be quiet; quiet pull requests are sorted by number.

#### Scenario: Several reasons

- GIVEN a merged pull request with an unticked question, a `deviated` item, the verdict `changes` and a changed spec with code
- WHEN the queue is computed
- THEN it is one row with the reasons "question not answered", "differs from the story", "merged past the review" and "a user can notice it", in this order

#### Scenario: Order of the rows

- GIVEN on one day #5 with "a user can notice it", #6 with "merged past the review", #9 and #7 with "question not answered" and #8 with "differs from the story"
- WHEN the queue is computed
- THEN the rows are #7, #9, #8, #6, #5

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

In live mode the API SHALL ask GitHub about a repository only when the queue is requested and the data of that repository is older than one minute. Requests at the same time SHALL share one reading. An answer SHALL wait for a running reading at most 8 seconds; after that it SHALL be built from the stored data while the reading goes on. The data SHALL survive a restart of the API.

#### Scenario: First request

- GIVEN no stored data and a repository with a pull request that was merged today
- WHEN the queue is requested
- THEN the answer has this pull request, computed by the same rules as the recorded ones
- AND the time of the repository is the beginning of this reading

#### Scenario: Nobody asks

- GIVEN data that is older than one minute
- WHEN no request for the queue comes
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

### Requirement: Only what may have changed

A request to GitHub SHALL repeat the ETag of the last answer to the same request. An answer 304 SHALL keep the stored data and count as fresh. The files and comments of a pull request that did not change since they were read SHALL NOT be asked for again, when they were read at least a minute after its last change. A 304 for a full page SHALL NOT hide a page that was added after it.

#### Scenario: Nothing changed

- GIVEN stored data that is older than one minute, and a GitHub that answers 304 to every known ETag
- WHEN the queue is requested
- THEN every request to GitHub has the ETag of the last answer
- AND the rows are the same, the time of the repository is new and there is no failure
- AND a request within the next minute sends nothing to GitHub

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

When a repository cannot be read, the queue SHALL be built from its last complete data, and the answer SHALL say for this repository what is wrong and since when. The reasons are: GitHub does not answer, the token is refused, the limit of requests is reached, no access to the repository, its `afk.config.json` is missing or not valid, and an answer that cannot be read. With the limit the answer SHALL also say when it ends, and GitHub SHALL NOT be asked about the repository before that. When GitHub names no end, it SHALL be one minute after the failure. "Since" SHALL be the first failure with this reason after the last success. A successful reading SHALL remove the failure. The other repositories SHALL NOT be affected.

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
- THEN the only buttons are the quiet lines
- AND there is no "Seen", no progress like "0 / 10" and no link to settings

### Requirement: Row of a merged pull request

A row SHALL show the number of the pull request, its first reason as the title and a detail line. The title SHALL be a link to the pull request on GitHub. The detail line SHALL start with the first question in quotes when the first reason is "question not answered", and with the title of the pull request otherwise; the other reasons SHALL follow in their order. The whole detail SHALL be readable without an action. When the answer names two or more repositories, the name of the repository SHALL stand before each number, also in a quiet line.

#### Scenario: A row with questions

- GIVEN #190 with 8 questions and then "a user can notice it" with `dashboard`
- WHEN the row is shown in English
- THEN its title is "8 questions to you, not answered" and links to #190 on GitHub
- AND its detail line has the first question in quotes, then "A user can notice it: dashboard"
- AND it does not show the title of the pull request

#### Scenario: A row without questions

- GIVEN #131 with only "merged past the review"
- WHEN the row is shown in English
- THEN its title is "Merged past the review" and its detail line is the title of the pull request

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
- WHEN #12 of `docket` is shown
- THEN its number reads "docket #12"

### Requirement: Quiet line

A day with quiet pull requests SHALL end with one closed line that shows their number. It SHALL open and close with the mouse and with the keyboard. Its content SHALL be a list with the number and the title of each quiet pull request, and the title SHALL be a link to GitHub. A day without quiet pull requests SHALL have no such line. The number SHALL use the plural rules of the language.

#### Scenario: Open with the keyboard

- GIVEN the recorded data with the quiet pull requests #222 and #224 on 2026-12-24
- WHEN the user moves the focus to the quiet line of that day with Tab and presses Enter
- THEN the list with #222 and #224 becomes visible, each title a link to its pull request on GitHub

#### Scenario: Ukrainian plural

- GIVEN days with 1, 2, 5, 21 and 26 quiet merges
- WHEN the quiet lines are shown in Ukrainian
- THEN they say "1 тихий мердж", "2 тихі мерджі", "5 тихих мерджів", "21 тихий мердж" and "26 тихих мерджів"

#### Scenario: No quiet pull request

- GIVEN a day with rows and no quiet pull request
- WHEN the day is shown
- THEN it has no quiet line

### Requirement: Loading, empty and failed queue

Until the first answer the page SHALL show a skeleton that tells assistive technology that the queue is loading. When no day has a merge, the page SHALL say so and name the repositories that were read. A repository that was never read SHALL be named in a line "Not read yet" above the days, and the page SHALL NOT say that nothing was merged when no listed repository was read. When the API does not answer or answers with an error, the page SHALL say so and offer "Try again"; an answer that was loaded before SHALL stay on the screen, together with the time of its data, if any of its repositories has one. A request that has no complete answer after 10 seconds SHALL be given up and count as "does not answer".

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

- GIVEN the API answers with an error
- WHEN the user opens `/`
- THEN the page says that the API does not answer and has the button "Try again"
- AND after the API works again, a click on it shows the queue

#### Scenario: The first request stays open

- GIVEN the API takes the request and never answers
- WHEN the user opens `/` and 10 seconds pass
- THEN the page says that the API does not answer and has the button "Try again"

#### Scenario: A refresh fails

- GIVEN a queue on the screen
- WHEN the next request fails
- THEN the rows stay, and a message above them says that the API does not answer, gives the date and time of the data and offers "Try again"
- AND the message goes away after the next successful answer

#### Scenario: A refresh stays open

- GIVEN a queue on the screen
- WHEN the API takes the next request and never answers, and 10 seconds pass
- THEN the rows stay with the message that the API does not answer and "Try again"
- AND the page asks again with the next refresh

#### Scenario: A refresh fails without any time

- GIVEN an answer on the screen that names only `docket`, without a time
- WHEN the next request fails
- THEN "Not read yet: docket." stays, and the message says that the API does not answer, gives no time and offers "Try again"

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

Titles, questions and names of specs SHALL be shown in their own language, as plain text and marked with `lang="en"`, whatever the language of the screen. Nothing in the page SHALL interpret the HTML or Markdown in them.

#### Scenario: Ukrainian screen

- GIVEN a browser in Ukrainian
- WHEN a row with a question, a row without one and an open quiet line are shown
- THEN the question, the titles of the pull requests and the names of the specs are inside elements with `lang="en"`
- AND the Ukrainian words around them are not

#### Scenario: HTML in a question on the screen

- GIVEN a row whose first question is `<img src=x onerror=alert(1)> **bold**`
- WHEN it is shown
- THEN the detail line contains exactly this text and the page has no such image
