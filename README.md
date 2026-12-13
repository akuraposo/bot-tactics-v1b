# 🏴‍☠️ Tidewarden Squad — Hex Pirate Tactics

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/akuraposo/bot-tactics-v1b/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/akuraposo/bot-tactics-v1b/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A complete turn-based tactics campaign on a **hexagonal island grid**: four
pirates against the ghost fleet, with a **living tide that re-draws the map
every 3 rounds** — and a Kraken waiting at the end.

## The crew
- **Captain Mara** — boarding melee; *Rallying Shout* gives +3 ATK to nearby allies.
- **Boom Bram** — cannoneer; *Broadside* splashes the target and every neighbour.
- **Sela of the Deep** — tidecaller; *Riptide* knocks ghosts back 2 hexes (into deep water = banished!).
- **Old Tomas** — shipwright; heals allies or bolts down an auto-firing deck turret.

## How to play
- **Click a pirate** → yellow hexes are movement, red hexes are attacks.
- **Hover a ghost** for the damage forecast (including counter-attack risk).
- **Q** ability · **W** wait · **E** end turn · **Tab** next pirate · **Esc** cancel.
- Terrain matters: palm groves and forts give cover, forts heal, reefs slow you.
- **The tide shifts every 3 rounds**: low tide opens the shallows, high tide
  floods them (only Sela and ghosts swim freely — don't get caught!).
- 3 missions: *Ghosts in the Bay* → *The Reef Fortress* → *The Ghost Galleon*
  (boss: **THE KRAKEN** + tentacles). Crew earn XP, level up, and carry levels
  between missions. Ghost AI focus-fires your weakest pirate — protect Tomas!

## Layout
- `game/index.html` + `game/src/*.js` — the whole game (data, hex math, units,
  AI, rendering, HUD, WebAudio synth). No libraries, no network, no assets:
  every pixel and sound is generated in code. Runs offline in any browser.
- `screenshots/` — cover + gameplay shots (deterministic `?shot=` staging).
- `main.ts` + `vendor/makefun-game.ts` — make.fun hand-in: copies `game/` and
  `screenshots/` to the output folder and writes `dossier.json`.
- Local check: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
