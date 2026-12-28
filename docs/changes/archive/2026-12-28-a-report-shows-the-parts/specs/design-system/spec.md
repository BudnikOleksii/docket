## MODIFIED Requirements

### Requirement: Line of Markdown

A line of Markdown SHALL show bold, italic and code as such, also inside each other and inside the text of a link. A link and a bare address SHALL be a link only when the address is an absolute `http` or `https` one. An image SHALL be a link to its address with its description as the text, under the same rule, and SHALL NOT be loaded. An image inside a link SHALL be only its description and its title. A link or an image without a text SHALL show its address. The title of a link or an image SHALL stand behind these words in parentheses, as plain text that is not a part of the link; the title of an image inside a link SHALL stand behind the description of that image, inside the link. When such a link has no text, its address SHALL be followed by the titles of its images. A title that is empty or has only white space SHALL show nothing. In a title only a backslash before a mark of Markdown is left out; marks of Markdown and character references in it SHALL stay as they are written. Everything else, also HTML and a link with another address, SHALL be shown as text exactly as it is written, except that a backslash before a mark of Markdown is left out and that a character reference that is read as a hidden character is shown as its mark. A line that has a hidden character SHALL be shown whole as it is written, as "Hidden characters in Markdown" says. A long word or address SHALL wrap. The caller MAY ask for a line without links, for a place that is a link itself: what would be a link SHALL then be the same words as plain text, with the same titles and the marks of character references, and everything else SHALL stay as it is.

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

#### Scenario: Title of a link and of an image

- GIVEN the lines `[a](https://a.example/x "t") b`, `![a shot](https://a.example/a.png 't')` and `[](https://a.example/x (t))`
- WHEN each is shown
- THEN the texts are "a (t) b", "a shot (t)" and "https://a.example/x (t)"
- AND the links are "a", "a shot" and "https://a.example/x", without the title

#### Scenario: Title of an image inside a link

- GIVEN the lines `[![d](https://a.example/d.png "in")](https://d.example/y "out")` and `[![](https://a.example/d.png "in")](https://d.example/y "out")`
- WHEN each is shown
- THEN the texts are "d (in) (out)" and "https://d.example/y (in) (out)"
- AND each has one link to `https://d.example/y`, whose text is all but " (out)"

#### Scenario: Title in a line without links

- GIVEN the lines of the two scenarios above
- WHEN each is shown without links
- THEN the texts are the same as there, and there is no link

#### Scenario: Marks in a title

- GIVEN the line `[a](https://a.example/x "**b** \"c\" <i>d</i> &amp; &#x200b;")`
- WHEN it is shown
- THEN its text is `a (**b** "c" <i>d</i> &amp; &#x200b;)`, nothing is bold or italic, and there is no mark of a hidden character

#### Scenario: Title that adds nothing

- GIVEN the lines `[a](https://a.example/x "")`, `[a](https://a.example/x "  ")` and `[c](docs/f.md "t")`
- WHEN each is shown
- THEN the first two are "a" without parentheses, and the third is text exactly as it is written, with its title once

### Requirement: Text of Markdown

A whole Markdown text SHALL show its paragraphs, bullet and numbered lists, nested lists, quotes, code blocks, tables, dividing lines and headings as such. A text that has a hidden character SHALL be shown whole as it is written instead, as "Hidden characters in Markdown" says. A numbered list SHALL start with its own first number. A new line inside a paragraph SHALL be a line break, as in a comment on GitHub. All words behind the opening of a code block SHALL stand as one line of plain text, with their spaces as they are written, directly above the block, also when it is only the name of a language, and a block without such words SHALL have no such line. In these words only a backslash before a mark of Markdown is left out. When a row of a table has more cells than the head, also when the extra cell is empty, the whole table SHALL be shown as it is written, without columns; its line breaks SHALL stay and its long lines SHALL wrap. A `|` that a backslash escapes does not end a cell, and any other one does, also in code. Inside a paragraph, an item, a heading and a cell the rules of "Line of Markdown" SHALL hold. HTML and every other construct without a rule SHALL be shown as text as it is written, and an image SHALL NOT be loaded. A text that is empty or has only white space that is not a hidden character SHALL show nothing.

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

#### Scenario: Title in a text

- GIVEN a text with `[a](https://a.example/x "t")` in a paragraph, an item, a heading and a cell, and the paragraph `[b][r]` with the definition `[r]: https://b.example "u"` below it
- WHEN it is shown
- THEN each of the four places reads "a (t)", and the paragraph reads "b (u)"
- AND the definition is text as it is written

#### Scenario: Words of a code block

- GIVEN a code block that opens with ```` ```ts title="a" **b** &amp; ````, one that opens with ```` ```ts ````, and one that opens with `~~~ts` and is never closed, each also in an item and in a quote
- WHEN each is shown
- THEN directly above the block stands `ts title="a" **b** &amp;` in the first case and "ts" in the others, as plain text
- AND these words are not in the block, and its content is as it is written

#### Scenario: Code block without words

- GIVEN a code block that opens with ```` ``` ````, one with only spaces behind that, and one that is indented by four spaces
- WHEN each is shown
- THEN there is the block and no line above it

#### Scenario: Row with more cells than the head

- GIVEN a table with the head `| a | b |` and the rows `| **c** | d |` and `| e | f | g |`, by itself, in an item and in a quote
- WHEN each is shown
- THEN the whole table is text as it is written, with its pipes, its asterisks, its line of dashes and its line breaks, and there is no table and nothing is bold
- AND a second table in the same text, whose rows fit its head, is a table

#### Scenario: Cells of a row

- GIVEN a table with one head cell and one of these rows: `| c \| d |`, `` | `c\|d` | ``, `c`; and with one of these: `| c \| d | e |`, `` | `c\|d` | e | ``, `` | `c|d` | ``, `| c \\| d |`, `| c | |`, `c | d`
- WHEN each is shown
- THEN each of the first three is a table, with "c | d", "c|d" in code and "c" in its cell
- AND each of the others is text as it is written
- AND the row `` | `c|d` | `` under a head of two cells is a table, with "`c" and "d`" as the text of its cells

#### Scenario: Row with fewer cells than the head

- GIVEN a table with the head `| a | b |` and the row `| c |`
- WHEN it is shown
- THEN it is a table, and the second cell of the row is empty

#### Scenario: Look of the three parts

- GIVEN a container 380 px wide and a text with a title, with words of a code block and with a table that is shown as it is written, each with a word of 200 characters
- WHEN it is shown in each theme
- THEN each of the three wraps inside the container, and nothing but the content of a code block is wider
- AND the words of the code block have the font of code, show several spaces in a row as several, and stand above the block, outside its background
