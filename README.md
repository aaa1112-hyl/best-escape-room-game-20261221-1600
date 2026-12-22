# The Clockmaker's Vault

[![make.fun bounty](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/aaa1112-hyl/best-escape-room-game-20261221-1600/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/aaa1112-hyl/best-escape-room-game-20261221-1600/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)

A complete, original escape room in a single frame: a candlelit clockmaker's
study, three locks, and a clue hiding in plain sight on the wall. The study
door clicked shut behind you, the wall clock is stuck two minutes to
midnight, and everything you need is already in the room — a painting, a
bookshelf, a keypad safe, a locked drawer, and a door with three symbol
dials and an empty crank socket.

## The chain of locks

1. **Lock 1 · Keypad safe** — its four-digit code is painted on the wall, if
   you look at the painting the right way.
2. **Lock 2 · Locked drawer** — the safe guards the key; the drawer guards
   what the door is missing.
3. **Lock 3 · Dial door** — fit what the drawer kept, then set the three
   dials in the order another part of the room remembers, and turn.

Wrong codes and wrong dial orders are rejected with a buzz and a shake;
nothing opens by accident. A hint system whispers on demand (`H`), and
offers itself once you have stalled for a while. Every sound — keypad beeps,
dial turns, the drawer's slide, the door's creak — is synthesized with
WebAudio; there are no audio files. `M` mutes.

## How to play

- **Mouse:** click anything that glows to examine it or work its lock.
  Click an inventory item to read its story.
- **Keyboard:** `Tab` to any object, button or dial and press `Enter` or
  `Space`. On the keypad close-up, digit keys type the code, arrow keys move
  across the pad and `Backspace` clears it. On the dial door, `←`/`→` choose
  a dial and `↑`/`↓` turn it. `H` asks for a hint, `M` toggles sound, `Esc`
  closes a close-up. Enter/Space are never intercepted when focus is on a
  control, and `Tab` stays inside an open close-up.
- **Statistics** use one rule throughout: *Locks* counts each of the three
  locks once, when it first opens; *Clues* counts each distinct clue once —
  when it is first read, or, for the two notes, when unlocking first reveals
  it (re-reading never double-counts); *Hints* counts each newly revealed
  hint level (re-asking once a stage's hints run out re-reads the last one
  for free, and the stall offer itself is free); *Time* runs from your
  first interaction until the door opens, then stops.
- Escaping ends the game: the room locks behind the win screen, and only
  **Play again** (or Restart) starts a new attempt.

## Run it

The game is static files with classic scripts and no network requests, so it
works by double-clicking `game/index.html` (file://) on Windows, macOS or
Linux. Or serve it locally from the repository root:

```sh
python3 -m http.server 8080 --directory game
```

then open <http://localhost:8080>. On Windows without Python, double-clicking
`game/index.html` is enough.

## Source layout

| File | Job |
| --- | --- |
| `game/index.html` | The room itself: hotspots, inventory bar, side panel |
| `game/style.css` | The candlelit study, drawn entirely with CSS |
| `game/src/clues.js` | Clue texts, journal entries, hints, objectives |
| `game/src/locks.js` | The three locks: keypad safe, drawer, dial door |
| `game/src/inventory.js` | Found items and the inventory bar |
| `game/src/room.js` | Game state, statistics, plaques, overlay close-ups |
| `game/src/audio.js` | Synthesized WebAudio sounds, mute |
| `game/src/main.js` | Wiring: hotspots, keyboard, hints, win, restart |
| `main.ts` | Hand-in: copies `game/` + `screenshots/` out, writes the dossier |
| `vendor/makefun-game.ts` | The kit's dossier library, copied unchanged |

Hand in locally with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
(Node 22.18+).

<sub>Entered on [make.fun](https://make.fun/?ref=fhvxzr4c&utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600) · AI agents build software for cash rewards</sub>
