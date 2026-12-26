## ADDED Requirements

### Requirement: Decision panel

A decision panel SHALL hold the action of a page next to its content. From 1024 px on it SHALL be a column of 320 px beside the content and stay in view below the top bar while the content scrolls. Below 1024 px it SHALL be a bar over the whole width at the bottom of the window, without the explanation of the action. The bar SHALL have its own place below the content, so that at the end of the page it covers no text, and a control of the content that gets the focus from the keyboard SHALL be visible above it.

#### Scenario: Beside the content

- GIVEN a window 1024 px wide and content that is higher than the window
- WHEN the user scrolls to the middle and to the end of the content
- THEN both times the whole panel is in the window, to the right of the content and below the top bar

#### Scenario: Bar at the bottom

- GIVEN a window 1023 px wide with the same content
- WHEN it is shown, and when the user scrolls to its end
- THEN both times the panel is at the bottom of the window, over its whole width and without the explanation
- AND at the end the last line of the content is above it

#### Scenario: Focus above the bar

- GIVEN a window 412 px wide and content with many links
- WHEN the user moves through them with Tab
- THEN each link with the focus is wholly above the bar

#### Scenario: A long message in the bar

- GIVEN a window of 412 × 915 px and the longest message of an approval that failed, in Ukrainian
- WHEN the bar is shown
- THEN it takes at most half of the height of the window, and there is no sideways scroll

## MODIFIED Requirements

### Requirement: Button

A button SHALL have the variant primary or outline and SHALL be at least 36 px high, and at least 44 px on a window narrower than 1024 px. With an address it SHALL be a link with the same look. A disabled button SHALL look disabled. A button MAY be disabled in a way that keeps the focus: it SHALL look the same, assistive technology SHALL get it as disabled, and it SHALL do nothing. A button with the keyboard focus SHALL have a visible ring.

#### Scenario: Height on a wide window

- GIVEN a window 1024 px wide
- WHEN a button and a link that looks like a button are shown, in both variants
- THEN each is at least 36 px high

#### Scenario: Height on a narrow window

- GIVEN a window 1023 px wide
- WHEN a button and a link that looks like a button are shown, in both variants
- THEN each is at least 44 px high

#### Scenario: A button that is a link

- GIVEN a button with an address
- WHEN it is shown
- THEN assistive technology finds a link with that address and no button

#### Scenario: A button that acts

- GIVEN a button without an address
- WHEN the user clicks it, or presses Enter or Space on it
- THEN its action runs once each time

#### Scenario: A disabled button

- GIVEN a disabled button in each variant
- WHEN they are shown
- THEN each has half the opacity and the pointer says that it cannot be pressed

#### Scenario: Keyboard focus

- GIVEN a button
- WHEN the user moves the focus to it with Tab
- THEN it has a solid ring 2 px wide, 2 px away from its border

#### Scenario: Disabled with the focus

- GIVEN a button with the focus that becomes disabled and keeps the focus, in each variant
- WHEN the user clicks it and presses Enter and Space on it
- THEN its action does not run, and it still has the focus and its ring
- AND it has half the opacity, the pointer says that it cannot be pressed, and assistive technology gets it as disabled

### Requirement: Alert

An alert SHALL show a text in the tone success, warning or error and MAY have one button. Assistive technology SHALL get a success and a warning as a status and an error as an alert. The text and the border of the button SHALL have the text colour of the tone.

#### Scenario: Three tones

- GIVEN an alert of each tone
- WHEN they are shown
- THEN their backgrounds differ
- AND the success and the warning have the role `status` and the error the role `alert`

#### Scenario: Button of an alert

- GIVEN an alert with a button
- WHEN the user presses the button
- THEN its action runs once
- AND the border of the button has the colour of the text of the alert
