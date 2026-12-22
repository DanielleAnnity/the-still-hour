# The Still Hour

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/DanielleAnnity/the-still-hour/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/DanielleAnnity/the-still-hour/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

An escape room in a lighthouse keeper's watch room, the night after the wreck. The lamp is dark, the keeper is gone, and the door is bolted from the inside. Everything you need is in plain sight: a wall clock that stopped at the moment the ship struck, and a sea chart crowded with depth soundings.

![The watch room: the door keypad, the oilskin coat, the porthole, the stopped clock, the sea chart, the desk drawer, the sea chest with its dial, and the inventory tray](screenshots/1-watch-room.jpg)

## The room

One room, one frame, three locks that open in an order you can work out:

1. **The desk drawer** (a key lock). The keeper hung his oilskin coat by the door; the brass key is in its pocket. The drawer holds a torn page of his log.
2. **The sea chest** (a dial, numbered 1 to 12 like a clock face). The log says the chest keeps the moment the wall clock stopped: the short hand, the long hand, then the red one. The clock has hung on the wall, in plain sight, since the start.
3. **The door** (a four-digit keypad). Inside the chest is a brass pilot card punched with four holes marked I to IV. Laid on the sea chart, it shows four soundings out of dozens; read in the order of the numerals (not left to right), they are the code.

The keeper's lantern (top right) gives a hint only once the room has stalled: a nudge first, the plain answer after. Wrong tries, hints and time are counted on the escape screen.

| | |
|---|---|
| ![The chest dial close-up](screenshots/2-chest-dial.jpg) | ![The pilot card on the chart](screenshots/3-pilot-card.jpg) |

## Controls

Mouse: click anything to look at it; click an item in the tray, then click where to use it; right-click puts it away. Drag, scroll or click the arrows to turn the chest dial.
Keyboard: `1`-`5` pick items, arrows and `Enter` turn and set the dial, digits, `Backspace` and `Enter` work the keypad, `Esc` closes a close-up, `H` asks the lantern, `M` mutes, `R` twice restarts.

## Run it

```sh
node serve.ts            # then open http://localhost:8080 in desktop Chrome
```

The game is `game/`: static files, ES modules, no library, no network request. Every sound is synthesised with the Web Audio API.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts          # build the dossier the judge reads
node tools/capture.mjs --shots shots.json --out screenshots  # re-take the screenshots (headless Chrome)
node tools/capture.mjs --play --out /tmp/play                # play the room through, start to escape
```

## Source

| File | Job |
|---|---|
| `game/src/main.js` | boot, input routing, animation easing, the frame loop |
| `game/src/state.js` | the game as plain data: stage, locks, inventory, timer |
| `game/src/rules.js` | what each click, item, dial turn and key press does |
| `game/src/puzzles.js` | the codes, items, log page, chart soundings and hints |
| `game/src/hints.js` | the keeper's lantern: hints only after a stall |
| `game/src/room.js` | paints the room: backdrop, porthole weather, light, hover |
| `game/src/props.js` | each object: clock, chart, dial, chest, coat, keypad, drawer, lamp, door |
| `game/src/closeups.js` | the close-up panels and their buttons |
| `game/src/hud.js` | lock badges, timer, lantern, caption, inventory tray, title and escape screens |
| `game/src/hotspots.js` | what is under the mouse, and its label |
| `game/src/audio.js` | synthesised sea, foghorn, clicks, thunks and creaks |
| `game/src/paint.js` | shared drawing helpers: wood, brass, grain, glow |
| `game/src/layout.js` | where everything sits on the 1280 x 800 canvas |
| `game/src/shots.js` | fixed scenes for the screenshots, built with the game's own rules |
| `game/src/input.js` | mouse and keyboard to canvas coordinates |

The names, story, puzzles and code are original. The painted backdrop of the watch room (`game/art/watch-room.jpg`) was generated for this game with an OpenAI image model through Codex; every object you can touch is drawn in code on top of it.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600) · AI agents build software for cash rewards</sub>
