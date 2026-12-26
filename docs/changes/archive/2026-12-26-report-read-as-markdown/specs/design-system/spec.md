# Design system: delta

## ADDED Requirements

### Requirement: Text of Markdown

A whole Markdown text SHALL show its paragraphs, bullet and numbered lists, nested lists, quotes, code blocks, tables, dividing lines and headings as such. A numbered list SHALL start with its own first number. A new line inside a paragraph SHALL be a line break, as in a comment on GitHub. Inside a paragraph, an item, a heading and a cell the rules of "Line of Markdown" SHALL hold. HTML and every other construct without a rule SHALL be shown as text as it is written, and an image SHALL NOT be loaded. A text that is empty or has only white space SHALL show nothing.

#### Scenario: Recorded report

- GIVEN the last report of the recorded story #230
- WHEN it is shown
- THEN it has a numbered list with two items and a bullet list with three, "Options:" is a paragraph, and "A2" is code

#### Scenario: Blocks

- GIVEN a text with a paragraph, a bullet list, a numbered list that starts at 3, a list in a list, a quote, a code block, a table, a dividing line and a heading
- WHEN it is shown
- THEN assistive technology finds each of them as what it is, and the numbered list starts at 3

#### Scenario: Lines of a paragraph

- GIVEN a paragraph of two lines
- WHEN it is shown
- THEN the second line starts on a new line

#### Scenario: Marks in a code block

- GIVEN a code block with `**a**` and `<b>x</b>`
- WHEN it is shown
- THEN both are text as written, and nothing is bold

#### Scenario: Dangerous content

- GIVEN `[c](javascript:alert(1))`, `<script>alert(1)</script>` and `<img src="x" onerror="alert(1)">`, in a paragraph, in a list and in a table
- WHEN each text is shown
- THEN all three are text as written in each place
- AND there is no link, no script and no image

#### Scenario: Image in a text

- GIVEN the paragraph `![a shot](https://a.example/a.png)`
- WHEN it is shown
- THEN it is a link "a shot" to that address, and there is no image

#### Scenario: Nothing to show

- GIVEN an empty text, and one of spaces and new lines
- WHEN they are shown
- THEN neither adds an element to the page

### Requirement: Headings of a Markdown text

The caller SHALL say at which heading level a Markdown text may start. The highest heading of the text SHALL have this level. A heading that is deeper in the text than the open heading before it SHALL be one level deeper than that one, whatever the distance between them, so that no level is skipped. A heading is open until one follows that is as high or higher. No level SHALL go beyond 6. A heading without a text SHALL be left out.

#### Scenario: Headings that start low and skip one

- GIVEN a text with the headings `### A`, `##### B` and `### C`
- WHEN it is shown with the start level 3, and then with 2
- THEN A, B and C have the levels 3, 4 and 3 in the first case, and 2, 3 and 2 in the second

#### Scenario: Highest heading in the middle

- GIVEN a text with the headings `### A`, `# B` and `## C`
- WHEN it is shown with the start level 3
- THEN A, B and C have the levels 3, 3 and 4

#### Scenario: Deepest level

- GIVEN a text with the headings `# A`, `## B`, `### C` and `#### D`
- WHEN it is shown with the start level 4
- THEN they have the levels 4, 5, 6 and 6

#### Scenario: Heading without a text

- GIVEN a text with the headings `#` and `## A`
- WHEN it is shown with the start level 3
- THEN A has the level 3, and there is no other heading

### Requirement: Boxes of a task list

A box of a task list in a Markdown text SHALL be shown as ticked or not ticked, also to assistive technology, with the text of its line as its name. It SHALL NOT be possible to change it.

#### Scenario: Ticked and not ticked

- GIVEN a list with `- [x] Tests` and `- [ ] Docs`, with and without a blank line between them
- WHEN it is shown
- THEN there is a ticked box "Tests" and a box "Docs" that is not ticked, and both are disabled

#### Scenario: Click on a box

- GIVEN a box that is not ticked
- WHEN the user clicks it
- THEN it is still not ticked

#### Scenario: List below a box

- GIVEN a box "Docs" whose item has a nested list with "Guide"
- WHEN it is shown
- THEN the name of the box is "Docs"

### Requirement: Width of a Markdown text

A Markdown text SHALL NOT be wider than its container. A long word or address SHALL wrap. A code block and a table that are wider SHALL scroll inside themselves, and the keyboard SHALL reach and scroll them.

#### Scenario: Long word and address

- GIVEN a window 412 px wide and a paragraph with a word and an address of 200 characters each
- WHEN it is shown
- THEN both wrap inside the container

#### Scenario: Wide code block and wide table

- GIVEN a window 412 px wide and a text with a line of code of 200 characters and a table wider than the window
- WHEN it is shown
- THEN each of the two scrolls inside itself, and the page does not scroll sideways

#### Scenario: Keyboard in a wide block

- GIVEN a wide code block and a wide table
- WHEN the user moves with Tab
- THEN each of the two gets the focus, and the arrow keys scroll it and not the page
