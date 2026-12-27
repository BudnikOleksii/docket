## ADDED Requirements

### Requirement: Text field

A text field of several lines SHALL have a visible label that is its name, a border with a contrast of at least 3:1, and a visible focus, in both themes. It SHALL grow in height only. A note about its text SHALL be its description. A field that cannot be changed for now SHALL keep the focus and stay readable.

#### Scenario: Label and note

- GIVEN a text field with a label and a note about a text that is not valid
- WHEN assistive technology reads it
- THEN its name is the label, its description is the note, and it is marked as not valid

#### Scenario: Long words

- GIVEN a field 280 px wide with one word of 200 letters
- WHEN it is shown in both themes
- THEN the word is wrapped, and there is no sideways scroll

#### Scenario: Not changeable for now

- GIVEN a field with the focus that becomes read only
- WHEN the user types
- THEN the text stays the same, and the field still has the focus

### Requirement: Dialog

A dialog SHALL lie above the page with a name and a button that closes it. While it is open, the page behind it SHALL NOT be reachable with the keyboard, the pointer or assistive technology. It SHALL close with its button and with Escape. The focus SHALL go into it when it opens, to the control that the caller names, and back to the control that had it before when it closes.

#### Scenario: Focus in and out

- GIVEN a page with a button that opens a dialog with a text field
- WHEN the user opens it with Enter, and closes it once with Escape and once with its button
- THEN the field has the focus while it is open, and the button on the page has it after each close

#### Scenario: Only the dialog

- GIVEN an open dialog
- WHEN the user moves on with Tab many times
- THEN no control of the page behind it gets the focus

#### Scenario: Narrow and low window

- GIVEN a dialog with a long text, a long message and a button, in a window of 412 × 500 px and in both themes
- WHEN it is shown
- THEN it is wholly inside the window, its content scrolls inside it, there is no sideways scroll and axe finds no violation
