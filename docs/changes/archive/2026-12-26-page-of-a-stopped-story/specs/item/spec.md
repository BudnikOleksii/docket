# Item

## ADDED Requirements

### Requirement: Page of an open issue

The page `/:owner/:repo/:number` of an open issue SHALL show as its main heading the reason with the words of the card and below it the title of the issue, or only the title when it has no reason. It SHALL also show the repository with the number, the date and time since when it waits, in the time zone of the browser and only when it waits, its open pull request with its title when there is one, and a link to the issue on GitHub. The pull request SHALL be a link to its page in Docket. The title of the browser tab, the way back, the refresh, the width and what the page says about old data SHALL be as on the page of a pull request. The page SHALL only read.

#### Scenario: The recorded story on the page

- GIVEN the recorded files and a browser in the time zone `Europe/Kyiv`
- WHEN the user opens `/owner/supertool/230` in English, and in Ukrainian
- THEN the main heading is "The agent stopped: A2 differs from the story", and "Агент зупинився: A2 відрізняється від story"
- AND the page shows the title "The import screen reads well on a phone", "supertool #230" and "Waits since December 24 at 2:41 PM", and in Ukrainian "Чекає з 24 грудня о 14:41"
- AND "Pull request #231", in both languages, links to `/owner/supertool/231`, with the title of the pull request next to it
- AND "Open on GitHub", and "Відкрити на GitHub", links to `https://github.com/owner/supertool/issues/230`
- AND the title of the tab is "Docket: supertool #230", and there is no form and no button

#### Scenario: From the card to the page and back

- GIVEN the recorded queue in a low window, scrolled down so that the card of #230 is still visible
- WHEN the user opens the card, and goes back once with the link and once with the back button of the browser
- THEN the page of #230 starts at its top
- AND both times the queue is at the same scroll position as before

#### Scenario: An issue without a reason and without a pull request

- GIVEN an open issue that does not wait and has no pull request
- WHEN its page is shown
- THEN the main heading is its title, shown once, and the page says nothing about waiting and about a pull request

#### Scenario: Old data of an issue

- GIVEN stored data of 14:50 on December 24, in the time zone of the browser, and a repository with the failure `GITHUB_NOT_ANSWERING`
- WHEN the user opens the page of its open issue in English
- THEN the issue is shown, and above it stand "GitHub does not answer." and the date and time of the data

### Requirement: Open deviations on the page

The page of an open issue SHALL list, first below the head, each open deviation of the answer in its order, under the heading "What the story asked for". Each SHALL show the id, the text of the requirement and, marked as such, the reason the agent gave. The text SHALL be a line of Markdown and the reason a Markdown text, as the design system describes them, both inside an element with `lang="en"`. When the text is not known, the page SHALL say so in its place, with a link to the issue on GitHub. Without an open deviation there SHALL be no list and no heading for one.

#### Scenario: The recorded deviation on the page

- GIVEN the recorded files
- WHEN the user opens `/owner/supertool/230` in English, and in Ukrainian
- THEN the first section heading is "What the story asked for", and "Що просила story", with `A2` and its text below it
- AND the text starts with "Visual QA through docs/ai/knowledge/visual-qa.md in both themes", with the path as code
- AND under "Reason of the agent", and "Пояснення агента", stands "A2 is met with two differences." and a numbered list of two

#### Scenario: Text that is not known

- GIVEN an open issue with a deviation of `A1` whose text is not known and one of `B1` whose text is known
- WHEN its page is shown in English, and in Ukrainian
- THEN `A1` has "Docket does not know the text of this requirement.", and "Docket не знає тексту цієї вимоги.", with the link "Issue on GitHub", and "Issue на GitHub", to the issue
- AND `A1` has its reason, and `B1` has its text and its reason and not this sentence

#### Scenario: Deviation without a reason to wait

- GIVEN an open issue that does not wait and has an open deviation and no comment of an agent
- WHEN its page is shown
- THEN the deviation is shown, and there is no heading "What the agent says" and no sentence that nothing was found

### Requirement: Comment of the agent on the page

When the answer has a comment of an agent, the page SHALL show it in full under the heading "What the agent says", with its date and time in the time zone of the browser and a link to it on GitHub: on the page of an open issue below the deviations, on the page of an open pull request directly below the head and above every other section. The comment SHALL be a Markdown text, as the design system describes it, inside an element with `lang="en"`. Its headings SHALL stand below the heading of the section. Without a comment there SHALL be no such section.

#### Scenario: The recorded report on the page

- GIVEN the recorded files and a browser in the time zone `Europe/Kyiv`
- WHEN the user opens `/owner/supertool/230` in English, and in Ukrainian
- THEN below the deviation stands "What the agent says", and "Що каже агент", with "December 24 at 2:41 PM", and "24 грудня о 14:41"
- AND the report is there from "This story waits for the owner's decision on A2." to the paragraph about the state of #231, with a list of three options
- AND "Comment on GitHub", and "Коментар на GitHub", links to `https://github.com/owner/supertool/issues/230#issuecomment-8033233308`

#### Scenario: A question on the page

- GIVEN an open issue with `needs input`, the reason "question to answer" and a comment of an agent
- WHEN its page is shown in English
- THEN the main heading is "Question to answer", and under "What the agent says" stands the whole comment with its time and its link

#### Scenario: A stopped pull request on the page

- GIVEN an open pull request with the reason "agent stopped", a report, a file on a risky path and a review with an unclear item
- WHEN its page is shown
- THEN the section headings are, from top to bottom, "What the agent says" with the report, its time and its link, the group of the risky file, and "Requirements of the story"

#### Scenario: A question on the page of a pull request

- GIVEN an open pull request with the reason "question to answer" and a comment of an agent on the issue of its story
- WHEN its page is shown
- THEN the comment stands above the other sections, and its link leads to the comment on the issue

#### Scenario: Headings in a report

- GIVEN a report with the headings `# State` and `## CI`
- WHEN the page is shown
- THEN "State" is a heading of level 3 and "CI" one of level 4, below "What the agent says" of level 2

#### Scenario: Something dangerous in a report

- GIVEN a report `<img src=x onerror=alert(1)> **bold** [click](javascript:alert(1))`
- WHEN the page is shown in Ukrainian
- THEN it shows `<img src=x onerror=alert(1)>` and `[click](javascript:alert(1))` as text and "bold" in bold, inside an element with `lang="en"`
- AND the report adds no image and no link to the page

### Requirement: Nothing found on an open issue

When the answer for an open issue has neither an open deviation nor a comment of an agent, its page SHALL say that Docket found none, with a link to the issue on GitHub. It SHALL NOT say that there is none, because Docket does not read the comments of every issue.

#### Scenario: Stopped without a report

- GIVEN an open issue with the reason "agent stopped" without ids, without a deviation and without a comment of an agent
- WHEN its page is shown in English, and in Ukrainian
- THEN it says "Docket found no open deviation and no report or question of an agent.", and "Docket не знайшов ні відкритого відхилення, ні звіту чи питання агента."
- AND next to it is the link "Issue on GitHub", and "Issue на GitHub", and the page has no section heading

#### Scenario: An issue that does not wait on the page

- GIVEN an open issue without a reason, a deviation and a comment of an agent
- WHEN its page is shown
- THEN it says the same sentence with the same link

## MODIFIED Requirements

### Requirement: Open deviations of an issue

The answer for an open issue SHALL have each open deviation by the rules of the queue: its id, the text of the requirement and the reason the agent gave, as raw Markdown without the marker line. When the card names ids, these SHALL be the same ones in the same order. The text SHALL be the one the deviation was written for, also when the requirement has another place in the list now. When this text is not known, the answer SHALL say so and SHALL NOT give another text. When an id has several open deviations, the latest SHALL count. A comment by a login that is not in `humans` SHALL NOT count.

An empty list says only that Docket found no open deviation. Docket SHALL NOT read the comments of an issue that has neither a waiting label nor an open pull request, so its list is empty even when it has a deviation. The description of the list in the contract SHALL name this limit.

#### Scenario: The recorded deviation

- GIVEN the recorded files
- WHEN #230 is requested
- THEN it has one deviation, `A2`, whose text starts with "Visual QA through `docs/ai/knowledge/visual-qa.md` in both themes"
- AND its reason starts with "A2 is met with two differences." and has no marker line

#### Scenario: A reworded requirement

- GIVEN a stopped story with a deviation of `A1`, whose `A1` the owner reworded after it
- WHEN it is requested
- THEN the answer has `A1` with its reason, and says that the text is not known

#### Scenario: A requirement that moved

- GIVEN a stopped story with a deviation of `A2`, and an item that the owner inserted above it since then
- WHEN it is requested
- THEN the answer has `A2` with the text the deviation was written for, and not the text that is `A2` now

#### Scenario: Data without the text of the issue

- GIVEN a stopped story with a deviation that was stored before Docket kept the text of an issue
- WHEN it is requested while GitHub does not answer, and again when it answers
- THEN the first answer says that the text is not known, and the repository has the failure `GITHUB_NOT_ANSWERING`
- AND the second has the text

#### Scenario: Two deviations of one requirement

- GIVEN a stopped story with open deviations of `A2`, `B1` and `A2` again
- WHEN it is requested
- THEN the answer has `A2` with the reason of its latest deviation, then `B1`

#### Scenario: A stranger's deviation

- GIVEN a stopped story with a comment that looks like a deviation of `B1`, by a login that is not in `humans`
- WHEN it is requested
- THEN the answer has no deviation

#### Scenario: Comments that are not read

- GIVEN a live open issue without a waiting label and without an open pull request, with a deviation of `B1` in its comments
- WHEN it is requested
- THEN the answer has no deviation, and GitHub was not asked for the comments of the issue

### Requirement: Item that Docket does not know

The API SHALL answer 404 for everything that is neither an open issue nor an open or a merged pull request in the data of a repository it reads: another repository, an unknown number, a merge that is older than what Docket keeps, a pull request that was closed without a merge, a closed issue, or a number that is not a whole positive one. When Docket reads the repository, this answer SHALL carry the state of the repository. The page SHALL then say that Docket does not know the item, SHALL link back to the queue, and SHALL say what is wrong with the repository, or that it was not read yet, if that is so.

#### Scenario: Unknown items

- GIVEN the recorded files
- WHEN the items 999 and `abc` of `owner/supertool`, and 229 of `owner/other`, are requested
- THEN every answer is 404
- AND the ones of `owner/supertool` carry its state

#### Scenario: Closed and old pull requests

- GIVEN a pull request that was closed without a merge, and one that was merged 9 days ago
- WHEN each is requested
- THEN both answers are 404 and carry the state of the repository

#### Scenario: A closed issue

- GIVEN an issue that was open in the last answer and was closed since then
- WHEN it is requested after a minute
- THEN the answer is 404 and carries the state of the repository

#### Scenario: Page of an unknown item

- GIVEN an API that does not know #999 of `supertool`
- WHEN the user opens `/owner/supertool/999` in English, and in Ukrainian
- THEN the main heading is "Docket does not know supertool #999", and "Docket не знає supertool #999"
- AND the page has the link "Back to the queue", and "Назад до черги"

#### Scenario: Repository without any data

- GIVEN `docket`, which was never read and has the failure `TOKEN_REFUSED`, and `other`, which was never read and has no failure
- WHEN the user opens an item of each in English
- THEN the first page also says "GitHub refuses the token.", and the second "Not read yet: other."

### Requirement: Risky lines first

Below the head, or below the comment of the agent when there is one, or below the deviated items when the reason is "deviation to accept", the page of an open pull request SHALL show the files on risky paths in three groups, in this order, each with its number of files and lines: rules, code, tests. A Markdown file (`.md`, `.mdx`) is a rule. Another file is a test when its name contains `.test.` or `.spec.`, or one of its directories is named `test`, `tests`, `testing` or `__tests__`; a renamed file is a test only when both names are. Everything else is code. Rules and code SHALL be open, tests SHALL be folded. A group without files SHALL NOT be shown. The remaining files SHALL be one line with their number of files and lines and a link to the diff on GitHub, and no line when there are none.

#### Scenario: The recorded groups

- GIVEN the recorded files
- WHEN the user opens `/owner/supertool/229` in English
- THEN the page has "Rules" with "3 files, 22 lines", "Code" with "4 files, 82 lines" and "Tests" with "5 files, 221 lines", in this order
- AND the diffs of rules and code are visible, and those of the tests only after their group was opened
- AND after the groups stands "3 other files, 23 lines" with a link to `https://github.com/owner/supertool/pull/229/files`

#### Scenario: Group of a file

- GIVEN risky files `.claude/testing/a.md`, `scripts/afk/a.mjs`, `scripts/afk/a.test.mjs`, `scripts/afk/testing/fake.mjs`, and `scripts/afk/testing/b.mjs` that was `scripts/afk/b.mjs`
- WHEN they are grouped
- THEN the first is a rule, the second and the last are code, and the third and the fourth are tests

#### Scenario: No risky file

- GIVEN an open pull request with 12 files and 202 lines, none on a risky path
- WHEN its page is shown in English, and in Ukrainian
- THEN it has no group, says "No line is on a risky path.", and "Жоден рядок не на ризиковому шляху.", and links to the diff on GitHub

#### Scenario: No other file

- GIVEN a pull request whose files are all on risky paths
- WHEN its page is shown
- THEN it has no line about other files
