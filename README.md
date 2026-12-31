# Thrilled to Announce

A cynical roguelike about the corporate ladder. Open `index.html` in a browser. No install, no build, no network needed (fonts fall back offline).

## The rules, all of them visible
- **Pick one of three jobs, or skip the year.** Every job wants three things. How many your résumé has decides the label, and the label bends every bar: *Out of your league* (0), *Underqualified* (1), *Qualified* (2), *Overqualified* (3). Harder jobs pay more and teach rarer things.
- **Your letter** is a few lines from your résumé. They react to each one, and that is where you start.
- **Every answer is a bar with five colours:** brilliant (double), good, shrug, awkward (lose some), out. The needle stops on the actual roll.
- **Every question is tougher** than the last: more orange and red. Eight at most.
- **The vibe** (0 to 5) goes up with good answers: more yellow, less orange and red. At five you are vibing and cannot be thrown out until something awkward happens.
- **Shake hands and leave** whenever you like the number. Past 100%, answers count for half and they offer you more, up to four times the salary (`E.mult`).
- **What happened so far counts.** A few lines feed on the interview itself: answers that land in a row (`row`), an awkward answer just before (`sore`), or every awkward answer so far (`awk`). First what they add, then what they multiply, whatever the order on your résumé. One line (`full`) switches off the halving past 100% and lifts the cap to eight times.
- **Salary talks** (from your third job on, and once per job with your own boss): your résumé lands on their desk, and lines do things to the lines next to them. You can lead with one line (`E.pin`): it lands in the middle, where it touches all the others. Ask again, or shake hands before they walk out.
- **Your résumé is your set of relics.** After every job you add one of three things. Each counts towards what jobs want and does something of its own. Once a year you can also buy one, and if none of the three is you, look around some more: it costs more every time (`E.rollCost`).
- **Every new job gets a post** on Humblr. Likes are random, and once in a while one goes viral. Nobody is told why: it is the only thing in the game with hidden odds (`C.VIRAL`).
- **Halfway and at the end** you get to spend it: one big thing for your child (`C.THINGS`, from a racing bike to an NFL team; it works for one life), and a fund for the kids that stays in the family.
- **Things happen** in between (`C.EVENTS`), and some are promises that come due at your next interview.
- Six years per job, retirement at 65, and your child inherits.

## The screen
Your age card and résumé are always on the left; what you are doing is on the right. Everything is quiet until you point at it (`TIP` in `js/ui.js`): then the whole mechanic is explained. Touch screens show the short version straight away. Your résumé lists every job you had (`R.past`), and the colour of a line is what it counts for.

## The odds are real
`bend()` in `js/engine.js` is the only place that shapes a bar. `odds()` draws it, `answer()` rolls on it. The tests compare every kind of answer with its bar, and check that the needle position is the roll.

## Files
| File | What |
|---|---|
| `js/content.js` | Résumé lines and their effects, styles, labels, employers, events, story. `C.WANTS` and `C.TOUGH` set the difficulty. |
| `js/engine.js` | Rules and odds. No DOM. |
| `js/ui.js`, `js/art.js`, `js/audio.js`, `style.css`, `run.css`, `index.html` | Screens, pictures, synth sound. |
| `js/deal.js` | Salary talks: the rules. What every line does there is `C.DEAL`, the people across the desk are `C.BOSS`. |
| `test/engine.test.js` | `node --test test/engine.test.js` |
| `test/balance.js` | Bots live whole lives: `node test/balance.js [lives] [case]` |
| `old-*-version/` | Earlier versions. Safe to delete. |
