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

## MODIFIED Requirements

### Requirement: Disclosure

A disclosure SHALL hide its content until it is opened, SHALL open and close with the mouse and with the keyboard, and SHALL show its state with a mark that changes its direction. It SHALL tell assistive technology whether it is open. It is closed at first unless the page asks for an open one. The page SHALL also be able to open it after it was shown; the user can then close it as any other.

#### Scenario: Mouse

- GIVEN a closed disclosure
- WHEN the user clicks its label, and then clicks it again
- THEN the content is visible after the first click and hidden after the second

#### Scenario: Keyboard

- GIVEN a closed disclosure
- WHEN the user moves the focus to it with Tab and presses Enter, and then Space
- THEN the content is visible after Enter and hidden after Space
- AND the focus stays on its label

#### Scenario: State

- GIVEN a closed disclosure
- WHEN the user opens it
- THEN its state for assistive technology changes from collapsed to expanded
- AND its mark points down instead of to the right

#### Scenario: Open at first

- GIVEN a disclosure that the page asks to be open
- WHEN it is shown
- THEN its content is visible without an action

#### Scenario: Opened by the page later

- GIVEN a closed disclosure that is already shown
- WHEN the page opens it, and the user then clicks its label
- THEN its content is visible after the first and hidden after the second
