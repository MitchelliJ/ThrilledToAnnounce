# At Will

A roguelike, incremental slot machine about the corporate ladder. Open `index.html` in a browser. No install, no build, no network needed (fonts fall back offline).

## How it plays
- The reels are your **résumé**. Every reel draws one line at random; pay = points × mult.
- Beat the target before your pulls run out and you are promoted. Twelve jobs, Unemployed to Chief executive, then endless.
- Between jobs: gamble your bonus on a counter-offer, survive an office event, buy perks and lines, pick one of three employers.
- Every third job has a manager who breaks one rule. They are drawn at the start of the career and shown on the tower.
- Getting fired pays **wealth**, spent on permanent **inheritance**. An index fund earns while the game is closed. Winning unlocks harder economies.

## The honest part
`evalPull()` in `js/engine.js` is the only code that decides pay. The odds table enumerates every combination through it, job survival simulates 2,000 futures through it, and real pulls go through it. Tests check that the printed odds match what happens.

## Files
| File | What |
|---|---|
| `js/content.js` | All symbols, perks, employers, managers, events, targets, copy. Tune here. |
| `js/engine.js` | Rules, odds, simulation. No DOM. |
| `js/ui.js`, `js/audio.js`, `style.css`, `index.html` | Screens, animation, synth sound, SVG art. |
| `test/engine.test.js` | `node --test test/engine.test.js` |
| `test/balance.js` | Bots play careers across worker threads: `node test/balance.js [runs per kit] [kit name]`. Set `T=45,85,...` to try other targets. |

## Design calls made without asking
Browser game rather than an engine; no dependencies; saves live in this browser (Menu has a copyable save code); a job's survival odds assume you call no favors, so good use of favors beats them.
