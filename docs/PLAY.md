# Dashboard quests and badges

The account dashboard contains the quest board and badge case. The daily maze
is still available from relevant quests and at /maze. Legacy Play and Arcade
URLs redirect to the dashboard; there is no Arcade promotion or active Arcade
quest. Existing sparkles and browser-local quest progress are not deleted.
Quests never ask for or count donations.

### Where progress is kept

In the visitor's browser (`localStorage` keys `rb_quests`, `rb_quest_once`,
`rb_badges`, `rb_maze_best`). Nothing is sent. Kind Robots keeps game progress
for signed-in players through `PUT /api/game-saves/:game`, but that route uses
`requireHumanApiUser`, which turns away Rainbow's delegation token, so account
sync needs a Kind Robots change first. Kind Robots achievements
(`POST /api/achievements/records`) do accept Rainbow's token, but each badge
needs an `Achievement` row seeded in Kind Robots first. Both are follow-ups.

## Web game picks from the Kind Robots pitches

Picked from Conductor `pitches/daily/2026-10-01` to `2026-10-12`. The test:
playable in a minute, the same for everyone each day (so results are worth
sharing), no AI or server needed at play time, and easy to tie to nets,
mosquitoes or kindness.

| Pick | Pitch | Status | Why it fits Rainbow |
| --- | --- | --- | --- |
| Daily Maze | Kind Daily Maze (rejected for KR) | **Built** | Seeded daily, spoiler-free share line, carries a net to a village |
| Daily Riddle | Kind Daily Riddle (approved, unbuilt) | Next | Daily habit; riddles can teach malaria facts |
| Kindness Passport | Kind Sticker Stamp Quest (rejected for KR) | Next | Is a quest system already: one kind act a day, one stamp |
| Which butterfly are you? | Robot Species Sorting Quiz (approved) | Next | Share cards are the most viral format on the list |
| Malaria Trivia Trail | Kind Trivia Trail (approved) | Later | Teaches the cause; needs ~200 checked questions |
| Net Match | Robot Memory Match (rejected for KR) | Later | Tiny, phone friendly |
| Sky Lantern Letters | Robot Sky Lantern Letters (rejected for KR) | Later | Kind notes people send each other |
