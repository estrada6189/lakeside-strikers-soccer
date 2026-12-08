# Lakeside Strikers — Pocket Soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/estrada6189/lakeside-strikers-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/estrada6189/lakeside-strikers-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Entered in [make.fun's "Make the best soccer game" bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).

A complete, original 5-a-side soccer game for the make.fun bounty
“Make the best soccer game”. It runs offline in a desktop browser from
static files, with no network requests and no libraries.

## The game

Emerald Gulls vs Crimson Foxes, on a striped lakeside pitch. You are #9
for the Gulls. A match lasts 2:00. The team ahead when the clock runs
out wins; a draw is a draw.

- A pitch with stripes, centre circle, penalty boxes and two netted goals
- Two teams of five: goalkeeper, two defenders, a forward and a striker
- A ball with dribbling, passing, shooting, bounces and goal detection
- A scoreboard (team names and score), a match clock, and a goal banner
- Title, pause and full-time screens, and a best-margin record kept in
  the browser
- Synthesised sound only (kick, goal, whistle, click) — no audio files

## How to play

- **Move:** WASD or arrow keys. Hold **Shift** to sprint.
- **Shoot:** **Space** — a powerful shot at the Foxes' goal.
- **Pass / shoot at a spot:** click anywhere on the pitch.
- **Pause:** **P** or **Esc**. **M** mutes. **Enter** also starts.
- Kick off from the title screen, play until full time, then press
  Space or click to play again.

## Run it locally

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` via any static server. The game loads only
files under `game/` and makes no network requests.

## Layout

- `main.ts` — the Node 22 entry program: copies `game/` and
  `screenshots/` to the output and writes `dossier.json` with the
  vendored make.fun library in `vendor/makefun-game.ts` (unchanged
  from the kit).
- `game/` — the playable game: `index.html` plus ES modules under
  `game/src/` (`world.js` rules, `render.js` drawing, `input.js`,
  `sound.js`, `shots.js`, `config.js`, `random.js`).
- `screenshots/` — 4 real renders of the game in a browser
  (`1-start.jpg` title, `2-play.jpg` mid-match, `3-goal.jpg` a goal,
  `4-end.jpg` full time). The first by name is the cover.
- `shots.json` — how each screenshot was staged (`?shot=…&seed=1`).
- `serve.ts` — tiny local static server for development only.

## Licence

MIT — see `LICENSE`.
