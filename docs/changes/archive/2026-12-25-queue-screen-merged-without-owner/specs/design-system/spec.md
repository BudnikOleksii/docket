## ADDED Requirements

### Requirement: Alert

An alert SHALL show a text in the tone warning or error and MAY have one button. Assistive technology SHALL get a warning as a status and an error as an alert. The text and the border of the button SHALL have the text colour of the tone.

#### Scenario: Two tones

- GIVEN an alert of each tone
- WHEN they are shown
- THEN their backgrounds differ
- AND the warning has the role `status` and the error the role `alert`

#### Scenario: Button of an alert

- GIVEN an alert with a button
- WHEN the user presses the button
- THEN its action runs once
- AND the border of the button has the colour of the text of the alert

### Requirement: Skeleton

A skeleton SHALL be a filled bar in the place of a text that is still loading, hidden from assistive technology. It SHALL NOT move when the system asks for reduced motion.

#### Scenario: Placeholder

- GIVEN a skeleton
- WHEN it is shown
- THEN it has a height and a fill, and assistive technology does not find it

#### Scenario: Reduced motion

- GIVEN a system that asks for reduced motion
- WHEN the queue page shows its skeleton
- THEN the skeleton has no animation

### Requirement: Page without barriers

The queue page SHALL have no axe violation and no sideways scroll, in both themes, both languages and at 1440 and 412 px.

#### Scenario: Recorded queue

- GIVEN the recorded data and an open quiet line
- WHEN the page is checked in each combination of theme, language and width
- THEN axe reports no violation
- AND the document is not wider than the window
