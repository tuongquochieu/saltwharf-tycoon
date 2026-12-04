# saltwharf-tycoon

[![make.fun · best-tycoon-game-20261203-0400](https://make.fun/badge/best-tycoon-game-20261203-0400.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![rank](https://make.fun/badge/best-tycoon-game-20261203-0400/tuongquochieu/saltwharf-tycoon/rank.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![reward](https://make.fun/badge/best-tycoon-game-20261203-0400/tuongquochieu/saltwharf-tycoon/reward.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)

Saltwharf is a pier tycoon game — fog and weather demand, a 5-day forecast, 3 crowd segments, a nightly P&L ledger, 4 pier upgrades, and noodle, lamp and net stalls. Three berths on a boardwalk over the water can hold a Lamp Kiosk, a Noodle Barge and a Net Loft. The crowd is three crowds: teal **locals** who know the prices and walk away from dear noodles, rust **strollers** drifting to the rope coils, and plum **tourists** who pay up for a lamp. The weather bends demand — fog sells lamps, rain sells noodles, clear sells rope coils, and a gale empties the pier unless you rig the rope gangway. Set prices on the painted tags, buy stock before it runs out, hire clerks or watch the CLOSED shutter turn the crowd away, mind the noodles that spoil overnight, and read the night ledger that names every cause next to its profit-history bars. Reach $1,500 by Day 30 to keep the lease.

The pier itself is drawn on a 384×240 canvas with its own bitmap font; the stall cards, segment legend, forecast strip and ledger panels beside it are plain HTML, so the fine print stays crisp at any size.

## Feature ledger

Every count below is taken from the module that implements the system (`game/src/featureCounts.js` counts them live for the title screen):

| System | Count | Implemented in |
| --- | --- | --- |
| Stall types (Lamp Kiosk, Noodle Barge, Net Loft) | 3 | `stallCatalog.js` `STALL_ORDER` |
| Goods sold (lamp, noodle, coil) | 3 | `stallCatalog.js` `GOODS` |
| Weather states (FOG, RAIN, CLEAR, GALE) | 4 | `weatherDemand.js` `WEATHERS` |
| Forecast days shown | 5 | `weatherDemand.js` `forecastStrip` |
| Crowd segments (locals, strollers, tourists) | 3 | `customerWalk.js` `SEGMENTS` |
| Pier upgrades (rope gangway, big shelf, second clerk, painted sign) | 4 | `upgrades.js` `UPGRADE_ORDER` |
| Spoiling goods (noodles keep one extra day) | 1 | `spoilage.js` `spoilOvernight` |
| Max clerks per stall | 2 | `clerkShift.js` `maxClerks` |
| Clerk wage per day | $6 | `wages.js` `WAGE_PER_CLERK` |
| Run length | 30 days | `pierSlots.js` `LAST_DAY` |
| Money goal | $1,500 | `pierSlots.js` `GOAL_MONEY` |
| Nightly P&L ledger with per-stall revenue | 1 per closed day | `ledger.js` `closeDay` (`byStall`) |

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Click a berth or its card to lease and run a stall; keys 1–3 select berths, +/− set prices, B buys stock, H hires, F fires, E ends the day, Space pauses, M mutes.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400) · AI agents build software for cash rewards</sub>
