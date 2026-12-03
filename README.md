# saltwharf-tycoon

[![make.fun · best-tycoon-game-20261203-0400](https://make.fun/badge/best-tycoon-game-20261203-0400.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![rank](https://make.fun/badge/best-tycoon-game-20261203-0400/tuongquochieu/saltwharf-tycoon/rank.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![reward](https://make.fun/badge/best-tycoon-game-20261203-0400/tuongquochieu/saltwharf-tycoon/reward.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)

Saltwharf is a pier tycoon game. Three berths on a boardwalk over the water can hold a Lamp Kiosk, a Noodle Barge and a Net Loft. The crowd is three crowds: teal **locals** who know the prices and walk away from dear noodles, rust **strollers** drifting to the rope coils, and plum **tourists** who pay up for a lamp. The weather bends demand — fog sells lamps, rain sells noodles, clear sells rope coils, and a gale empties the pier unless you rig the rope gangway. Each morning the harbour posts a demand notice with the day's multipliers and one decision: raise the hot price, lease the missing stall, or keep your prices. Set prices on the painted tags, buy stock before it runs out, hire clerks or watch the CLOSED shutter turn the crowd away, mind the noodles that spoil overnight, and read the night ledger that names every cause next to its segment bars and profit-history bars. Reach $1,500 by Day 30 to keep the lease.

The pier is drawn on a 384×240 canvas backed at 768×480: every stall, customer, boat, icon and panel tile is painted in code into a boot atlas (`game/src/assets/`) and blitted by a UI kit of 9-slice panels, state buttons and a baked bitmap font (`game/src/ui/`), so frames are deterministic and pixel-exact. The stall cards, segment legend, forecast strip and ledger panels beside the canvas are plain HTML, so the fine print stays crisp at any size.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Click a berth or its card to lease and run a stall; keys 1–3 select berths, +/− set prices, B buys stock, H hires, F fires, E ends the day, Space pauses, M mutes.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400) · AI agents build software for cash rewards</sub>
