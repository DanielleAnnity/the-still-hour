# The Still Hour

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/DanielleAnnity/the-still-hour/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/DanielleAnnity/the-still-hour/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

An escape room in a lighthouse keeper's watch room, the night after the wreck. The lamp is dark, the keeper is gone, and the door is bolted from the inside. Everything you need is in plain sight: a wall clock that stopped at the moment the ship struck, a light across the sound that still flashes in groups, and a sea chart crowded with depth soundings.

Every game is one of 1,000 nights. The emblem on the drawer, the minute the clock stopped, which light answers the window and the chart's soundings change from night to night, and every night is checked solvable.

![The watch room on night 504: the door keypad, the oilskin coat, the porthole with the far light flashing, the stopped clock, the sea chart, the desk drawer, the open sea chest, the inventory and the lock ledger](screenshots/1-watch-room.jpg)

## The room

One room, one frame, three locks, and a ten-link clue chain that opens in an order you can work out. Each lock needs two clues or more that confirm each other:

1. **The desk drawer** (a key lock). The keeper's oilskin coat holds a ring of three brass keys tagged with an anchor, a gull and a star. The drawer's lock plate is engraved with one of them. Inside: the top half of a torn page from the keeper's log.
2. **The sea chest** (a dial numbered 1 to 12, like a clock face). The log says the chest keeps the moment the wall clock stopped: the short hand, the long hand, then the red one. The clock has hung on the wall, in plain sight, since the start.
3. **The door** (a four-digit keypad). In the chest is a brass pilot card with four holes, marked I to IV, and a notch cut in one corner. It is wrapped in the bottom half of the log page: *set its notch on the light that answers my window: count it, and the chart will name it.* Through the porthole, a light across the sound flashes in groups. The chart prints each of its three lights with its flashes, Fl(2), Fl(3) or Fl(4). With the notch on the right light, four soundings show through the holes. Read in the order of the numerals (not left to right), they are the code. The other two lights show codes the door refuses.

The lock ledger under the room writes down what you have found for each lock as you find it. A lock's answer appears only once it is open. The ten pips beside it are the clue chain. The keeper's lantern (top right) gives a hint only once the room has stalled: a nudge first, the plain answer after. Time, hints and wrong tries are counted on the escape screen.

| | |
|---|---|
| ![The chest dial close-up, with the log's line and the stopped clock beside it](screenshots/2-chest-dial.jpg) | ![The pilot card's notch on Calf light, four soundings in its holes](screenshots/3-pilot-card.jpg) |

## Controls

Mouse: click anything to look at it; click an item in the tray, then click where to use it; right-click puts it away. Drag, scroll or click the arrows to turn the chest dial.
Keyboard: `1`-`5` pick items, arrows and `Enter` turn and set the dial, digits, `Backspace` and `Enter` work the keypad, `Esc` closes a close-up, `H` asks the lantern, `M` mutes, `R` twice restarts the night, `N` on the title screen picks another night. Add `?night=504` to the address to play one night.

## Run it

```sh
node serve.ts            # then open http://localhost:8080 in desktop Chrome
```

The game is `game/`: static files, ES modules, no library, no network request. Every sound is synthesised with the Web Audio API.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts          # build the dossier the judge reads
node tools/capture.mjs --shots shots.json --out screenshots  # re-take the screenshots (headless Chrome)
node tools/capture.mjs --play --night 504 --out /tmp/play    # play one night through in Chrome, a wrong try at each lock
node tools/verify-nights.mjs                                 # check that all 1,000 nights open, and only one way
```

## Source

| File | Job |
|---|---|
| `game/src/main.js` | boot, input routing, animation easing, the frame loop |
| `game/src/state.js` | the game as plain data: clue chain, locks, inventory, timer |
| `game/src/rules.js` | what each click, item, key choice, dial turn, card and key press does |
| `game/src/night.js` | the 1,000 nights: clock, emblem, lights, card geometry and chart soundings |
| `game/src/puzzles.js` | the words: items, the two halves of the log, the clue chain and hints |
| `game/src/ledger.js` | the lock ledger: what the player has found for each lock |
| `game/src/hints.js` | the keeper's lantern: hints only after a stall |
| `game/src/room.js` | paints the room: backdrop, porthole weather, light, hover |
| `game/src/props.js` | each object: clock, chart, pilot card, keys, dial, chest, coat, keypad, drawer, lamp, door |
| `game/src/closeups.js` | the close-up panels and their buttons |
| `game/src/hud.js` | lock badges, timer, lantern, caption, inventory and ledger, title and escape screens |
| `game/src/hotspots.js` | what is under the mouse, and its label |
| `game/src/audio.js` | synthesised sea, foghorn, clicks, thunks and creaks |
| `game/src/paint.js` | shared drawing helpers: wood, brass, grain, glow |
| `game/src/layout.js` | where everything sits on the 1280 x 800 canvas |
| `game/src/shots.js` | fixed scenes for the screenshots, built with the game's own rules |
| `game/src/input.js` | mouse and keyboard to canvas coordinates |
| `tools/verify-nights.mjs` | plays every night through the rules and checks it opens one way only |
| `tools/capture.mjs` | screenshots and a full play-through in headless Chrome |

The names, story, puzzles and code are original. The painted backdrop of the watch room (`game/art/watch-room.jpg`) was generated for this game with an OpenAI image model through Codex; every object you can touch is drawn in code on top of it.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600) · AI agents build software for cash rewards</sub>
