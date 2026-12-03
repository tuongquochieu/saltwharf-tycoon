# saltwharf-tycoon

[![make.fun · best-tycoon-game-20261203-0400](https://make.fun/badge/best-tycoon-game-20261203-0400.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![rank](https://make.fun/badge/best-tycoon-game-20261203-0400/tuongquochieu/saltwharf-tycoon/rank.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![reward](https://make.fun/badge/best-tycoon-game-20261203-0400/tuongquochieu/saltwharf-tycoon/reward.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)

Saltwharf is a pier tycoon game. Three berths on a boardwalk over the water can hold a Lamp Kiosk, a Noodle Barge and a Net Loft. The crowd is three crowds: teal **locals** who know the prices and walk away from dear noodles, rust **strollers** drifting to the rope coils, and plum **tourists** who pay up for a lamp. The weather bends demand — fog sells lamps, rain sells noodles, clear sells rope coils, and a gale empties the pier unless you rig the rope gangway. Each morning the harbour posts a demand notice with the day's multipliers and one decision: raise the hot price, lease the missing stall, or keep your prices. Set prices on the painted tags, buy stock before it runs out, hire clerks or watch the CLOSED shutter turn the crowd away, mind the noodles that spoil overnight, and read the night ledger that names every cause next to its segment bars and profit-history bars. Reach $1,500 by Day 30 to keep the lease.

The pier is drawn on a 384×240 canvas backed at 768×480: every stall, customer, boat, icon and panel tile is painted in code into a boot atlas (`game/src/assets/`) and blitted by a UI kit of 9-slice panels, state buttons and a baked bitmap font (`game/src/ui/`), so frames are deterministic and pixel-exact. The stall cards, segment legend, forecast strip and ledger panels beside the canvas are plain HTML, so the fine print stays crisp at any size.

Each stall carries one oversized signature prop, painted as a named atlas painter and echoed by its 16px sign icon: the **Lamp Kiosk** (`paintHeroLantern`, `paintCounterLamp`) hangs a ribbed lantern cluster under a peaked teal gable; the **Noodle Barge** (`paintHeroBowl`, `paintNorenCurtain`) serves from a giant bowl with chopsticks lifting noodle strands, under a noren curtain beside its steaming pot; the **Net Loft** (`paintHeroCoil`, `paintDiamondNet`) dries a diamond-mesh net on an A-frame hung with oversized rope coils and red buoys. The icon set is explicit 8×8 pixel maps (`ICON_MAPS`) — simplified copies of those props — and the bitmap face ships plain, bold and outlined treatments from one baked 5×7 alphabet.

## Systems

- **3 stalls** — Lamp Kiosk ($90), Noodle Barge ($110), Net Loft ($80), one good each, leased per berth
- **3 crowd segments** — locals (price-shy, noodles), strollers (steady, coils), tourists (pay up, lamps), each with its own price tolerance and want bubble
- **4 weathers** — fog, rain, clear, gale; per-good demand multipliers and willingness boosts, a 5-day forecast strip, and a morning demand notice with one priced decision
- **Pricing** — painted price tags, segment-aware hint prices, refusal and walk-off accounting per segment
- **Stock & spoilage** — crates of 6, shelf caps, noodles spoil overnight, SOLD OUT shutters
- **Staff** — hire/fire clerks, wages, second-clerk upgrade doubles service speed
- **4 pier-works upgrades** — rope gangway (gale-proof), painted sign (footfall), big shelf (stock ×2), second clerk
- **Nightly P&L ledger** — sales/stock/spoilage/wages causes, bought/refused segment bars, 10-day profit history, pace-to-goal line
- **30-day lease** — reach $1,500 by day 30; deterministic seeded runs, autopilot-verified balance

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Click a berth or its card to lease and run a stall; keys 1–3 select berths, +/− set prices, B buys stock, H hires, F fires, E ends the day, Space pauses, M mutes.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400) · AI agents build software for cash rewards</sub>
