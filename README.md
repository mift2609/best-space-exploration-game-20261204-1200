[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/mift2609/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/mift2609/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

# Stellar Cartographer

**Stellar Cartographer** is an original 2D space exploration game built for the [make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200) "Make the best space exploration game" competition. You are the cartographer of the Kestrel Reach, a sector no one has fully mapped. Pilot the survey skiff *Kestrel* across a hand-placed star chart, scan the dark for contacts, and survey all eight sites — six planets, one derelict colony ship, and one singing anomaly — before the mission clock runs out.

## How to play

- **Fly:** `WASD` or arrow keys. Thrust has real inertia — you drift, you overshoot, you learn to brake.
- **Waypoint:** click anywhere on the chart and the skiff flies itself there.
- **Scan:** `SPACE` fires a scan pulse that reveals nearby sites on the chart and in the log. Each pulse costs 2 fuel.
- **Survey:** fly close to a revealed site and hold `SPACE` to run the survey beam. A survey pays data, salvage and crystal — and writes itself into the mission log with the mission clock.
- **Fuel is the decision:** thrust burns fuel, and fuel only comes back at Haven Ring station. Far sites (Ostram, the Halcyon Wreck, the Whisper Rift) pay the richest rewards and cost the most fuel to reach. Run dry far from home and you drift until the mission ends.
- **Win:** survey all 8 sites (or gather 120 data) before the 15-minute clock expires. **Lose:** the clock runs out, or you run out of fuel adrift.
- **Pause:** `P` or `Esc`. **Mute:** `M`.

## The sector

| Site | What it is |
| --- | --- |
| Vellora | Rust-red world of basalt dunes and glass storms |
| Kessith | Teal ocean world, its shallows thick with kelp light |
| Thalor | Banded giant whose storms sing on the radio |
| Nyxara | Violet ice world, auroras frozen into its poles |
| Brindle | Green garden world, unclaimed and overgrown |
| Ostram | Crimson desert world, its canyons full of crystal |
| Halcyon Wreck | The derelict colony ship *Halcyon*, dark for forty years |
| Whisper Rift | An anomaly that hums in a language no one has decoded |

Every name, planet, sound and line of log text is original to this game. All sound is synthesised live with WebAudio — no audio files, no network requests, no libraries. The game is plain static files under `game/` and runs fully offline.

## Screenshots

The four images in `screenshots/` are renders of this game's own code in a
browser, staged deterministically with `?shot=…&seed=7`:

1. `1-cover.jpg` — mid-flight gameplay: the skiff burning toward Thalor with
   the HUD, mission log and sector chart all visible.
2. `2-scan.jpg` — a scan pulse washing over Thalor while the log records the
   contacts it revealed.
3. `3-complete.jpg` — the mission-complete screen after all 8 sites are
   surveyed.
4. `4-title.jpg` — the title screen above Haven Ring.

## Run it

```sh
# serve the game (any static server works)
python3 -m http.server 8080 --directory game
# open http://localhost:8080 in desktop Chrome
```

Or with Node, from the repository root:

```sh
node --experimental-strip-types serve.ts   # serves game/ on http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

## Layout

- `game/index.html` — the page; loads `game/src/main.js` as a module.
- `game/src/config.js` — every tunable: world size, ship handling, rewards.
- `game/src/random.js` — seeded generator for the starfield.
- `game/src/world.js` — the sector: sites, rewards, fuel, survey and scan rules.
- `game/src/ship.js` — waypoint steering for the click-to-fly autopilot.
- `game/src/input.js` — keyboard and mouse.
- `game/src/audio.js` — WebAudio synth: pad, thruster, scan, survey, discovery.
- `game/src/log.js` — the mission log with its T+ clock.
- `game/src/render.js` — canvas drawing: space, planets, ship, HUD, log, minimap, screens.
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=title|play|scan|complete`).
- `game/src/main.js` — boot and the one game loop.
- `screenshots/` — renders of the game's own code in a browser.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
