## MODIFIED Requirements

### Requirement: Tables at the start

The API SHALL bring the database to the current tables before it accepts requests, on an empty database and on one of an earlier version.

#### Scenario: Empty database

- GIVEN an empty database
- WHEN the migrations run
- THEN the tables `repository`, `item_snapshot`, `decision` and `seen_mark` exist

#### Scenario: Database of the skeleton

- GIVEN a database on which the version without any table has run
- WHEN the migrations run
- THEN the tables `repository`, `item_snapshot`, `decision` and `seen_mark` exist
- AND a second run changes nothing

#### Scenario: Database of the version before

- GIVEN a database with the tables `repository`, `item_snapshot` and `decision` and stored data
- WHEN the migrations run
- THEN the table `seen_mark` exists and the stored data is unchanged
