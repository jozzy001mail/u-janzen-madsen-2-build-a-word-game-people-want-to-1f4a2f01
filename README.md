# WORDFALL

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/jozzy001mail/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/jozzy001mail/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

WORDFALL — the word game where words rain down. Trace words on a 6×6 letter grid; every word you score pops its tiles and fresh letters rain down from the top, reshaping the board. Chain words within 8 seconds to build a combo multiplier (up to x4). Beat 600 points in 3 minutes.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network, no dependencies: plain static files under `game/`.

## Rules

- **Trace a word** — drag across touching letters (any direction), 3+ letters, then lift to play it.
- **Score it** — a real word pops its tiles; letter points (rare letters pay more) + a length bonus, times your combo.
- **The board rains** — tiles above fall and fresh letters rain in, so the next word is never the one you planned.
- **Combo** — a word within 8 seconds of the last one raises the multiplier: x2, x3, up to x4.
- **Target** — 600 points in 3 minutes wins (300 ★, 600 ★★, 1000 ★★★).

## Controls

- Mouse / touch: drag across letters, lift to play the word.
- Keyboard: type a word, Enter to play it (the game finds its path), Backspace to fix it, Esc to cancel.
- 💡 Hint shows a word hiding on the board (3 per round). 🔀 Shuffle re-deals the letters (3 per round).

## Layout

- `game/index.html` — page, HUD, how-to panel
- `game/styles.css` — all styling
- `game/src/words.js` — the hand-picked dictionary
- `game/src/letters.js` — seeded RNG, letter bag and point values
- `game/src/board.js` — grid state, tracing rules, rain-down refill
- `game/src/scoring.js` — word validation and points
- `game/src/game.js` — round state: timer, combos, hints, shuffle
- `game/src/render.js` — DOM rendering and feedback
- `game/src/shots.js` — deterministic `?shot=` scenes for screenshots
- `game/src/main.js` — input wiring and boot
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes `dossier.json`)

---

<sub>Entered on [make.fun](https://make.fun/?ref=112z8vbj&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
