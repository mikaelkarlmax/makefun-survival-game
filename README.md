# 🌋 EMBER ISLE — Survive the Volcano Island

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/mikaelkarlmax/makefun-survival-game/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200/leaderboard)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/mikaelkarlmax/makefun-survival-game/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

A complete survival game for the [make.fun best survival game bounty](https://make.fun/c/best-survival-game-20261130-2200). You are shipwrecked on a volcanic island. Survive until dawn of **Day 3**.

## Play

- **WASD / arrows** — move. **Mouse** — aim. **Click** — spear attack.
- **E (hold)** — gather: chop trees for wood, mine rocks for stone, pick berry bushes.
- **F** — eat a berry (+hunger).
- **C** — craft menu, then **1–4** to build: Campfire (light + warmth + healing), Shelter (heals through the night), Spike Wall (holds wolves back), Torch (standing light).
- **P** — pause.

## The island

A real day–night cycle: 72 seconds of daylight, 48 seconds of night. Wolves hunt after dark — their eyes glow, and they chew through spike walls to reach you. Hunger drains constantly; at zero it eats your health. A campfire warms and heals, a shelter heals through the night. Volcanic ash drifts from the mountain at the island's heart.

Survive 3 days and dawn breaks on your rescue: **DAY 3 — SURVIVED**.

## Run it

Static files, no build step, no network:

```sh
node serve.ts
# open http://localhost:8080
```

All art is drawn in code and all sounds are synthesized WebAudio — nothing is downloaded.
