# Design system

## ADDED Requirements

### Requirement: Hidden characters in a text

A text that did not come from Docket itself, outside a diff, SHALL show each hidden character as the mark of a diff file, with its code, in the place of the character. Hidden SHALL be the characters that "Hidden characters in a diff file" names, with two exceptions: a line break, stored as U+000A or as U+000D and U+000A, and a character that is a part of a whole emoji. A whole emoji is a sequence that Unicode recommends for general interchange (RGI). A diff file SHALL go on marking each of these characters. A marked character itself SHALL NOT be in the page, so that the text around it stays in its stored order. Where only plain text is possible, the code SHALL stand in the place of the character. A text without a hidden character SHALL look as if there were no such rule.

#### Scenario: Marks in a plain text

- GIVEN the text `a`, U+202E, `b`, U+200B, `c`, U+000D, `d`
- WHEN it is shown
- THEN it reads "aU+202EbU+200BcU+000Dd", each code in a mark with a border
- AND none of the three characters is in the page

#### Scenario: Line break and tab

- GIVEN a text with a tab, U+000A, and U+000D followed by U+000A
- WHEN it is shown
- THEN it has no mark

#### Scenario: Whole emoji

- GIVEN a text with "⚠️" (U+26A0, U+FE0F), "👩‍💻" (U+1F469, U+200D, U+1F4BB), "1️⃣" (U+0031, U+FE0F, U+20E3) and the flag of England, which has tag characters
- WHEN it is shown
- THEN it is unchanged and has no mark

#### Scenario: The same characters outside an emoji

- GIVEN the texts `a`, U+200D, `b`; U+1F469, U+200D, `x`; `a`, U+FE0F; and U+1F3F4 with the tag characters U+E0061 and U+E007F, which is no flag
- WHEN they are shown
- THEN each U+200D, U+FE0F, U+E0061 and U+E007F has its mark

#### Scenario: An emoji in a diff

- GIVEN a diff file with an added line "⚠️"
- WHEN it is shown
- THEN the line has the mark "U+FE0F", and the head has the words of the caller for the number 1

#### Scenario: Order of the words

- GIVEN a text with a Hebrew word, U+202E and a second Hebrew word
- WHEN it is shown
- THEN the first word stands to the left of the mark, and the second one to the right of it

#### Scenario: Plain text only

- GIVEN the text `a`, U+202E, `b` for a label that a screen reader reads
- WHEN the label is made
- THEN it is "aU+202Eb"

### Requirement: Hidden characters in Markdown

A line or a text of Markdown that has a hidden character, by the rule of "Hidden characters in a text", SHALL be shown whole as it is written: without Markdown and without a link, with its spaces and line breaks, and with a mark for each hidden character. This SHALL hold wherever in the text the character stands. Long words in it SHALL wrap.

Every other line or text SHALL be read as Markdown. A character reference, for example `&#x200b;`, that is read there as a hidden character SHALL be a mark where it is shown, and the element around it and the address of a link SHALL stay what they are. A reference that Markdown does not read, as in code, SHALL be shown as it is written. An emoji that Markdown itself splits is not whole in what is shown, so a hidden character of it SHALL be a mark there.

#### Scenario: Line with a hidden character

- GIVEN the lines `**c** a`, U+200B, `b`; `**c`, U+200B, `**`; `**c** [a`, U+200B, `b](https://a.example/x)`; `**c** [b](https://a.example/x`, U+200B, `y)`; `**c** [a](https://a.example "t`, U+200B, `")`; and `**c** https://a.example/x`, U+200B, `y`
- WHEN each is shown, with links and without links
- THEN each is exactly as it is written, also its asterisks and brackets, with the mark "U+200B" in the place of the character
- AND there is no link and nothing is bold

#### Scenario: Text with a hidden character

- GIVEN texts with a first paragraph `**x**` and an empty line, and below it U+202E in one of these: a heading, an item, a quote, a code block, the language of a code block, a head cell, a body cell, HTML
- WHEN each is shown
- THEN the whole text is as it is written, with its asterisks, pipes and line breaks, and with the mark "U+202E" in the place of the character
- AND there is no heading, list, quote, code block or table, and nothing is bold
- AND the character itself is nowhere in the page

#### Scenario: A lone U+000D

- GIVEN the line and the text `a`, U+000D, `b **c**`
- WHEN each is shown
- THEN each reads "aU+000Db **c**" with the code in a mark, on one line, and nothing is bold

#### Scenario: Only a hidden character

- GIVEN the line and the text U+FEFF
- WHEN each is shown
- THEN each has the mark "U+FEFF" and nothing else

#### Scenario: Line breaks of a report

- GIVEN a text of two paragraphs, the first with two lines, a list, a code block and a table, once with U+000A and once with U+000D and U+000A as the line break
- WHEN both are shown
- THEN both have the same elements and texts, and no mark

#### Scenario: Character reference

- GIVEN a text with `a&#x200b;b` in a paragraph, in bold, in a heading, in a head cell, in a body cell and in the words of a link to `https://a.example/x`
- WHEN it is shown
- THEN each of these places reads "aU+200Bb" with the code in a mark, and is still bold, a heading, a cell or a link
- AND the link opens `https://a.example/x`, and the character itself is nowhere in the page

#### Scenario: Character reference that stays as written

- GIVEN a text with `&#x200b;` in code and in a code block
- WHEN it is shown
- THEN both show `&#x200b;` as text, as code, and there is no mark

#### Scenario: An emoji that Markdown splits

- GIVEN the line `*`, U+FE0F, U+20E3, ` a*`; and the same with ` x`, U+200B, `y` behind it
- WHEN each is shown
- THEN the first is in italic, with the mark "U+FE0F"
- AND the second is as it is written, with its asterisks, the whole emoji and only the mark "U+200B", and nothing is italic

#### Scenario: Line without links and with marks

- GIVEN the lines `[a`, U+202E, `b](https://a.example/x)` and `[a&#x202e;b](https://a.example/x)`
- WHEN each is shown without links
- THEN the first reads "[aU+202Eb](https://a.example/x)" and the second "aU+202Eb", each with the code in a mark
- AND there is no link

#### Scenario: Look of the marks in Markdown

- GIVEN a line and a text that are shown as they are written, each with a line break and a word of 200 characters with a mark in it, and a line and a text of Markdown with marks from character references, in a container 380 px wide
- WHEN they are shown in each theme
- THEN each mark has a visible border, and nothing but the content of a code block or a table is wider than the container

## MODIFIED Requirements

### Requirement: List of items

An item list SHALL show each item with its id, its text, a badge with its status, its note if there is one, and its proofs. A proof with an address SHALL be a link. An item with a claim SHALL show the claim badge, with the dashed outline, in the place of its proofs. All words SHALL come from the caller. A text that the caller marks with a language SHALL carry it. Ids, texts, notes and proofs SHALL have the marks of "Hidden characters in a text"; the address of a proof SHALL NOT change. Long texts and paths SHALL wrap.

#### Scenario: Proof and claim

- GIVEN an item with a linked proof and one without an address, and an item with a claim
- WHEN they are shown in each theme
- THEN the first has one link and one plain text, and no dashed outline
- AND the second has the word of the claim with a dashed outline, and no proof

#### Scenario: Long path in an item

- GIVEN a container 380 px wide, and an item whose text and proof have 200 characters without a space
- WHEN it is shown
- THEN nothing in it is wider than the container

#### Scenario: Hidden characters in an item

- GIVEN an item with U+200B in its id, its text, its note, a proof with an address and one without
- WHEN it is shown
- THEN each of the five places has the mark "U+200B", and the link has its address unchanged

### Requirement: Line of Markdown

A line of Markdown SHALL show bold, italic and code as such, also inside each other and inside the text of a link. A link and a bare address SHALL be a link only when the address is an absolute `http` or `https` one. An image SHALL be a link to its address with its description as the text, under the same rule, and SHALL NOT be loaded. An image inside a link SHALL be only its description. A link or an image without a text SHALL show its address. Everything else, also HTML and a link with another address, SHALL be shown as text exactly as it is written, except that a backslash before a mark of Markdown is left out and that a character reference that is read as a hidden character is shown as its mark. A line that has a hidden character SHALL be shown whole as it is written, as "Hidden characters in Markdown" says. A long word or address SHALL wrap. The caller MAY ask for a line without links, for a place that is a link itself: what would be a link SHALL then be the same words as plain text, with the marks of character references, and everything else SHALL stay as it is.

#### Scenario: Marks in a line

- GIVEN the line ``**Form:** press *Save* or `Ctrl+S` \*now\*, ~~later~~``
- WHEN it is shown
- THEN "Form:" is bold, "Save" is italic and "Ctrl+S" is code, and the whole text is "Form: press Save or Ctrl+S *now*, ~~later~~"

#### Scenario: HTML in a line

- GIVEN the line `<script>alert(1)</script> <a href="https://a.example">x</a> &amp;`
- WHEN it is shown
- THEN its text is exactly this line, and it has no script and no link

#### Scenario: Addresses

- GIVEN the links `[a](https://a.example/x)`, `[b](http://b.example)`, `[c](javascript:alert(1))`, `[d](data:text/html,x)`, `[e](//e.example)`, `[f](docs/f.md)`, `https://g.example` and `h@h.example`
- WHEN they are shown
- THEN "a", "b" and "https://g.example" are links to their addresses
- AND the others are text as it is written, for example `[c](javascript:alert(1))`

#### Scenario: Images

- GIVEN `![a shot](https://a.example/a.png)`, `![](https://a.example/b.png)`, `![c](data:image/png,x)` and `[![d](https://a.example/d.png)](https://d.example)`
- WHEN they are shown
- THEN the first is a link "a shot", the second a link with its address as the text, the third is text as it is written, and the fourth is one link "d" to `https://d.example`
- AND there is no image

#### Scenario: Link without a text

- GIVEN `[](https://a.example/x)` and `[![](https://a.example/b.png)](https://d.example/y)`
- WHEN they are shown
- THEN the first is a link to `https://a.example/x` with this address as its text, and the second one link to `https://d.example/y` with that address as its text

#### Scenario: Long address in a line

- GIVEN a container 380 px wide and a line with a link whose text has 200 characters without a space
- WHEN it is shown
- THEN nothing in it is wider than the container

#### Scenario: Line without links

- GIVEN the lines `[**a** b](https://a.example/x)`, `https://g.example`, `![a shot](https://a.example/a.png)`, `[](https://a.example/x)` and `[c](javascript:alert(1))`
- WHEN each is shown without links
- THEN the texts are "a b" with "a" in bold, "https://g.example", "a shot", "https://a.example/x" and `[c](javascript:alert(1))`
- AND there is no link and no image

### Requirement: Text of Markdown

A whole Markdown text SHALL show its paragraphs, bullet and numbered lists, nested lists, quotes, code blocks, tables, dividing lines and headings as such. A text that has a hidden character SHALL be shown whole as it is written instead, as "Hidden characters in Markdown" says. A numbered list SHALL start with its own first number. A new line inside a paragraph SHALL be a line break, as in a comment on GitHub. Inside a paragraph, an item, a heading and a cell the rules of "Line of Markdown" SHALL hold. HTML and every other construct without a rule SHALL be shown as text as it is written, and an image SHALL NOT be loaded. A text that is empty or has only white space that is not a hidden character SHALL show nothing.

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
