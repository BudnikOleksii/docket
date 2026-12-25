# Design system: delta

## ADDED Requirements

### Requirement: Diff of a file

A diff file SHALL show the path, the number of added and deleted lines, and the hunks of a unified diff, open at first and foldable. A renamed file SHALL show both paths. Each hunk SHALL start with a row that names its first line and its context. Each line SHALL have one line number, the new one for an added or unchanged line and the old one for a deleted line, then a sign column with `+`, `−` or nothing, then its text. Colour SHALL NOT be the only sign. Long lines SHALL wrap, and white space SHALL stay. The text SHALL be plain text. Without a readable diff it SHALL show the content that the caller gives for this case.

#### Scenario: Numbers and signs

- GIVEN a diff with the hunk `@@ -10,3 +10,4 @@ const a` and the lines ` one`, `-two`, `+three`, `+four`, ` five`
- WHEN it is shown
- THEN the rows after the hunk row are 10 "one", 11 "−" "two", 11 "+" "three", 12 "+" "four" and 13 "five"

#### Scenario: Unusual lines

- GIVEN a diff with two hunks, one of them with the header `@@ -1 +1 @@`, with a deleted line whose text is `-- x`, an added line whose text is `@@ y`, and the mark `\ No newline at end of file`
- WHEN it is shown
- THEN both hunks have their own numbers, the texts are `-- x` and `@@ y`, and the mark is neither a line with a number nor counted

#### Scenario: Renamed file

- GIVEN a file that was `scripts/a.mjs` and is `docs/b.mjs`
- WHEN it is shown
- THEN both paths are readable, the old one first

#### Scenario: HTML in a line

- GIVEN an added line `<b onclick="x()">bold</b>`
- WHEN it is shown
- THEN the text is exactly this and there is no such element

#### Scenario: Long line

- GIVEN a container 380 px wide and a line of 400 characters without a space
- WHEN it is shown
- THEN the line wraps and nothing is wider than the container

#### Scenario: No diff

- GIVEN a file without a diff, and one whose diff does not start with a hunk
- WHEN they are shown
- THEN each shows its path, its counts and the content of the caller, and no line

#### Scenario: Fold

- GIVEN a file that is open
- WHEN the user moves the focus to its head with Tab and presses Enter
- THEN its lines are hidden, and its path and counts stay

## MODIFIED Requirements

### Requirement: Page without barriers

The queue page and the page of a pull request SHALL have no axe violation and no sideways scroll, in both themes, both languages and at 1440 and 412 px.

#### Scenario: Recorded queue

- GIVEN the recorded data and an open quiet line
- WHEN the page is checked in each combination of theme, language and width
- THEN axe reports no violation
- AND the document is not wider than the window

#### Scenario: Recorded pull request

- GIVEN the recorded #229 with the group of tests open
- WHEN its page is checked in each combination of theme, language and width
- THEN axe reports no violation
- AND the document is not wider than the window
