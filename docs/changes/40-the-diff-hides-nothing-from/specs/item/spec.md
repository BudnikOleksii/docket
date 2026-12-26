# Item

## ADDED Requirements

### Requirement: Hidden characters on the page

A file on a risky path with hidden characters, as "Hidden characters in a diff file" of the design system defines them, SHALL say in its head how many it has. When the page shows no lines of the file, the number SHALL be given as "at least". A group with such files SHALL say in its head how many files these are, also while it is folded. A file and a group without one SHALL say nothing about it.

#### Scenario: Number of a file

- GIVEN risky files with 1, 2 and 5 hidden characters
- WHEN the page is shown in English, and in Ukrainian
- THEN their heads say "1 hidden character", "2 hidden characters" and "5 hidden characters", and "1 прихований символ", "2 приховані символи" and "5 прихованих символів"

#### Scenario: Number without the lines

- GIVEN a risky file with U+200B in its path and no diff, and one whose diff is cut after a line with U+202E
- WHEN the page is shown in English, and in Ukrainian
- THEN both heads say "At least 1 hidden character", and "Щонайменше 1 прихований символ"

#### Scenario: Folded group

- GIVEN two test files on risky paths, one of them with U+202E in a line, and a code file without a hidden character
- WHEN the page is shown in English, and in Ukrainian
- THEN the head of the folded group of tests says "1 file with hidden characters", and "1 файл із прихованими символами"
- AND the group of code says nothing about it

#### Scenario: Title of a hunk

- GIVEN a risky file with U+202E in the context of a hunk
- WHEN the page is shown in Ukrainian
- THEN the title of the hunk has the mark "U+202E" inside an element with `lang="en"`

### Requirement: Diff that is not complete

When the diff of a file is not complete, as "Diff of a file" of the design system defines it, the page SHALL show no line of this file. It SHALL show its path, its counts, one sentence that says so, and the same link to GitHub as for a file without a diff.

#### Scenario: Cut diffs

- GIVEN a risky file whose diff is cut at a line break inside a hunk, and one whose diff is cut between two hunks
- WHEN the page is shown in English, and in Ukrainian
- THEN each shows its path, its counts and "The diff of this file is not complete here.", and "Diff цього файлу тут неповний."
- AND each has the link "Open on GitHub", and "Відкрити на GitHub", and no line of the diff

## MODIFIED Requirements

### Requirement: Texts of GitHub on the page

The API SHALL return titles, paths and lines of a diff as they are, with one exception: the character U+0000, which the database cannot store, becomes U+FFFD. The page SHALL show them as plain text and mark them with `lang="en"`. In the paths and the diff of a file it SHALL show a mark in the place of each hidden character. Nothing SHALL interpret the HTML or Markdown in them.

#### Scenario: HTML in a changed line

- GIVEN a pull request in whose diff the line `<img src=x onerror=alert(1)> **bold** &amp;` was added
- WHEN its page is shown in Ukrainian
- THEN the line is shown exactly like this inside an element with `lang="en"`, and the page has no such image

#### Scenario: A character that cannot be stored

- GIVEN a live repository with a diff that has U+0000 in a line
- WHEN the item is requested
- THEN the repository has no failure, and the line has U+FFFD in its place
