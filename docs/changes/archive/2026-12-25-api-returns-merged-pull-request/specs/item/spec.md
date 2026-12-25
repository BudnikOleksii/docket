## ADDED Requirements

### Requirement: Answer for one merged pull request

`GET /api/items/:owner/:repo/:number` SHALL also return a merged pull request that Docket keeps, and SHALL say that it is merged. The answer SHALL have the state of its repository, number, title, address on GitHub, the full SHA of the merged commit, the time of the merge, and the number of files and of changed lines. The merged commit is the last commit of the branch of the pull request. When Docket has no line count for one of its files, the answer SHALL say that the number of lines is not known, and SHALL NOT give 0 or a part of the sum.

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

### Requirement: Reasons of a merged pull request

The answer for a merged pull request SHALL have all reasons that the queue gives it, with the same values and in the same order. A quiet pull request SHALL have none and SHALL still be an answer.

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
- THEN each item has exactly the reasons of its row, and none when it is quiet
- AND the number of its questions is the one in the reason "question not answered", and 0 without that reason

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

## MODIFIED Requirements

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

### Requirement: Item that Docket does not know

The API SHALL answer 404 for everything that is neither an open nor a merged pull request in the data of a repository it reads: another repository, an unknown number, a merge that is older than what Docket keeps, a pull request that was closed without a merge, an issue, or a number that is not a whole positive one. When Docket reads the repository, this answer SHALL carry the state of the repository. The page SHALL then say that Docket does not know the item, SHALL link back to the queue, and SHALL say what is wrong with the repository, or that it was not read yet, if that is so. For a merged pull request, which has no page yet, the page SHALL say the same.

#### Scenario: Unknown items

- GIVEN the recorded files, where #230 is an issue
- WHEN the items 999, 230 and `abc` of `owner/supertool`, and 229 of `owner/other`, are requested
- THEN every answer is 404
- AND the ones of `owner/supertool` carry its state

#### Scenario: Closed and old pull requests

- GIVEN a pull request that was closed without a merge, and one that was merged 9 days ago
- WHEN each is requested
- THEN both answers are 404 and carry the state of the repository

#### Scenario: Page of a merged pull request

- GIVEN the open page of #229 of `supertool`, which is then merged
- WHEN the page asks again, in English
- THEN its main heading is "Docket does not know supertool #229", and it shows no line of a diff

#### Scenario: Page of an unknown item

- GIVEN an API that does not know #999 of `supertool`
- WHEN the user opens `/owner/supertool/999` in English, and in Ukrainian
- THEN the main heading is "Docket does not know supertool #999", and "Docket не знає supertool #999"
- AND the page has the link "Back to the queue", and "Назад до черги"

#### Scenario: Repository without any data

- GIVEN `docket`, which was never read and has the failure `TOKEN_REFUSED`, and `other`, which was never read and has no failure
- WHEN the user opens an item of each in English
- THEN the first page also says "GitHub refuses the token.", and the second "Not read yet: other."
