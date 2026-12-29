# Item

## MODIFIED Requirements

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
