# Ember Clash — a two-player fighting game

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

Two fighters on one rooftop at sunset, one keyboard, no mercy. **Kira**,
the Crimson Ronin, fights with a long katana arc and fast jabs; **Bram**,
the Azure Brawler, is slower, heavier, and ends rounds with a Quake Slam
that shakes the stage. Best of 3 rounds, 60-second timer, meter that builds
as you deal and take damage.

## Run it

The game is plain static files in `game/`: no build step, no library, no
network request. Serve the folder with any static server:

```sh
node serve.ts   # open http://localhost:8080
```

Screenshot scenes: `?shot=cover`, `?shot=special`, `?shot=ko`,
`?shot=winner` — each plays the real rules forward from a fixed start with
scripted inputs, so the frame is deterministic. `?demo=1` runs the AI
against itself behind the title screen.

## Controls

| | P1 — Kira | P2 — Bram |
| --- | --- | --- |
| Move | `A` / `D` | `←` / `→` |
| Jump | `W` | `↑` |
| Block | `S` | `↓` |
| Jab (fast, short) | `F` | `,` |
| Kick (slower, longer) | `G` | `.` |
| Special (50 meter) | `H` | `/` |

`Enter` start / rematch · `R` restart · `M` mute.

## The fight

- **Moves with distinct reach and recovery.** Jabs are fast and safe, kicks
  reach further but leave you open, specials cost 50 meter and hit hardest.
  Every move has startup, active and recovery frames — whiff one and you
  get punished.
- **Blocking reads.** Hold block to cut a hit to 1 chip damage, but block
  stun still leaves you standing there. A blocked special still pushes you
  back.
- **Feel.** Clean hits freeze the action for a few frames (hit-stop),
  sparks fly, heavy hits shake the screen, and a KO drops into slow motion
  before the K.O. banner.
- **Rounds reward reading your opponent.** The AI (and a good human) blocks
  telegraphed heavies, jumps in over pokes, and backs off at low health.

## Layout

```
game/index.html        the page
game/style.css         page chrome only
game/src/config.js     arena, timing, fighters, move data
game/src/rng.js        seeded RNG for scenes and the AI
game/src/input.js      split-keyboard input for both players
game/src/fighter.js    fighter state machine and move execution
game/src/combat.js     hit resolution, timer, round and match flow
game/src/ai.js         the autopilot (attract mode, screenshot scenes)
game/src/particles.js  hit sparks, ember trails, dust, shockwave rings
game/src/stage.js      the sunset rooftop dojo background
game/src/render.js     fighters, HUD, banners, title screen
game/src/scenes.js     deterministic staged fights for screenshots
game/src/audio.js      procedural WebAudio effects and drum loop
game/src/main.js       fixed-step loop, event sounds, scene hook
```

The engine runs on a fixed 1/60 s step: same inputs, same fight.
