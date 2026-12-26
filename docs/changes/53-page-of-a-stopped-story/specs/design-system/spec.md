# Design system

## MODIFIED Requirements

### Requirement: Line of Markdown

A line of Markdown SHALL show bold, italic and code as such, also inside each other and inside the text of a link. A link and a bare address SHALL be a link only when the address is an absolute `http` or `https` one. An image SHALL be a link to its address with its description as the text, under the same rule, and SHALL NOT be loaded. An image inside a link SHALL be only its description. A link or an image without a text SHALL show its address. Everything else, also HTML and a link with another address, SHALL be shown as text exactly as it is written, except that a backslash before a mark of Markdown is left out. A long word or address SHALL wrap. The caller MAY ask for a line without links, for a place that is a link itself: what would be a link SHALL then be the same words as plain text, with their marks, and everything else SHALL stay as it is.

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

### Requirement: Page without barriers

The queue page and the pages of a pull request and of an issue SHALL have no axe violation and no sideways scroll, in both themes, both languages and at 1440 and 412 px.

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

#### Scenario: Recorded requirements

- GIVEN the recorded #231 with the folded requirements open
- WHEN its page is checked in each combination of theme, language and width
- THEN axe reports no violation
- AND the document is not wider than the window

#### Scenario: Recorded merge

- GIVEN the recorded #196
- WHEN its page is checked in each combination of theme, language and width
- THEN axe reports no violation
- AND the document is not wider than the window

#### Scenario: Recorded stopped story

- GIVEN the recorded #230
- WHEN its page is checked in each combination of theme, language and width
- THEN axe reports no violation
- AND the document is not wider than the window
