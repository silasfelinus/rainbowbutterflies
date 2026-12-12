# Play: quests, badges, the Kind Arcade and daily games

Silas asked (2026-12-12) for Rainbow Butterflies to borrow from the Kind Robots
games: its own doorway to the Kind Arcade, daily, weekly and evergreen quests,
achievements, and the Kind Robots game pitches that work better as small web
games here.

## Pages

| Path | What it is |
| --- | --- |
| `/play` | Launcher: quests, badges, arcade, daily games, what is coming |
| `/play/quests` | Quest board: 3 daily, 3 weekly, 9 lifetime quests |
| `/play/achievements` | Badge case: 17 lifetime milestones |
| `/play/arcade` | Doorway to the Kind Arcade on Kind Robots (35 cabinets) |
| `/play/daily-maze` | Daily Maze, one seeded maze per Pacific day |

Short addresses `/arcade`, `/quests` and `/maze` redirect to these.

## Quests

- Engine: `utils/quests/` is copied from `kind_robots/utils/quests` so days
  reset at midnight Pacific, weeks on Monday, and everyone gets the same offer
  on the same day. Keep the copies in step.
- Book and badges: `utils/rainbowQuests.ts`.
- Counting: `app/plugins/quests.client.ts` counts page visits (once per day per
  page), vibe pages and returning days; votes and shares count in
  `useMalariaVotes` and the share sheet; arcade cabinets count when opened from
  `/play/arcade`; the maze counts when solved.
- Rule: no quest or badge asks for, or counts, a donation. The contract test
  fails on wording about money.

### Where progress is kept

In the visitor's browser (`localStorage` keys `rb_quests`, `rb_quest_once`,
`rb_badges`, `rb_maze_best`). Nothing is sent. Kind Robots keeps game progress
for signed-in players through `PUT /api/game-saves/:game`, but that route uses
`requireHumanApiUser`, which turns away Rainbow's delegation token, so account
sync needs a Kind Robots change first. Kind Robots achievements
(`POST /api/achievements/records`) do accept Rainbow's token, but each badge
needs an `Achievement` row seeded in Kind Robots first. Both are follow-ups.

## Kind Arcade

`app/data/kindArcade.ts` mirrors `kind_robots/utils/arcade/games.ts`
(`HALL_GAMES`). Cabinets open at `https://kindrobots.org/play/arcade?game=<slug>`;
Chessweeper and Zuzu Showdown open at their own pages. The private Zuzu
pinball preview is left out. The four cabinets about mosquitoes, nets,
butterflies and rainbows lead the page.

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

Left on Kind Robots: idle, music-toy and long games (Lantern Garden, Sound
Garden, Paper Boat Regatta, Pocket Pet, Oracle) and every arcade cabinet,
which Rainbow links to rather than copies.
