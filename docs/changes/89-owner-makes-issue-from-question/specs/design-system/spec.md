## ADDED Requirements

### Requirement: Text field of one line

A text field of one line SHALL look like the one of several lines and follow its rules for the label, the note, the border, the focus and a field that cannot be changed for now. It SHALL be at least 36 px high, and at least 44 px on a window narrower than 1024 px. A line break SHALL NOT get into its text.

#### Scenario: Label and note of one line

- GIVEN a field of one line with a label and a note about a text that is not valid
- WHEN assistive technology reads it
- THEN its name is the label, its description is the note, and it is marked as not valid

#### Scenario: Not changeable line

- GIVEN a field of one line with the focus that becomes read only
- WHEN the user types
- THEN the text stays the same, and the field still has the focus

#### Scenario: Height and long text

- GIVEN windows 1024 and 1023 px wide, in both themes, and a field of one line with 300 letters
- WHEN it is shown
- THEN it is at least 36 px and at least 44 px high, and there is no sideways scroll of the page
