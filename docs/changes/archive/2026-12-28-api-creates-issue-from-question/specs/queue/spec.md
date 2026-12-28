## ADDED Requirements

### Requirement: Row with an issue

A question from which Docket created an issue SHALL count as ticked, and a row without questions from which it created one as marked as a whole, by the rules of "Seen rows". The owner SHALL be able to take this back like every other mark, and then the pull request is a row again, although the issue exists. How an issue is created is in `decisions`.

#### Scenario: The last question becomes an issue

- GIVEN the recorded #196 with 9 of its 10 questions ticked
- WHEN an issue is created from the last one and the queue is requested
- THEN #196 is not among the rows of 2026-12-23, and it is in the quiet list as seen

#### Scenario: One of several questions

- GIVEN the recorded #196 without a tick
- WHEN an issue is created from its first question
- THEN its row has 10 questions, of which 1 is ticked

#### Scenario: A row without questions

- GIVEN the recorded #131
- WHEN an issue is created from the row
- THEN 2026-12-22 has no row, and #131 is in its quiet list as seen

#### Scenario: Brought back

- GIVEN the recorded #131, from which an issue was created
- WHEN the row is brought back
- THEN #131 is a row of 2026-12-22 again
