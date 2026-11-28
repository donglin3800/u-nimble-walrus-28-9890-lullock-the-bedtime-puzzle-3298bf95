# Lullock

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/donglin3800/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/donglin3800/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Lullock is a bedtime puzzle that dims you to sleep. One slow session: three
rings turn around a moon, and each moon you bring home to the top deepens the
night — the sky darkens, the stars come out, the soft hum quiets — until all
three moons rest and the game closes on four slow breaths. There is no score,
no timer, no fail state and nothing fast. It is a calm wind-down for an adult
who plays to switch off.

## Run it

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 in desktop Chrome. No install, no network:
every script, style and sound is a file in `game/` or made by the game
itself (the hum and chimes are synthesized with WebAudio; there are no audio
files to fetch).

## How to play

- **Drag a ring** to turn it, or click a ring and nudge it with the arrow
  keys (1 / 2 / 3 selects a ring). The rings ease and never hurry, however
  fast you drag.
- Bring each ring's **crescent moon** to the marker at the top of the dial.
  A moon that drifts close settles on its own with a soft chime.
- As moons settle, the moon at the centre waxes from crescent to full and
  the night deepens. When all three moons are home, the breathing cue
  begins: breathe in for four, hold, breathe out for four, four breaths,
  then "Sleep well."
- The **sound** button (bottom of the screen) turns the hum on and off.
  Sound starts only after your first touch or keypress, as browsers require.

## Files

- `game/index.html` — the page; `game/styles.css` — the quiet styling.
- `game/src/boot.js` — builds the night, listens, runs the loop.
- `game/src/moonrings.js` — the three-ring puzzle: dealing, turning, settling.
- `game/src/nightfall.js` — the slow dimming: one number drives the sky.
- `game/src/lullaby.js` — the synthesized hum, chimes and breath swells.
- `game/src/breathing.js` — the closing cue: four slow breaths.
- `game/src/paint.js` — everything drawn: sky, stars, dial, glyphs, moon.
- `game/src/shots.js` — screenshot states (`?shot=start|dusk|breath`).
- `main.ts` — the hand-in: copies `game/` and `screenshots/` to `/output`
  and writes `dossier.json` with the house library.
- `screenshots/` — three real renders of the game: the first turn, late in
  the session, and the breathing cue.

---

<sub>Entered on [make.fun](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) as Lullock: the bedtime puzzle that dims you to sleep.</sub>
