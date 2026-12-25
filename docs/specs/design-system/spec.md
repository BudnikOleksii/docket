# Design system

## Purpose

Themes, language and the behaviour of the shared components: what every page of Docket has in common, whatever it shows.

## Requirements

### Requirement: Title of the tab

The title of the browser tab SHALL say in the language of the page what the page is. The queue page SHALL have the title "Docket: attention queue" in English and "Docket: черга уваги" in Ukrainian. When the browser asks only for languages that Docket does not have, the title SHALL be the English one.

#### Scenario: English browser

- GIVEN a browser whose language is English (`en-US`)
- WHEN the user opens `/`
- THEN the title of the tab is "Docket: attention queue"

#### Scenario: Ukrainian browser

- GIVEN a browser whose language is Ukrainian (`uk-UA`)
- WHEN the user opens `/`
- THEN the title of the tab is "Docket: черга уваги"

#### Scenario: Browser language that Docket does not have

- GIVEN a browser whose only language is German (`de-DE`)
- WHEN the user opens `/`
- THEN the title of the tab is "Docket: attention queue"

### Requirement: Theme

Every page SHALL have a light and a dark theme with the colours of the design system. The theme SHALL follow the system, and `data-theme="light"` or `data-theme="dark"` on `html` SHALL fix it whatever the system says.

#### Scenario: The theme follows the system

- GIVEN `html` has no `data-theme`
- WHEN the user opens `/` with a system in the light theme, and then with a system in the dark theme
- THEN the page background is `#f5f6f8` in the first case and `#101319` in the second

#### Scenario: The dark theme is fixed

- GIVEN a system in the light theme
- WHEN `html` has `data-theme="dark"`
- THEN the page background is `#101319`

#### Scenario: The light theme is fixed

- GIVEN a system in the dark theme
- WHEN `html` has `data-theme="light"`
- THEN the page background is `#f5f6f8`

### Requirement: Contrast of the colours

In both themes a text colour SHALL have a contrast of at least 4.5:1 on every background it is meant for, and the border colour of a control SHALL have at least 3:1 on every background a control may stand on.

#### Scenario: Text on its backgrounds

- GIVEN the colour tokens of one theme
- WHEN the contrast of each text colour with each of its backgrounds is computed
- THEN every value is at least 4.5:1, in the light and in the dark theme

#### Scenario: Border of a control

- GIVEN the colour tokens of one theme
- WHEN the contrast of the control border with the page background, the surface and the surface container is computed
- THEN every value is at least 3:1, in the light and in the dark theme

### Requirement: Fonts

Text SHALL be set in IBM Plex Sans (400 and 600), and commits, paths and code in IBM Plex Mono (400), both for Latin and Cyrillic letters. The app SHALL serve the font files itself, and opening a page SHALL send no request to another origin.

#### Scenario: Ukrainian page

- GIVEN a browser whose language is Ukrainian (`uk-UA`)
- WHEN the user opens `/`
- THEN the Cyrillic file of IBM Plex Sans is loaded from the origin of the app
- AND no request goes to another origin

#### Scenario: Every face is there

- GIVEN a page with Latin and Ukrainian text in IBM Plex Sans 400 and 600 and in IBM Plex Mono 400
- WHEN its fonts have loaded
- THEN the Latin and the Cyrillic face of each of the three are loaded, and no other weight is declared

### Requirement: Typography

Typography SHALL offer the looks title (28 px), section (18 px), card title (16 px), text (14 px), and note and code (both 13 px). On a window narrower than 600 px the title SHALL be 24 px. The look and the HTML element SHALL be chosen separately.

#### Scenario: Five sizes

- GIVEN a window 1440 px wide
- WHEN each look is shown
- THEN its font size is 28, 18, 16, 14, 13 and 13 px, in the order above

#### Scenario: Title on a narrow window

- GIVEN a window 412 px wide
- WHEN the title look is shown
- THEN its font size is 24 px

#### Scenario: A heading that looks like a card title

- GIVEN Typography with the look card title and the element `h2`
- WHEN it is shown
- THEN it is a heading of level 2
- AND its font size is 16 px

### Requirement: Button

A button SHALL have the variant primary or outline and SHALL be at least 36 px high, and at least 44 px on a window narrower than 1024 px. With an address it SHALL be a link with the same look. A disabled button SHALL look disabled, and a button with the keyboard focus SHALL have a visible ring.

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

### Requirement: Badge

A badge SHALL have one of the tones neutral, waiting, good and bad, or be the variant "claim", which has a dashed outline and no fill. A badge SHALL always contain text, so that its colour is not the only sign.

#### Scenario: Tones

- GIVEN a badge of each tone
- WHEN they are shown
- THEN each has a different background
- AND none has a dashed outline

#### Scenario: Claim

- GIVEN a badge of the variant "claim"
- WHEN it is shown
- THEN its outline is dashed and its background is transparent

### Requirement: Disclosure

A disclosure SHALL hide its content until it is opened, SHALL open and close with the mouse and with the keyboard, and SHALL show its state with a mark that changes its direction. It SHALL tell assistive technology whether it is open. It is closed at first unless the page asks for an open one.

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
