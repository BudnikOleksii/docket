# Item

## ADDED Requirements

### Requirement: List of the requirements

When the review of the head commit says something about the requirements of a story, the page SHALL list them in the order of the answer. Each item SHALL show its id, its text, its status in words, its note if there is one, and its proofs. Deviated, partial, missing and unclear items and claims SHALL be visible. The rest SHALL be folded under a line with their number. Without such a rest there SHALL be no line. The list SHALL have a heading and a link to the whole review on GitHub.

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

### Requirement: A claim looks different

An item that the answer marks as a claim SHALL show the word "Claim" with a dashed outline in the place of its proofs, and its status SHALL NOT have the colour of a proven one. No other item SHALL show that word or that outline. A place in a file SHALL be a link to its lines on GitHub, with the path and the lines as its text. `CI`, `DIFF`, and `REPORT` next to another proof, SHALL be named in words. A proof of any other form SHALL be shown as its text, without a link.

#### Scenario: Claim and proof

- GIVEN a done item whose only proof is `REPORT`, and a done one with the place `src/a.ts:4-9`
- WHEN they are shown in English, and in Ukrainian
- THEN the first says "Claim", and "Твердження", with a dashed outline, and has no link
- AND the second has the link "src/a.ts:4-9" to the address in the answer, and not that word

#### Scenario: Named proofs

- GIVEN an item with the proofs `CI`, `DIFF`, `REPORT` and `see the PR body`
- WHEN it is shown in English, and in Ukrainian
- THEN its proofs are "Shown by CI", "In the diff", "Reported by the author" and "see the PR body", and "Показує CI", "Видно в diff", "Зі слів автора" and "see the PR body"
- AND it does not say "Claim", or "Твердження", and none of them is a link

#### Scenario: An unclear claim on the page

- GIVEN an unclear item that is a claim
- WHEN it is shown in English
- THEN it says both "Unclear" and "Claim"

#### Scenario: An item without a proof

- GIVEN a deviated item without a proof
- WHEN it is shown
- THEN it has its status and its note, and neither a proof nor the word "Claim"

### Requirement: Place of the list

With the reason "deviation to accept" all deviated items SHALL stand above the risky lines, under a heading of their own and with the link to the review, and the other items below the risky lines. With any other reason or none the whole list SHALL stand below the risky lines. A part without items SHALL have no heading.

#### Scenario: Deviation to accept

- GIVEN a pull request with the reason "deviation to accept" for `B2`, a risky file, and a review with `B2` and `A1` deviated, `B1` unclear and `B3` done
- WHEN its page is shown in English, and in Ukrainian
- THEN the headings, from top to bottom, are "Differs from the story" with `B2` and `A1`, the group of the risky file, and "Requirements of the story" with `B1` and the folded `B3`
- AND in Ukrainian the first and the last are "Відрізняється від story" and "Вимоги story"

#### Scenario: Another reason

- GIVEN a pull request with the reason "approval needed" and a review with a deviated acceptance criterion
- WHEN its page is shown
- THEN the whole list stands below the risky lines, the deviated item first

#### Scenario: Only deviated items

- GIVEN the reason "deviation to accept" and a review in which every item is deviated
- WHEN the page is shown
- THEN there is no list and no heading "Requirements of the story" below the risky lines

### Requirement: Page without a list

A review without a story, a review without any item, and a head commit without a review SHALL give no list and no heading for one. When the review cannot be read, the page SHALL say so in one sentence with a link to the review on GitHub, in the place where the first part of the list would stand, and SHALL show no list.

#### Scenario: No story

- GIVEN the recorded files
- WHEN the user opens `/owner/supertool/229`
- THEN the page has only the headings of the page and of the risky files, no item and no link to a review

#### Scenario: Head without a review

- GIVEN a pull request whose head has no review
- WHEN its page is shown in English
- THEN it says "This commit is not reviewed yet" and has no list, no heading for one and no link to a review

#### Scenario: Story review that cannot be read

- GIVEN a passed review of a story whose data is broken
- WHEN the page is shown in English, and in Ukrainian
- THEN below the risky lines it says "What the review says about the requirements cannot be read.", and "Не вдалося прочитати, що рев’ю каже про вимоги."
- AND next to it is the link "Whole review on GitHub", and "Усе рев’ю на GitHub", to the comment
- AND there is no list and no heading for one

#### Scenario: Deviation in a review that cannot be read

- GIVEN the reason "deviation to accept" without ids, and a review that cannot be read
- WHEN the page is shown
- THEN the sentence and the link stand above the risky lines

### Requirement: Texts of the review

The page SHALL show the text and the note of an item and a proof of another form exactly as the answer has them, also a text that the review cut. They SHALL be plain text inside an element with `lang="en"`. Nothing SHALL interpret the HTML or Markdown in them.

#### Scenario: A cut text

- GIVEN an item whose text ends with "nothing is cut off or scrolls…"
- WHEN the page is shown
- THEN the whole text with its "…" is visible, and the list has the link to the review

#### Scenario: HTML in an item

- GIVEN an item whose text, note and proof are `<img src=x onerror=alert(1)> **bold** &amp;`
- WHEN the page is shown in Ukrainian
- THEN each is shown exactly like this inside an element with `lang="en"`, and the page has no such image

## MODIFIED Requirements

### Requirement: Risky lines first

Below the head, or below the deviated items when the reason is "deviation to accept", the page SHALL show the files on risky paths in three groups, in this order, each with its number of files and lines: rules, code, tests. A Markdown file (`.md`, `.mdx`) is a rule. Another file is a test when its name contains `.test.` or `.spec.`, or one of its directories is named `test`, `tests`, `testing` or `__tests__`; a renamed file is a test only when both names are. Everything else is code. Rules and code SHALL be open, tests SHALL be folded. A group without files SHALL NOT be shown. The remaining files SHALL be one line with their number of files and lines and a link to the diff on GitHub, and no line when there are none.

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
