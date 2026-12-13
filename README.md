# deckbuilder-20261213

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/lucaslml0/deckbuilder-20261213/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/lucaslml0/deckbuilder-20261213/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

EMBERFALL ARCHIVE — an original roguelike deckbuilder: climb a burning nine-floor tower-library with a deck of living pages, draft cards, gather relics, and face the Pyre Archivist.

## Run it

```sh
python3 -m http.server -d game 8080
# then open http://localhost:8080
```

---

An original roguelike deckbuilder for the browser. The great tower-library is
burning from the top down, and you are Wren, its last librarian. Climb nine
branching floors with a deck of living pages, and face the Pyre Archivist
before the last story turns to ash.

![Mid-combat against the tower's guardians](screenshots/1-cover.jpg)

## How to play

- **Map** — click a glowing room to enter it: battle, elite (win a relic),
  peddler (shop), reading nook (rest), or mystery (event). Every path ends at
  the boss on floor 9. Number keys 1-4 also pick rooms.
- **Combat** — each turn you draw 5 pages and have 3 Candlelight (energy).
  Click a card, or press its number key (1-9), to play it. Click a foe to
  target it; Tab cycles targets; Space (or the End Turn button) ends your turn.
- **Intents** — every foe shows what it will do next above its head: a sword
  with the damage number, a shield (it will block), a flame (it grows
  stronger), or an eye (it will curse you with Weak/Vulnerable). Hover an
  intent for details.
- **Statuses** — Block absorbs damage and resets each turn. Burn ticks down
  at the foe's turn start (and can be detonated), Vulnerable makes a target
  take +50% damage, Weak makes attacks deal -25%, Strength adds damage.
- **Drafting** — after each battle, choose 1 of 3 new pages (or skip) and
  collect Brass. Spend Brass at the peddler on cards, a relic, healing, or
  burning a weak page out of your deck. At a reading nook, heal 30% or
  upgrade a page permanently (gold ink, marked with +).
- **Deck** — press D (or the Deck button) any time to view your deck. Draw,
  discard and exhaust piles with counts sit at the screen edges in combat.
- Win by defeating the Pyre Archivist; die, and the tower keeps your deck as
  a bookmark. Enter restarts a fresh climb.

## Running it

The game is static files under `game/` with no build step, no libraries and
no network requests — all art is procedural canvas drawing and all sound is
WebAudio bleeps generated in code.

```sh
python3 -m http.server -d game 8080
# then open http://localhost:8080
```

Add `?seed=123` to the address for a different, reproducible tower.
Screenshot states: `?shot=play`, `?shot=map`, `?shot=reward`, `?shot=boss`
(with any `?seed=`).

## Layout

- `game/index.html` — the page (canvas + status line).
- `game/src/data.js` — 28 original cards, 10 foes, 8 relics, 4 events.
- `game/src/engine.js` — seeded RNG, branching map, turn-based combat rules.
- `game/src/render.js` — all canvas rendering (cards, foes, map, screens).
- `game/src/main.js` — input, audio, screenshot states.
- `main.ts` + `vendor/makefun-game.ts` — make.fun hand-in: copies `game/` and
  `screenshots/` to `/output` and writes `dossier.json`
  (`MAKEFUN_OUTPUT_DIR=out node main.ts` locally).

## License

MIT — see [LICENSE](LICENSE).
---

<sub>Entered on [make.fun](https://make.fun/?ref=w8dfntsk&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
