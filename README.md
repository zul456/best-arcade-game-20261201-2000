[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/zul456/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/zul456/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# Starfall Salvage

An entry for the make.fun bounty [best-arcade-game-20261201-2000](https://make.fun/bounty/best-arcade-game-20261201-2000): build the best arcade game.

You are the last salvage pilot in a neon debris field. Blast the
drift-rocks, dodge the spark-drones that hunt you, and scoop up every star
shard they leave behind — each one feeds a combo multiplier that turns a
good run into a great score. Waves keep coming, faster and thicker, until
your three lives run out.

## How to run and play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). Controls:

- **WASD / arrow keys** — fly.
- **Mouse** — aim. **Click / Space** — fire.
- **P** — pause. **M** — mute. **R** — restart.

Score sits at the top, the wave number and hostiles left on the left, your
lives in the top-right corner. Clearing a wave pays a bonus; a combo of six
scoring hits raises the multiplier, up to x5 — but three quiet seconds reset
it. Shards drift toward your ship when you fly close. The best score is
kept in your browser.

## Goal

Push the wave counter as high as it goes. Rocks are worth 25 points,
spark-drones 50, every shard 10 — all multiplied by your combo. A clean
wave pays 50 points per wave cleared. The field never stops escalating:
more hostiles, faster drones, tighter spawns. Three hits and the salvage
run is over — the final score is what the game-over screen shows.

## Screenshots

The four images under `screenshots/` are real renders of this game's own
code, staged deterministically with `?shot=title|play|wave|over&seed=7`.

## Tech

- `game/` — vanilla JavaScript ES modules and canvas 2D; synthesized
  WebAudio effects, no audio or image files, no libraries, no network.
- `main.ts` — the Node 22 program that hands the game in (copies `game/`
  and `screenshots/` to `/output` and writes `dossier.json`).
- `vendor/makefun-game.ts` — the make.fun dossier library, copied unchanged
  from the competition kit.

MIT licensed. Original idea, art, sounds and names — not a copy of any
commercial game.

Referral code: `kz2xm0e8`
