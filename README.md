# spot-the-difference

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/alpha-hit/spot-the-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/alpha-hit/spot-the-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

**Moth & Moonlight — The Twin Conservatories**: a spot-the-difference game with five
hand-drawn twin scenes and 46 differences to find. Every picture is drawn in canvas
code (no external assets), and the game runs offline from static files.

## The scenes

1. **The Moth Conservatory** — a glass dome at night, 7 differences
2. **The Astronomer's Rooftop** — telescope, cat and constellation, 8 differences
3. **The Deep-Sea Reading Room** — portholes and an octopus librarian, 9 differences
4. **The Clockmaker's Workshop** — gears, owls and disagreeing clocks, 11 differences
5. **The Alpine Night Train** — aurora over the last train to Mothwick, 11 differences

## How it plays

- Two near-identical pictures side by side; click either panel where the twins disagree.
- Found differences are circled in gold on **both** panels, logged in your field notes,
  and the big counter shows how many still hide.
- **Twin loupe**: hovering magnifies the same spot on both panels at once.
- **Blink-compare**: hold Space (or the button) and the twin flickers back to the
  original, so changes jump out.
- Per-scene timer, streak-multiplied scoring, 3 hints per scene (−150 each),
  wrong clicks cost 5 seconds, time and no-hint bonuses, 1–3 stars per scene.
- Synthesized WebAudio sound effects (mutable), full keyboard play
  (arrows + Enter, H hint, L loupe, M mute), responsive layout.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or simply open `game/index.html` in a desktop browser — it needs no network and no build.
`node main.ts` writes the make.fun dossier (with `MAKEFUN_OUTPUT_DIR=out` outside the grader).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>
