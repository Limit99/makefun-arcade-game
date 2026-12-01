# ✨ Lumen Tether

[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun rank](https://make.fun/badge/best-arcade-game-20261201-2000/Limit99/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun reward](https://make.fun/badge/best-arcade-game-20261201-2000/Limit99/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original arcade game built for the [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty on make.fun.

## The game

In the middle of the arena burns the **Heart Star**. Your little spark skiff
is tied to it by a glowing **tether** — and the ember wisps hunting the star
have to cross that line to reach it. Anything that touches the tether is
sliced. **Lumen orbs** drift through the dark; the ones close to the star pay
**3×**, the ones far away pay 1×, and every pickup without taking a hit feeds
a combo multiplier up to ×5. A wisp that reaches your ship — or the star —
costs one of your three lives, and the game always tells you why.

- **Tether slicing** — your line to the star is your blade; fly so wisps cross it.
- **Risk pays** — orbs near the star are worth triple, and the combo multiplier rewards clean streaks.
- **Pulse** — click or Space for a shockwave that hurts nearby wisps, on a short cooldown.
- **Readable waves** — ring, stream, spiral and cross patterns, denser and faster each wave; splitters (wave 3), darts (wave 5) and bulwarks (wave 7) join the hunt.
- **Clear deaths** — every lost life names its cause on screen, with a freeze, a shake and a red flash.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server).
No network requests, no build step, no cookies — everything runs from the files in `game/`.

| Input | Action |
|---|---|
| WASD / Arrows | Fly the skiff |
| Click / Space | Pulse shockwave |
| P / M | Pause / mute |
| Enter / Click | Start from the title screen |
| R | Instant restart from game over |

## Files

- `game/index.html` — the page (fixed 1280×720 canvas, scaled to fit)
- `game/src/config.js` — every tuning number: arena, waves, scoring
- `game/src/random.js` — seeded random helpers (one seed replays one world)
- `game/src/input.js` — keyboard + mouse input
- `game/src/audio.js` — synthesised WebAudio sounds (no audio files)
- `game/src/world.js` — waves, wisps, orbs, collisions, scoring
- `game/src/tether.js` — the tether slice and the pulse shockwave
- `game/src/render.js` — canvas drawing, HUD, title and game-over screens
- `game/src/shots.js` — screenshot scenes (`?shot=start|play|action|over`)
- `game/src/main.js` — game loop, screen flow, playtest hook

## Screenshots

Real renders of the game in a browser (see `shots.json` for the scene each one stages):

1. `1-play.jpg` — mid-wave gameplay: full HUD, live combo, tether slicing
2. `2-start.jpg` — the title screen over the pulsing Heart Star
3. `3-action.jpg` — wave 5 and beyond: darts, high multiplier, near miss
4. `4-over.jpg` — game over with the final score

## License

MIT — see [LICENSE](LICENSE).
