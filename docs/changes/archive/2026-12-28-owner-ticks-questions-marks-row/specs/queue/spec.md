## MODIFIED Requirements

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
- AND there is no button for several rows at once, no "Issue" and no link to settings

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
