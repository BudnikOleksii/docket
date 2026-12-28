## ADDED Requirements

### Requirement: Tick the questions on the page

On the page of a merged pull request with questions the owner SHALL tick each question with its checkbox and take the tick back in the same way. The page SHALL show the change at once, before the API has answered, and SHALL say how many of the questions are ticked. No request SHALL hold up another question, and several changes of one question SHALL reach the API in the order in which they were made. A double click on a checkbox SHALL act as two clicks. A refresh SHALL NOT undo a change that is not answered yet. The page SHALL stay open after the last tick, and SHALL have no "Seen" button and no way to tick several questions at once. After the API has confirmed, the queue SHALL show the same number of ticks, and a row whose questions are all ticked SHALL be in the quiet line of its day, also when the user has left the page before the answer.

#### Scenario: Progress on the page

- GIVEN the recorded #196 with 10 questions
- WHEN the user ticks two of them, in English, and in Ukrainian
- THEN the page says first "0 of 10 looked at" and then "2 of 10 looked at", and "Переглянуто 0 з 10" and "Переглянуто 2 з 10"
- AND from 1024 px on it also says "Kept in Docket only. GitHub does not change. The row leaves the queue when every question is ticked.", and "Лише в Docket. На GitHub нічого не змінюється. Рядок зникне з черги, коли кожне питання буде позначено."

#### Scenario: Shown at once

- GIVEN an API that has not answered the mark yet
- WHEN the user ticks a question
- THEN its checkbox is ticked and the progress counts it
- AND both stay so when a refresh answers without this tick before the mark is confirmed

#### Scenario: Two questions at the same time

- GIVEN a request for the first question that has no answer yet
- WHEN the user ticks the second one
- THEN its request is sent without waiting for the first one
- AND both are ticked after the two answers, in whatever order they come

#### Scenario: Ticked and taken back quickly

- GIVEN an API that answers slowly
- WHEN the user ticks a question and takes the tick back before the first answer
- THEN the API gets first `PUT` and, after its answer, `DELETE`
- AND the question is not ticked from the second click on

#### Scenario: Double click on a checkbox

- GIVEN a question that is not ticked
- WHEN the user makes a double click on its checkbox
- THEN the API gets first `PUT` and then `DELETE`, and the question is not ticked

#### Scenario: Back in the queue with some ticks

- GIVEN the recorded queue, from which the user opened #196
- WHEN two questions are ticked and the user goes back
- THEN the row of #196 shows "2 / 10"

#### Scenario: The last tick

- GIVEN #196 with 9 of 10 questions ticked
- WHEN the user ticks the last one
- THEN the page stays open and says "10 of 10 looked at"
- AND after the way back the queue has no row #196, and it stands in the quiet line of 2026-12-23 as seen

#### Scenario: The user leaves before the answer

- GIVEN the last tick of #196, which the API has not confirmed yet
- WHEN the user goes back to the queue and the API then confirms
- THEN the row moves into the quiet line, and no page opens

#### Scenario: A tick of a seen row is taken back

- GIVEN #196 with all 10 questions ticked
- WHEN the user takes one tick back on its page and goes back to the queue
- THEN #196 is a row again with "9 / 10"

### Requirement: Mark a row as seen

"Seen" SHALL mark a row without questions as a whole, in the queue and on the page of the pull request. While the request runs, the button SHALL be disabled without losing the focus, and another press SHALL send nothing. The row SHALL change only after the API has confirmed: in the queue it then SHALL move into the quiet line of its day, which stays open or closed as it was. The page SHALL stay open, SHALL say that the pull request is seen and SHALL have "Bring back" in the place of "Seen". From 1024 px on the page SHALL say beside "Seen" what it does; beside "Bring back" there is no explanation. The second click of a double click on "Seen" SHALL NOT mark a row and SHALL NOT bring one back, in the queue and on the page.

#### Scenario: Seen in the queue

- GIVEN the recorded queue
- WHEN the user presses "Seen" of #131
- THEN 2026-12-22 has no row, still says "2 merged" and has the quiet line "2 quiet merges"
- AND after a reload of the page it is the same

#### Scenario: Seen on the page

- GIVEN the page of the recorded #131, opened from the queue, in English, and in Ukrainian
- WHEN the user presses "Seen", and "Бачив"
- THEN the page stays open, says "Seen", and "Бачив", and has the button "Bring back", and "Повернути", which has the focus
- AND after the way back the queue has #131 in the quiet line of 2026-12-22

#### Scenario: What "Seen" does

- GIVEN the page of the recorded #131 on a window 1024 px wide, in English, and in Ukrainian
- WHEN it is shown
- THEN it says "Kept in Docket only. GitHub does not change. The row moves to the quiet merges of its day.", and "Лише в Docket. На GitHub нічого не змінюється. Рядок перейде до тихих мерджів свого дня."
- AND it says nothing about questions

#### Scenario: While it runs

- GIVEN an API that has not answered yet
- WHEN the user presses "Seen" twice, and Enter on it
- THEN one request was sent, the row is still there, and its button is disabled and has the focus

#### Scenario: Double click

- GIVEN the recorded 2026-12-24 with the rows #226 and #228 below each other
- WHEN the user makes a double click on "Seen" of #226
- THEN #226 is seen and #228 is still a row

#### Scenario: Double click on the page

- GIVEN the page of the recorded #131
- WHEN the user makes a double click on "Seen", whose second click comes after the API has confirmed the first
- THEN #131 is seen, the page has the button "Bring back", and no `DELETE` was sent

#### Scenario: GitHub cannot be read

- GIVEN a repository with the failure `GITHUB_NOT_ANSWERING` and stored data with a row
- WHEN the user marks the row
- THEN it is marked as in "Seen in the queue"

#### Scenario: An older answer of the queue

- GIVEN a request for the queue that was sent before the mark and is answered after it, with the row
- WHEN the mark is confirmed
- THEN the row does not come back

### Requirement: Bring a row back

"Bring back" in the quiet line SHALL remove every mark of the pull request, with one request. The row SHALL be in its day again as soon as the API has given the queue with it; until then the button SHALL be disabled without losing the focus. The page of a seen pull request without questions SHALL have the same button; on the page of one with questions the owner takes back the ticks one by one. The second click of a double click on "Bring back" SHALL NOT mark a row and SHALL NOT bring one back, in the quiet line and on the page.

#### Scenario: A row without questions comes back

- GIVEN the recorded queue in which #131 is seen
- WHEN the user opens the quiet line of 2026-12-22 and presses "Bring back" of #131
- THEN #131 is a row of 2026-12-22 with the button "Seen", and the quiet line is open and says "1 quiet merge"

#### Scenario: A row with questions comes back without its ticks

- GIVEN #196 with its 10 questions ticked, whose page the user has seen
- WHEN the user presses "Bring back" of it in the quiet line, and then opens the page
- THEN the row shows "0 / 10", and no question on the page is ticked at any time

#### Scenario: Back on the page

- GIVEN the page of #131, which is seen
- WHEN the user presses "Bring back"
- THEN the page has the button "Seen", which has the focus, and the queue has the row #131

#### Scenario: Double click on "Bring back" on the page

- GIVEN the page of #131, which is seen
- WHEN the user makes a double click on "Bring back", whose second click comes after the page has "Seen" again
- THEN #131 is not seen, the page has the button "Seen", and no `PUT` was sent

#### Scenario: Double click on "Bring back" in the quiet line

- GIVEN the open quiet line of 2026-12-24 with the seen #226 and #228 below each other
- WHEN the user makes a double click on "Bring back" of #226
- THEN #226 is a row again, #228 is still seen, and one `DELETE` was sent

#### Scenario: The queue cannot be loaded after it

- GIVEN a seen row, and an API that confirms "Bring back" and then stops answering
- WHEN the user presses it
- THEN the queue says that the API does not answer, and the button can be pressed again
- AND the row is there after the next successful answer

### Requirement: A mark that is not saved

When the API refuses a mark, answers with an error, or gives no answer within 10 seconds, the page SHALL show again what was there before, SHALL say with the role `alert` that the change was not saved and why, and SHALL ask the API again and show what it answers. After a refusal the reason SHALL be that the pull request has changed; after anything else, also an error or an answer that cannot be read, it SHALL be that the API does not answer. A message SHALL go when the owner changes the same question or presses the button of the same pull request again. It SHALL also go when the API says that the question already is as the owner wanted, and, unless the API refused the change, that the pull request is. A failed change SHALL NOT give a message when the owner has made a newer change of the same question. On the page of the pull request the message SHALL be in view whatever the scroll position is; in the queue it SHALL stand in the row or in the entry of the quiet line.

The message SHALL stay when the new answer takes away the button or the checkbox that was used, also when the pull request has no reason for a row any more. In the queue it then SHALL move with the pull request into the quiet line, which SHALL open for it. When the new answer of the queue does not have the pull request at all, the queue SHALL show no message. When the API does not know the pull request any more, its page SHALL be the one of an item that Docket does not know, with the message and with nothing to mark. When the control that had the focus is gone but the row or the entry is still at its place, the focus SHALL go to its title; on the page of the pull request it SHALL go to the message. When the user has left the page of the pull request before the failure, the queue SHALL show the row as it is stored.

#### Scenario: A tick is not saved

- GIVEN the page of #196 with 1 tick, and an API that does not answer
- WHEN the user ticks another question, in English, and in Ukrainian
- THEN after the failure it is not ticked, the page says "1 of 10 looked at" and "The change was not saved. The API does not answer.", and "Зміну не збережено. API не відповідає."
- AND the first tick is still there, and the focus is still on the checkbox

#### Scenario: An error instead of a refusal

- GIVEN the page of #196, and an API that answers a mark with the status 500, and once with an error that cannot be read
- WHEN the user ticks a question
- THEN both times it is not ticked, and the page says "The change was not saved. The API does not answer."

#### Scenario: One of two is not saved

- GIVEN two questions ticked one after the other, of which the API refuses the first and confirms the second
- WHEN both answers are there
- THEN only the second is ticked, and the message stays until the first is ticked again

#### Scenario: The question has changed

- GIVEN a question whose text was changed on GitHub since the page was loaded
- WHEN it is ticked and the API answers `KEY_NOT_KNOWN`
- THEN the page says "The change was not saved. The pull request has changed.", and "Зміну не збережено. Pull request змінився.", and shows the new question without a tick
- AND the message has the focus, because the checkbox that had it is gone

#### Scenario: Taken back before the first answer, which is a failure

- GIVEN a question that was ticked and whose tick was taken back before the first answer
- WHEN the API fails for the `PUT` and confirms the `DELETE`
- THEN the question is not ticked, and there is no message at any time

#### Scenario: "Seen" is not saved

- GIVEN an API that does not answer the mark
- WHEN the user presses "Seen" of a row in the queue, and on the page of the pull request
- THEN the row stays, and both places have the message "The change was not saved. The API does not answer."
- AND the button can be pressed again and has the focus

#### Scenario: The row has questions now

- GIVEN the queue with a row without questions, whose pull request has got 1 question since the queue was loaded
- WHEN the user presses "Seen" of it, the API answers `HAS_QUESTIONS`, and the queue is loaded again
- THEN the row shows "0 / 1", has no button and still says "The change was not saved. The pull request has changed."
- AND the title of the row has the focus

#### Scenario: The page has questions now

- GIVEN the page of the same pull request, loaded before it got the question
- WHEN the user presses "Seen", the API answers `HAS_QUESTIONS`, and the page is loaded again
- THEN the page says "0 of 1 looked at" in the place of the button, and still "The change was not saved. The pull request has changed."
- AND the message has the focus

#### Scenario: No reason for a row any more

- GIVEN a row without questions whose pull request has lost its last reason since the queue and its page were loaded
- WHEN the user presses "Seen" in the queue, and on the page, and the API answers `NOT_A_ROW`
- THEN in the queue the pull request is in the quiet line of its day, which is open, without the word "Seen" and without a button, and its entry says "The change was not saved. The pull request has changed."
- AND the focus is where "Focus and place after a mark" puts it when a row leaves
- AND the page says that there was no reason for a row, has no button, and has the same message, which has the focus

#### Scenario: Docket does not know the pull request any more

- GIVEN a row without questions whose pull request Docket has stopped keeping since the queue and its page were loaded
- WHEN the user presses "Seen" on the page, and in the queue, the API answers `ITEM_NOT_KNOWN`, and the new answer does not have the pull request
- THEN the main heading of the page says that Docket does not know it, and the page has no button and says "The change was not saved. The pull request has changed.", and "Зміну не збережено. Pull request змінився."
- AND this message has the focus
- AND the queue has neither the pull request nor a message, and the focus is where "Focus and place after a mark" puts it when a row leaves

#### Scenario: "Bring back" is not saved

- GIVEN an open quiet line with a seen row, and an API that does not answer
- WHEN the user presses "Bring back"
- THEN the entry stays in the quiet line with the message, and its button can be pressed again

#### Scenario: The answer was lost

- GIVEN an API that saves a tick whose answer never arrives
- WHEN the page has asked again
- THEN the question is ticked, and there is no message

### Requirement: Focus and place after a mark

When a row that has the focus leaves its place in the queue, the focus SHALL go to the title of the next row of the same day, and to the quiet line of the day when no row follows. When an entry of the quiet line that has the focus becomes a row, the focus SHALL go to the title of this row. This SHALL hold for the mouse and the keyboard, and also when a refresh moves the row. A focus that is anywhere else SHALL stay there. What stands above the changed row SHALL stay at its place in the window, as far as the height of the page allows. The queue SHALL scroll only when the place with the new focus would be out of view, and then only until it is in view.

#### Scenario: A row follows

- GIVEN the recorded queue
- WHEN the user moves to "Seen" of #226 with Tab and presses Enter
- THEN #226 is gone, and the title of #228 has the focus

#### Scenario: No row follows

- GIVEN the recorded queue
- WHEN the user presses "Seen" of #131, the only row of its day
- THEN the quiet line of 2026-12-22 has the focus

#### Scenario: The row that came back

- GIVEN the quiet line of 2026-12-22 with the seen #131, which is open
- WHEN the user presses "Bring back" of #131 with Enter
- THEN the title of the row #131 has the focus

#### Scenario: The last quiet pull request comes back

- GIVEN a day whose only quiet pull request is a seen row
- WHEN it is brought back
- THEN the day has no quiet line, and the title of the row has the focus

#### Scenario: The focus went on

- GIVEN a "Seen" that the API has not confirmed yet
- WHEN the user moves the focus to another row and the API then confirms
- THEN the focus stays where the user has put it

#### Scenario: Place of the queue

- GIVEN the recorded queue in a window 400 px high, scrolled so that the heading of 2026-12-24 and its rows #226 and #228 are in view, with the quiet line of that day open
- WHEN the user presses "Seen" of #226, and then brings it back from the quiet line
- THEN after "Seen" the heading of the day is at the same place in the window as before
- AND after each of the two the place with the focus is in view below the top bar
