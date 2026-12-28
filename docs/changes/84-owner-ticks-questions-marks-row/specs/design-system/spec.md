## ADDED Requirements

### Requirement: Checkbox

A checkbox SHALL take its name from a text of the page that the caller points to. Its area for the pointer SHALL be at least 36 by 36 px, and at least 44 by 44 px on a window narrower than 1024 px. It SHALL change with a click and with Space, and with the keyboard focus it SHALL have a visible ring. Its border and its mark SHALL have a contrast of at least 3:1 in both themes.

#### Scenario: Name and state

- GIVEN a checkbox that is not ticked and points to the text "First question"
- WHEN the user clicks it, and then presses Space on it
- THEN assistive technology gets a checkbox with the name "First question", first ticked and then not ticked
- AND its action runs once each time, with the new state

#### Scenario: Two widths

- GIVEN windows 1024 and 1023 px wide
- WHEN a checkbox is shown
- THEN its area for the pointer is at least 36 by 36 px, and at least 44 by 44 px

#### Scenario: Keyboard focus of a checkbox

- GIVEN a ticked checkbox and one that is not, in each theme
- WHEN the user moves the focus to them with Tab
- THEN each has a visible ring
