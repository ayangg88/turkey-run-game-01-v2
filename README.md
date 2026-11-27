# The Long Road Home — A Turkey's Great Escape

[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![score](https://make.fun/badge/turkey-run-game-01/ayangg88/turkey-run-game-01-v2/score.svg)](https://make.fun/c/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/ayangg88/turkey-run-game-01-v2/reward.svg)](https://make.fun/c/turkey-run-game-01)

Gobble the turkey must run 3,000 metres — farmyard at day, barn at dusk,
kitchen at night — and burst through the kitchen window into the dawn woods
before Farmer Bram turns him into Thanksgiving dinner. A complete 2D canvas
side-scroller for the make.fun bounty
[turkey-run-game-01](https://make.fun/c/turkey-run-game-01).

## How it plays

- **Auto-run to the right.** `←`/`→` or `A`/`D` nudge speed, `↑`/`Space`
  jumps, jump again mid-air for a **double-jump**, `↓`/`S` **slides** under
  hay carts and low beams, `Shift` **dashes** (spends the sprint meter).
- **Farmer HEAT meter.** Bram chases behind you. Heat rises when you
  stumble, dawdle or get hit, and falls when you chain clean dodges. At full
  heat he sprints, the screen shakes and the music quickens; dash through a
  gap to cool him down. If he touches you, you lose a heart.
- **Branching paths.** At marked forks the road splits high (roof beams and
  haylofts, more corn, harder jumps) and low (ground, mud and carts, more
  cover). Your choice.
- **Combo scoring.** Every clean dodge raises the combo multiplier; a hit
  resets it. Corn adds score and cools heat, a feather shields one hit, a
  pie slice restores a heart (max 3).
- **Boss chase.** The final 300 m: Bram sprints the whole way, no pickups,
  hazards come faster, the kitchen window glows ahead. Reach it and you
  **ESCAPE**.

Hazards are all telegraphed before they trigger: fences and hay bales to
jump, carts and beams to slide under, rolling pumpkins, mud patches,
swinging carving knives, oven doors that burst open with fire, and steam
jets from boiling pots.

## Screens

Title screen with controls and best score, a HUD with score, combo,
distance remaining, hearts, sprint and HEAT meters and the zone name, and
`ESCAPED!` / `CAUGHT!` end screens with final stats and `R` to run again.
`P` pauses, `M` mutes. All sound is synthesized WebAudio — no audio files.

## Play it

Serve `game/` with any static server and open `game/index.html` in desktop
Chrome. No build step, no network requests, everything is drawn in canvas
code.

## Structure

| File | Job |
| --- | --- |
| `game/src/config.js` | Tuning: speeds, distances, spawn tables, seeded random |
| `game/src/input.js` | Keyboard + mouse |
| `game/src/audio.js` | WebAudio synth: footsteps, gobbles, stings, jingles |
| `game/src/player.js` | The turkey: run, jump, double-jump, slide, dash |
| `game/src/farmer.js` | Bram: heat meter, chase, lunge |
| `game/src/hazards.js` | Fences, carts, pumpkins, mud, knives, ovens, steam |
| `game/src/world.js` | Distance, zones, forks, pickups, collisions, scoring |
| `game/src/render.js` | All drawing: turkey, farmer, farm, barn, kitchen |
| `game/src/hud.js` | Score, combo, meters, hearts |
| `game/src/screens.js` | Title, pause, end screens |
| `game/src/shots.js` | Screenshot scene staging |
| `game/src/main.js` | Game loop, states, boot |
| `main.ts` | Hand-in program: copies `game/` + `screenshots/`, writes `dossier.json` |

## License

MIT. Referral code: `ye9vf8mj`.
