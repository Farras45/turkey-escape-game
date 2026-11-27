# Gobble Dash: The Great Thanksgiving Escape
[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Farras45/turkey-escape-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Farras45/turkey-escape-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Gus the turkey is on the Thanksgiving menu — and he refuses. Run the farmyard, slip through the barn, dodge the oven and the carving knife, and make it to the woods.

## What is in the game

1. **Three stages with escalating difficulty and distinct layouts** — Stage 1 Farmyard, Stage 2 Barn, Stage 3 Kitchen. Clearing a stage pays a score bonus and shows a stage card.
2. **Gus the turkey** — run (← → / A D), jump (Space / W / ↑), dash (Shift, with a cooldown bar), and HIDE in haystacks and bushes (↓ / S), which breaks the farmer's line of sight.
3. **Farmer AI with four states** — patrol → suspicious → CHASE → search the last-seen spot — driven by a visible alert meter. His chase speed and search time grow every stage.
4. **Hazards** — falling carving knives, knives the farmer THROWS while chasing, glowing oven heat zones in the Kitchen, bear traps in the Farmyard and rope snares in the Barn.
5. **Collectibles** — corn (+50 score), golden feathers (+1 life, max 3), gravy boats (4 seconds of slow motion).
6. **Full HUD** — score, distance run, 3 heart lives, stage 1/3, alert meter, corn count, dash cooldown, timer, and a farmer state readout.
7. **Progression and replay** — best score and best distance saved in localStorage and shown on the title screen; stage select unlocks after the first escape.
8. **Synthesized sound only** — gobbles, footsteps, alert sting, knife whoosh, caught sting and escape jingle, all made with WebAudio. No audio files. Mute with M.
9. **Menus** — title (Play, How to Play, Stage Select, Mute), pause (P / Esc), and CAUGHT and ESCAPED end screens, both with Restart (R) and Title buttons. Every button is mouse-clickable and keyboard reachable.

## How to play

| Key | Action |
| --- | --- |
| ← → / A D | Run (keep moving — the farmer never stops) |
| Space / W / ↑ | Jump over traps, knives and oven mouths |
| Shift | Dash (watch the cooldown bar) |
| ↓ / S | Hide in a haystack — drops the alert meter |
| P / Esc | Pause |
| M | Mute |
| R | Restart from an end screen |

The farmer's alert meter rises while he can see you and falls while you hide or run far ahead. If it hits the top, he chases — and he is faster than you unless you dash. Get caught three times and it is dinner.

## Run it locally

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No build step, no network requests — every file the game loads lives under `game/`.

Deterministic screenshot scenes (seeded, same seed = same frame):

- `?shot=start&seed=1` — title screen over the farmyard at dawn
- `?shot=play&seed=1` — mid-run in the Farmyard with the farmer chasing
- `?shot=kitchen&seed=1` — the Kitchen stage, oven glowing, Gus dashing past
- `?shot=end&seed=1` — the ESCAPED end screen in the woods

## Files

- `game/index.html` — the page; `game/src/main.js` — loop and state machine
- `game/src/config.js` — tuning and stage data · `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — WebAudio sound effects · `game/src/turkey.js` — Gus
- `game/src/farmer.js` — farmer AI · `game/src/hazards.js` — knives, ovens, traps
- `game/src/world.js` — stages, layouts, collectibles, score · `game/src/render.js` — canvas art
- `game/src/hud.js` — HUD · `game/src/shots.js` — deterministic screenshot scenes
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes `dossier.json`

<sub>Entered on [make.fun](https://make.fun/?ref=5pr0457j&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
