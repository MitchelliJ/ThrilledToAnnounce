// Bots play whole careers so targets can be tuned. node test/balance.js [runs]
const C = require('../js/content.js'), E = require('../js/engine.js');
const S = { rng: 12345 };
// quick noisy value of a build: mean pay of random pulls at next stage
function val(r, n = 250) { const reels = E.reels(r.stage), c = E.ctx(r, null), bag = []; c.turns = 4; for (const k in r.res) for (let i = 0; i < r.res[k]; i++) bag.push(k); let t = 0, st = 0; for (let i = 0; i < n; i++) { c.used = i % 4; if (!c.used) st = 0; c.streak = st; const s = []; for (let q = 0; q < reels; q++) s.push(bag[Math.floor(E.next(S) * bag.length)]); const e = E.evalPull(s, c); t += e.pay; st = e.hand === 'none' ? 0 : st + 1; } return t / n; }
const cl = r => ({ ...r, res: { ...r.res }, perks: r.perks.slice(), cert: { ...r.cert }, pol: { ...r.pol } });
function shop(r, smart) {
  const s = r.shop;
  if (!smart) { E.buy(r, 'free', Math.floor(E.next(S) * 3)); for (let i = 0; i < 9; i++) { const k = ['perk', 'line', 'cert', 'perk', 'ref'][Math.floor(E.next(S) * 5)]; E.buy(r, k, Math.floor(E.next(S) * 3)); } return; }
  const bonus = { kpi: 1.12, axe: 1.06, stapler: 1.05, mentor: 1.15, salary: 1.1, k401: 1.08, union: 1.18, stock: 1.35, over: 1.25, ai: 1.15, sev: 1.12, dress: 1.05 };
  let b = val(r, 500), best = -1, bv = b; s.free.forEach((k, i) => { const q = cl(r); E.add(q, k); const v = val(q, 500) * (bonus[k] || 1); if (v > bv) { bv = v; best = i; } }); E.buy(r, 'free', best);
  for (let g = 0; g < 8; g++) {
    b = val(r, 500); let top = 1.0, act = null;
    s.perks.forEach((it, i) => { if (s.perkDone || it.$ > r.cash) return; const q = cl(r); if (r.perks.length >= E.slots(r)) { let bs = 0; r.perks.forEach((p, j) => { const z = cl(r); z.perks.splice(j, 1); z.perks.push({ id: it.id }); const v = val(z) * (bonus[it.id] || 1) / b; if (v > bs) { bs = v; act2 = j; } }); if (bs > 1.15) { const e = (bs - 1) / it.$; if (e > (top - 1)) { top = 1 + e; const j = act2; act = () => { E.buy(r, 'sell', j); return E.buy(r, 'perk', i); }; } } return; } E.gainPerk(q, it.id); const e = (val(q) * (bonus[it.id] || 1) / b - 1) / it.$; if (e > top - 1) { top = 1 + e; act = () => E.buy(r, 'perk', i); } });
    s.lines.forEach((it, i) => { if (it.sold || it.$ > r.cash) return; const q = cl(r); E.add(q, it.id); const e = (val(q, 400) * (bonus[it.id] || 1) / b - 1.02) / it.$; if (e > top - 1) { top = 1 + e; act = () => E.buy(r, 'line', i); } });
    if (!s.cert.sold && s.cert.$ <= r.cash) { const q = cl(r); q.cert[s.cert.id] = (q.cert[s.cert.id] || 0) + 1; const e = (val(q, 400) / b - 1.02) / s.cert.$; if (e > top - 1) { top = 1 + e; act = () => E.buy(r, 'cert'); } }
    if (s.ref && !s.ref.sold && s.ref.$ <= r.cash && r.stage > 1 && r.refs.length < 5 && top < 1.03) { top = 1.03; act = () => E.buy(r, 'ref'); }
    if (E.inflCost(r) <= r.cash) for (const k in r.res) { if ((r.pol[k] || 0) >= 2) continue; const q = cl(r); q.pol[k] = (q.pol[k] || 0) + 1; const e = (val(q, 400) / b - 1.02) / E.inflCost(r); if (e > top - 1) { top = 1 + e; act = () => E.buy(r, 'inflate', k); } }
    const w = E.worst(r); if (w && E.trimCost(r) <= r.cash) { const q = cl(r); E.trim(q, w); const e = (val(q, 400) / b - 1.02) / E.trimCost(r); if (e > top - 1) { top = 1 + e; act = () => E.buy(r, 'trim', w); } }
    if (!act || !act()) { if (r.cash > 9 + s.re) { E.buy(r, 'roll'); continue; } break; }
  }
}
let act2;
function career(inh, eco, smart, seed) {
  const m = Object.assign(E.newMeta(), { inh, runs: 1 }), r = E.newRun(m, eco, seed); let g = 0; E.grownUp(r);
  while (g++ < 3000) {
    if (r.phase === 'work') {
      const j = r.job; let q;
      if (j.type === 'refs') { E.callRefs(r, E.bestRefs(r, j)); while (j.favors > 0 && E.vouches(j) < j.need) { const i = j.res.findIndex(v => !v); if (i < 0) break; E.redial(r, i); } q = E.endRefs(r); }
      else {
        const behind = j.score / j.target < j.used / j.turns; E.spin(r, null, { night: smart ? behind : E.next(S) < .3 });
        const refsAhead = j.rounds.slice(j.ri).includes('refs'), keep = refsAhead ? 1 : 0;
        while (j.favors > keep && !j.crash) { const now = E.evalPull(j.pend, E.ctx(r, j)).pay; if (j.score + now >= j.target) break; let bi = -1, bg = smart ? .3 : .6; for (let i = 0; i < j.reels; i++) { const f = E.favorOdds(r, j, i), e = f.ev / Math.max(1, now) - 1; if (e > bg) { bg = e; bi = i; } } if (bi < 0) break; E.favor(r, bi); }
        const p = E.evalPull(j.pend, E.ctx(r, j)).pay, wins = j.score + p >= j.target; let lie = false;
        if (!wins && E.canLie(j)) lie = smart ? (E.embP(r, j) > .52 && j.lies < (refsAhead ? 1 : 9)) || (j.used + 1 >= j.turns && j.score + 2 * p >= j.target) : E.next(S) < .25;
        q = E.settle(r, lie);
      }
      if (q.state === 'rejected') { if (E.rejected(r) <= 0) return r; } else if (q.state === 'hired') E.promote(r);
    } else if (r.phase === 'waived') E.takeWaived(r);
    else if (r.phase === 'rejected') E.openOffers(r);
    else if (r.phase === 'bonus') E.bank(r);
    else if (r.phase === 'crown') { r.won = 1; return r; }
    else if (r.phase === 'event') { E.resolveEvent(r, 1) || E.resolveEvent(r, 0); E.openShop(r); }
    else if (r.phase === 'shop') { shop(r, smart); E.openOffers(r); }
    else if (r.phase === 'offers') { let bi = 0, bv = -1; r.offers.forEach((o, i) => { const p = E.offerPreview(r, o, 150).p, v = p + (p > .7 ? C.CO[o.id].b * .012 : 0); if (v > bv) { bv = v; bi = i; } }); E.accept(r, bi, .5); }
    else return r;
  }
  return r;
}
module.exports = { career };
const W = require('node:worker_threads'), os = require('node:os');
const kits = { fresh: {}, early: { trust: 2, tutor: 1, friend: 1, build: 2, base: 1 }, mid: { trust: 3, tutor: 3, friend: 2, build: 5, phone: 1, base: 2, waive: 3, god: 1, school: 1 }, late: { trust: 5, tutor: 4, friend: 3, build: 10, phone: 2, net: 1, school: 2, taste: 1, office: 1, spoon: 1, base: 3, waive: 7, god: 2 } };
const cases = [];
for (const k in kits) for (const sm of [0, 1]) cases.push([k + (sm ? ' smart' : ' random'), kits[k], 0, sm]);
for (const e of [2, 5]) cases.push(['late eco' + e, { ...kits.late, build: 10 + e * 4 }, e, 1]);
if (!W.isMainThread) {
  // T=comma,separated,targets tries a curve without editing content.js
  if (process.env.T) C.TARGETS = process.env.T.split(',').map(Number);
  W.parentPort.on('message', ([c, seed]) => { const [, inh, eco, sm] = cases[c], r = career(inh, eco, sm, seed * 104729 + 11); W.parentPort.postMessage([c, r.stage, r.won ? 1 : 0, E.wealth(r), r.hist.map(h => h.p)]); });
} else if (require.main === module) {
  // One career per message to a capped pool, so long careers do not hold up short ones.
  const N = +process.argv[2] || 60, only = process.argv[3], todo = [], res = cases.map(() => []);
  cases.forEach((c, i) => { if (!only || c[0].includes(only)) for (let q = 0; q < N; q++) todo.push([i, q]); });
  let left = todo.length; const pool = Math.max(1, Math.min(8, Math.floor(os.cpus().length / 2)));
  const done = () => cases.forEach((c, i) => { const a = res[i]; if (!a.length) return; const st = a.map(r => r[1]).sort((x, y) => x - y), h = {}; st.forEach(x => h[x] = (h[x] || 0) + 1); console.log(c[0].padEnd(14), 'median', st[a.length >> 1], 'win', (100 * a.reduce((x, r) => x + r[2], 0) / a.length).toFixed(0) + '%', 'wealth', (a.reduce((x, r) => x + r[3], 0) / a.length).toFixed(0), JSON.stringify(h)); });
  for (let i = 0; i < pool; i++) { const w = new W.Worker(__filename); const feed = () => { const t = todo.pop(); t ? w.postMessage(t) : w.terminate(); }; w.on('message', m => { res[m[0]].push(m); if (!--left) done(); feed(); }); feed(); }
}
