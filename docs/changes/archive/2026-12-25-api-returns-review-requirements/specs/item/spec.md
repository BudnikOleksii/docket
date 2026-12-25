## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Answer for one open pull request

`GET /api/items/:owner/:repo/:number` SHALL return an open pull request of a repository that Docket reads: the state of its repository (`readAt` and what is wrong with it, as in the queue), number, title, address on GitHub, the full SHA of its head commit, the reason it has by the rules of the queue or none, the latest review of the head commit or none, what this review says about each requirement of the story, the number of all files and changed lines, and each file on a risky path with its diff. Owner and name SHALL be compared without regard to case.

#### Scenario: The recorded pull request

- GIVEN the recorded files
- WHEN `/api/items/owner/supertool/229` is requested
- THEN the answer has the head `0bf46d3116ff4eeddbb121e3c4e491e8f0200156`, 15 files with 348 lines, a passed review of 2026-12-24T12:17:17Z and the reason "approval needed" with 325 lines
- AND it has 12 files on risky paths with 325 lines, and the diff of each

#### Scenario: A pull request without a reason

- GIVEN the recorded #231, whose head commit has a review with the verdict `changes` and which touches no risky path
- WHEN it is requested
- THEN the answer has no reason, the review with requested changes, 12 files with 202 lines and no file on a risky path

#### Scenario: Another case of the address

- GIVEN the recorded files
- WHEN `/api/items/Owner/SuperTool/229` is requested
- THEN the answer is the one of #229
