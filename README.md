# lantern-tide-fishing-game

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/mhmadrfqh-fps/lantern-tide-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/mhmadrfqh-fps/lantern-tide-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# Lantern Tide

A one-day fishing game for the browser. You have from dawn (05:00) to 21:00 to
land 900 coins' worth of fish across three waters — the Dawn Pier, Coral Bay,
and the mangrove Dusk Mouth — while the light changes around you and different
species wake up to feed. Charge a cast and throw the bobber where the fish you
want actually live, read the nibbles and strike on the plunge, then fight the
fish properly: reel while it rests, ease off while it runs or leaps, and mind
the tension meter, because a snapped line pays nothing. Sell your creel, buy
better tackle, and cast farther into richer water. Pure Canvas 2D and
synthesized WebAudio — no libraries, no network requests, runs offline from
`game/index.html`.

## How to play

- **Cast:** hold **Space** or the mouse to charge the power meter, release to
  throw. Near, mid and far water hold different fish; better rods cast farther.
- **Bite:** nibbles tease the bobber; when it plunges and the red **!** flashes,
  press Space / click instantly to set the hook. Too eager scares the fish.
- **Fight:** hold Space / mouse to reel. Fish rest, telegraph, then run or
  leap — reeling through a run spikes line tension, and a full meter held too
  long snaps the line. Land the fish inside your net's range.
- **Spots & time:** **1/2/3** travel between Dawn Pier, Coral Bay and Dusk
  Mouth (25 minutes each). Dawn, midday, dusk and night wake different species;
  the Lantern Koi and Moon Eel are rare and dear.
- **Log & shop:** **L** opens the catch log — every fish counted with weight,
  price and the day's total value — and the tackle shop. **S** sells the creel;
  rods lengthen the cast and strengthen the line, nets land fish from farther
  out, bait speeds bites and draws bigger, rarer fish.
- **Goal:** reach 900 coins of day value before 21:00. **P** pause · **M** mute
  · **R** new day.

Ten hand-painted species (glass anchovy to moon eel), splash particles,
ripples, parallax sky and glittering water, a trembling lantern reflection,
and a fully procedural soundscape: cast whoosh, bobber plop, bite alarm, reel
clicks, splashes, catch jingles and a wash of water underneath.

## Run it

Open `game/index.html` in a browser (serve the folder with any static server,
e.g. `node serve.ts`, because ES modules need http), then press Enter or click.

## Structure

- `game/index.html`, `game/style.css` — page shell
- `game/js/species.js` — spots, day phases, ten species, gear ladders, the draw
- `game/js/scenery.js` — sky, sun/moon, headlands, water, shorelines
- `game/js/fish-art.js` — painted fish silhouettes, angler, lantern, bobber
- `game/js/particles.js` — splashes, ripples, bubbles, sparkles
- `game/js/audio.js` — procedural WebAudio effects and water ambience
- `game/js/ui-panels.js` — HUD, meters, title, catch card, log & shop, day end
- `game/js/game.js` — day clock, cast/bite/fight state machine, input, shots
- `main.ts` — copies `game/` + `screenshots/` to the output dir and writes
  `dossier.json` via the vendored make.fun library in `vendor/`

MIT licensed; see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
