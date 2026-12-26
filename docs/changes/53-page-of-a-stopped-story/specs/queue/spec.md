# Queue

## MODIFIED Requirements

### Requirement: Cards of waiting items

The page `/` SHALL start with the waiting items, above the merged pull requests. The main heading SHALL give their number, and "Merged without you" SHALL be a section heading below them with the days as headings under it. Each item SHALL be one card in the order of the answer, with its number, its reason as the title, its title on GitHub in the detail line, and the time it waits. The title of the card SHALL be a link to the page of the pull request or the issue in Docket, whatever the reason is. For "agent stopped" the sentence of the report SHALL follow in quotes, as a line of Markdown without links, because the whole card is a link. When the answer names two or more repositories, the name of the repository SHALL stand before the number. A card SHALL offer no other action.

#### Scenario: The recorded cards

- GIVEN the recorded files and a browser in English whose clock shows 13:02 UTC on 2026-12-24
- WHEN the user opens `/`
- THEN the main heading is "2 wait for you"
- AND the first card has #229, "Approval needed: 325 lines of agent rules and scripts", linked to `/owner/supertool/229`, and "44 min"
- AND the second card has #230, "The agent stopped: A2 differs from the story", linked to `/owner/supertool/230`, the title of the issue, the sentence of the report in quotes with `A2` as code and without a backtick, and "20 min"
- AND "Merged without you" with its days stands below

#### Scenario: Number in the heading

- GIVEN answers with 1, 2 and 5 waiting items
- WHEN they are shown in English and in Ukrainian
- THEN the headings are "1 waits for you", "2 wait for you" and "5 wait for you", and "1 чекає на тебе", "2 чекають на тебе" and "5 чекають на тебе"

#### Scenario: The title of each waiting reason

- GIVEN cards with 104 lines of agent rules and scripts, a database migration and `.github/workflows`; with a deviation in B2 and B3; with a stopped agent without ids, with A2, and with A2 and B1; and with a question
- WHEN they are shown in English and in Ukrainian
- THEN the English titles are "Approval needed: 104 lines of agent rules and scripts, database migration, .github/workflows", "Deviation to accept: B2, B3", "The agent stopped", "The agent stopped: A2 differs from the story", "The agent stopped: A2, B1 differ from the story" and "Question to answer"
- AND the Ukrainian ones are "Потрібне схвалення: 104 рядки правил і скриптів агентів, міграції бази даних, .github/workflows", "Відхилення, яке треба прийняти: B2, B3", "Агент зупинився", "Агент зупинився: A2 відрізняється від story", "Агент зупинився: A2, B1 відрізняються від story" and "Питання чекає на твою відповідь"

#### Scenario: The time a card waits

- GIVEN items that wait for 30 seconds, 9 minutes, 2 hours and 40 minutes, 3 hours, and 2 days and 5 hours
- WHEN they are shown in English and in Ukrainian
- THEN the times are "just now", "9 min", "2 h 40 min", "3 h" and "2 d 5 h", and "щойно", "9 хв", "2 год 40 хв", "3 год" and "2 дн 5 год"

#### Scenario: Two repositories on the cards

- GIVEN an answer that names `supertool` and `docket`
- WHEN the waiting item #12 of `docket` is shown
- THEN its number reads "docket #12"

#### Scenario: Texts of GitHub on a card

- GIVEN a browser in Ukrainian and a stopped item whose title and report sentence contain `<img src=x onerror=alert(1)>`
- WHEN its card is shown
- THEN both texts are shown exactly as they are, inside elements with `lang="en"`, and the page has no such image

#### Scenario: Before the first answer

- GIVEN the API has not answered yet, or the first answer failed
- WHEN the user opens `/`
- THEN the main heading is "Queue", and nothing says how many items wait

#### Scenario: Where a card leads

- GIVEN a pull request with each of the four reasons, and an issue with "agent stopped" and one with "question to answer"
- WHEN their cards are shown
- THEN each links to `/<owner>/<repository>/<number>` in Docket

#### Scenario: Markdown in the sentence of a report

- GIVEN a stopped item with the report sentence ``**Stop:** *read* [the plan](https://a.example/x) for `A2`.``
- WHEN its card is shown
- THEN the sentence reads "Stop: read the plan for A2.", with "Stop:" bold, "read" italic and "A2" as code
- AND the only link of the card is its title

### Requirement: Texts from GitHub on the screen

Titles, questions, sentences of reports and names of specs SHALL be shown in their own language and marked with `lang="en"`, whatever the language of the screen. A question and the sentence of a report SHALL be a line of Markdown, as the design system describes it. Everything else SHALL be plain text, in which nothing interprets HTML or Markdown.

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
