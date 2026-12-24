# Queue

## Purpose

What is in the attention queue and why: the pull requests that were merged, by day, with the reasons why the owner may want to look at one. Today it is an answer of the API on recorded data; there is no screen yet.

## Requirements

### Requirement: Days with merges

`GET /api/queue` SHALL return the pull requests merged in the last seven calendar days, today included, in the time zone that the request names in `timeZone`. The answer SHALL have one entry for each day with at least one merge, the newest first, with the date, the number of merges, the rows with a reason and the quiet pull requests. Each pull request SHALL have its repository, number, title, address on GitHub and merge time. A request without a time zone or with an unknown one SHALL get 400.

#### Scenario: The recorded days

- GIVEN the recorded files, where today is 2026-12-24
- WHEN the queue is requested with the time zone `Europe/Kyiv`
- THEN 2026-12-24 has 4 merges: the rows #226 and #228 with only "a user can notice it", and #222 and #224 quiet
- AND 2026-12-23 has 7 merges: the rows #190 with 8 questions, #195 with 7, #196 with 10, #201 with 3 and #203 with 2, each also with "a user can notice it", then #204 with only "a user can notice it", and #219 quiet
- AND 2026-12-22 has 2 merges: the row #131 with only "merged past the review", and #165 quiet
- AND there is no other day

#### Scenario: Another time zone moves a merge to another day

- GIVEN #190 was merged at 2026-12-23T02:37:45Z
- WHEN the queue is requested with the time zone `America/New_York`
- THEN #190 is in the entry of 2026-12-22

#### Scenario: The edge of the seven days

- GIVEN today is 2026-12-24 in the time zone of the request
- AND one pull request was merged in the first minute of 2026-12-18 and one in the last minute of 2026-12-17, in that time zone
- WHEN the queue is computed
- THEN the first one is in the answer and the second one is not

#### Scenario: Unknown time zone

- GIVEN the API runs
- WHEN the queue is requested with the time zone `Mars/Base`
- THEN the answer is 400

#### Scenario: No time zone

- GIVEN the API runs
- WHEN the queue is requested without a time zone
- THEN the answer is 400

### Requirement: Question not answered

A merged pull request SHALL have the reason "question not answered" when its body has at least one unticked box outside the excluded sections. A section is excluded when its heading, or the heading of a section around it, contains "test plan", "visual qa", "checklist" or "evidence" in any case. The reason SHALL carry the number of these boxes and the text of the first one. Boxes in code blocks and in HTML comments SHALL NOT count.

#### Scenario: Unticked boxes

- GIVEN a merged pull request whose body has two unticked boxes and one ticked box under "What a user sees"
- WHEN the queue is computed
- THEN it has the reason "question not answered" with the number 2 and the text of the first unticked box

#### Scenario: Boxes about tests and evidence

- GIVEN a merged pull request whose unticked boxes are only under "Test plan", under "Release checklist" and under "Screens", a part of the section "EVIDENCE"
- WHEN the queue is computed
- THEN it does not have the reason "question not answered"

#### Scenario: A section after an excluded one

- GIVEN a merged pull request with an unticked box under "Found and left", which follows the section "Evidence" at the same level
- WHEN the queue is computed
- THEN the box counts as a question

#### Scenario: Boxes that GitHub does not show as boxes

- GIVEN a merged pull request whose unticked boxes are only in a code block and in an HTML comment
- WHEN the queue is computed
- THEN it does not have the reason "question not answered"

#### Scenario: A question over two lines

- GIVEN a merged pull request whose first unticked box goes on in the next line
- WHEN the queue is computed
- THEN the text in the reason has both lines, joined by a space

#### Scenario: No body

- GIVEN a merged pull request without a body
- WHEN the queue is computed
- THEN it does not have the reason "question not answered"

### Requirement: A user can notice it

A merged pull request SHALL have the reason "a user can notice it" when it changes a file `docs/specs/<name>/spec.md` that existed before, except the one of `operations`, and at least one file outside `docs/`. The reason SHALL carry the names of these specs in alphabetical order.

#### Scenario: Two specs and code

- GIVEN a merged pull request that modifies the specs `settings` and `categories` and a file in `packages/`
- WHEN the queue is computed
- THEN it has the reason "a user can notice it" with the names `categories` and `settings`

#### Scenario: A new spec

- GIVEN a merged pull request that adds the spec `auth`, modifies no other spec and changes code
- WHEN the queue is computed
- THEN it does not have the reason "a user can notice it"

#### Scenario: Only documents

- GIVEN a merged pull request that modifies a spec and only files in `docs/`
- WHEN the queue is computed
- THEN it does not have the reason "a user can notice it"

#### Scenario: Operations

- GIVEN a merged pull request that modifies only the spec `operations` and code
- WHEN the queue is computed
- THEN it does not have the reason "a user can notice it"

### Requirement: Differs from the story

A merged pull request SHALL have the reason "differs from the story" when the latest review of the merged commit has at least one item with the status `deviated`. The reason SHALL carry the ids of these items. The merged commit is the last commit of the branch of the pull request.

#### Scenario: A deviated item

- GIVEN a merged pull request whose review of the merged commit has the items B1 `done` and A2 `deviated`
- WHEN the queue is computed
- THEN it has the reason "differs from the story" with the id A2

#### Scenario: A newer review without the deviation

- GIVEN two reviews of the merged commit, the older with a `deviated` item and the newer without one
- WHEN the queue is computed
- THEN it does not have the reason "differs from the story"

### Requirement: Merged past the review

A merged pull request SHALL have the reason "merged past the review" when there is no review of the merged commit, or when the verdict of the latest one is `changes`.

#### Scenario: Only an older commit was reviewed

- GIVEN a merged pull request whose only review passed an earlier commit
- WHEN the queue is computed
- THEN it has the reason "merged past the review"

#### Scenario: Merged with requested changes

- GIVEN a merged pull request whose latest review of the merged commit has the verdict `changes`
- WHEN the queue is computed
- THEN it has the reason "merged past the review"

#### Scenario: The merged commit passed

- GIVEN a merged pull request whose latest review of the merged commit has the verdict `pass`
- WHEN the queue is computed
- THEN it does not have the reason "merged past the review"

### Requirement: The review cannot be read

A merged pull request SHALL have the reason "the review cannot be read" when the latest review of the merged commit has a verdict that is not known, or `afk-data` that has an unknown version, cannot be read or is missing although the review names a story. A review that names no story needs no `afk-data`.

#### Scenario: Unknown version

- GIVEN a merged pull request without any other reason, whose review of the merged commit has `afk-data` with the version 2
- WHEN the queue is computed
- THEN it is a row with the reason "the review cannot be read" and is not quiet

#### Scenario: Broken data

- GIVEN a merged pull request whose review of the merged commit has `afk-data` that is cut in the middle
- WHEN the queue is computed
- THEN it is a row with the reason "the review cannot be read"

#### Scenario: A story review without its data

- GIVEN a merged pull request whose review of the merged commit names a story and has no `afk-data`
- WHEN the queue is computed
- THEN it is a row with the reason "the review cannot be read"

#### Scenario: Unknown verdict

- GIVEN a merged pull request whose review of the merged commit has the verdict `maybe`
- WHEN the queue is computed
- THEN it is a row with the reason "the review cannot be read"

#### Scenario: A review outside a story

- GIVEN a merged pull request whose review of the merged commit passed, names no story and has no `afk-data`
- WHEN the queue is computed
- THEN it does not have the reason "the review cannot be read"

#### Scenario: A review written by the afk scripts

- GIVEN a review marker and a story review with a deviated item, formatted by the scripts in `scripts/afk`
- WHEN Docket reads them
- THEN it gets the commit, the verdict and the status of each item
- AND it knows every key of the data

### Requirement: Whose reviews count

A review SHALL count only when its author is in `humans` of the `afk.config.json` of the repository. A comment of anyone else that looks like a review SHALL be ignored.

#### Scenario: A foreign review

- GIVEN a merged pull request whose only review of the merged commit, with the verdict `pass`, was written by a login that is not in `humans`
- WHEN the queue is computed
- THEN it has the reason "merged past the review"

#### Scenario: A foreign review after a real one

- GIVEN a review of the merged commit with the verdict `pass` by a login in `humans`, and a later one with the verdict `changes` by another login
- WHEN the queue is computed
- THEN the pull request does not have the reason "merged past the review"

### Requirement: Rows and their order

A pull request with at least one reason SHALL be one row with all its reasons in this order: question not answered, differs from the story or the review cannot be read, merged past the review, a user can notice it. The rows of a day SHALL be sorted by their first reason in the same order, then by number. A pull request without a reason SHALL be quiet; quiet pull requests are sorted by number.

#### Scenario: Several reasons

- GIVEN a merged pull request with an unticked question, a `deviated` item, the verdict `changes` and a changed spec with code
- WHEN the queue is computed
- THEN it is one row with the reasons "question not answered", "differs from the story", "merged past the review" and "a user can notice it", in this order

#### Scenario: Order of the rows

- GIVEN on one day #5 with "a user can notice it", #6 with "merged past the review", #9 and #7 with "question not answered" and #8 with "differs from the story"
- WHEN the queue is computed
- THEN the rows are #7, #9, #8, #6, #5

### Requirement: Dependency bots are quiet

A pull request opened by a dependency bot (`dependabot[bot]` or `renovate[bot]`) SHALL always be quiet.

#### Scenario: A bot with an unticked box and no review

- GIVEN a merged pull request of `dependabot[bot]` with an unticked box in its body and no review
- WHEN the queue is computed
- THEN it is quiet

### Requirement: Texts are returned as they are

A text of a pull request SHALL be returned as plain text in JSON, unchanged. Nothing in the API SHALL interpret the HTML or Markdown in it.

#### Scenario: HTML in a question

- GIVEN a merged pull request whose first question is `<img src=x onerror=alert(1)> **bold** &amp;`
- WHEN the queue is computed
- THEN the text in the reason is exactly `<img src=x onerror=alert(1)> **bold** &amp;`
