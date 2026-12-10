# When the Mountain Calls — The ASCII Roguelike

[![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/shincanx/when-the-mountain-calls-roguelike-b/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/shincanx/when-the-mountain-calls-roguelike-b/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original desktop browser roguelike drawn in ASCII, built for the [When the Mountain Calls bounty on make.fun](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890).

One adventurer, `@`, crosses a seeded mountain pass of nine connected regions, one keyboard turn at a time. Each seed sets a single quest — recover a relic, break a curse, or drive out a beast. A true clue points the way (and a false rumour tries to mislead you), the gear you find gets you past the danger, and the pass is changed when you turn back through it. Death ends the run, and the run reports its outcome.

## How it plays

- **Move:** arrows / WASD / HJKL — one key, one turn.
- **Quest:** each seed sets exactly one quest, shown with its true clue and a false rumour. The target waits in Region 9; come home to the trailhead (H), Region 1, to win.
- **Gear gates danger:** Rope crosses the chasm, Cloak shelters you in the blizzard, Iron Key opens the locked gate, Axe clears the fallen trees. Gear hides where the clue says it does.
- **Ordinary encounters with a real choice:** bump a wolf, brigand, wraith or goat and choose — fight, sneak, slip past under your Cloak, offer food, or retreat. Every choice trades something different: health, food, gear, time, or risk.
- **The return journey changes the pass:** once the quest is done, rockfall seals the high trail, a storm rolls in, the river floods, and a fresh gap opens in the rock. Changed tiles are marked red on the map.
- **Death ends the run:** HP 0 reports the cause, the quest, the turns, the regions visited and the gear carried. `R` retries the same seed, `N` starts a new mountain.

## Play it

Open `game/index.html` in desktop Chrome — no build step, no network request. `?seed=123` picks a seed; `?shot=1..4` shows the staged screenshots (cover, encounter, return journey, victory).

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun game library.
- `game/index.html` — page shell and styling.
- `game/src/random.js` — seeded randomness (one seed = one pass, one quest, one set of rolls).
- `game/src/quest.js` — the seed's one quest, its true clue, its false rumour, gear and hazards.
- `game/src/map.js` — the nine-region pass, its corridors, hazards, gear, creatures, and the changed pass on the way back.
- `game/src/encounter.js` — ordinary encounters and their five tactical choices.
- `game/src/state.js` — the run: movement, pickups, quest completion, death and victory.
- `game/src/render.js` — the ASCII map and the panels (seed, region, quest, clue, gear, log, legend).
- `game/src/input.js` — keyboard turns.
- `game/src/shots.js` — the staged states the screenshots show, rendered by the game's own code.
- `game/src/main.js` — boot.
- `screenshots/` — four real renders of the game's own code in a browser.

ASCII only — no borrowed art. An original roguelike, written for make.fun.
