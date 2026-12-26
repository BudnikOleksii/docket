# Queue

## MODIFIED Requirements

### Requirement: Texts from GitHub on the screen

Titles, questions, sentences of reports and names of specs SHALL be shown in their own language and marked with `lang="en"`, whatever the language of the screen. A question and the sentence of a report SHALL be a line of Markdown, as the design system describes it. Everything else SHALL be plain text, in which nothing interprets HTML or Markdown. In all of them, and in the ids and paths of a reason, each hidden character SHALL be a mark with its code, as "Hidden characters in a text" and "Hidden characters in Markdown" of the design system say.

#### Scenario: Ukrainian screen

- GIVEN a browser in Ukrainian
- WHEN a row with a question, a row without one and an open quiet line are shown
- THEN the question, the titles of the pull requests and the names of the specs are inside elements with `lang="en"`
- AND the Ukrainian words around them are not

#### Scenario: Markdown in a question on the screen

- GIVEN the recorded #195, whose first question starts with `**View by category:**`
- WHEN its row is shown
- THEN "View by category:" is bold and the detail line has no asterisk

#### Scenario: HTML in a question on the screen

- GIVEN a row whose first question is `<img src=x onerror=alert(1)> **bold**`
- WHEN it is shown
- THEN the detail line contains `<img src=x onerror=alert(1)>` as text and "bold" in bold, and the page has no such image

#### Scenario: Markdown in a title

- GIVEN a row without a question whose pull request has the title `fix: **bold** <b>x</b>`
- WHEN it is shown
- THEN the detail line contains exactly this text

#### Scenario: Hidden character in a title

- GIVEN a waiting card, a row of a merged pull request without a question and a quiet pull request, each with U+202E in its title
- WHEN the queue is shown and the quiet line is open
- THEN each title has the mark "U+202E" inside an element with `lang="en"`, and the character is nowhere in the page
- AND the name of the link of the quiet pull request has the code in the place of the character

#### Scenario: Hidden character in a reason

- GIVEN cards with "approval needed" for the directory `a`, U+200B, `b`, with "deviation to accept" and with "agent stopped" for the id `A`, U+200B, `2`, and rows with "differs from the story" for the same id and with "a user can notice it" for the spec `c`, U+200B, `d`
- WHEN they are shown in English, and in Ukrainian
- THEN each of these ids, paths and names has the mark "U+200B"
- AND the words around them are those of a reason without a hidden character

#### Scenario: Hidden character in a question and in a sentence

- GIVEN a row whose first question is `**a`, U+200B, `b** c`, and a card whose report sentence is `See [x`, U+200B, `y](https://a.example/x)`
- WHEN they are shown
- THEN the question reads "**aU+200Bb** c" and the sentence "See [xU+200By](https://a.example/x)", each with the code in a mark
- AND nothing in them is bold, and the sentence has no link of its own

#### Scenario: Emoji in a title

- GIVEN a card with the title "⚠️ 👩‍💻"
- WHEN it is shown
- THEN the title is unchanged and has no mark
