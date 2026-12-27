## MODIFIED Requirements

### Requirement: Rows and their order

A pull request with at least one reason that is not seen SHALL be one row with all its reasons in this order: question not answered, differs from the story or the review cannot be read, merged past the review, a user can notice it. The rows of a day SHALL be sorted by their first reason in the same order, then by number. A pull request without a reason and a seen one SHALL be quiet; quiet pull requests are sorted by number.

#### Scenario: Several reasons

- GIVEN a merged pull request with an unticked question, a `deviated` item, the verdict `changes` and a changed spec with code
- WHEN the queue is computed
- THEN it is one row with the reasons "question not answered", "differs from the story", "merged past the review" and "a user can notice it", in this order

#### Scenario: Order of the rows

- GIVEN on one day #5 with "a user can notice it", #6 with "merged past the review", #9 and #7 with "question not answered" and #8 with "differs from the story"
- WHEN the queue is computed
- THEN the rows are #7, #9, #8, #6, #5

## ADDED Requirements

### Requirement: Seen rows

A merged pull request with a reason SHALL count as seen when each of its questions is ticked or, when it has no question, when it is marked as a whole. It SHALL then stand among the quiet pull requests of its day and SHALL say there that it is seen; every other quiet one SHALL say that it is not. The number of merges of the day SHALL stay. How a mark is made is in `decisions`.

A tick SHALL belong to the text of its question. When the body of the pull request changes, the ticks of the unchanged questions SHALL stay. A question without a tick SHALL bring the row back, also one that was marked as a whole.

#### Scenario: The recorded questions

- GIVEN the recorded files
- WHEN the 10 questions of #196 are ticked and the queue is requested with the time zone `Europe/Kyiv`
- THEN 2026-12-23 still has 7 merges, and #196 is not among its rows
- AND its quiet pull requests are #196, which is seen, and #219, which is not

#### Scenario: All but one

- GIVEN the recorded files
- WHEN 9 of the 10 questions of #196 are ticked
- THEN #196 is a row

#### Scenario: Marked as a whole

- GIVEN the recorded #131, which has no question
- WHEN it is marked as a whole and the queue is requested
- THEN 2026-12-22 has no row, and its quiet pull requests are #131, which is seen, and #165, which is not

#### Scenario: A changed body

- GIVEN a merged pull request with the questions `Q1` and `Q2`, both ticked
- WHEN its body gets another order, `Q1` under another heading and the new question `Q3`
- THEN it is a row with 3 questions, of which 2 are ticked
- AND after `Q3` is ticked it is seen

#### Scenario: A changed question

- GIVEN a merged pull request with one question, which is ticked
- WHEN the text of the question changes
- THEN it is a row with 1 question, of which none is ticked

#### Scenario: A new question after the mark of the whole row

- GIVEN a merged pull request without a question that was marked as a whole
- WHEN its body gets a question
- THEN it is a row with 1 question, of which none is ticked

#### Scenario: The last open question is deleted

- GIVEN a merged pull request with the ticked question `Q1` and the question `Q2` without a tick
- WHEN `Q2` is deleted from its body
- THEN it is seen

### Requirement: Progress of a row

The reason "question not answered" SHALL carry, next to the number of the questions, how many of them are ticked in Docket.

#### Scenario: No tick

- GIVEN the recorded files and no mark
- WHEN the queue is requested
- THEN #196 has 10 questions, of which none is ticked

#### Scenario: Some ticks

- GIVEN the recorded files
- WHEN two questions of #196 are ticked
- THEN its row has 10 questions, of which 2 are ticked, and its first question is the same as before
