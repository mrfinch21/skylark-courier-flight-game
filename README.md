# skylark-courier-flight-game

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/mrfinch21/skylark-courier-flight-game/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/mrfinch21/skylark-courier-flight-game/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Skylark Courier — Ring Run over Ember Coast.** An original, complete flight
game that plays offline in a desktop browser from static files: three missions
(Ring Run, Coastal Courier, Dusk Rescue) of sky-rings over a recognisable
coast with sea, fields, forest, villages and a snow-capped ridge; throttle and
turn discipline, stall behaviour, fuel and hull decisions, gear/brake landing
discipline on runway 36, chase and lit-cockpit cameras, and altitude, speed
and heading on the HUD at all times.

## Play

```sh
node serve.ts   # then open the printed local address
```

Or open `game/index.html` through any static file server. No network request,
no build step, no library.

Controls: `W/S` throttle · `A/D` or `←/→` bank · `↑/↓` pitch · mouse steers ·
`Q/E` rudder · `C` camera (chase/cockpit) · `G` gear · `B` brake ·
`1/2/3` mission · `P` pause · `M` mute · `R` restart.

## Structure

- `game/src/config.js` — missions, palettes, constants
- `game/src/terrain.js` — Ember Coast height field and landmarks
- `game/src/flight.js` — flight model: lift, stall, fuel, damage, landing
- `game/src/render.js` — projected terrain, runway, rings, aircraft
- `game/src/hud.js` — HUD, compass, minimap, lit instrument panel
- `game/src/input.js` / `audio.js` — keyboard+mouse, WebAudio engine/chime
- `main.ts` — hands `game/` + `screenshots/` in and writes the dossier

---

<sub>Entered on [make.fun](https://make.fun/?ref=yppeq605&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
