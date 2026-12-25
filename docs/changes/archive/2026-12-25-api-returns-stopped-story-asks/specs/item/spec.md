# Item

## ADDED Requirements

### Requirement: Answer for one open issue

`GET /api/items/:owner/:repo/:number` SHALL also return an open issue of a repository that Docket reads, and SHALL say that it is an open issue. The answer SHALL have the state of its repository, number, title, address on GitHub, the reason it has by the rules of the queue or none, since when it waits, and the number and title of its open pull request or none. An issue that does not wait SHALL still be an answer.

#### Scenario: The recorded story

- GIVEN the recorded files
- WHEN `/api/items/owner/supertool/230` is requested
- THEN the answer says that it is an open issue, and has the title "The import screen reads well on a phone", the address `https://github.com/owner/supertool/issues/230` and the state of `supertool`
- AND it has the reason "agent stopped" with `A2`, waits since 2026-12-24T12:41:38Z, and has #231 with its title as its pull request

#### Scenario: Issue and card

- GIVEN the recorded files
- WHEN the queue and #230 are requested
- THEN the reason and the time since when it waits are the ones of its card

#### Scenario: An issue that does not wait

- GIVEN an open issue without a waiting label and without a pull request
- WHEN it is requested
- THEN the answer has no reason, no time since when it waits, no pull request, no deviation and no comment of an agent

### Requirement: Open deviations of an issue

The answer for an open issue SHALL have each open deviation by the rules of the queue: its id, the text of the requirement and the reason the agent gave, as raw Markdown without the marker line. When the card names ids, these SHALL be the same ones in the same order. The text SHALL be the one the deviation was written for, also when the requirement has another place in the list now. When this text is not known, the answer SHALL say so and SHALL NOT give another text. When an id has several open deviations, the latest SHALL count. A comment by a login that is not in `humans` SHALL NOT count.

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

### Requirement: Comment of the agent on an issue

With the reason "agent stopped" the answer for an open issue SHALL have the last report of an agent as a whole, the one whose first sentence the card shows. With "question to answer" it SHALL have the last comment of an agent that is not later than the label. The comment SHALL come with its time and its address on GitHub, as raw Markdown without the marker line. When there is none, the answer SHALL say so. A comment by a login that is not in `humans` SHALL NOT count.

#### Scenario: The recorded report

- GIVEN the recorded files
- WHEN #230 is requested
- THEN it has the report of 2026-12-24T12:41:20Z with the address `https://github.com/owner/supertool/issues/230#issuecomment-8033233308`
- AND its text starts with "This story waits for the owner's decision on `A2`.", ends with the paragraph about the state of #231, and has no marker line

#### Scenario: A question

- GIVEN an open issue with `needs input`, with two comments of an agent before the label and one after it
- WHEN it is requested
- THEN it has the reason "question to answer" and the second comment, with its time and address

#### Scenario: No comment of an agent

- GIVEN an issue with `needs human` and one with `needs input`, each with only a comment of the owner before the label and one by a stranger that has a marker
- WHEN each is requested
- THEN the first has the reason "agent stopped", the second "question to answer", and both say that there is no comment of an agent

### Requirement: Comment of the agent on an open pull request

The answer for an open pull request SHALL have the comment of the agent in the same form. With "agent stopped" it SHALL be the last report on the pull request or on the issue of its story, as on the card. With "question to answer" it SHALL be the last comment of an agent on the pull request that is not later than its label, and when there is none, the last such comment on the issue of the story. With another reason, or none, there SHALL be no comment.

#### Scenario: Reports of a stopped pull request

- GIVEN two open pull requests with `needs human`, one with a newer report than its story, and one whose story has the newer report
- WHEN each is requested
- THEN the first has the report of the pull request and the second that of the story, each with its address on GitHub

#### Scenario: A question on the pull request

- GIVEN an open pull request with `needs input` and a comment of an agent before the label, and a story with a newer one, also before the label
- WHEN it is requested
- THEN it has the comment of the pull request

#### Scenario: A question on the story

- GIVEN an open pull request with `needs input` whose only comment of an agent is later than the label, and a story with one before it
- WHEN it is requested
- THEN it has the comment of the story with its address on the issue

#### Scenario: Another reason

- GIVEN the recorded #229, which needs an approval, and #231, which has no reason
- WHEN each is requested
- THEN neither has a comment of an agent

## MODIFIED Requirements

### Requirement: Item that Docket does not know

The API SHALL answer 404 for everything that is neither an open issue nor an open or a merged pull request in the data of a repository it reads: another repository, an unknown number, a merge that is older than what Docket keeps, a pull request that was closed without a merge, a closed issue, or a number that is not a whole positive one. When Docket reads the repository, this answer SHALL carry the state of the repository. The page SHALL then say that Docket does not know the item, SHALL link back to the queue, and SHALL say what is wrong with the repository, or that it was not read yet, if that is so. An open issue has no page yet, so its page SHALL say the same.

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

#### Scenario: Page of an open issue

- GIVEN an API that answers with the open issue #230 of `supertool`
- WHEN the user opens `/owner/supertool/230` in English
- THEN the main heading is "Docket does not know supertool #230"

#### Scenario: Repository without any data

- GIVEN `docket`, which was never read and has the failure `TOKEN_REFUSED`, and `other`, which was never read and has no failure
- WHEN the user opens an item of each in English
- THEN the first page also says "GitHub refuses the token.", and the second "Not read yet: other."
