const test = require('node:test'), assert = require('node:assert');
const C = require('../js/content.js'), E = require('../js/engine.js');
const meta = (inh = {}) => Object.assign(E.newMeta(), { inh });
const mk = (o = {}) => Object.assign(E.newRun(meta(), 0, 7), o);
const ev = (s, run, job) => E.evalPull(s, E.ctx(run || mk(), job || null));

test('hands', () => {
  const h = s => ev(s).hand;
  assert.equal(h(['coffee', 'coffee', 'email']), 'pair');
  assert.equal(h(['email', 'meeting', 'reject']), 'pair');
  assert.equal(h(['reject', 'reject', 'reject']), 'none');
  assert.equal(h(['burn', 'burn', 'coffee']), 'none');
  assert.equal(h(['buzz', 'coffee', 'coffee']), 'three');
  assert.equal(h(['buzz', 'buzz', 'buzz']), 'three');
  assert.equal(h(['buzz', 'reject', 'reject']), 'none');
  assert.equal(h(['tie', 'tie', 'golf', 'golf', 'buzz']), 'full');
  assert.equal(h(['tie', 'tie', 'golf', 'golf']), 'two');
  assert.equal(h(['tie', 'tie', 'tie', 'tie', 'buzz']), 'five');
});
test('pay = points x mult x multipliers', () => {
  assert.equal(ev(['coffee', 'coffee', 'email']).pay, 10 * 2);
  assert.equal(ev(['shake', 'golf', 'reject']).pay, Math.round(9 * 3 * 1.5));
  assert.equal(ev(['pizza', 'pizza', 'pizza']).pay, 6 * 5 * 4);
});
test('exact odds sum to 1 and match real spins for every reel count', () => {
  for (const reels of [3, 4, 5]) {
    const r = mk(); Object.assign(r.res, { buzz: 2, golf: 1, pizza: 2, burn: 1 }); r.perks = [{ id: 'imp' }, { id: 'open' }];
    r.job.reels = reels; const o = E.odds(r, r.job); assert.ok(Math.abs(o.total - 1) < 1e-9);
    const N = 150000, f = {}; let sum = 0;
    for (let i = 0; i < N; i++) { const s = E.spin(r), q = E.evalPull(s, E.ctx(r, r.job)); f[q.hand] = (f[q.hand] || 0) + 1; sum += q.pay; r.job.pend = null; }
    for (const k in o.hands) assert.ok(Math.abs((f[k] || 0) / N - o.hands[k]) < .006, k + reels);
    assert.ok(Math.abs(sum / N / o.ev - 1) < .03, 'ev ' + sum / N + ' vs ' + o.ev);
  }
});
test('survival estimate matches actually playing the job', () => {
  const r = mk(); Object.assign(r.res, { kpi: 2, axe: 1 }); const p = E.survival(r, r.job, 20000); let w = 0; const N = 20000;
  for (let i = 0; i < N; i++) { const q = JSON.parse(JSON.stringify(r)); q.rng = i * 7919; let s; do { E.spin(q); s = E.settle(q).state; } while (s === 'on'); if (s === 'won') w++; }
  assert.ok(Math.abs(w / N - p) < .015, w / N + ' vs ' + p);
});
test('favor odds match actual favors', () => {
  const r = mk(); r.job.pend = ['coffee', 'coffee', 'reject']; const f = E.favorOdds(r, r.job, 2); let up = 0; const N = 40000;
  for (let i = 0; i < N; i++) { r.job.pend[2] = 'reject'; r.job.favors = 1; E.favor(r, 2); if (E.evalPull(r.job.pend, E.ctx(r, r.job)).pay > f.now) up++; }
  assert.ok(Math.abs(up / N - f.up) < .01);
});
test('average pull matches played jobs with pull-dependent perks', () => {
  const r = mk(); r.perks = [{ id: 'mom' }, { id: 'pto' }, { id: 'panic' }]; r.job.target = 1e12; const a = E.avgPull(r, 3); let s = 0; const N = 40000;
  for (let i = 0; i < N; i++) { const j = r.job; j.used = j.score = j.streak = 0; for (let k = 0; k < 6; k++) { E.spin(r); E.settle(r); } s += j.score; }
  assert.ok(Math.abs(s / N / 6 / a - 1) < .02, s / N / 6 + ' vs ' + a);
});
test('counter-offer and event chances are as printed', () => {
  const r = mk(); let w = 0; const N = 40000;
  for (let i = 0; i < N; i++) { r.bonus = { amt: 5, tries: 0 }; if (E.counterOffer(r)) w++; } assert.ok(Math.abs(w / N - E.counterP(r)) < .01);
  w = 0; for (let i = 0; i < N; i++) { const q = r; q.ev = { i: 3 }; q.cash = 5; if (E.resolveEvent(q, 0).ok) w++; } assert.ok(Math.abs(w / N - .1) < .01);
});
test('every perk changes something the engine knows about', () => {
  const src = require('fs').readFileSync(__dirname + '/../js/engine.js', 'utf8');
  for (const k in C.PERK) assert.ok(new RegExp("h\\." + k + "\\b|'" + k + "'").test(src), k);
  for (const k in { ...C.BOSS, ...C.FINAL }) assert.ok(src.includes("'" + k + "'"), k);
});
test('save round-trips mid-pull; reload cannot re-roll', () => {
  const a = mk(), b = JSON.parse(JSON.stringify(a)); assert.deepEqual(E.spin(a), E.spin(b)); E.settle(a); E.settle(b); assert.deepEqual(E.spin(a), E.spin(b));
});
test('index fund accrues and caps', () => {
  const m = meta({ fund: 1 }); m.t = 1000; E.accrue(m, 1000 + 3600e3); assert.ok(Math.abs(m.wealth - 3) < 1e-9); E.accrue(m, 1e12); assert.ok(m.wealth <= 3 + 72.001);
});
test('severance saves at 70%', () => { const r = mk(); r.perks = [{ id: 'sev' }]; r.job.target = 100; r.job.score = 75; r.job.used = 5; r.res = { reject: 6 }; E.spin(r); assert.equal(E.settle(r).state, 'saved'); });
