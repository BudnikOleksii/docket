# Item

## ADDED Requirements

### Requirement: Head of the page of a merged pull request

The page of a merged pull request SHALL show as its main heading the first reason of its row, with the words of the row. Below it SHALL stand the title of the pull request, then the other reasons in their order. The page SHALL also show the repository with the number, the date and time of the merge in the time zone of the browser, the state of the review of the merged commit, the number of files and changed lines, and a link to the pull request on GitHub. When the number of lines is not known, it SHALL show the number of files only. The states of the review are: passed, asked for changes, cannot be read (its verdict is not known), and not reviewed. The page SHALL only read, and SHALL have none of the parts of the page of an open pull request but the deviated items.

#### Scenario: The recorded merge

- GIVEN the recorded files and a browser in the time zone `Europe/Kyiv`
- WHEN the user opens `/owner/supertool/196` in English, and in Ukrainian
- THEN the main heading is "10 questions to you, not answered", and "10 питань до тебе без відповіді"
- AND below it stand the title of the pull request and "A user can notice it: categories, settings", and "Користувач це помітить: categories, settings"
- AND the page shows "supertool #196", "Merged December 23 at 9:08 AM", "Review passed" and "97 files, 4,486 lines", and in Ukrainian "Змерджено 23 грудня о 9:08", "Рев’ю пройдено" and the same numbers in the format of the language
- AND "Open on GitHub", and "Відкрити на GitHub", links to `https://github.com/owner/supertool/pull/196`
- AND there is no checkbox and no button

#### Scenario: States of the review of a merge

- GIVEN merged pull requests whose merged commit has a review with `changes`, one with the verdict `maybe`, and none
- WHEN their pages are shown in English, and in Ukrainian
- THEN the states are "Review asked for changes", "The review cannot be read" and "Not reviewed", and "Рев’ю попросило змін", "Рев’ю не вдалося прочитати" and "Без рев’ю"

#### Scenario: Number of lines that is not known

- GIVEN a merged pull request with 2 files whose number of lines is not known
- WHEN its page is shown in English, and in Ukrainian
- THEN it says "2 files", and "2 файли", and nothing about lines

#### Scenario: The open page of a pull request that is merged

- GIVEN the open page of #229 of `supertool`, which is then merged
- WHEN the page asks again
- THEN it is the page of a merged pull request, and shows no line of a diff

### Requirement: Questions on the page

With the reason "question not answered" the page of a merged pull request SHALL list, first below the head, every question of the answer in its order. Neighbouring questions with the same heading SHALL stand together under that heading. Questions without a heading in the pull request SHALL stand under one that says so. Questions and their headings SHALL be lines of Markdown, as the design system describes them, and be marked with `lang="en"`.

#### Scenario: The recorded questions on the page

- GIVEN the recorded files
- WHEN the user opens `/owner/supertool/196`
- THEN the first section heading is "What a user can notice", with 10 questions below it
- AND the first question is "The form of a category offers only main categories as parents."

#### Scenario: Groups of questions

- GIVEN an answer with the questions `Q1` without a heading, `Q2` and `Q3` under `In **Settings**`, `Q4` without a heading and `Q5` under `In **Settings**`
- WHEN the page is shown in English, and in Ukrainian
- THEN the section headings are "Questions without a heading", "In Settings", "Questions without a heading" and "In Settings", with `Q1`, then `Q2` and `Q3`, then `Q4`, then `Q5`
- AND in Ukrainian the first and the third are "Питання без заголовка"
- AND "Settings" is bold, and only the headings from the pull request have `lang="en"`

#### Scenario: Something dangerous in a question

- GIVEN a question `<script>alert(1)</script> **bold** [click](javascript:alert(1))`
- WHEN the page is shown in Ukrainian
- THEN it shows `<script>alert(1)</script>` and `[click](javascript:alert(1))` as text and "bold" in bold, inside an element with `lang="en"`
- AND the question adds no script and no link to the page

### Requirement: Changed specs on the page

With the reason "a user can notice it" the page of a merged pull request SHALL list, below the questions, each changed spec of the answer in its order, as a link with its name to its diff on GitHub.

#### Scenario: The recorded specs on the page

- GIVEN the recorded files
- WHEN the user opens `/owner/supertool/196` in English, and in Ukrainian
- THEN below the questions stands "Specs that changed", and "Змінені специфікації", with the links `categories` and `settings`
- AND `categories` leads to `https://github.com/owner/supertool/pull/196/files#diff-665b38eee73f738032db5f0674f551ab5927b5c97583c4ebec60e27cca8bb527`

#### Scenario: Another reason than a changed spec

- GIVEN the recorded #131, whose only reason is "merged past the review"
- WHEN its page is shown
- THEN it has no list of questions, no list of specs and no heading for one

### Requirement: Review on the page of a merged pull request

With the reason "differs from the story" the page SHALL list, below the specs, the deviated items of the review as the page of an open pull request does, with a heading and the link to the whole review. The other items SHALL NOT be shown. With "merged past the review" it SHALL say whether the merged commit was not reviewed or its review asked for changes. With "the review cannot be read" it SHALL say whether the verdict or what the review says about the requirements cannot be read. Below these sentences SHALL stand one link to the review, and none when there is no review.

#### Scenario: A deviated item on the page

- GIVEN a merge with "differs from the story" for `A2`, whose review has `A2` deviated with a note and `B1` done
- WHEN its page is shown in English, and in Ukrainian
- THEN under "Differs from the story", and "Відрізняється від story", stand `A2`, its text, its note and the link to the review
- AND `B1` is not on the page

#### Scenario: Merged without a review

- GIVEN the recorded #131, whose merged commit has no review
- WHEN its page is shown in English, and in Ukrainian
- THEN it says "The merged commit was not reviewed.", and "Змерджений коміт не проходив рев’ю."
- AND it has no link to a review

#### Scenario: Merged against the review

- GIVEN a merge with "merged past the review" whose review asked for changes
- WHEN its page is shown in English, and in Ukrainian
- THEN it says "The review of the merged commit asked for changes.", and "Рев’ю змердженого коміту попросило змін."
- AND the link "Whole review on GitHub", and "Усе рев’ю на GitHub", leads to its comment

#### Scenario: A review of a merge that cannot be read

- GIVEN merges with "the review cannot be read", one with an unknown verdict and one with a passed review of a story whose data is broken
- WHEN their pages are shown in English, and in Ukrainian
- THEN the first says "The verdict of the review cannot be read.", and "Висновок рев’ю не вдалося прочитати."
- AND the second says "What the review says about the requirements cannot be read.", and "Не вдалося прочитати, що рев’ю каже про вимоги."
- AND each has the link to its review

#### Scenario: Both reasons

- GIVEN a merge whose review asked for changes and has broken data, so that it has both reasons
- WHEN its page is shown
- THEN it has both sentences and one link to the review

### Requirement: Page of a quiet pull request

A merged pull request without a reason SHALL have a page too. Its main heading SHALL be its title, shown once, and the page SHALL say that there was no reason for a row.

#### Scenario: The recorded quiet merge

- GIVEN the recorded files
- WHEN the user opens `/owner/supertool/219` in English, and in Ukrainian
- THEN the main heading is "feat(ops): run the gates through one script (SDD-12)"
- AND the page says "There was no reason for a row in the queue.", and "Для рядка в черзі не було причини."
- AND it has "11 files, 459 lines" and no section heading

## MODIFIED Requirements

### Requirement: Item that Docket does not know

The API SHALL answer 404 for everything that is neither an open nor a merged pull request in the data of a repository it reads: another repository, an unknown number, a merge that is older than what Docket keeps, a pull request that was closed without a merge, an issue, or a number that is not a whole positive one. When Docket reads the repository, this answer SHALL carry the state of the repository. The page SHALL then say that Docket does not know the item, SHALL link back to the queue, and SHALL say what is wrong with the repository, or that it was not read yet, if that is so.

#### Scenario: Unknown items

- GIVEN the recorded files, where #230 is an issue
- WHEN the items 999, 230 and `abc` of `owner/supertool`, and 229 of `owner/other`, are requested
- THEN every answer is 404
- AND the ones of `owner/supertool` carry its state

#### Scenario: Closed and old pull requests

- GIVEN a pull request that was closed without a merge, and one that was merged 9 days ago
- WHEN each is requested
- THEN both answers are 404 and carry the state of the repository

#### Scenario: Page of an unknown item

- GIVEN an API that does not know #999 of `supertool`
- WHEN the user opens `/owner/supertool/999` in English, and in Ukrainian
- THEN the main heading is "Docket does not know supertool #999", and "Docket не знає supertool #999"
- AND the page has the link "Back to the queue", and "Назад до черги"

#### Scenario: Repository without any data

- GIVEN `docket`, which was never read and has the failure `TOKEN_REFUSED`, and `other`, which was never read and has no failure
- WHEN the user opens an item of each in English
- THEN the first page also says "GitHub refuses the token.", and the second "Not read yet: other."

### Requirement: Head of the page

The page `/:owner/:repo/:number` of an open pull request SHALL show as its main heading the reason with the words of the card, or the title of the pull request when it has no reason. It SHALL also show the title, the repository with the number, the first seven characters of the head commit, the state of the latest review of that commit with its age, and the number of files and changed lines. The states are: passed, asked for changes, cannot be read (its verdict is not known), and not reviewed yet, which has no age. The title of the browser tab SHALL, for a merged pull request too, be "Docket: <repository> #<number>".

#### Scenario: The recorded head

- GIVEN the recorded files and a clock at 2026-12-24T13:02:00Z
- WHEN the user opens `/owner/supertool/229` in English, and in Ukrainian
- THEN the main heading is "Approval needed: 325 lines of agent rules and scripts", and "Потрібне схвалення: 325 рядків правил і скриптів агентів"
- AND the page shows the title of the pull request, "supertool #229", "Commit 0bf46d3", "Review passed 44 min ago" and "15 files, 348 lines", and in Ukrainian "Коміт 0bf46d3", "Рев’ю пройдено 44 хв тому" and "15 файлів, 348 рядків"
- AND the title of the tab is "Docket: supertool #229"

#### Scenario: States of the review

- GIVEN pull requests whose head has a review with `changes` of 2 hours ago, one with the verdict `maybe` of 30 seconds ago, and only a review of an older commit
- WHEN their pages are shown in English, and in Ukrainian
- THEN they say "Review asked for changes 2 h ago", "The review cannot be read, just now" and "This commit is not reviewed yet", and "Рев’ю попросило змін 2 год тому", "Рев’ю не вдалося прочитати, щойно" and "Цей коміт ще не пройшов рев’ю"

#### Scenario: No reason

- GIVEN an open pull request without a reason
- WHEN its page is shown
- THEN the main heading is its title, shown once

### Requirement: Risky lines first

Below the head, or below the deviated items when the reason is "deviation to accept", the page of an open pull request SHALL show the files on risky paths in three groups, in this order, each with its number of files and lines: rules, code, tests. A Markdown file (`.md`, `.mdx`) is a rule. Another file is a test when its name contains `.test.` or `.spec.`, or one of its directories is named `test`, `tests`, `testing` or `__tests__`; a renamed file is a test only when both names are. Everything else is code. Rules and code SHALL be open, tests SHALL be folded. A group without files SHALL NOT be shown. The remaining files SHALL be one line with their number of files and lines and a link to the diff on GitHub, and no line when there are none.

#### Scenario: The recorded groups

- GIVEN the recorded files
- WHEN the user opens `/owner/supertool/229` in English
- THEN the page has "Rules" with "3 files, 22 lines", "Code" with "4 files, 82 lines" and "Tests" with "5 files, 221 lines", in this order
- AND the diffs of rules and code are visible, and those of the tests only after their group was opened
- AND after the groups stands "3 other files, 23 lines" with a link to `https://github.com/owner/supertool/pull/229/files`

#### Scenario: Group of a file

- GIVEN risky files `.claude/testing/a.md`, `scripts/afk/a.mjs`, `scripts/afk/a.test.mjs`, `scripts/afk/testing/fake.mjs`, and `scripts/afk/testing/b.mjs` that was `scripts/afk/b.mjs`
- WHEN they are grouped
- THEN the first is a rule, the second and the last are code, and the third and the fourth are tests

#### Scenario: No risky file

- GIVEN an open pull request with 12 files and 202 lines, none on a risky path
- WHEN its page is shown in English, and in Ukrainian
- THEN it has no group, says "No line is on a risky path.", and "Жоден рядок не на ризиковому шляху.", and links to the diff on GitHub

#### Scenario: No other file

- GIVEN a pull request whose files are all on risky paths
- WHEN its page is shown
- THEN it has no line about other files

### Requirement: List of the requirements

When the review of the head commit says something about the requirements of a story, the page of an open pull request SHALL list them in the order of the answer. Each item SHALL show its id, its text, its status in words, its note if there is one, and its proofs. Deviated, partial, missing and unclear items and claims SHALL be visible. The rest SHALL be folded under a line with their number. Without such a rest there SHALL be no line. The list SHALL have a heading and a link to the whole review on GitHub.

#### Scenario: The recorded list

- GIVEN the recorded files
- WHEN the user opens `/owner/supertool/231` in English
- THEN below "No line is on a risky path." stands the heading "Requirements of the story" with the link "Whole review on GitHub" to `https://github.com/owner/supertool/pull/231#issuecomment-8033339926`
- AND the visible items are `A2`, `B1`, `B2`, `B4`, `A3` and `A5`, in this order
- AND the line "6 items without open points" opens `B3`, `A1`, `A4`, `A6`, `A7` and `A8`

#### Scenario: Status in words

- GIVEN items with the statuses `done`, `partial`, `missing`, `unclear`, `deviated` and `not-a-requirement`
- WHEN they are shown in English, and in Ukrainian
- THEN their statuses are "Done", "Partly done", "Missing", "Unclear", "Deviation" and "Not a requirement", and "Виконано", "Виконано частково", "Не виконано", "Незрозуміло", "Відхилення" and "Не вимога"

#### Scenario: Only a rest

- GIVEN a review with one done item that has a place in a file, and one with five of them
- WHEN their pages are shown in English, and in Ukrainian
- THEN no item is visible before the line is opened
- AND the lines are "1 item without open points" and "5 items without open points", and "1 пункт без відкритих питань" and "5 пунктів без відкритих питань"

#### Scenario: No rest

- GIVEN a review whose only item is unclear
- WHEN the page is shown
- THEN the item is visible and there is no line with a number of items

### Requirement: Place of the list

On the page of an open pull request with the reason "deviation to accept" all deviated items SHALL stand above the risky lines, under a heading of their own and with the link to the review, and the other items below the risky lines. With any other reason or none the whole list SHALL stand below the risky lines. A part without items SHALL have no heading.

#### Scenario: Deviation to accept

- GIVEN an open pull request with the reason "deviation to accept" for `B2`, a risky file, and a review with `B2` and `A1` deviated, `B1` unclear and `B3` done
- WHEN its page is shown in English, and in Ukrainian
- THEN the headings, from top to bottom, are "Differs from the story" with `B2` and `A1`, the group of the risky file, and "Requirements of the story" with `B1` and the folded `B3`
- AND in Ukrainian the first and the last are "Відрізняється від story" and "Вимоги story"

#### Scenario: Another reason

- GIVEN an open pull request with the reason "approval needed" and a review with a deviated acceptance criterion
- WHEN its page is shown
- THEN the whole list stands below the risky lines, the deviated item first

#### Scenario: Only deviated items

- GIVEN an open pull request with the reason "deviation to accept" and a review in which every item is deviated
- WHEN the page is shown
- THEN there is no list and no heading "Requirements of the story" below the risky lines

### Requirement: Page without a list

On the page of an open pull request a review without a story, a review without any item, and a head commit without a review SHALL give no list and no heading for one. When the review cannot be read, the page SHALL say so in one sentence with a link to the review on GitHub, in the place where the first part of the list would stand, and SHALL show no list.

#### Scenario: No story

- GIVEN the recorded files
- WHEN the user opens `/owner/supertool/229`
- THEN the page has only the headings of the page and of the risky files, no item and no link to a review

#### Scenario: Head without a review

- GIVEN an open pull request whose head has no review
- WHEN its page is shown in English
- THEN it says "This commit is not reviewed yet" and has no list, no heading for one and no link to a review

#### Scenario: Story review that cannot be read

- GIVEN an open pull request with a passed review of a story whose data is broken
- WHEN the page is shown in English, and in Ukrainian
- THEN below the risky lines it says "What the review says about the requirements cannot be read.", and "Не вдалося прочитати, що рев’ю каже про вимоги."
- AND next to it is the link "Whole review on GitHub", and "Усе рев’ю на GitHub", to the comment
- AND there is no list and no heading for one

#### Scenario: Deviation in a review that cannot be read

- GIVEN an open pull request with the reason "deviation to accept" without ids, and a review that cannot be read
- WHEN the page is shown
- THEN the sentence and the link stand above the risky lines

### Requirement: Way to the page and back

The page SHALL have a link back to the queue. With this link and with the back button of the browser the queue SHALL be at the place where the user left it, and a quiet line that was open SHALL still be open. Opened by its address, the page SHALL lead back to the queue as well. A page opened from the queue SHALL start at its top.

#### Scenario: From the queue and back

- GIVEN the recorded queue in a low window, scrolled down so that the card of #229 is still visible
- WHEN the user opens the card, and goes back once with the link and once with the back button of the browser
- THEN the page of #229 starts at its top
- AND both times the queue is at the same scroll position as before, without a skeleton

#### Scenario: Opened by its address

- GIVEN a new tab with `/owner/supertool/229`
- WHEN the user clicks "Back to the queue"
- THEN the queue is shown

#### Scenario: From a quiet line and back

- GIVEN the recorded queue in a low window, with the quiet line of 2026-12-23 open and scrolled to #219
- WHEN the user opens #219, and goes back once with the link and once with the back button of the browser
- THEN both times the quiet line is open and the queue is at the same scroll position as before
