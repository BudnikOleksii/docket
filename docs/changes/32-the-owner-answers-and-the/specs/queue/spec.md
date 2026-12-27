## ADDED Requirements

### Requirement: Answered pull request

An open pull request with a reason SHALL NOT wait in the queue while the last comment on it by a login in `humans` is unmarked and newer than the time since when it waits: the owner has spoken, and the agent has the next turn. It SHALL wait again as soon as a marked comment by a login in `humans`, for example a new review, follows, or the reason has a newer time. While it is answered it SHALL count as a pull request without a reason for the card of its story. The answer for its page and the rule of what may be approved SHALL stay as they are, so the owner can still approve it there. An issue with `needs human` SHALL wait until the label is removed, whatever the comments on it are.

#### Scenario: Comment on a pull request that needs approval

- GIVEN a pull request with "approval needed" since 12:17 and an unmarked comment of the owner on it at 12:30
- WHEN the queue is computed
- THEN it does not wait
- AND the answer for its page still has the reason "approval needed", and an approval of its head is a success

#### Scenario: The reviewer has answered

- GIVEN the same pull request with a review of the same commit with the verdict `pass` at 12:50
- WHEN the queue is computed
- THEN it waits with "approval needed" since 12:50

#### Scenario: Other reasons

- GIVEN a pull request with "deviation to accept" and one with "agent stopped", each with an unmarked comment of the owner as its last one, newer than the reason
- WHEN the queue is computed, and again after a marked comment of an agent on each
- THEN neither waits the first time, and both wait the second time

#### Scenario: Comments that do not count

- GIVEN pull requests that need approval since 12:17, one with an unmarked comment of the owner at 12:10, one with an unmarked comment of a login that is not in `humans` at 12:30, and one with a comment of the owner at 12:30 on its story only
- WHEN the queue is computed
- THEN all three wait

#### Scenario: Its story is stopped

- GIVEN an issue with `needs human`, and its pull request, which needs approval and is answered
- WHEN the queue is computed
- THEN the issue waits with "agent stopped"

#### Scenario: A comment on a stopped issue

- GIVEN an issue with `needs human` and a later unmarked comment of the owner
- WHEN the queue is computed
- THEN it waits with "agent stopped"
