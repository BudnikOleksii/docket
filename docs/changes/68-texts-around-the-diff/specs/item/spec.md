# Item

## ADDED Requirements

### Requirement: Address with a hidden character

The page SHALL show the name and the number that it takes from its own address with the code in the place of each hidden character: as a mark in a heading or a sentence, and as plain text in the title of the browser tab and in the label of the skeleton. It SHALL ask the API for the address as it is.

#### Scenario: Title of the tab

- GIVEN an API that does not know this item
- WHEN the user opens `/owner/super%E2%80%AEtool/229` in English
- THEN the title of the tab is "Docket: superU+202Etool #229"
- AND the main heading reads "Docket does not know superU+202Etool #229", with the code in a mark

#### Scenario: Label of the skeleton

- GIVEN the API has not answered yet
- WHEN the user opens the page of the number `22`, U+200B, `9` in English
- THEN the status has the name "Loading #22U+200B9"

## MODIFIED Requirements

### Requirement: Texts of GitHub on the page

The API SHALL return titles, paths and lines of a diff as they are, with one exception: the character U+0000, which the database cannot store, becomes U+FFFD. The page SHALL show them as plain text and mark them with `lang="en"`. In the paths and the diff of a file it SHALL show a mark in the place of each hidden character, as "Hidden characters in a diff file" of the design system says. In every other text of GitHub it SHALL do so as "Hidden characters in a text" and "Hidden characters in Markdown" say: in titles, also the one of the pull request of an issue, in the ids, paths and names of a reason, in questions and their headings, in names of specs, in the texts of the review and their proofs, in deviations, and in the comment of an agent. Nothing SHALL interpret the HTML or Markdown in a title, a path, a name or a line of a diff.

#### Scenario: HTML in a changed line

- GIVEN a pull request in whose diff the line `<img src=x onerror=alert(1)> **bold** &amp;` was added
- WHEN its page is shown in Ukrainian
- THEN the line is shown exactly like this inside an element with `lang="en"`, and the page has no such image

#### Scenario: A character that cannot be stored

- GIVEN a live repository with a diff that has U+0000 in a line
- WHEN the item is requested
- THEN the repository has no failure, and the line has U+FFFD in its place

#### Scenario: Hidden character in the title of each page

- GIVEN an open pull request, a merged pull request and an open issue, each with U+202E in its title, once with a reason and once without
- WHEN their pages are shown
- THEN the title has the mark "U+202E" inside an element with `lang="en"` each time, and the character is nowhere in the page

#### Scenario: Hidden character in a reason on the page

- GIVEN an open pull request with "approval needed" for the directory `a`, U+200B, `b`, a merged one with "differs from the story" for the id `A`, U+200B, `2` and with "a user can notice it" for the spec `c`, U+200B, `d`, and an open issue with "agent stopped" for the id `A`, U+200B, `2`
- WHEN their pages are shown in English, and in Ukrainian
- THEN each of these ids, paths and names has the mark "U+200B" in the reason, and `cU+200Bd` also in the list of changed specs
- AND the words around them are those of a reason without a hidden character

#### Scenario: Hidden character in a question on the page

- GIVEN a merged pull request with U+200B in a question and in its heading
- WHEN its page is shown
- THEN both have the mark "U+200B"

#### Scenario: Hidden character in a deviation

- GIVEN an open issue whose open deviation has U+200B in its id, its text and its reason, and whose pull request has U+200B in its title
- WHEN its page is shown
- THEN each of the four places has the mark "U+200B"

#### Scenario: Characters in a report

- GIVEN a report with U+000D and U+000A as the line break, with "⚠️", "👩‍💻", U+200B in a sentence and `a`, U+200D, `b`
- WHEN it is shown on the page of an open issue, and on the page of an open pull request
- THEN the whole report is as it is written, without Markdown, with exactly two marks, "U+200B" and "U+200D"
- AND both emoji are unchanged, and its line breaks are those of the same report with U+000A

### Requirement: Texts of the review

The page SHALL show the text and the note of an item and a proof of another form exactly as the answer has them, also a text that the review cut, except that each hidden character is a mark, as "Hidden characters in a text" of the design system says. They SHALL be plain text inside an element with `lang="en"`. The id of an item and the path of a proof SHALL have the same marks. Nothing SHALL interpret the HTML or Markdown in them.

#### Scenario: A cut text

- GIVEN an item whose text ends with "nothing is cut off or scrolls…"
- WHEN the page is shown
- THEN the whole text with its "…" is visible, and the list has the link to the review

#### Scenario: HTML in an item

- GIVEN an item whose text, note and proof are `<img src=x onerror=alert(1)> **bold** &amp;`
- WHEN the page is shown in Ukrainian
- THEN each is shown exactly like this inside an element with `lang="en"`, and the page has no such image

#### Scenario: Hidden character in a requirement

- GIVEN an item with U+200B in its id, its text, its note, a proof that is a place in a file and a proof of another form
- WHEN it is shown on the page of an open pull request, and as a deviated item on the page of a merged one
- THEN each of the five places has the mark "U+200B", and the place links to the address of the answer
