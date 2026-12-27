## MODIFIED Requirements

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

## ADDED Requirements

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
