## MODIFIED Requirements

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

## ADDED Requirements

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
