# Design system

## Purpose

Themes, language and the behaviour of the shared components: what every page of Docket has in common, whatever it shows.

## Requirements

### Requirement: Title of the tab

The title of the browser tab SHALL say in the language of the page what the page is. The queue page SHALL have the title "Docket: attention queue" in English and "Docket: черга уваги" in Ukrainian. When nobody chose a language and the browser asks only for languages that Docket does not have, the title SHALL be the English one.

#### Scenario: English browser

- GIVEN a browser whose language is English (`en-US`)
- WHEN the user opens `/`
- THEN the title of the tab is "Docket: attention queue"

#### Scenario: Ukrainian browser

- GIVEN a browser whose language is Ukrainian (`uk-UA`)
- WHEN the user opens `/`
- THEN the title of the tab is "Docket: черга уваги"

#### Scenario: Browser language that Docket does not have

- GIVEN a browser whose only language is German (`de-DE`)
- WHEN the user opens `/`
- THEN the title of the tab is "Docket: attention queue"

#### Scenario: Chosen language in the title

- GIVEN a browser whose only language is German (`de-DE`), and the settings
- WHEN the user chooses "Українська"
- THEN the title of the tab is "Docket: налаштування" at once, and "Docket: черга уваги" on the queue

### Requirement: Theme

Every page SHALL have a light and a dark theme with the colours of the design system. The theme SHALL follow the system as long as the user has not chosen the light or the dark one, and `data-theme="light"` or `data-theme="dark"` on `html` SHALL fix it whatever the system says.

#### Scenario: The theme follows the system

- GIVEN `html` has no `data-theme`
- WHEN the user opens `/` with a system in the light theme, and then with a system in the dark theme
- THEN the page background is `#f5f6f8` in the first case and `#101319` in the second

#### Scenario: The dark theme is fixed

- GIVEN a system in the light theme
- WHEN `html` has `data-theme="dark"`
- THEN the page background is `#101319`

#### Scenario: The light theme is fixed

- GIVEN a system in the dark theme
- WHEN `html` has `data-theme="light"`
- THEN the page background is `#f5f6f8`

### Requirement: Contrast of the colours

In both themes a text colour SHALL have a contrast of at least 4.5:1 on every background it is meant for, and the border colour of a control SHALL have at least 3:1 on every background a control may stand on.

#### Scenario: Text on its backgrounds

- GIVEN the colour tokens of one theme
- WHEN the contrast of each text colour with each of its backgrounds is computed
- THEN every value is at least 4.5:1, in the light and in the dark theme

#### Scenario: Border of a control

- GIVEN the colour tokens of one theme
- WHEN the contrast of the control border with the page background, the surface and the surface container is computed
- THEN every value is at least 3:1, in the light and in the dark theme

### Requirement: Fonts

Text SHALL be set in IBM Plex Sans (400 and 600), and commits, paths and code in IBM Plex Mono (400), both for Latin and Cyrillic letters. The app SHALL serve the font files itself, and opening a page SHALL send no request to another origin.

#### Scenario: Ukrainian page

- GIVEN a browser whose language is Ukrainian (`uk-UA`)
- WHEN the user opens `/`
- THEN the Cyrillic file of IBM Plex Sans is loaded from the origin of the app
- AND no request goes to another origin

#### Scenario: Every face is there

- GIVEN a page with Latin and Ukrainian text in IBM Plex Sans 400 and 600 and in IBM Plex Mono 400
- WHEN its fonts have loaded
- THEN the Latin and the Cyrillic face of each of the three are loaded, and no other weight is declared

### Requirement: Typography

Typography SHALL offer the looks title (28 px), section (18 px), card title (16 px), text (14 px), and note and code (both 13 px). On a window narrower than 600 px the title SHALL be 24 px. The look and the HTML element SHALL be chosen separately.

#### Scenario: Five sizes

- GIVEN a window 1440 px wide
- WHEN each look is shown
- THEN its font size is 28, 18, 16, 14, 13 and 13 px, in the order above

#### Scenario: Title on a narrow window

- GIVEN a window 412 px wide
- WHEN the title look is shown
- THEN its font size is 24 px

#### Scenario: A heading that looks like a card title

- GIVEN Typography with the look card title and the element `h2`
- WHEN it is shown
- THEN it is a heading of level 2
- AND its font size is 16 px

### Requirement: Button

A button SHALL have the variant primary or outline and SHALL be at least 36 px high, and at least 44 px on a window narrower than 1024 px. With an address it SHALL be a link with the same look. A disabled button SHALL look disabled. A button MAY be disabled in a way that keeps the focus: it SHALL look the same, assistive technology SHALL get it as disabled, and it SHALL do nothing. A button with the keyboard focus SHALL have a visible ring.

#### Scenario: Height on a wide window

- GIVEN a window 1024 px wide
- WHEN a button and a link that looks like a button are shown, in both variants
- THEN each is at least 36 px high

#### Scenario: Height on a narrow window

- GIVEN a window 1023 px wide
- WHEN a button and a link that looks like a button are shown, in both variants
- THEN each is at least 44 px high

#### Scenario: A button that is a link

- GIVEN a button with an address
- WHEN it is shown
- THEN assistive technology finds a link with that address and no button

#### Scenario: A button that acts

- GIVEN a button without an address
- WHEN the user clicks it, or presses Enter or Space on it
- THEN its action runs once each time

#### Scenario: A disabled button

- GIVEN a disabled button in each variant
- WHEN they are shown
- THEN each has half the opacity and the pointer says that it cannot be pressed

#### Scenario: Keyboard focus

- GIVEN a button
- WHEN the user moves the focus to it with Tab
- THEN it has a solid ring 2 px wide, 2 px away from its border

#### Scenario: Disabled with the focus

- GIVEN a button with the focus that becomes disabled and keeps the focus, in each variant
- WHEN the user clicks it and presses Enter and Space on it
- THEN its action does not run, and it still has the focus and its ring
- AND it has half the opacity, the pointer says that it cannot be pressed, and assistive technology gets it as disabled

### Requirement: Badge

A badge SHALL have one of the tones neutral, waiting, good and bad, or be the variant "claim", which has a dashed outline and no fill. A badge SHALL always contain text, so that its colour is not the only sign.

#### Scenario: Tones

- GIVEN a badge of each tone
- WHEN they are shown
- THEN each has a different background
- AND none has a dashed outline

#### Scenario: Claim

- GIVEN a badge of the variant "claim"
- WHEN it is shown
- THEN its outline is dashed and its background is transparent

### Requirement: Disclosure

A disclosure SHALL hide its content until it is opened, SHALL open and close with the mouse and with the keyboard, and SHALL show its state with a mark that changes its direction. It SHALL tell assistive technology whether it is open. It is closed at first unless the page asks for an open one. The page SHALL also be able to open it after it was shown; the user can then close it as any other.

#### Scenario: Mouse

- GIVEN a closed disclosure
- WHEN the user clicks its label, and then clicks it again
- THEN the content is visible after the first click and hidden after the second

#### Scenario: Keyboard

- GIVEN a closed disclosure
- WHEN the user moves the focus to it with Tab and presses Enter, and then Space
- THEN the content is visible after Enter and hidden after Space
- AND the focus stays on its label

#### Scenario: State

- GIVEN a closed disclosure
- WHEN the user opens it
- THEN its state for assistive technology changes from collapsed to expanded
- AND its mark points down instead of to the right

#### Scenario: Open at first

- GIVEN a disclosure that the page asks to be open
- WHEN it is shown
- THEN its content is visible without an action

#### Scenario: Opened by the page later

- GIVEN a closed disclosure that is already shown
- WHEN the page opens it, and the user then clicks its label
- THEN its content is visible after the first and hidden after the second

### Requirement: Alert

An alert SHALL show a text in the tone success, warning or error and MAY have one button. Assistive technology SHALL get a success and a warning as a status and an error as an alert. The text and the border of the button SHALL have the text colour of the tone.

#### Scenario: Three tones

- GIVEN an alert of each tone
- WHEN they are shown
- THEN their backgrounds differ
- AND the success and the warning have the role `status` and the error the role `alert`

#### Scenario: Button of an alert

- GIVEN an alert with a button
- WHEN the user presses the button
- THEN its action runs once
- AND the border of the button has the colour of the text of the alert

### Requirement: Skeleton

A skeleton SHALL be a filled bar in the place of a text that is still loading, hidden from assistive technology. It SHALL NOT move when the system asks for reduced motion.

#### Scenario: Placeholder

- GIVEN a skeleton
- WHEN it is shown
- THEN it has a height and a fill, and assistive technology does not find it

#### Scenario: Reduced motion

- GIVEN a system that asks for reduced motion
- WHEN the queue page shows its skeleton
- THEN the skeleton has no animation

### Requirement: Page without barriers

The queue page, the pages of a pull request and of an issue and the settings page SHALL have no axe violation and no sideways scroll, in both themes, both languages and at 1440 and 412 px.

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

#### Scenario: Recorded settings

- GIVEN the recorded data
- WHEN `/settings` is checked in each combination of theme, language and width
- THEN axe reports no violation
- AND the document is not wider than the window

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

### Requirement: Decision panel

A decision panel SHALL hold the action of a page next to its content. From 1024 px on it SHALL be a column of 320 px beside the content and stay in view below the top bar while the content scrolls. Below 1024 px it SHALL be a bar over the whole width at the bottom of the window, without the explanation of the action. The bar SHALL have its own place below the content, so that at the end of the page it covers no text, and a control of the content that gets the focus from the keyboard SHALL be visible above it.

#### Scenario: Beside the content

- GIVEN a window 1024 px wide and content that is higher than the window
- WHEN the user scrolls to the middle and to the end of the content
- THEN both times the whole panel is in the window, to the right of the content and below the top bar

#### Scenario: Bar at the bottom

- GIVEN a window 1023 px wide with the same content
- WHEN it is shown, and when the user scrolls to its end
- THEN both times the panel is at the bottom of the window, over its whole width and without the explanation
- AND at the end the last line of the content is above it

#### Scenario: Focus above the bar

- GIVEN a window 412 px wide and content with many links
- WHEN the user moves through them with Tab
- THEN each link with the focus is wholly above the bar

#### Scenario: A long message in the bar

- GIVEN a window of 412 × 915 px and the longest message of an approval that failed, in Ukrainian
- WHEN the bar is shown
- THEN it takes at most half of the height of the window, and there is no sideways scroll

### Requirement: Text field

A text field of several lines SHALL have a visible label that is its name, a border with a contrast of at least 3:1, and a visible focus, in both themes. It SHALL grow in height only. A note about its text SHALL be its description. A field that cannot be changed for now SHALL keep the focus and stay readable.

#### Scenario: Label and note

- GIVEN a text field with a label and a note about a text that is not valid
- WHEN assistive technology reads it
- THEN its name is the label, its description is the note, and it is marked as not valid

#### Scenario: Long words

- GIVEN a field 280 px wide with one word of 200 letters
- WHEN it is shown in both themes
- THEN the word is wrapped, and there is no sideways scroll

#### Scenario: Not changeable for now

- GIVEN a field with the focus that becomes read only
- WHEN the user types
- THEN the text stays the same, and the field still has the focus

### Requirement: Text field of one line

A text field of one line SHALL look like the one of several lines and follow its rules for the label, the note, the border, the focus and a field that cannot be changed for now. It SHALL be at least 36 px high, and at least 44 px on a window narrower than 1024 px. A line break SHALL NOT get into its text.

#### Scenario: Label and note of one line

- GIVEN a field of one line with a label and a note about a text that is not valid
- WHEN assistive technology reads it
- THEN its name is the label, its description is the note, and it is marked as not valid

#### Scenario: Not changeable line

- GIVEN a field of one line with the focus that becomes read only
- WHEN the user types
- THEN the text stays the same, and the field still has the focus

#### Scenario: Height and long text

- GIVEN windows 1024 and 1023 px wide, in both themes, and a field of one line with 300 letters
- WHEN it is shown
- THEN it is at least 36 px and at least 44 px high, and there is no sideways scroll of the page

### Requirement: Dialog

A dialog SHALL lie above the page with a name and a button that closes it. While it is open, the page behind it SHALL NOT be reachable with the keyboard, the pointer or assistive technology. It SHALL close with its button and with Escape. The focus SHALL go into it when it opens, to the control that the caller names, and back to the control that had it before when it closes.

#### Scenario: Focus in and out

- GIVEN a page with a button that opens a dialog with a text field
- WHEN the user opens it with Enter, and closes it once with Escape and once with its button
- THEN the field has the focus while it is open, and the button on the page has it after each close

#### Scenario: Only the dialog

- GIVEN an open dialog
- WHEN the user moves on with Tab many times
- THEN no control of the page behind it gets the focus

#### Scenario: Narrow and low window

- GIVEN a dialog with a long text, a long message and a button, in a window of 412 × 500 px and in both themes
- WHEN it is shown
- THEN it is wholly inside the window, its content scrolls inside it, there is no sideways scroll and axe finds no violation

### Requirement: Checkbox

A checkbox SHALL take its name from a text of the page that the caller points to. Its area for the pointer SHALL be at least 36 by 36 px, and at least 44 by 44 px on a window narrower than 1024 px. It SHALL change with a click and with Space, and with the keyboard focus it SHALL have a visible ring. Its border and its mark SHALL have a contrast of at least 3:1 in both themes.

#### Scenario: Name and state

- GIVEN a checkbox that is not ticked and points to the text "First question"
- WHEN the user clicks it, and then presses Space on it
- THEN assistive technology gets a checkbox with the name "First question", first ticked and then not ticked
- AND its action runs once each time, with the new state

#### Scenario: Two widths

- GIVEN windows 1024 and 1023 px wide
- WHEN a checkbox is shown
- THEN its area for the pointer is at least 36 by 36 px, and at least 44 by 44 px

#### Scenario: Keyboard focus of a checkbox

- GIVEN a ticked checkbox and one that is not, in each theme
- WHEN the user moves the focus to them with Tab
- THEN each has a visible ring

### Requirement: Links of the top bar

The top bar of every page SHALL have a navigation with the links "Queue" and "Settings" ("Черга" and "Налаштування"), in this order, after the name "Docket" and before the age of the data. They SHALL be there also while a page loads, when the API does not answer and when an item is not known. The link of the open screen SHALL be marked for the eye by more than its colour and for assistive technology with `aria-current`: `page` on the queue and on the settings. The page of a pull request or of an issue belongs to the queue, so "Queue" SHALL be marked there, with the value `true`. The other link SHALL have no mark.

The way over the links SHALL keep the queue as the user left it, as the link back on the page of an item does. Only after a repository was added or removed the queue SHALL load again instead. The settings SHALL start at their top.

On a window 412 px wide each link SHALL stay on one line and be at least 44 px high, the bar SHALL be as high as on a wide window, and nothing SHALL be cut off.

#### Scenario: To the settings and back

- GIVEN the queue
- WHEN the user clicks "Settings" and then "Queue"
- THEN first `/settings` is open and only "Settings" is marked, with `aria-current="page"`
- AND then `/` is open and only "Queue" is marked, with `aria-current="page"`

#### Scenario: Page of an item

- GIVEN the page of #229
- WHEN the user looks at the top bar, clicks "Settings", goes back with the button of the browser and clicks "Queue"
- THEN on the page of #229 only "Queue" is marked, with `aria-current="true"`
- AND the links open `/settings` and `/`

#### Scenario: The words

- GIVEN a browser in English, and one in Ukrainian
- WHEN the user opens the queue, the page of an item and the settings
- THEN each has the links "Queue" and "Settings", and "Черга" and "Налаштування"

#### Scenario: Without data

- GIVEN an API that has not answered yet, and one that answers with an error
- WHEN the user opens the queue, the page of an item and the settings
- THEN each has both links, and no age

#### Scenario: The queue keeps its place

- GIVEN the recorded queue in a low window, scrolled down, with an open quiet line
- WHEN the user clicks "Settings" and then "Queue"
- THEN the settings start at their top
- AND the quiet line is open and the queue is at the same scroll position as before

#### Scenario: Narrow window

- GIVEN a window 412 px wide, the Ukrainian words and the age "Оновлено 22 хвилини тому"
- WHEN the top bar is shown
- THEN each link is on one line and at least 44 px high, and the whole age is readable
- AND the bar is as high as in a window 1440 px wide, and the document is not wider than the window

### Requirement: Choice of the theme and the language

The page `/settings` SHALL have below the repositories the group "Theme" ("Тема") with the options "System", "Light" and "Dark" ("Системна", "Світла" and "Темна"), and below it the group "Language" ("Мова") with the options "English" and "Українська", which have these names in both languages and are marked with their own `lang`. Both groups SHALL be there whatever the state of the repositories is, also while they load and when the API does not answer.

A choice SHALL work at once, without a reload, on every screen of the tab: the colours, all texts of Docket, the dates and the numbers, the title of the tab and the `lang` of `html`. It SHALL keep the focus on the chosen option. It SHALL stay after a reload and in a tab that is opened later. A choice of one kind SHALL NOT change the other.

Without a choice the theme SHALL be "System" and the language the first one of the browser that Docket has, or English; the group SHALL mark the option that is in use. "System" SHALL follow the system again. A stored value that Docket does not know or cannot read SHALL count as no choice.

#### Scenario: The groups and their words

- GIVEN a browser in English, and one in Ukrainian, where nothing was chosen
- WHEN the user opens `/settings`
- THEN the groups are "Theme" with "System", "Light" and "Dark", and "Language", and "Тема" with "Системна", "Світла" and "Темна", and "Мова"
- AND "System" and "English" are chosen, and "Системна" and "Українська"
- AND the option "English" has `lang="en"` and "Українська" has `lang="uk"` in both

#### Scenario: Choice without the repositories

- GIVEN an API that has not answered yet, one that answers with an error, and an empty list
- WHEN the user opens `/settings`
- THEN each has both groups, and a choice works

#### Scenario: Dark on a light system

- GIVEN a system in the light theme, and the settings
- WHEN the user chooses "Dark"
- THEN the page background is `#101319` at once, and also on the queue and on the page of #229
- AND after a reload the background is still `#101319` and "Dark" is chosen

#### Scenario: Light on a dark system

- GIVEN a system in the dark theme, and the settings
- WHEN the user chooses "Light" and reloads the page
- THEN the page background is `#f5f6f8` and "Light" is chosen

#### Scenario: Back to the system

- GIVEN a system in the light theme, and the chosen theme "Dark"
- WHEN the user chooses "System"
- THEN `html` has no `data-theme` and the page background is `#f5f6f8`, also after a reload
- AND when the system changes to the dark theme, the background is `#101319`

#### Scenario: Another language

- GIVEN a browser in English, and the settings with the recorded data
- WHEN the user chooses "Українська"
- THEN at once the main heading is "Налаштування", the entry of the repository says when it was read in Ukrainian, `html` has `lang="uk"`, and "Українська" has the focus
- AND the queue has the main heading and the dates in Ukrainian
- AND after a reload the page is still in Ukrainian

#### Scenario: Both choices

- GIVEN the chosen theme "Dark"
- WHEN the user chooses "Українська" and reloads the page
- THEN the page is dark and in Ukrainian

#### Scenario: Two tabs

- GIVEN two open tabs, and "Українська" chosen in the first
- WHEN the user chooses "Dark" in the second, which was not loaded again, and reloads both
- THEN both are dark and in Ukrainian

#### Scenario: Unknown stored value

- GIVEN a browser in English with a system in the light theme, and a stored theme and language that Docket does not have
- WHEN the user opens `/settings`
- THEN the page is light and in English, "System" and "English" are chosen, and a new choice works and stays after a reload

### Requirement: No flash of another theme

A page SHALL be drawn in the chosen theme from the start. The theme SHALL be on `html` before the first content is drawn, without waiting for the app, the API or any other file.

#### Scenario: The app has not started

- GIVEN a system in the light theme and the chosen theme "Dark", and the reverse with "Light"
- WHEN the user opens `/` and no script file of the app has arrived yet
- THEN the page background is already `#101319`, and `#f5f6f8` in the reverse case

#### Scenario: Nothing to fix

- GIVEN the chosen theme "System", no choice, or a stored theme that Docket does not have
- WHEN the user opens `/` and no script file of the app has arrived yet
- THEN `html` has no `data-theme`, and no error is thrown

### Requirement: Choice without storage

When the browser does not allow Docket to store anything, or a write fails, a choice SHALL work on every screen until the page is reloaded. After the reload what is stored SHALL count again, and without a stored choice the system and the browser SHALL decide. The page SHALL throw no error, and everything else SHALL work as with storage.

#### Scenario: Storage is blocked

- GIVEN a browser in English with a system in the light theme that throws an error whenever `localStorage` or `sessionStorage` is touched
- WHEN the user chooses "Dark" and "Українська" and opens the queue and the page of #229
- THEN each is dark and in Ukrainian
- AND after a reload the page is light and in English
- AND no error reaches the page

#### Scenario: Nothing chosen without storage

- GIVEN the same browser
- WHEN the user opens the queue
- THEN it is light and in English, and no error reaches the page

#### Scenario: Only the write fails

- GIVEN the stored theme "Light", and storage that can be read and refuses every write
- WHEN the user chooses "Dark" and opens the queue
- THEN the queue is dark
- AND after a reload the page is light

### Requirement: Group of choices

A group of choices SHALL show a visible name, which is its name for assistive technology, and its options, of which exactly one is chosen. All words SHALL come from the caller, and an option that the caller marks with a language SHALL carry it. The chosen option SHALL differ by more than its colour. The area for the pointer of an option SHALL include its words and SHALL be at least 36 px high, and at least 44 px on a window narrower than 1024 px. The group SHALL be one stop of Tab, the arrow keys SHALL choose the next and the previous option, and with the keyboard focus an option SHALL have a visible ring. The border and the mark of an option SHALL have a contrast of at least 3:1 in both themes. Long words SHALL wrap.

#### Scenario: Click on an option

- GIVEN the group "Theme" with "System", "Light" and "Dark", and "System" chosen
- WHEN the user clicks the words "Dark", and then clicks them again
- THEN assistive technology gets a group "Theme" with three radio buttons, and only "Dark" is chosen
- AND its action ran once, with this option

#### Scenario: Keyboard in a group

- GIVEN the same group
- WHEN the user moves to it with Tab and presses the arrow key down
- THEN "Light" is chosen, has the focus and has a visible ring
- AND the next Tab leaves the group

#### Scenario: Height of an option

- GIVEN windows 1024 and 1023 px wide, in each theme
- WHEN the group is shown
- THEN each option is at least 36 px high, and at least 44 px

#### Scenario: Long words of an option

- GIVEN a window 412 px wide and an option with a text longer than one line
- WHEN the group is shown
- THEN the whole text is readable and the document is not wider than the window

### Requirement: Failure of the API

When a request to the API fails, the page SHALL say what went wrong with one of these sentences. This SHALL hold for the queue, the page of an item, the list of repositories and the connection in the settings, and for approving, commenting, marking, creating an issue, and adding and removing a repository.

| What happened | English | Ukrainian |
|---|---|---|
| no connection, or no complete answer within the time limit | The API does not answer. | API не відповідає. |
| a complete answer with an error status and without a refusal that Docket knows for this request | The API answered with the error 500. | API відповів помилкою 500. |
| a complete answer with a success status that is not an answer to this request | The answer of the API cannot be read. | Відповідь API не вдалося прочитати. |

The number SHALL be the status of the answer. An answer that breaks off SHALL count as no answer, whatever its status is. A refusal that Docket knows SHALL keep its own message.

The page SHALL show nothing else of the failure: no text from the body of the answer, no address and no stack. It SHALL NOT conclude from the status what became of a change: what is not known without an answer SHALL be not known after an error too.

#### Scenario: The API gives no answer

- GIVEN an API that cannot be reached, one that takes the request and never answers, one that never ends its answer, and one that breaks the connection in the middle of an answer with the status 200 or 500
- WHEN the page sends a request and the time limit passes
- THEN each time the failure is "The API does not answer.", and "API не відповідає."

#### Scenario: The API answers with an error

- GIVEN an API that answers 400, 403, 404, 500 and 502, with an empty body, with HTML, with JSON without a code, with a code that Docket does not know for this request, and with a known code whose other parts are missing
- WHEN the page sends a request
- THEN each time the failure is "The API answered with the error 400.", and so on with the status of the answer

#### Scenario: The answer cannot be read

- GIVEN an API that answers 200 with broken JSON, with HTML, with an empty body, and with JSON that lacks what makes it an answer to this request
- WHEN the page reads the queue, an item, the list of repositories or the connection, or sends a change
- THEN each time the failure is "The answer of the API cannot be read.", and "Відповідь API не вдалося прочитати."

#### Scenario: Nothing of the error is shown

- GIVEN an API that answers the queue and a mark with 500 and a body with a message, an address and a stack
- WHEN the user opens the queue, and ticks a question on the page of an item
- THEN each message has the sentence with the error 500, and none of the three is on the page
