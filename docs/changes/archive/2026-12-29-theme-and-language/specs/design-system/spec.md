# Design system

## ADDED Requirements

### Requirement: Choice of the theme and the language

The page `/settings` SHALL have below the repositories the group "Theme" ("Тема") with the options "System", "Light" and "Dark" ("Системна", "Світла" and "Темна"), and below it the group "Language" ("Мова") with the options "English" and "Українська", which have these names in both languages and are marked with their own `lang`. Both groups SHALL be there whatever the state of the repositories is, also while they load and when the API does not answer.

A choice SHALL work at once, without a reload, on every screen of the tab: the colours, all texts of Docket, the dates and the numbers, the title of the tab and the `lang` of `html`. It SHALL keep the focus on the chosen option. It SHALL stay after a reload and in a tab that is opened later. A choice of one kind SHALL NOT change the other.

Without a choice the theme SHALL be "System" and the language the first one of the browser that Docket has, or English; the group SHALL mark the option that is in use. "System" SHALL follow the system again. A stored value that Docket does not know or cannot read SHALL count as no choice.

#### Scenario: The groups and their words

- GIVEN a browser in English, and one in Ukrainian, where nothing was chosen
- WHEN the user opens `/settings`
- THEN the groups are "Theme" with "System", "Light" and "Dark", and "Language", and "Тема" with "Системна", "Світла" and "Темна", and "Мова"
- AND "System" and "English" are chosen, and "Системна" and "Українська"
- AND the option "English" has `lang="en"` and "Українська" has `lang="uk"` in both

#### Scenario: Choice without the repositories

- GIVEN an API that has not answered yet, one that answers with an error, and an empty list
- WHEN the user opens `/settings`
- THEN each has both groups, and a choice works

#### Scenario: Dark on a light system

- GIVEN a system in the light theme, and the settings
- WHEN the user chooses "Dark"
- THEN the page background is `#101319` at once, and also on the queue and on the page of #229
- AND after a reload the background is still `#101319` and "Dark" is chosen

#### Scenario: Light on a dark system

- GIVEN a system in the dark theme, and the settings
- WHEN the user chooses "Light" and reloads the page
- THEN the page background is `#f5f6f8` and "Light" is chosen

#### Scenario: Back to the system

- GIVEN a system in the light theme, and the chosen theme "Dark"
- WHEN the user chooses "System"
- THEN `html` has no `data-theme` and the page background is `#f5f6f8`, also after a reload
- AND when the system changes to the dark theme, the background is `#101319`

#### Scenario: Another language

- GIVEN a browser in English, and the settings with the recorded data
- WHEN the user chooses "Українська"
- THEN at once the main heading is "Налаштування", the entry of the repository says when it was read in Ukrainian, `html` has `lang="uk"`, and "Українська" has the focus
- AND the queue has the main heading and the dates in Ukrainian
- AND after a reload the page is still in Ukrainian

#### Scenario: Both choices

- GIVEN the chosen theme "Dark"
- WHEN the user chooses "Українська" and reloads the page
- THEN the page is dark and in Ukrainian

#### Scenario: Two tabs

- GIVEN two open tabs, and "Українська" chosen in the first
- WHEN the user chooses "Dark" in the second, which was not loaded again, and reloads both
- THEN both are dark and in Ukrainian

#### Scenario: Unknown stored value

- GIVEN a browser in English with a system in the light theme, and a stored theme and language that Docket does not have
- WHEN the user opens `/settings`
- THEN the page is light and in English, "System" and "English" are chosen, and a new choice works and stays after a reload

### Requirement: No flash of another theme

A page SHALL be drawn in the chosen theme from the start. The theme SHALL be on `html` before the first content is drawn, without waiting for the app, the API or any other file.

#### Scenario: The app has not started

- GIVEN a system in the light theme and the chosen theme "Dark", and the reverse with "Light"
- WHEN the user opens `/` and no script file of the app has arrived yet
- THEN the page background is already `#101319`, and `#f5f6f8` in the reverse case

#### Scenario: Nothing to fix

- GIVEN the chosen theme "System", no choice, or a stored theme that Docket does not have
- WHEN the user opens `/` and no script file of the app has arrived yet
- THEN `html` has no `data-theme`, and no error is thrown

### Requirement: Choice without storage

When the browser does not allow Docket to store anything, or a write fails, a choice SHALL work on every screen until the page is reloaded. After the reload what is stored SHALL count again, and without a stored choice the system and the browser SHALL decide. The page SHALL throw no error, and everything else SHALL work as with storage.

#### Scenario: Storage is blocked

- GIVEN a browser in English with a system in the light theme that throws an error whenever `localStorage` or `sessionStorage` is touched
- WHEN the user chooses "Dark" and "Українська" and opens the queue and the page of #229
- THEN each is dark and in Ukrainian
- AND after a reload the page is light and in English
- AND no error reaches the page

#### Scenario: Nothing chosen without storage

- GIVEN the same browser
- WHEN the user opens the queue
- THEN it is light and in English, and no error reaches the page

#### Scenario: Only the write fails

- GIVEN the stored theme "Light", and storage that can be read and refuses every write
- WHEN the user chooses "Dark" and opens the queue
- THEN the queue is dark
- AND after a reload the page is light

### Requirement: Group of choices

A group of choices SHALL show a visible name, which is its name for assistive technology, and its options, of which exactly one is chosen. All words SHALL come from the caller, and an option that the caller marks with a language SHALL carry it. The chosen option SHALL differ by more than its colour. The area for the pointer of an option SHALL include its words and SHALL be at least 36 px high, and at least 44 px on a window narrower than 1024 px. The group SHALL be one stop of Tab, the arrow keys SHALL choose the next and the previous option, and with the keyboard focus an option SHALL have a visible ring. The border and the mark of an option SHALL have a contrast of at least 3:1 in both themes. Long words SHALL wrap.

#### Scenario: Click on an option

- GIVEN the group "Theme" with "System", "Light" and "Dark", and "System" chosen
- WHEN the user clicks the words "Dark", and then clicks them again
- THEN assistive technology gets a group "Theme" with three radio buttons, and only "Dark" is chosen
- AND its action ran once, with this option

#### Scenario: Keyboard in a group

- GIVEN the same group
- WHEN the user moves to it with Tab and presses the arrow key down
- THEN "Light" is chosen, has the focus and has a visible ring
- AND the next Tab leaves the group

#### Scenario: Height of an option

- GIVEN windows 1024 and 1023 px wide, in each theme
- WHEN the group is shown
- THEN each option is at least 36 px high, and at least 44 px

#### Scenario: Long words of an option

- GIVEN a window 412 px wide and an option with a text longer than one line
- WHEN the group is shown
- THEN the whole text is readable and the document is not wider than the window

## MODIFIED Requirements

### Requirement: Title of the tab

The title of the browser tab SHALL say in the language of the page what the page is. The queue page SHALL have the title "Docket: attention queue" in English and "Docket: черга уваги" in Ukrainian. When nobody chose a language and the browser asks only for languages that Docket does not have, the title SHALL be the English one.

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

#### Scenario: Chosen language in the title

- GIVEN a browser whose only language is German (`de-DE`), and the settings
- WHEN the user chooses "Українська"
- THEN the title of the tab is "Docket: налаштування" at once, and "Docket: черга уваги" on the queue

### Requirement: Theme

Every page SHALL have a light and a dark theme with the colours of the design system. The theme SHALL follow the system as long as the user has not chosen the light or the dark one, and `data-theme="light"` or `data-theme="dark"` on `html` SHALL fix it whatever the system says.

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
