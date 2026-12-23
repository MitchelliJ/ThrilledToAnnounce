const test = require('node:test'), assert = require('node:assert');
const C = require('../js/content.js'), E = require('../js/engine.js');
const meta = (o = {}) => Object.assign(E.newMeta(), { runs: 1 }, o), near = (a, b, e, m) => assert.ok(Math.abs(a - b) < e, `${m || ''} ${a} vs ${b}`);
const mk = (stage = 0, co = 'stay', o = {}) => { const r = E.newRun(meta(o), 0, 7, null); r.stage = stage; for (const s in r.hc) r.hc[s] = []; E.apply(r, co, 'x'); return r; };
const at = (stage, type) => { const r = mk(stage); r.j.rounds = [type]; r.j.ri = -1; E.nextRound(r); return r; };
const table = (r, ids, over = {}) => { r.res = []; r.j.lines = ids.map(id => E.add(r, id).u); Object.assign(r.j, { taste: '', fam: 0, rw: 0 }, over); return E.pool(r, r.j, r.j.taste); };
const sum = p => p.y + p.fa + p.n + p.s + p.l + p.fu;

test('the crowd is always exactly 100 people, whatever happens', () => {
  const S = { rng: 5 }, all = Object.keys(C.LINE);
  for (let i = 0; i < 20000; i++) { const r = E.newRun(meta({ inh: { family: i % 6 } }), i % 6, i); r.stage = Math.floor(E.next(S) * 14); r.age = 22 + Math.floor(E.next(S) * 60); r.perks = Object.keys(C.PERK).filter(() => E.next(S) < .2).slice(0, 5);
    E.apply(r, E.pick(S, Object.keys(C.CO)), 'x'); r.j.fam = Math.floor(E.next(S) * 30); r.j.rw = Math.floor(E.next(S) * 6); r.j.lines = [1, 2, 3].map(() => E.add(r, E.pick(S, all)).u); const p = E.pool(r, r.j, r.j.taste);
    assert.equal(sum(p), 100); for (const k of E.OUT) assert.ok(p[k] >= 0 && Number.isInteger(p[k]), k + p[k]); assert.ok(p.y >= 2, 'always a chance'); const v = E.view(r, r.j); assert.equal(sum(v), 100); }
});
test('the parts printed under "why" add up to the crowd', () => { const r = mk(), p = table(r, ['coffee', 'email', 'shake']); assert.equal(p.parts.reduce((a, d) => a + d.y, 0), p.y); assert.equal(p.y, 20 - 10 + 3 + 3 + 2 + 5); assert.equal(p.n, 14 + 8); });
test('taste doubles, pairs pay, exaggerating trades yes for laughs, rewriting costs laughs', () => {
  const r = mk(), a = table(r, ['sheet', 'coffee', 'plates']), b = table(r, ['sheet', 'coffee', 'plates'], { taste: 'brains' }); assert.equal(b.y - a.y, 6);
  assert.equal(table(r, ['coffee', 'email', 'sofa']).y, 10 + 3 + 3 + 2 + 14); const c = table(r, ['sheet', 'coffee', 'plates']); r.j.lie = r.j.lines[0]; const d = E.pool(r, r.j, ''); assert.deepEqual([d.y - c.y, d.l - c.l], [6, 6]);
  r.j.lie = 0; r.j.rw = 3; assert.equal(E.pool(r, r.j, '').l - c.l, 2 + 4 + 6);
});
test('what you see is what you get: draws match the crowd in every round', () => {
  for (const [stage, type] of [[0, 'letter'], [4, 'int'], [3, 'refs'], [5, 'task'], [8, 'dinner'], [11, 'board']]) { const r = at(stage, type); r.age = 55; const j = r.j; j.fam = 20;
    if (type === 'int' || type === 'board') { do { j.cut = 0; } while (E.answer(r, 0) && (j.cut = 0, false)); j.cut = 0; } if (type === 'refs') E.call(r, 'mum'); if (type === 'task') E.evening(r, true); if (type === 'dinner') for (let i = 0; i < 3; i++) E.serve(r, 0);
    const p = E.truth(r, j), n = {}, N = 30000; for (let i = 0; i < N; i++) { const o = E.draw(r); n[o] = (n[o] || 0) + 1; } for (const k of E.OUT) near((n[k] || 0) / N * 100, p[k], 1.2, type + ' ' + k); }
});
test('an unknown taste is shown honestly: the average is right over many employers', () => {
  let shown = 0, got = 0; const N = 6000; for (let i = 0; i < N; i++) { const r = E.newRun(meta(), 0, i * 7919, null); r.stage = 1; E.apply(r, 'stay', 'x'); assert.ok(r.j.ad.includes(r.j.taste) && r.j.ad[0] !== r.j.ad[1]); shown += E.view(r, r.j).y; got += E.truth(r, r.j).y; } near(shown / N, got / N, .7);
  const first = Array.from({ length: 4000 }, (_, i) => { const r = E.newRun(meta(), 0, i * 31 + 1, null); r.stage = 1; E.apply(r, 'stay', 'x'); return r.j.ad[0] === r.j.taste ? 1 : 0; }).reduce((a, b) => a + b) / 4000; near(first, .5, .03, 'ad order gives nothing away');
});
test('calls, all-nighters, interruptions and counter-offers happen as often as printed', () => {
  const N = 20000; let w = 0; const r = at(3, 'refs'); r.j.lies = 2; const p = E.callP(r, r.j, 'mum'); assert.equal(p, 55); for (let i = 0; i < N; i++) { r.j.called = {}; r.j.mods = []; if (E.call(r, 'mum')) w++; } near(w / N * 100, p, 1.2); assert.equal(E.callP(r, r.j, 'actor'), 85); assert.equal(E.callP(r, r.j, 'priest'), 55);
  const t = at(5, 'task'); w = 0; for (let i = 0; i < N; i++) { t.j.step = 0; t.j.mods = []; t.j.nights = []; if (E.evening(t, true)) w++; } near(w / N * 100, 65, 1.2);
  w = 0; let L = 0; for (let i = 0; i < N; i++) { const q = structuredClone(at.i || (at.i = at(4, 'int'))); q.rng = i * 7919; const j = q.j; j.press = 10; const u = j.opts[0], k = Object.assign({}, j, { press: 12, lines: [u], topicOf: { [u]: j.topic } }); L = E.pool(q, k, '').l; if (E.answer(q, 0)) w++; } near(w / N * 100, L, 1.2, 'cut off');
  w = 0; for (let i = 0; i < N; i++) { r.bonus = { amt: 5, tries: 0 }; if (E.counterOffer(r)) w++; } near(w / N, .47, .012);
});
test('letters are free but you age; nothing comes back empty', () => {
  const r = mk(); r.j.lines.length; for (const o of ['s', 'n', 'l']) { const a = r.age, f = r.j.fam, b = r.res.length; const real = E.draw; E.draw = () => o; try { E.send(r); } finally { E.draw = real; } assert.equal(r.age - a, o === 'l' ? 2 : 1); assert.ok(r.j.fam > f); if (o === 'l') assert.equal(r.res.length, b + 1); r.phase = 'again'; E.again(r); assert.equal(r.phase, 'app'); }
});
test('no funerals before the first job, then more every year', () => { const r = mk(); r.age = 80; assert.equal(E.funerals(r), 0); r.stage = 1; r.age = 49; assert.equal(E.funerals(r), 0); r.age = 50; assert.equal(E.funerals(r), 2); r.age = 60; assert.equal(E.funerals(r), 22); r.boon.doctor = 1; assert.equal(E.funerals(r), 14); });
test('résumé: cutting removes, baggage only hides and is found out, and the floor holds', () => {
  const r = mk(2); E.openShop(r); const bag = r.res.find(E.isBag); assert.ok(E.buy(r, 'cut', bag.u)); assert.ok(bag.hid); assert.ok(!E.buy(r, 'cut', r.res[0].u), 'one per job'); E.apply(r, 'stay', 'x'); assert.ok(E.pool(r, r.j, '').parts.some(p => p.t === 'They looked you up' && p.l === 2)); assert.ok(!E.unused(r, r.j).some(c => c.hid));
  for (let i = 0; i < 20; i++) { E.openShop(r); const c = E.active(r)[0]; E.buy(r, 'cut', c.u); } assert.equal(E.active(r).length, E.FLOOR);
});
test('baggage in the letter that gets you hired becomes personal growth', () => { const r = mk(); const b = r.res.find(E.isBag); r.j.lines[0] = b.u; const real = E.draw; E.draw = () => 'y'; try { E.send(r); } finally { E.draw = real; } E.proceed(r); assert.equal(E.card(r, b.u).id, 'growth'); assert.equal(r.stage, 1); });
test('rewriting: kept lines stay, replaced lines do not come back in that letter', () => { for (let i = 0; i < 300; i++) { const r = E.newRun(meta(), 0, i, null); E.apply(r, 'stay', 'x'); const k = r.j.lines[0], out = r.j.lines.slice(1); assert.ok(E.rewrite(r, [1, 2])); assert.equal(r.j.lines[0], k); assert.equal(new Set(r.j.lines).size, 3); assert.ok(!r.j.lines.some(u => out.includes(u))); } });
test('a first life starts with nothing and opens up one job at a time', () => {
  const m = Object.assign(E.newMeta(), { unl: {} }), r = E.newRun(m, 0, 3); assert.equal(r.cond, null); assert.equal(r.cash, 0); E.openOffers(r); assert.equal(r.phase, 'app'); assert.equal(r.j.taste, ''); const seen = []; for (r.stage = 1; r.stage <= 5; r.stage++) { const n = E.unlock(m, r); assert.ok(n.length, 'nothing new at ' + r.stage); seen.push(...n); } assert.deepEqual(seen.sort(), Object.keys(C.UNLOCK).sort());
});
test('birth odds match births, and money tilts them', () => { const m = meta(), o = E.condOdds(m), n = {}, N = 20000; for (let i = 0; i < N; i++) { const r = E.newRun(m, 0, i * 7919); n[r.cond] = (n[r.cond] || 0) + 1; } for (const k in o) near((n[k] || 0) / N, o[k], .012, k); const bad = c => { const q = E.condOdds(m, c); return Object.keys(q).reduce((a, k) => a + (C.COND[k].g < 0 ? q[k] : 0), 0); }; assert.ok(bad(5) < bad(0) / 3); });
test('every perk, handicap and birth does something', () => { const src = require('fs').readFileSync(__dirname + '/../js/engine.js', 'utf8'); for (const [set, name] of [[C.PERK, 'perk'], [C.HC, 'hc'], [C.FINAL, 'final'], [C.COND, 'cond']]) for (const k in set) { const c = set[k]; assert.ok(c.f || c.add || c.bag || c.ref || c.drop || c.age || c.cash || src.includes("'" + k + "'"), name + ' ' + k); } });
test('reload cannot re-roll', () => { const a = mk(), b = structuredClone(a); for (let i = 0; i < 5; i++) { assert.deepEqual(E.send(a), E.send(b)); a.phase = b.phase = 'again'; E.again(a); E.again(b); } });
test('luck is exact', () => { const r = { ps: [.5, .5], ys: 1 }; near(E.luck(r), .5, 1e-9); r.ys = 2; near(E.luck(r), .875, 1e-9); });
