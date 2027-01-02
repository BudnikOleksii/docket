# Item

## Purpose

The page of one pull request or open issue and the answer of the API behind it. For an open pull request: what it is, whether its head commit was reviewed, what that review says about each requirement of the story, and the lines on risky paths, which the owner has to look at before approving. For a merged one: why it has a row in the queue, the questions that nobody answered, the changed specs, and what is wrong with its review. For an open issue: why it waits, which requirement is not met and why, and what the agent wrote last. What the owner can do on it is in `decisions`.

## Requirements

### Requirement: Answer for one open pull request

`GET /api/items/:owner/:repo/:number` SHALL return an open pull request of a repository that Docket reads, and SHALL say that it is open: the state of its repository (`readAt` and what is wrong with it, as in the queue), number, title, address on GitHub, the full SHA of its head commit, the reason it has by the rules of the queue or none, the latest review of the head commit or none, what this review says about each requirement of the story, the number of all files and changed lines, and each file on a risky path with its diff. Owner and name SHALL be compared without regard to case.

#### Scenario: The recorded pull request

- GIVEN the recorded files
- WHEN `/api/items/owner/supertool/229` is requested
- THEN the answer says that it is open, and has the head `0bf46d3116ff4eeddbb121e3c4e491e8f0200156`, 15 files with 348 lines, a passed review of 2026-12-24T12:17:17Z and the reason "approval needed" with 325 lines
- AND it has 12 files on risky paths with 325 lines, and the diff of each

#### Scenario: A pull request without a reason

- GIVEN the recorded #231, whose head commit has a review with the verdict `changes` and which touches no risky path
- WHEN it is requested
- THEN the answer has no reason, the review with requested changes, 12 files with 202 lines and no file on a risky path

#### Scenario: Another case of the address

- GIVEN the recorded files
- WHEN `/api/items/Owner/SuperTool/229` is requested
- THEN the answer is the one of #229

### Requirement: Requirements in the review

The answer for an open pull request SHALL tell four cases apart: the head commit has no review, its latest review belongs to no story, that review cannot be read, and there is a list. A review of an older commit SHALL count as no review. A review whose data or verdict cannot be read SHALL count as one that cannot be read. Only the last case SHALL have items: every item of the review with its id, text, status, note or none, and proofs. When there is a review, the answer SHALL have the address of its comment on GitHub.

#### Scenario: The recorded list

- GIVEN the recorded files
- WHEN `/api/items/owner/supertool/231` is requested
- THEN the answer has a list of 12 items and the address `https://github.com/owner/supertool/pull/231#issuecomment-8033339926`
- AND `A2` is deviated, has a note and has no proof

#### Scenario: A review without a story

- GIVEN the recorded files
- WHEN `/api/items/owner/supertool/229` is requested
- THEN the answer says that the review belongs to no story, has the address `https://github.com/owner/supertool/pull/229#issuecomment-8032606097` and no items

#### Scenario: No review of the head

- GIVEN a pull request without a review, and one with a review of an older commit only, which has items
- WHEN each is requested
- THEN both answers say that the head has no review, and have no address of a review and no items

#### Scenario: A review that cannot be read

- GIVEN head commits whose review of a story has broken data, no data, and good data with the verdict `maybe`
- WHEN each pull request is requested
- THEN each answer says that the review cannot be read, and has the address of its comment and no items

### Requirement: Proofs of an item

The proofs of an item SHALL be its evidence and then its tests, in the order of the review. A proof SHALL be a place in a file, `CI`, `DIFF` or `REPORT`. A place SHALL have its path, its first and last line, and the address of these lines on GitHub at the reviewed commit. Evidence of any other form SHALL be returned as its text, without an address.

#### Scenario: Evidence and tests

- GIVEN the recorded #231, whose review names three places in the code and two in tests for `B3`
- WHEN it is requested
- THEN `B3` has five proofs, all of them places, the code before the tests
- AND the first has the lines 8 to 11 and the address `https://github.com/owner/supertool/blob/3b279fed0b6ebc22c2717bf536ba5bdfdfe17382/packages/features/src/transactions-import/ui/import-flow/format-file-size.ts#L8-L11`

#### Scenario: Forms of a place

- GIVEN the evidence `src/a.ts:4`, `src/[id]/a#b.ts:4-9` and `docs/a.md:3` in a review of the commit `abc` of `owner/demo`
- WHEN the item is requested
- THEN the addresses end with `/blob/abc/src/a.ts#L4`, `/blob/abc/src/%5Bid%5D/a%23b.ts#L4-L9` and `/blob/abc/docs/a.md?plain=1#L3`

#### Scenario: Evidence without a place

- GIVEN an item with the evidence `DIFF`, `REPORT`, `see the PR body`, `src/a.ts` and `src/a.ts:9-4`, and the test `CI`
- WHEN it is requested
- THEN its proofs are `DIFF`, `REPORT`, the three texts as they are, and `CI`, in this order
- AND none of them has an address

### Requirement: A claim is not a proof

An item SHALL be marked as a claim when it has a proof and every proof of it is `REPORT`. An item with `REPORT` and another proof, or without any proof, SHALL NOT be marked.

#### Scenario: Claims of the recorded review

- GIVEN the recorded #231, where `A3` and `A5` have only `REPORT`, `A1` has `REPORT` and two places, and `A2` has no proof
- WHEN it is requested
- THEN `A3` and `A5` are marked as claims, and no other item is

#### Scenario: An unclear claim

- GIVEN an item with the status `unclear` whose only proof is `REPORT`
- WHEN it is requested
- THEN it is marked as a claim, and its group is the one of the unclear items

### Requirement: Order of the items

The items SHALL come in four groups, in this order: deviated; partial, missing and unclear; the other claims; the rest. Inside a group the order of the review SHALL stay. Each item SHALL name its group.

#### Scenario: The recorded order

- GIVEN the recorded files
- WHEN `/api/items/owner/supertool/231` is requested
- THEN the items are `A2`, then `B1`, `B2`, `B4`, then `A3`, `A5`, then `B3`, `A1`, `A4`, `A6`, `A7`, `A8`
- AND each names its group: deviated, open, claim or rest

#### Scenario: Order inside a group

- GIVEN a review with the items `B1` unclear, `B2` missing, `B3` partial, `A1` a done claim, `A2` deviated and `C1` not a requirement
- WHEN it is requested
- THEN the order is `A2`, `B1`, `B2`, `B3`, `A1`, `C1`

### Requirement: Answer for one merged pull request

`GET /api/items/:owner/:repo/:number` SHALL also return a merged pull request that Docket keeps, and SHALL say that it is merged. The answer SHALL have the state of its repository, number, title, address on GitHub, the full SHA of the merged commit, the time of the merge, and the number of files and of changed lines. The merged commit is the last commit of the branch of the pull request. The answer SHALL also have the full SHA of the merge commit, the one that the merge made on the base branch, or say that it is not known; it is not known for a merge that was stored before Docket kept it and did not change since then. When Docket has no line count for one of its files, the answer SHALL say that the number of lines is not known, and SHALL NOT give 0 or a part of the sum.

#### Scenario: A recorded merge

- GIVEN the recorded files
- WHEN `/api/items/owner/supertool/196` is requested
- THEN the answer says that it is merged, with the commit `285ada714547a45184c1f25dd86193c3ac71c3e5`, the time 2026-12-23T07:08:04Z, and 97 files with 4486 lines
- AND it has the state of `supertool`, the title and the address `https://github.com/owner/supertool/pull/196`

#### Scenario: An open pull request is merged

- GIVEN a pull request that was open in the last answer and was merged since then
- WHEN it is requested after a minute
- THEN the answer says that it is merged and has the time of the merge

#### Scenario: Data without line counts

- GIVEN a merge with 2 files that was stored before Docket kept line counts, and did not change since then
- WHEN it is requested after a minute
- THEN the answer has 2 files, and the number of lines is not known
- AND GitHub was not asked for its files

#### Scenario: Some files without line counts

- GIVEN a merged pull request of which one file has 3 lines and another has no count
- WHEN it is requested
- THEN the number of lines is not known

#### Scenario: Old data and a GitHub that does not answer

- GIVEN a merge that was stored without line counts, and a GitHub that does not answer
- WHEN it is requested
- THEN the merge is in the answer, and the repository has the time of its last reading and the failure `GITHUB_NOT_ANSWERING`

#### Scenario: The merge commit

- GIVEN the recorded files
- WHEN #196 is requested
- THEN its merge commit is `6ac359535809a1bb5ac02feb70741d8b1225a4da`

#### Scenario: Data without a merge commit

- GIVEN a merge that was stored before Docket kept the merge commit, and did not change since then
- WHEN it is requested after a minute
- THEN the answer has the merge, and its merge commit is not known

### Requirement: Reasons of a merged pull request

The answer for a merged pull request SHALL have all reasons that the queue gives it, with the same values and in the same order. A seen one SHALL keep them. A quiet pull request that has no reason SHALL still be an answer.

#### Scenario: The recorded reasons

- GIVEN the recorded files
- WHEN #196 and #131 are requested
- THEN #196 has "question not answered" with 10 questions, then "a user can notice it" with `categories` and `settings`
- AND #131 has only "merged past the review"

#### Scenario: A quiet pull request

- GIVEN the recorded #219, which is quiet
- WHEN it is requested
- THEN the answer has no reason, no question and no spec, and has 11 files with 459 lines

#### Scenario: Item and row

- GIVEN the recorded files
- WHEN the queue and each of the 13 recorded merges are requested
- THEN each item has exactly the reasons of its row, and none when it is quiet and not seen
- AND the number of its questions is the one in the reason "question not answered", and 0 without that reason

#### Scenario: A seen row

- GIVEN the recorded #131, which was marked as a whole
- WHEN it is requested
- THEN the answer has the reason "merged past the review"

### Requirement: Questions of a merged pull request

The answer for a merged pull request SHALL have every question that the reason "question not answered" counts, in the order of the body. Each SHALL have its text and the nearest heading above it, whatever its level is, or none. A heading is a line with `#` marks, or a paragraph underlined with `===` or `---`, as GitHub shows it. A line in a code block, in an HTML comment or in a quote SHALL NOT count as a heading. When the nearest heading has no text, the question SHALL have none. Texts and headings SHALL be raw Markdown, a heading without its `#` marks or its underline.

#### Scenario: The recorded questions

- GIVEN the recorded files
- WHEN #196 is requested
- THEN it has 10 questions, all with the heading "What a user can notice"
- AND the first is "The form of a category offers only main categories as parents."

#### Scenario: Two headings

- GIVEN a merged pull request whose body has an unticked box, then `## What a user sees` with an unticked and a ticked one, then `### In **Settings** ###` with an unticked one
- WHEN it is requested
- THEN it has three questions: the first without a heading, the second under "What a user sees" and the third under "In **Settings**"

#### Scenario: Sections about tests

- GIVEN a merged pull request with an unticked box under "Test plan" and one under "Found and left", a section of the same level after it
- WHEN it is requested
- THEN it has only the question under "Found and left"

#### Scenario: Something that only looks like a heading

- GIVEN an unticked box under `## Open`, and between the two a code block, an HTML comment and a quote that each have the line `## Other`
- WHEN the pull request is requested
- THEN the heading of the question is "Open"

#### Scenario: An underlined heading

- GIVEN a merged pull request whose body has `## Open`, then the line `Settings` with `---` right below it, then an unticked box
- WHEN it is requested
- THEN the heading of the question is "Settings"

#### Scenario: A dividing line

- GIVEN an unticked box under `## Open`, and between the two a paragraph, a blank line and `---`
- WHEN the pull request is requested
- THEN the heading of the question is "Open"

#### Scenario: A dependency bot

- GIVEN a merged pull request of `renovate[bot]` with an unticked box
- WHEN it is requested
- THEN it has no reason and no question

### Requirement: Marks of a merged pull request

Each question in the answer for a merged pull request SHALL have its key and say whether it is ticked. The key SHALL come from the text of the question, and no two questions of a pull request SHALL have the same one. The answer SHALL say whether the pull request is seen, by the rule of the queue.

#### Scenario: Ticked and not ticked

- GIVEN the recorded files
- WHEN the first question of #196 is ticked and #196 is requested
- THEN the 10 questions have 10 different keys, and only the first is ticked
- AND the answer says that #196 is not seen

#### Scenario: The same text twice

- GIVEN a merged pull request with two questions `Works?`
- WHEN the second one is ticked
- THEN only the second one is ticked in the answer
- AND after the first one is ticked too, the pull request is seen

#### Scenario: Seen or without a reason

- GIVEN the recorded files, and #131 marked as a whole
- WHEN #131 and the quiet #219 are requested
- THEN the first answer says that it is seen, and the second that it is not

### Requirement: Issues of a merged pull request

In the answer for a merged pull request each question SHALL have the number of the issue that Docket created from it, or none, and so SHALL the pull request for the issue that was created from its whole row. Taking a tick back or bringing the row back SHALL NOT change a number. The number of the row SHALL stay in the answer also when the pull request gets questions later. The number of a question SHALL belong to its text, like its tick.

#### Scenario: Without an issue

- GIVEN the recorded files
- WHEN #196 and #131 are requested
- THEN no question of #196 has a number, and neither has #196 or #131

#### Scenario: A question with an issue

- GIVEN the recorded #196, and an issue #232 that was created from its first question
- WHEN it is requested
- THEN the first question has the number 232 and is ticked, and the other 9 have neither
- AND after its tick is taken back the first question still has the number 232

#### Scenario: A row with an issue

- GIVEN the recorded #131, and an issue #232 that was created from the row
- WHEN it is requested, and again after the row was brought back
- THEN both answers have the number 232 for the pull request, and only the first says that it is seen

#### Scenario: Questions that came later

- GIVEN a merged pull request without a question, from whose row an issue was created
- WHEN its body gets a question and it is requested
- THEN the pull request has the number of the issue, and the question has none

### Requirement: Changed specs of a merged pull request

The answer for a merged pull request SHALL have each spec that the reason "a user can notice it" names, in the same order, with the address of the diff of its file on GitHub. Without that reason it SHALL have none.

#### Scenario: The recorded specs

- GIVEN the recorded files
- WHEN #196 is requested
- THEN it has `categories` with the address `https://github.com/owner/supertool/pull/196/files#diff-665b38eee73f738032db5f0674f551ab5927b5c97583c4ebec60e27cca8bb527`
- AND then `settings` with `https://github.com/owner/supertool/pull/196/files#diff-a81f8e3f915aad220de4db5ed8dfe1f07c646e48749bc79960f01536af712ced`

#### Scenario: A moved spec

- GIVEN a merged pull request that moves `docs/specs/old/spec.md` to `docs/specs/new/spec.md` and changes code
- WHEN it is requested
- THEN it has the spec `old`, as in its reason, with the address of the diff of `docs/specs/new/spec.md`

#### Scenario: Only a new spec

- GIVEN a merged pull request that adds a spec, changes no other one and changes code
- WHEN it is requested
- THEN it has no spec

### Requirement: Review of the merged commit

The answer for a merged pull request SHALL have the latest review of the merged commit, or none, and what this review says about each requirement of the story, in the same form and by the same rules as for the head commit of an open pull request. A review of an older commit SHALL count as no review.

#### Scenario: A review of a story

- GIVEN the recorded files
- WHEN #204 is requested
- THEN it has a passed review of 2026-12-23T06:57:42Z, the address `https://github.com/owner/supertool/pull/204#issuecomment-7983031795` and 10 items
- AND the addresses of their places are at the commit `281bc7b7703a358f1e879b04f818bb5ba24946ae`

#### Scenario: A deviated item

- GIVEN a merged pull request whose review of the merged commit has `B1` done and `A2` deviated with a note
- WHEN it is requested
- THEN its first item is `A2` with its text and its note, and the answer has the address of the review
- AND it has the reason "differs from the story" with `A2`

#### Scenario: A review without a story

- GIVEN the recorded #196, whose review belongs to no story
- WHEN it is requested
- THEN the answer says so, and has a passed review, the address `https://github.com/owner/supertool/pull/196#issuecomment-7983294880` and no items

#### Scenario: Only an older commit was reviewed

- GIVEN the recorded #131, whose merged commit has no review
- WHEN it is requested
- THEN the answer has no review, no address of one and no items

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

### Requirement: One commit

Everything in one answer SHALL belong to the head commit that it names. When the head moves while GitHub is read, the files of the old and of the new head SHALL NOT be stored together or under the wrong SHA. When no stable head can be read, the reading SHALL fail and the stored data SHALL stay.

#### Scenario: A push after the last answer

- GIVEN an answer with the head A and its lines, and a push of the head B since then
- WHEN the item is requested after a minute
- THEN the answer has the head B and only the lines of B

#### Scenario: A push during the reading

- GIVEN a GitHub that lists a pull request with the head A, and a push of B before its files are read
- WHEN the item is requested
- THEN the answer has the head B and the lines of B

#### Scenario: A push between two pages of files

- GIVEN a pull request with 101 files, and a push of B after the first page of the files of A
- WHEN the item is requested
- THEN the answer has the head B and all its files are those of B

#### Scenario: A head that does not stop moving

- GIVEN stored data with the head A, and a GitHub that names another head each time it is asked
- WHEN the item is requested
- THEN the answer has the head A with its lines and its time, and the repository has the failure `ANSWER_NOT_READABLE`

### Requirement: Same numbers as the card

The files on risky paths in the answer SHALL be exactly the ones that the reason "approval needed" counts, by the same rule and from the same data: a renamed file counts with both names, and its lines count once.

#### Scenario: Page and card

- GIVEN a passed pull request with a file on a risky path, a file moved out of one, a file without a diff on one, and other files
- WHEN the queue and the item are requested
- THEN the sum of the lines of the files in the item is the number of lines in both reasons
- AND the moved file and the file without a diff are among them

### Requirement: Head of the page

The page `/:owner/:repo/:number` of an open pull request SHALL show as its main heading the reason with the words of the card, or the title of the pull request when it has no reason. It SHALL also show the title, the repository with the number, the first seven characters of the head commit, the state of the latest review of that commit with its age, and the number of files and changed lines. The states are: passed, asked for changes, cannot be read (its verdict is not known), and not reviewed yet, which has no age. The title of the browser tab SHALL, for a merged pull request too, be "Docket: <repository> #<number>".

#### Scenario: The recorded head

- GIVEN the recorded files and a clock at 2026-12-24T13:02:00Z
- WHEN the user opens `/owner/supertool/229` in English, and in Ukrainian
- THEN the main heading is "Approval needed: 325 lines of agent rules and scripts", and "Потрібне схвалення: 325 рядків правил і скриптів агентів"
- AND the page shows the title of the pull request, "supertool #229", "Commit 0bf46d3", "Review passed 44 min ago" and "15 files, 348 lines", and in Ukrainian "Коміт 0bf46d3", "Рев’ю пройдено 44 хв тому" and "15 файлів, 348 рядків"
- AND the title of the tab is "Docket: supertool #229"

#### Scenario: States of the review

- GIVEN pull requests whose head has a review with `changes` of 2 hours ago, one with the verdict `maybe` of 30 seconds ago, and only a review of an older commit
- WHEN their pages are shown in English, and in Ukrainian
- THEN they say "Review asked for changes 2 h ago", "The review cannot be read, just now" and "This commit is not reviewed yet", and "Рев’ю попросило змін 2 год тому", "Рев’ю не вдалося прочитати, щойно" and "Цей коміт ще не пройшов рев’ю"

#### Scenario: No reason

- GIVEN an open pull request without a reason
- WHEN its page is shown
- THEN the main heading is its title, shown once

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

### Requirement: List of the requirements

When the review of the head commit says something about the requirements of a story, the page of an open pull request SHALL list them in the order of the answer. Each item SHALL show its id, its text, its status in words, its note if there is one, and its proofs. Deviated, partial, missing and unclear items and claims SHALL be visible. The rest SHALL be folded under a line with their number. Without such a rest there SHALL be no line. The list SHALL have a heading and a link to the whole review on GitHub.

#### Scenario: The recorded list

- GIVEN the recorded files
- WHEN the user opens `/owner/supertool/231` in English
- THEN below "No line is on a risky path." stands the heading "Requirements of the story" with the link "Whole review on GitHub" to `https://github.com/owner/supertool/pull/231#issuecomment-8033339926`
- AND the visible items are `A2`, `B1`, `B2`, `B4`, `A3` and `A5`, in this order
- AND the line "6 items without open points" opens `B3`, `A1`, `A4`, `A6`, `A7` and `A8`

#### Scenario: Status in words

- GIVEN items with the statuses `done`, `partial`, `missing`, `unclear`, `deviated` and `not-a-requirement`
- WHEN they are shown in English, and in Ukrainian
- THEN their statuses are "Done", "Partly done", "Missing", "Unclear", "Deviation" and "Not a requirement", and "Виконано", "Виконано частково", "Не виконано", "Незрозуміло", "Відхилення" and "Не вимога"

#### Scenario: Only a rest

- GIVEN a review with one done item that has a place in a file, and one with five of them
- WHEN their pages are shown in English, and in Ukrainian
- THEN no item is visible before the line is opened
- AND the lines are "1 item without open points" and "5 items without open points", and "1 пункт без відкритих питань" and "5 пунктів без відкритих питань"

#### Scenario: No rest

- GIVEN a review whose only item is unclear
- WHEN the page is shown
- THEN the item is visible and there is no line with a number of items

### Requirement: A claim looks different

An item that the answer marks as a claim SHALL show the word "Claim" with a dashed outline in the place of its proofs, and its status SHALL NOT have the colour of a proven one. No other item SHALL show that word or that outline. A place in a file SHALL be a link to its lines on GitHub, with the path and the lines as its text. `CI`, `DIFF`, and `REPORT` next to another proof, SHALL be named in words. A proof of any other form SHALL be shown as its text, without a link.

#### Scenario: Claim and proof

- GIVEN a done item whose only proof is `REPORT`, and a done one with the place `src/a.ts:4-9`
- WHEN they are shown in English, and in Ukrainian
- THEN the first says "Claim", and "Твердження", with a dashed outline, and has no link
- AND the second has the link "src/a.ts:4-9" to the address in the answer, and not that word

#### Scenario: Named proofs

- GIVEN an item with the proofs `CI`, `DIFF`, `REPORT` and `see the PR body`
- WHEN it is shown in English, and in Ukrainian
- THEN its proofs are "Shown by CI", "In the diff", "Reported by the author" and "see the PR body", and "Показує CI", "Видно в diff", "Зі слів автора" and "see the PR body"
- AND it does not say "Claim", or "Твердження", and none of them is a link

#### Scenario: An unclear claim on the page

- GIVEN an unclear item that is a claim
- WHEN it is shown in English
- THEN it says both "Unclear" and "Claim"

#### Scenario: An item without a proof

- GIVEN a deviated item without a proof
- WHEN it is shown
- THEN it has its status and its note, and neither a proof nor the word "Claim"

### Requirement: Place of the list

On the page of an open pull request with the reason "deviation to accept" all deviated items SHALL stand above the risky lines, under a heading of their own and with the link to the review, and the other items below the risky lines. With any other reason or none the whole list SHALL stand below the risky lines. A part without items SHALL have no heading.

#### Scenario: Deviation to accept

- GIVEN an open pull request with the reason "deviation to accept" for `B2`, a risky file, and a review with `B2` and `A1` deviated, `B1` unclear and `B3` done
- WHEN its page is shown in English, and in Ukrainian
- THEN the headings, from top to bottom, are "Differs from the story" with `B2` and `A1`, the group of the risky file, and "Requirements of the story" with `B1` and the folded `B3`
- AND in Ukrainian the first and the last are "Відрізняється від story" and "Вимоги story"

#### Scenario: Another reason

- GIVEN an open pull request with the reason "approval needed" and a review with a deviated acceptance criterion
- WHEN its page is shown
- THEN the whole list stands below the risky lines, the deviated item first

#### Scenario: Only deviated items

- GIVEN an open pull request with the reason "deviation to accept" and a review in which every item is deviated
- WHEN the page is shown
- THEN there is no list and no heading "Requirements of the story" below the risky lines

### Requirement: Page without a list

On the page of an open pull request a review without a story, a review without any item, and a head commit without a review SHALL give no list and no heading for one. When the review cannot be read, the page SHALL say so in one sentence with a link to the review on GitHub, in the place where the first part of the list would stand, and SHALL show no list.

#### Scenario: No story

- GIVEN the recorded files
- WHEN the user opens `/owner/supertool/229`
- THEN the page has only the headings of the page and of the risky files, no item and no link to a review

#### Scenario: Head without a review

- GIVEN an open pull request whose head has no review
- WHEN its page is shown in English
- THEN it says "This commit is not reviewed yet" and has no list, no heading for one and no link to a review

#### Scenario: Story review that cannot be read

- GIVEN an open pull request with a passed review of a story whose data is broken
- WHEN the page is shown in English, and in Ukrainian
- THEN below the risky lines it says "What the review says about the requirements cannot be read.", and "Не вдалося прочитати, що рев’ю каже про вимоги."
- AND next to it is the link "Whole review on GitHub", and "Усе рев’ю на GitHub", to the comment
- AND there is no list and no heading for one

#### Scenario: Deviation in a review that cannot be read

- GIVEN an open pull request with the reason "deviation to accept" without ids, and a review that cannot be read
- WHEN the page is shown
- THEN the sentence and the link stand above the risky lines

### Requirement: Head of the page of a merged pull request

The page of a merged pull request SHALL show as its main heading the first reason of its row, with the words of the row. Below it SHALL stand the title of the pull request, then the other reasons in their order. The page SHALL also show the repository with the number, the date and time of the merge in the time zone of the browser, the state of the review of the merged commit, the number of files and changed lines, and a link to the pull request on GitHub. When the number of lines is not known, it SHALL show the number of files only. The states of the review are: passed, asked for changes, cannot be read (its verdict is not known), and not reviewed. The page SHALL have none of the parts of the page of an open pull request but the deviated items. What the owner can do on it is in `decisions`.

#### Scenario: The recorded merge

- GIVEN the recorded files and a browser in the time zone `Europe/Kyiv`
- WHEN the user opens `/owner/supertool/196` in English, and in Ukrainian
- THEN the main heading is "10 questions to you, not answered", and "10 питань до тебе без відповіді"
- AND below it stand the title of the pull request and "A user can notice it: categories, settings", and "Користувач це помітить: categories, settings"
- AND the page shows "supertool #196", "Merged December 23 at 9:08 AM", "Review passed" and "97 files, 4,486 lines", and in Ukrainian "Змерджено 23 грудня о 9:08", "Рев’ю пройдено" and the same numbers in the format of the language
- AND "Open on GitHub", and "Відкрити на GitHub", links to `https://github.com/owner/supertool/pull/196`
- AND there is no button but one "Issue" for each question

#### Scenario: States of the review of a merge

- GIVEN merged pull requests whose merged commit has a review with `changes`, one with the verdict `maybe`, and none
- WHEN their pages are shown in English, and in Ukrainian
- THEN the states are "Review asked for changes", "The review cannot be read" and "Not reviewed", and "Рев’ю попросило змін", "Рев’ю не вдалося прочитати" and "Без рев’ю"

#### Scenario: Number of lines that is not known

- GIVEN a merged pull request with 2 files whose number of lines is not known
- WHEN its page is shown in English, and in Ukrainian
- THEN it says "2 files", and "2 файли", and nothing about lines

#### Scenario: The open page of a pull request that is merged

- GIVEN the open page of #229 of `supertool`, which is then merged
- WHEN the page asks again
- THEN it is the page of a merged pull request, and shows no line of a diff

### Requirement: Questions on the page

With the reason "question not answered" the page of a merged pull request SHALL list, first below the head, every question of the answer in its order. Neighbouring questions with the same heading SHALL stand together under that heading. Questions without a heading in the pull request SHALL stand under one that says so. Questions and their headings SHALL be lines of Markdown, as the design system describes them, and be marked with `lang="en"`. Before each question SHALL stand a checkbox whose name is the question. What it does is in `decisions`, "Tick the questions on the page". After each question SHALL stand the button "Issue", or the link to its issue; both are in `decisions`, "Dialog for an issue" and "After the creation of an issue".

#### Scenario: The recorded questions on the page

- GIVEN the recorded files
- WHEN the user opens `/owner/supertool/196`
- THEN the first section heading is "What a user can notice", with 10 questions below it, each with a checkbox that is not ticked and the button "Issue"
- AND the first question, and the name of its checkbox, is "The form of a category offers only main categories as parents."

#### Scenario: Groups of questions

- GIVEN an answer with the questions `Q1` without a heading, `Q2` and `Q3` under `In **Settings**`, `Q4` without a heading and `Q5` under `In **Settings**`
- WHEN the page is shown in English, and in Ukrainian
- THEN the section headings are "Questions without a heading", "In Settings", "Questions without a heading" and "In Settings", with `Q1`, then `Q2` and `Q3`, then `Q4`, then `Q5`, each with its own checkbox
- AND in Ukrainian the first and the third are "Питання без заголовка"
- AND "Settings" is bold, and only the headings from the pull request have `lang="en"`

#### Scenario: A question with an issue on the page

- GIVEN a merged pull request with two questions, of which the first has the issue #232
- WHEN its page is shown
- THEN the first has the link "Issue #232" and no button, and the second the button "Issue" and no link

#### Scenario: Something dangerous in a question

- GIVEN a question `<script>alert(1)</script> **bold** [click](javascript:alert(1))`
- WHEN the page is shown in Ukrainian
- THEN it shows `<script>alert(1)</script>` and `[click](javascript:alert(1))` as text and "bold" in bold, inside an element with `lang="en"`
- AND the question adds no script and no link to the page

### Requirement: Changed specs on the page

With the reason "a user can notice it" the page of a merged pull request SHALL list, below the questions, each changed spec of the answer in its order, as a link with its name to its diff on GitHub.

#### Scenario: The recorded specs on the page

- GIVEN the recorded files
- WHEN the user opens `/owner/supertool/196` in English, and in Ukrainian
- THEN below the questions stands "Specs that changed", and "Змінені специфікації", with the links `categories` and `settings`
- AND `categories` leads to `https://github.com/owner/supertool/pull/196/files#diff-665b38eee73f738032db5f0674f551ab5927b5c97583c4ebec60e27cca8bb527`

#### Scenario: Another reason than a changed spec

- GIVEN the recorded #131, whose only reason is "merged past the review"
- WHEN its page is shown
- THEN it has no list of questions, no list of specs and no heading for one

### Requirement: Review on the page of a merged pull request

With the reason "differs from the story" the page SHALL list, below the specs, the deviated items of the review as the page of an open pull request does, with a heading and the link to the whole review. The other items SHALL NOT be shown. With "merged past the review" it SHALL say whether the merged commit was not reviewed or its review asked for changes. With "the review cannot be read" it SHALL say whether the verdict or what the review says about the requirements cannot be read. Below these sentences SHALL stand one link to the review, and none when there is no review.

#### Scenario: A deviated item on the page

- GIVEN a merge with "differs from the story" for `A2`, whose review has `A2` deviated with a note and `B1` done
- WHEN its page is shown in English, and in Ukrainian
- THEN under "Differs from the story", and "Відрізняється від story", stand `A2`, its text, its note and the link to the review
- AND `B1` is not on the page

#### Scenario: Merged without a review

- GIVEN the recorded #131, whose merged commit has no review
- WHEN its page is shown in English, and in Ukrainian
- THEN it says "The merged commit was not reviewed.", and "Змерджений коміт не проходив рев’ю."
- AND it has no link to a review

#### Scenario: Merged against the review

- GIVEN a merge with "merged past the review" whose review asked for changes
- WHEN its page is shown in English, and in Ukrainian
- THEN it says "The review of the merged commit asked for changes.", and "Рев’ю змердженого коміту попросило змін."
- AND the link "Whole review on GitHub", and "Усе рев’ю на GitHub", leads to its comment

#### Scenario: A review of a merge that cannot be read

- GIVEN merges with "the review cannot be read", one with an unknown verdict and one with a passed review of a story whose data is broken
- WHEN their pages are shown in English, and in Ukrainian
- THEN the first says "The verdict of the review cannot be read.", and "Висновок рев’ю не вдалося прочитати."
- AND the second says "What the review says about the requirements cannot be read.", and "Не вдалося прочитати, що рев’ю каже про вимоги."
- AND each has the link to its review

#### Scenario: Both reasons

- GIVEN a merge whose review asked for changes and has broken data, so that it has both reasons
- WHEN its page is shown
- THEN it has both sentences and one link to the review

### Requirement: Page of a quiet pull request

A merged pull request without a reason SHALL have a page too. Its main heading SHALL be its title, shown once, and the page SHALL say that there was no reason for a row. It SHALL offer nothing to mark and no button "Issue". Beside its content it can have only the message of `decisions`, "A mark that is not saved", and the link to an issue that was created from it when it was a row.

#### Scenario: The recorded quiet merge

- GIVEN the recorded files
- WHEN the user opens `/owner/supertool/219` in English, and in Ukrainian
- THEN the main heading is "feat(ops): run the gates through one script (SDD-12)"
- AND the page says "There was no reason for a row in the queue.", and "Для рядка в черзі не було причини."
- AND it has "11 files, 459 lines", and no section heading, no checkbox and no button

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

### Requirement: File without a diff

A file for which Docket has no diff SHALL show its path, its counts, one sentence that says so, and a link to the file at the head commit on GitHub. For a deleted file, which that commit does not have, the link SHALL lead to the diff of the pull request on GitHub.

#### Scenario: GitHub sends no diff

- GIVEN a risky file `scripts/afk/big file.json` with 9000 added lines, for which GitHub sends no `patch`
- WHEN the page is shown in English, and in Ukrainian
- THEN it shows the path, the counts and "There is no diff of this file here.", and "Тут немає diff цього файлу."
- AND the link leads to the file at the full head SHA, with the space in the path encoded

#### Scenario: A deleted file without a diff

- GIVEN a deleted risky file for which GitHub sends no `patch`
- WHEN the page is shown
- THEN its link leads to the diff of the pull request

### Requirement: Diff that is not complete

When the diff of a file is not complete, as "Diff of a file" of the design system defines it, the page SHALL show no line of this file. It SHALL show its path, its counts, one sentence that says so, and the same link to GitHub as for a file without a diff.

#### Scenario: Cut diffs

- GIVEN a risky file whose diff is cut at a line break inside a hunk, and one whose diff is cut between two hunks
- WHEN the page is shown in English, and in Ukrainian
- THEN each shows its path, its counts and "The diff of this file is not complete here.", and "Diff цього файлу тут неповний."
- AND each has the link "Open on GitHub", and "Відкрити на GitHub", and no line of the diff

### Requirement: Hidden characters on the page

A file on a risky path with hidden characters, as "Hidden characters in a diff file" of the design system defines them, SHALL say in its head how many it has. When the page shows no lines of the file, the number SHALL be given as "at least". A group with such files SHALL say in its head how many files these are, also while it is folded. A file and a group without one SHALL say nothing about it.

#### Scenario: Number of a file

- GIVEN risky files with 1, 2 and 5 hidden characters
- WHEN the page is shown in English, and in Ukrainian
- THEN their heads say "1 hidden character", "2 hidden characters" and "5 hidden characters", and "1 прихований символ", "2 приховані символи" and "5 прихованих символів"

#### Scenario: Number without the lines

- GIVEN a risky file with U+200B in its path and no diff, and one whose diff is cut after a line with U+202E
- WHEN the page is shown in English, and in Ukrainian
- THEN both heads say "At least 1 hidden character", and "Щонайменше 1 прихований символ"

#### Scenario: Folded group

- GIVEN two test files on risky paths, one of them with U+202E in a line, and a code file without a hidden character
- WHEN the page is shown in English, and in Ukrainian
- THEN the head of the folded group of tests says "1 file with hidden characters", and "1 файл із прихованими символами"
- AND the group of code says nothing about it

#### Scenario: Title of a hunk

- GIVEN a risky file with U+202E in the context of a hunk
- WHEN the page is shown in Ukrainian
- THEN the title of the hunk has the mark "U+202E" inside an element with `lang="en"`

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

### Requirement: Old data on the page

When the repository cannot be read now, the page SHALL keep the last known pull request and say above it what is wrong and from when the data is. When a request to the API fails, the page SHALL behave as the queue does: it says why, offers "Try again" and keeps what was loaded, with its time. The top bar SHALL show the age of the data of this repository. The page SHALL refresh as the queue does: once a minute while the tab is visible, never while it is hidden.

#### Scenario: GitHub does not answer

- GIVEN stored data of 14:50 on December 24, in the time zone of the browser, and a repository with the failure `GITHUB_NOT_ANSWERING`
- WHEN the user opens the page of its pull request in English
- THEN the pull request and its lines are shown
- AND above them stand "GitHub does not answer." and the date and time of the data

#### Scenario: What is wrong

- GIVEN `supertool` with each failure code, the limit ending at 15:40
- WHEN the page is shown in English, and in Ukrainian
- THEN the English texts are "GitHub does not answer.", "GitHub refuses the token.", "The limit of requests to GitHub is reached until 3:40 PM.", "The token has no access to supertool.", "The afk.config.json of supertool is missing or not valid." and "An answer of GitHub cannot be read."
- AND the Ukrainian ones are "GitHub не відповідає.", "GitHub відхиляє токен.", "Ліміт запитів до GitHub вичерпано до 15:40.", "Токен не має доступу до supertool.", "Файл afk.config.json у supertool відсутній або неправильний." and "Відповідь GitHub не вдалося прочитати."

#### Scenario: First load

- GIVEN the API has not answered yet
- WHEN the user opens the page of #229
- THEN it shows a skeleton with the status "Loading #229" and the link back

#### Scenario: The API does not answer

- GIVEN an API that gives no answer, and one that answers with the status 500
- WHEN the user opens the page, and when a refresh of a loaded page fails
- THEN both times the page says "The API does not answer." with the first one and "The API answered with the error 500." with the second one, and offers "Try again", and the loaded lines stay in the second case

#### Scenario: Refresh

- GIVEN a loaded page in a visible tab
- WHEN one minute passes
- THEN the API was asked one more time and the page shows the new answer

### Requirement: Way to the page and back

The page SHALL have a link back to the queue. With this link and with the back button of the browser the queue SHALL be at the place where the user left it, and a quiet line that was open SHALL still be open. Only after a repository was added or removed the queue SHALL load again instead. Opened by its address, the page SHALL lead back to the queue as well. A page opened from the queue SHALL start at its top.

#### Scenario: From the queue and back

- GIVEN the recorded queue in a low window, scrolled down so that the card of #229 is still visible
- WHEN the user opens the card, and goes back once with the link and once with the back button of the browser
- THEN the page of #229 starts at its top
- AND both times the queue is at the same scroll position as before, without a skeleton

#### Scenario: Opened by its address

- GIVEN a new tab with `/owner/supertool/229`
- WHEN the user clicks "Back to the queue"
- THEN the queue is shown

#### Scenario: From a quiet line and back

- GIVEN the recorded queue in a low window, with the quiet line of 2026-12-23 open and scrolled to #219
- WHEN the user opens #219, and goes back once with the link and once with the back button of the browser
- THEN both times the quiet line is open and the queue is at the same scroll position as before

### Requirement: Width of the page

From 1024 px the page SHALL be up to 1200 px wide, as in the mockup. Below that it SHALL be one column over the whole window.

#### Scenario: Two widths

- GIVEN the recorded #229
- WHEN its page is shown in windows of 1440 and 412 px
- THEN its content area is 1200 px wide, and 412 px wide, each with its padding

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

### Requirement: Page of an open issue

The page `/:owner/:repo/:number` of an open issue SHALL show as its main heading the reason with the words of the card and below it the title of the issue, or only the title when it has no reason. It SHALL also show the repository with the number, the date and time since when it waits, in the time zone of the browser and only when it waits, its open pull request with its title when there is one, and a link to the issue on GitHub. The pull request SHALL be a link to its page in Docket. The title of the browser tab, the way back, the refresh, the width and what the page says about old data SHALL be as on the page of a pull request. What the owner can do on it is in `decisions`.

#### Scenario: The recorded story on the page

- GIVEN the recorded files and a browser in the time zone `Europe/Kyiv`
- WHEN the user opens `/owner/supertool/230` in English, and in Ukrainian
- THEN the main heading is "The agent stopped: A2 differs from the story", and "Агент зупинився: A2 відрізняється від story"
- AND the page shows the title "The import screen reads well on a phone", "supertool #230" and "Waits since December 24 at 2:41 PM", and in Ukrainian "Чекає з 24 грудня о 14:41"
- AND "Pull request #231", in both languages, links to `/owner/supertool/231`, with the title of the pull request next to it
- AND "Open on GitHub", and "Відкрити на GitHub", links to `https://github.com/owner/supertool/issues/230`
- AND the title of the tab is "Docket: supertool #230"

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
