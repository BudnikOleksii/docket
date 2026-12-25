# Queue

## MODIFIED Requirements

### Requirement: Row of a merged pull request

A row SHALL show the number of the pull request, its first reason as the title and a detail line. The title SHALL be a link to the page of the pull request in Docket. The detail line SHALL start with the first question in quotes when the first reason is "question not answered", and with the title of the pull request otherwise; the other reasons SHALL follow in their order. The whole detail SHALL be readable without an action. When the answer names two or more repositories, the name of the repository SHALL stand before each number, also in a quiet line.

#### Scenario: A row with questions

- GIVEN #190 with 8 questions and then "a user can notice it" with `dashboard`
- WHEN the row is shown in English
- THEN its title is "8 questions to you, not answered" and links to `/owner/supertool/190`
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

A day with quiet pull requests SHALL end with one line that shows their number and is closed at first. It SHALL open and close with the mouse and with the keyboard. Its content SHALL be a list with the number and the title of each quiet pull request, and the title SHALL be a link to its page in Docket. A day without quiet pull requests SHALL have no such line. The number SHALL use the plural rules of the language.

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

### Requirement: Texts from GitHub on the screen

Titles, questions and names of specs SHALL be shown in their own language and marked with `lang="en"`, whatever the language of the screen. A question SHALL be a line of Markdown, as the design system describes it. Everything else SHALL be plain text, in which nothing interprets HTML or Markdown.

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
