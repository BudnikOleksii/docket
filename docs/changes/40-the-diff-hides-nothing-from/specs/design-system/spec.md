# Design system

## ADDED Requirements

### Requirement: Hidden characters in a diff file

In a line, in the context of a hunk and in both paths a diff file SHALL show each hidden character as a mark with its code, `U+` and at least four hexadecimal digits, in the place of the character. Hidden are: characters that control the direction of text, characters without a width, characters that are drawn as nothing, the soft hyphen, line and paragraph separators, and control characters other than a tab. The character itself SHALL NOT be in the page, so that the text around it stays in its stored order. The mark SHALL have a border, so that it is not only a colour, and its code SHALL be text that a screen reader reads. The head SHALL show the words of the caller for the number of hidden characters in the paths and the diff, also when the file is folded. When no lines are shown, the caller SHALL be told that this number is a lower bound. Without a hidden character there SHALL be no mark and no such words.

#### Scenario: Direction of the text

- GIVEN a file with an added line `a`, U+202E, `b`, and one with `c`, U+2066, `d`, U+2069, `e`
- WHEN it is shown
- THEN the texts of the lines are "aU+202Eb" and "cU+2066dU+2069e", each code in a mark of its own
- AND none of the three characters is in the page

#### Scenario: Order around a mark

- GIVEN a line with a Hebrew word, U+202E and a second Hebrew word
- WHEN it is shown
- THEN the first word stands to the left of the mark, and the second one to the right of it

#### Scenario: Character without a width

- GIVEN the path `scripts/a`, U+200B, `.mjs`, the old path `scripts/b`, U+200B, `.mjs`, and a line and a context of a hunk with U+200B
- WHEN the file is shown
- THEN each of the four places has the mark "U+200B"

#### Scenario: Other hidden characters

- GIVEN a line with U+00AD, U+0007, U+000D, U+2028, U+3164 and U+E0041
- WHEN it is shown
- THEN it has the marks "U+00AD", "U+0007", "U+000D", "U+2028", "U+3164" and "U+E0041"

#### Scenario: Characters that are not hidden

- GIVEN a line with a tab, a no-break space, a letter with a combining accent, and Cyrillic and Hebrew letters
- WHEN it is shown
- THEN its text is unchanged, there is no mark, and the head has no words about hidden characters

#### Scenario: Number in the head

- GIVEN a file with one hidden character in its path and two in its lines
- WHEN it is shown, and then folded
- THEN its head has the words of the caller for the number 3 both times

#### Scenario: Look of a mark

- GIVEN a line and a path of 400 characters without a space, with marks in them, in a container 380 px wide
- WHEN the file is shown in each theme
- THEN each mark has a visible border, and nothing is wider than the container

## MODIFIED Requirements

### Requirement: Diff of a file

A diff file SHALL show the path, the number of added and deleted lines, and the hunks of a unified diff, open at first and foldable. A renamed file SHALL show both paths. Each hunk SHALL start with a row that names its first line and its context. Each line SHALL have one line number, the new one for an added or unchanged line and the old one for a deleted line, then a sign column with `+`, `−` or nothing, then its text. Colour SHALL NOT be the only sign. Long lines SHALL wrap, and white space SHALL stay. The text SHALL be plain text. Without a diff it SHALL show the content that the caller gives for this case. A diff is complete when the lines of each hunk match both counts in its head, and all added and deleted lines match the counts of the file. Of any other diff it SHALL show no line, but the content that the caller gives for a diff that is not complete.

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

- GIVEN a file without a diff
- WHEN it is shown
- THEN it shows its path, its counts and the content of the caller for no diff, and no line

#### Scenario: Cut inside a hunk

- GIVEN a diff that ends at a line break before the last line of its hunk
- WHEN it is shown
- THEN it shows its path, its counts and the content of the caller for a diff that is not complete, and no line

#### Scenario: Cut between two hunks

- GIVEN a file with 2 added lines whose diff has one whole hunk with 1 added line
- WHEN it is shown
- THEN it shows its path, its counts and the content of the caller for a diff that is not complete, and no line

#### Scenario: Something else than hunks

- GIVEN a file whose diff does not start with a hunk, and one with a line behind a whole hunk that is no head of a hunk
- WHEN they are shown
- THEN each shows the content of the caller for a diff that is not complete, and no line

#### Scenario: Recorded diffs

- GIVEN the 15 files of the recorded #229 and the 12 of #231
- WHEN each is shown
- THEN each shows every line of its diff, and no mark of a hidden character

#### Scenario: Fold

- GIVEN a file that is open
- WHEN the user moves the focus to its head with Tab and presses Enter
- THEN its lines are hidden, and its path and counts stay
