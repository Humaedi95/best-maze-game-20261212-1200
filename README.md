# 🔥 Lantern Maze — Pip's Ember Run

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/Humaedi95/best-maze-game-20261212-1200/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/Humaedi95/best-maze-game-20261212-1200/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

An original maze game built for the make.fun **"Make the best maze game"** bounty.
Guide Pip, a little lantern fox, out of the dark: explore a maze that reveals
itself as you walk, collect ember shards, grab brass keys to open thorn gates,
dodge thorn traps that cost a flame and five seconds, and reach the glowing
EXIT gate before the lantern burns out.

## Play

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
node serve.ts
# → http://localhost:8080
```

- **Move:** WASD / arrow keys, or click a corridor to walk there
- **Goal:** reach the glowing EXIT gate before the timer runs out
- **Collect:** ember shards ◆ (+100 each), brass keys 🔑 (open thorn gates)
- **Avoid:** thorn traps (−1 flame, −5s) — 5 levels, each a bigger maze
- **Map:** the minimap (bottom right) fills in as you explore; unexplored
  maze stays under fog
- **Sound:** tiny WebAudio blips, no sound files — press M to mute

## Structure

| File | Job |
| --- | --- |
| `game/index.html` | The page: canvas + module entry |
| `game/src/main.js` | Bootstrap, game loop, screens, screenshot mode |
| `game/src/config.js` | Level table, constants, palette |
| `game/src/random.js` | Seeded RNG (deterministic levels) |
| `game/src/maze.js` | Maze carving + breadth-first routes |
| `game/src/world.js` | Rules: clock, counting, keys, doors, traps, win/lose |
| `game/src/player.js` | Pip's smooth grid movement + click routes |
| `game/src/minimap.js` | Fog-of-war explored map + minimap drawing |
| `game/src/render.js` | All drawing: maze, HUD, screens |
| `game/src/audio.js` | Synthesised WebAudio effects |
| `game/src/input.js` | Keyboard + mouse intents |
| `game/src/shots.js` | Staged screenshot scenes (real play, autopilot) |
| `main.ts` | make.fun hand-in: copies `game/` + `screenshots/`, writes `dossier.json` |
| `vendor/makefun-game.ts` | make.fun dossier library (kit copy, unchanged) |

No build step, no network requests, no external assets — every file the game
loads lives under `game/`.

## Screenshots

`shots.json` lists the four staged scenes (`?shot=start|play|key|win`);
each one is a real frame played forward by the in-game autopilot.

## License

MIT © 2026 A HUMAEDI — see [LICENSE](LICENSE).
