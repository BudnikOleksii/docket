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
