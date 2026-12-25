## ADDED Requirements

### Requirement: Checked repositories

The answer of `GET /api/queue` SHALL name every repository that was checked, with its owner, its name and the time when its data was read. A repository without a merge in the seven days SHALL be in the list too. For the recorded data the time SHALL be the time of the recording.

#### Scenario: The recorded repository

- GIVEN the recorded files
- WHEN the queue is requested
- THEN the list of repositories has only `supertool` of `owner`, read at 2026-12-24T13:00:00Z

#### Scenario: A repository without merges

- GIVEN two repositories, read at different times, and only the first has a merge in the last seven days
- WHEN the queue is computed
- THEN both are in the list, each with its own time
- AND the days have only the merge of the first one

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

Until the first answer the page SHALL show a skeleton that tells assistive technology that the queue is loading. When no day has a merge, the page SHALL say so and name the repositories that were checked. When the API does not answer or answers with an error, the page SHALL say so and offer "Try again"; an answer that was loaded before SHALL stay on the screen, together with the time of its data. A request that has no complete answer after 10 seconds SHALL be given up and count as "does not answer".

#### Scenario: First load

- GIVEN the API has not answered yet
- WHEN the user opens `/`
- THEN the page shows a skeleton with the status "Loading the queue" and no age of the data

#### Scenario: Nothing merged

- GIVEN an answer without days that names `supertool` and `docket`, both read 2 minutes ago
- WHEN the user opens `/` in English
- THEN the page says "Nothing was merged in the last seven days" and "Checked 2 minutes ago in supertool and docket."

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

### Requirement: Age and refresh of the data

The top bar SHALL show how old the data is, counted from the time when it was read; with several repositories the oldest time counts. The age SHALL grow while the page is open, also when requests fail. The page SHALL ask the API again once a minute while the tab is visible and never while it is hidden. When a tab becomes visible with an answer older than a minute, it SHALL ask at once.

#### Scenario: Age

- GIVEN two repositories, read 2 and 5 minutes ago
- WHEN the queue is shown in English, and in Ukrainian
- THEN the top bar says "Updated 5 minutes ago", and "Оновлено 5 хвилин тому"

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
