## MODIFIED Requirements

### Requirement: Head of the page of a merged pull request

The page of a merged pull request SHALL show as its main heading the first reason of its row, with the words of the row. Below it SHALL stand the title of the pull request, then the other reasons in their order. The page SHALL also show the repository with the number, the date and time of the merge in the time zone of the browser, the state of the review of the merged commit, the number of files and changed lines, and a link to the pull request on GitHub. When the number of lines is not known, it SHALL show the number of files only. The states of the review are: passed, asked for changes, cannot be read (its verdict is not known), and not reviewed. The page SHALL have none of the parts of the page of an open pull request but the deviated items. What the owner can do on it is in `decisions`.

#### Scenario: The recorded merge

- GIVEN the recorded files and a browser in the time zone `Europe/Kyiv`
- WHEN the user opens `/owner/supertool/196` in English, and in Ukrainian
- THEN the main heading is "10 questions to you, not answered", and "10 питань до тебе без відповіді"
- AND below it stand the title of the pull request and "A user can notice it: categories, settings", and "Користувач це помітить: categories, settings"
- AND the page shows "supertool #196", "Merged December 23 at 9:08 AM", "Review passed" and "97 files, 4,486 lines", and in Ukrainian "Змерджено 23 грудня о 9:08", "Рев’ю пройдено" and the same numbers in the format of the language
- AND "Open on GitHub", and "Відкрити на GitHub", links to `https://github.com/owner/supertool/pull/196`
- AND there is no button but one "Issue" for each question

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

With the reason "question not answered" the page of a merged pull request SHALL list, first below the head, every question of the answer in its order. Neighbouring questions with the same heading SHALL stand together under that heading. Questions without a heading in the pull request SHALL stand under one that says so. Questions and their headings SHALL be lines of Markdown, as the design system describes them, and be marked with `lang="en"`. Before each question SHALL stand a checkbox whose name is the question. What it does is in `decisions`, "Tick the questions on the page". After each question SHALL stand the button "Issue", or the link to its issue; both are in `decisions`, "Dialog for an issue" and "After the creation of an issue".

#### Scenario: The recorded questions on the page

- GIVEN the recorded files
- WHEN the user opens `/owner/supertool/196`
- THEN the first section heading is "What a user can notice", with 10 questions below it, each with a checkbox that is not ticked and the button "Issue"
- AND the first question, and the name of its checkbox, is "The form of a category offers only main categories as parents."

#### Scenario: Groups of questions

- GIVEN an answer with the questions `Q1` without a heading, `Q2` and `Q3` under `In **Settings**`, `Q4` without a heading and `Q5` under `In **Settings**`
- WHEN the page is shown in English, and in Ukrainian
- THEN the section headings are "Questions without a heading", "In Settings", "Questions without a heading" and "In Settings", with `Q1`, then `Q2` and `Q3`, then `Q4`, then `Q5`, each with its own checkbox
- AND in Ukrainian the first and the third are "Питання без заголовка"
- AND "Settings" is bold, and only the headings from the pull request have `lang="en"`

#### Scenario: A question with an issue on the page

- GIVEN a merged pull request with two questions, of which the first has the issue #232
- WHEN its page is shown
- THEN the first has the link "Issue #232" and no button, and the second the button "Issue" and no link

#### Scenario: Something dangerous in a question

- GIVEN a question `<script>alert(1)</script> **bold** [click](javascript:alert(1))`
- WHEN the page is shown in Ukrainian
- THEN it shows `<script>alert(1)</script>` and `[click](javascript:alert(1))` as text and "bold" in bold, inside an element with `lang="en"`
- AND the question adds no script and no link to the page

### Requirement: Page of a quiet pull request

A merged pull request without a reason SHALL have a page too. Its main heading SHALL be its title, shown once, and the page SHALL say that there was no reason for a row. It SHALL offer nothing to mark and no button "Issue". Beside its content it can have only the message of `decisions`, "A mark that is not saved", and the link to an issue that was created from it when it was a row.

#### Scenario: The recorded quiet merge

- GIVEN the recorded files
- WHEN the user opens `/owner/supertool/219` in English, and in Ukrainian
- THEN the main heading is "feat(ops): run the gates through one script (SDD-12)"
- AND the page says "There was no reason for a row in the queue.", and "Для рядка в черзі не було причини."
- AND it has "11 files, 459 lines", and no section heading, no checkbox and no button
