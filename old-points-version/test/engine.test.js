const test = require('node:test'), assert = require('node:assert');
const C = require('../js/content.js'), E = require('../js/engine.js');
const meta = (inh = {}) => Object.assign(E.newMeta(), { inh });
const mk = (inh, stage = 0, id = 'stay') => { const r = E.newRun(meta(inh), 0, 7, null); r.stage = stage; for (const s in r.hc) r.hc[s] = []; r.offers = [{ id, co: 'x' }]; E.accept(r, 0, .5); return r; };
const at = (stage, type) => { const r = mk({}, stage); while (r.job.type !== type) E.beginRound(r, r.job); return r; };
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) < e, `${m || ''} ${a} vs ${b}`);
const ev = (s, r) => E.evalPull(s, E.ctx(r || mk(), r ? r.job : null));

test('hands, wilds, meeting = email', () => {
  const h = s => ev(s).hand;
  assert.deepEqual([['coffee', 'coffee', 'email'], ['email', 'meeting', 'reject'], ['reject', 'reject', 'reject'], ['buzz', 'coffee', 'coffee'], ['buzz', 'reject', 'reject'], ['tie', 'tie', 'golf', 'golf', 'buzz'], ['tie', 'tie', 'golf', 'golf'], ['tie', 'tie', 'tie', 'tie', 'buzz']].map(h), ['pair', 'pair', 'none', 'three', 'none', 'full', 'two', 'five']);
});
test('questions double on-topic lines; second interview halves the rest', () => {
  const r = at(6, 'int'); r.job.topics.fill('skill'); assert.equal(ev(['sheet', 'coffee', 'reject'], r).pts, 16 + 3);
  E.beginRound(r, r.job); r.job.topics.fill('skill'); assert.equal(r.job.type, 'int2'); assert.equal(ev(['sheet', 'email', 'reject'], r).pts, 16 + 2);
});
test('dinner guests tire; all-nighters pay 2.5x', () => {
  const r = at(8, 'dinner'); r.job.who = 'charm'; assert.equal(ev(['tie', 'reject', 'reject'], r).pts, 39); r.job.seen.push('charm'); assert.equal(ev(['tie', 'reject', 'reject'], r).pts, 19.5);
  const q = at(4, 'task'), a = ev(['tie', 'reject', 'reject'], q).pay; q.job.night = 1; assert.equal(ev(['tie', 'reject', 'reject'], q).pay, Math.round(a * 2.5));
});
test('inflating a line adds its printed points', () => { const r = mk(); r.pol.coffee = 2; assert.equal(ev(['coffee', 'reject', 'reject'], r).pts, 3 + 2 * E.polish('coffee')); assert.equal(E.nm(r, 'coffee'), 'Head of hydration'); });
for (const [stage, type] of [[0, 'letter'], [4, 'int'], [8, 'dinner'], [11, 'board']]) test('printed odds match real draws: ' + type, () => {
  const r = at(stage, type); Object.assign(r.res, { buzz: 2, golf: 1, pizza: 2, burn: 1 }); r.perks = [{ id: 'imp' }, { id: 'open' }]; if (type === 'dinner') r.job.who = 'charm';
  const o = E.odds(r, r.job); near(o.total, 1, 1e-9); const N = 80000, f = {}; let sum = 0;
  for (let i = 0; i < N; i++) { const q = ev(E.spin(r, null, { who: 'charm' }), r); f[q.hand] = (f[q.hand] || 0) + 1; sum += q.pay; r.job.pend = null; }
  for (const k in o.hands) near((f[k] || 0) / N, o.hands[k], .008, k); near(sum / N / o.ev, 1, .03);
});
for (const stage of [0, 3, 4, 8, 11]) test('hiring chance matches honestly playing job ' + stage, () => {
  const r = mk({ build: { 0: 0, 3: 60, 4: 20, 8: 160, 11: 2500 }[stage] }, stage); Object.assign(r.res, { kpi: 2, axe: 1, tie: stage ? 2 : 0, reject: stage ? 5 : 11 }); const p = E.survival(r, r.job, 12000).job, N = 12000; let w = 0;
  for (let i = 0; i < N; i++) { const q = structuredClone(r); q.rng = i * 7919; let s = 'on', g = 0; // fresh topics too: replay from the first round
    q.job.ri = -1; E.beginRound(q, q.job);
    while ((s === 'on' || s === 'next') && g++ < 99) { if (q.job.type === 'refs') { E.callRefs(q, E.bestRefs(q, q.job)); s = E.endRefs(q).state; } else { E.spin(q); s = E.settle(q).state; } } if (s === 'hired') w++; }
  assert.ok(p > .05 && p < .95, 'uninformative ' + p); near(w / N, p, .022);
});
test('lies: chance as printed, double or nothing, and they hurt references', () => {
  const r = at(3, 'letter'), N = 30000; let w = 0; for (const lies of [0, 3]) { w = 0; for (let i = 0; i < N; i++) { r.job.lies = lies; r.job.used = 0; r.job.score = -1e9; r.job.pend = ['coffee', 'coffee', 'email']; const q = E.settle(r, true); assert.equal(q.pay, q.lie > 0 ? 40 : 0); if (q.lie > 0) w++; r.job.lies = lies; } near(w / N, E.embP(r, r.job), .01); }
  r.job.lies = 0; const a = E.refP(r, r.job, 'mum'); r.job.lies = 2; near(a - E.refP(r, r.job, 'mum'), 2 * C.LIE, 1e-9); assert.equal(E.refP(r, r.job, 'uncle'), .95); near(.95 - E.refP(r, r.job, 'priest'), 4 * C.LIE, 1e-9);
});
test('reference check passes as often as printed', () => { const r = at(3, 'refs'); r.refs = ['mum', 'boss', 'land']; const p = E.refsPass(r, r.job, r.refs); let w = 0; const N = 40000; for (let i = 0; i < N; i++) { r.job.res = null; E.callRefs(r, r.refs); if (E.vouches(r.job) >= r.job.need) w++; } near(w / N, p, .01); });
test('all-nighter crash chance', () => { const r = at(4, 'task'); let c = 0; const N = 30000; for (let i = 0; i < N; i++) { E.spin(r, null, { night: 1 }); c += r.job.crash; r.job.pend = null; } near(c / N, .3, .01); });
test('second thought odds', () => { const r = mk(); r.job.pend = ['coffee', 'coffee', 'reject']; const f = E.favorOdds(r, r.job, 2); let up = 0; const N = 40000; for (let i = 0; i < N; i++) { r.job.pend[2] = 'reject'; r.job.favors = 1; E.favor(r, 2); if (ev(r.job.pend, r).pay > f.now) up++; } near(up / N, f.up, .01); });
test('average turn matches played rounds with turn-dependent perks', () => { const r = mk(); r.perks = [{ id: 'mom' }, { id: 'pto' }, { id: 'panic' }]; const a = E.avgPull(r, 3), N = 40000; let s = 0; for (let i = 0; i < N; i++) { const j = r.job; j.used = j.score = j.streak = 0; j.turns = 4; for (let k = 0; k < 4; k++) { j.target = 1e12; const c = E.ctx(r, j), q = E.evalPull([E.draw(r), E.draw(r), E.draw(r)], c); s += q.pay; j.streak = q.hand === 'none' ? 0 : j.streak + 1; j.used++; } } near(s / N / 4 / a, 1, .02); });
test('counter-offer', () => { const r = mk(); let w = 0; const N = 40000; for (let i = 0; i < N; i++) { r.bonus = { amt: 5, tries: 0 }; if (E.counterOffer(r)) w++; } near(w / N, E.counterP(r), .01); });
test('rejection costs savings and leaves a letter; the last one ends the career', () => { const r = mk(), n = r.res.reject; E.rejected(r); assert.equal(r.phase, 'rejected'); assert.equal(r.res.reject, n + 1); E.rejected(r); assert.equal(r.phase, 'over'); });
test('waived jobs promote without interviews but pay no wealth', () => { const r = E.newRun(meta({ waive: 3 }), 0, 5), w = E.wealth(r); let g = 0; E.grownUp(r); while (r.phase === 'waived' && g++ < 9) { E.takeWaived(r); assert.equal(r.phase, 'shop'); E.openOffers(r); } assert.equal(r.stage, 3); assert.equal(r.phase, 'offers'); assert.equal(E.wealth(r), w); });
test('one perk per event, even after a reroll', () => { const r = mk(); r.cash = 99; E.openShop(r); assert.equal(r.shop.perks.length, 3); assert.ok(E.buy(r, 'perk', 0)); assert.ok(!E.buy(r, 'perk', 1)); E.buy(r, 'roll'); assert.ok(!E.buy(r, 'perk', 1)); });
test('every perk and handicap is wired in', () => { const src = require('fs').readFileSync(__dirname + '/../js/engine.js', 'utf8'); for (const k in C.PERK) assert.ok(new RegExp('h\\.' + k + "\\b|'" + k + "'").test(src), k); for (const k in { ...C.BOSS, ...C.FINAL }) assert.ok(src.includes("'" + k + "'"), k); });
test('birth odds: sum to 1, match real births, and money tilts them', () => {
  const m = Object.assign(meta(), { runs: 1 }), o = E.condOdds(m), n = {}, N = 30000; near(Object.values(o).reduce((a, b) => a + b), 1, 1e-9);
  for (let i = 0; i < N; i++) { const r = E.newRun(m, 0, i * 7919); n[r.cond] = (n[r.cond] || 0) + 1; near(r.condP, o[r.cond], 1e-9); } for (const k in o) near((n[k] || 0) / N, o[k], .01, k);
  const bad = c => { const q = E.condOdds(m, c); return Object.keys(q).reduce((a, k) => a + (C.COND[k].g < 0 ? q[k] : 0), 0); }; assert.ok(bad(5) < bad(0) / 3); assert.ok(!o.tower && E.condOdds(m, 5).tower);
  const fresh = Object.assign(meta(), { runs: 1, unl: {} }); assert.ok(Object.keys(E.condOdds(fresh)).every(k => !C.COND[k].need));
});
test('birth conditions do what they say', () => {
  const b = (k, st = 0) => { const r = E.newRun(meta(), 0, 7, k); r.stage = st; for (const s in r.hc) r.hc[s] = []; r.offers = [{ id: 'stay', co: 'x' }]; E.accept(r, 0, .5); return r; }, base = b(null), L = ['tie', 'reject', 'reject'];
  assert.equal(b('middle').job.favors, base.job.favors + 1); assert.equal(b('first').life, base.life + 1); assert.ok(b('first').job.target > base.job.target); assert.equal(b('slump').cash, 0); assert.ok(b('slump').job.target < base.job.target);
  assert.equal(ev(L, b('tall')).pay, 15); assert.equal(ev(L, b('early')).pay, 23); const l = b('late'); l.job.used = 3; assert.equal(ev(L, l).pay, 26);
  const h = b('honest'); E.spin(h); assert.ok(!E.canLie(h.job)); assert.equal(E.crashP(b('colic')), 0); assert.ok(b('twin').refs.includes('twin')); assert.ok(!b('feud').refs.includes('mum')); near(E.embP(b('liar'), base.job), .9, 1e-9); near(E.refP(b('liar'), base.job, 'mum'), .65, 1e-9); assert.equal(b('chair').pol.nepo, 1);
  for (const k in C.COND) for (const a in C.COND[k].add || {}) assert.equal(b(k).res[a], (base.res[a] || 0) + C.COND[k].add[a], k);
});
test('average turn is exact for early and late births', () => { for (const k of ['early', 'late']) { const r = E.newRun(meta(), 0, 7, k), base = E.newRun(meta(), 0, 7, null); near(E.avgPull(r, 3) / E.avgPull(base, 3), (2 + C.COND[k].m.a + C.COND[k].m.z) / 4, .02); } });
test('first life: nothing at birth, mechanics open one job at a time', () => {
  const m = Object.assign(meta(), { unl: {} }), r = E.newRun(m, 0, 3); assert.equal(r.cond, null); E.grownUp(r); assert.equal(r.job.favors, 0); assert.equal(r.job.hc.length, 0); assert.ok(r.job.p > .93, 'first letter should be kind: ' + r.job.p);
  const seen = []; for (r.stage = 1; r.stage <= 5; r.stage++) { const n = E.unlock(m, r); assert.ok(n.length, 'nothing new at ' + r.stage); seen.push(...n); r.offers = [{ id: 'stay', co: 'x' }]; E.accept(r, 0, .5); assert.equal(r.job.hc.length > 0, r.stage >= 4 && E.hcCount(r.stage) > 0, 'hc ' + r.stage); assert.ok(r.job.favors > 0 || r.job.hc.includes('micro')); }
  assert.deepEqual(seen.sort(), Object.keys(C.UNLOCK).sort()); assert.ok(E.newRun(Object.assign(m, { runs: 1 }), 0, 3).cond);
});
test('reload cannot re-roll', () => { const a = mk(), b = structuredClone(a); for (let i = 0; i < 2; i++) { assert.deepEqual(E.spin(a), E.spin(b)); E.settle(a); E.settle(b); } });
test('index fund accrues and caps', () => { const m = meta({ fund: 1 }); m.t = 1000; E.accrue(m, 1000 + 3600e3); near(m.wealth, 3, 1e-9); E.accrue(m, 1e12); assert.ok(m.wealth <= 75.001); });
