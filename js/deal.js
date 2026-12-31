// Salary talks. Your résumé lands on their desk, and lines do things to the lines next to them. No DOM.
// A deal is worth a percentage of their opening offer. C.DEAL says what every line is worth and what it does.
(function (root) {
const C = typeof module !== 'undefined' ? require('./content.js') : root.C, E = typeof module !== 'undefined' ? require('./engine.js') : root.E;
const pick = E.pick, hit = r => E.next(r) < .5, ALL = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const shuffle = (r, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(E.next(r) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
E.face2 = id => C.LINE[id].bag ? C.DEALBAG : C.DEAL[id]; // the other side of a line
E.around = i => { const o = [], x = i % 3, y = (i - x) / 3; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if ((a || b) && x + a >= 0 && x + a < 3 && y + b >= 0 && y + b < 3) o.push((y + b) * 3 + x + a); return o; };
const base = r => Math.max(.5, E.payOf(r.job) * r.pay), tags = c => C.LINE[c.id].tags.concat(c.t ? [c.t] : []);

// ---------- Sitting down: with a new employer, or once per job with the boss you have ----------
E.canRaise = r => r.phase === 'board' && E.open(r, 'raise') && r.job >= 0 && r.injob >= 2 && r.askedAt !== r.hires;
E.talks = (r, kind, boss) => {
  const K = Object.keys(C.BOSS), W = K.reduce((a, k) => a + C.BOSS[k].w, 0); let q = E.next(r) * W; if (!boss) for (const k of K) { q -= C.BOSS[k].w; if (q < 0) { boss = k; break; } } if (!r.talked) boss = 'tired'; r.talked = (r.talked || 0) + 1; const open = base(r);
  r.T = { kind, boss, open, offer: open, floor: open * C.DEALFLOOR, co: ((r.past || []).slice(-1)[0] || {}).name || '', tr: 0, over: 0, last: null }; return r.T;
};
E.raise = r => { if (!E.canRaise(r)) return false; r.askedAt = r.hires; E.talks(r, 'boss'); r.phase = 'raise'; return true; };
// How likely they are to walk out if you ask now. calm = what is on the desk to keep them seated
E.doom = (r, calm = 0, tr = r.T.tr) => { const n = tr + (r.T.kind === 'boss' ? 1 : 0); return n ? Math.max(1, Math.min(97, Math.round(C.DOOM[Math.min(n, C.DOOM.length - 1)] + (C.BOSS[r.T.boss].doom || 0) - E.fx(r, 'doom') - calm))) : 0; };
E.am = r => (C.BOSS[r.T.boss].am || 1) * (1 + E.fx(r, 'desk')); // how big a + is here
// You may lead with one line: it lands in the middle, where it touches all the others. The rest still lands where it lands.
E.pin = (r, u) => { const T = r.T; if (!T || T.over || !r.res.some(c => c.u === u)) return false; T.pin = T.pin === u ? null : u; return true; };
E.land = r => { const pin = r.T.pin != null && r.res.find(c => c.u === r.T.pin), cells = shuffle(r, pin ? ALL.filter(i => i !== 4) : ALL), grid = Array(9).fill(null), put = (c, i) => { grid[i] = { u: c.u, id: c.id, n: c.n || 0, t: c.t }; }; for (let i = 0; i < (C.BOSS[r.T.boss].block || 0); i++) grid[cells.pop()] = 'x'; if (pin) put(pin, 4); shuffle(r, pin ? r.res.filter(c => c !== pin) : r.res).slice(0, cells.length).forEach((c, i) => put(c, cells[i])); return grid; };

// Always in the same four rounds, so where a line lands matters and when it goes off does not:
// 1 baggage is carried off, coins are flipped; 2 something is added; 3 something is multiplied; 4 everything pays out.
// ev = what you can watch happen: { i who, kind, hits: [{ j to whom, add, x, was, val, gone, from }] }
E.resolve = (r, grid0) => {
  const T = r.T, B = C.BOSS[T.boss], am = E.am(r), grid = grid0.slice(), val = {}, ev = [], on = i => grid[i] && grid[i] !== 'x', F = i => E.face2(grid[i].id), isBag = i => !!C.LINE[grid[i].id].bag, tg = i => tags(grid[i]), live = () => ALL.filter(on), near = i => E.around(i).filter(on), dead = i => !!B.no && tg(i).length === 1 && tg(i)[0] === B.no; let calm = 0, fired = null;
  for (const i of live()) { const c = F(i); val[i] = dead(i) ? 0 : (c.v + (c.grow || c.fire ? grid[i].n : 0)) * am; if (!dead(i)) calm += c.calm || 0; } const start = Object.assign({}, val);
  const push = (i, kind, hits, o) => { if (hits.length) ev.push(Object.assign({ i, kind, hits }, o)); }, plus = (j, a) => { const was = val[j]; val[j] = Math.max(0, was + a); return { j, add: a, was, val: val[j] }; }, times = (j, x) => { const was = val[j]; val[j] *= x; return { j, x, was, val: val[j] }; }, drop = j => { grid[j] = null; delete val[j]; return { j, gone: 1 }; };
  for (const i of live()) { if (!on(i) || dead(i)) continue; const c = F(i);
    if (c.coin) { const w = hit(r); push(i, 'coin', [w ? plus(i, c.coin * am) : { j: i, add: 0, was: val[i], val: val[i], bad: 1 }]); }
    if (c.eat) { const b = near(i).filter(isBag); if (b.length) push(i, 'eat', [plus(i, c.eat * b.length * am), ...b.map(drop)]); }
    if (c.fire && fired == null && r.res.length > 5) { const p = near(i).filter(j => (C.LINE[grid[j].id].r || 0) < 2), b = p.filter(isBag); if (p.length) { const j = b.length ? pick(r, b) : p.sort((a, z) => val[a] - val[z])[0]; fired = grid[j].u; push(i, 'fire', [plus(i, c.fire * am), drop(j)]); } } }
  const fits = (c, j) => c.to === 'all' ? !(c.give < 0 && isBag(j)) : c.to === 'bag' ? isBag(j) : c.to.some(t => tg(j).includes(t));
  for (const i of live()) { if (dead(i)) continue; const c = F(i), nb = near(i); if (c.give) push(i, c.give < 0 ? 'bad' : 'give', nb.filter(j => fits(c, j) && !dead(j) && (c.give > 0 || val[j] > 0)).map(j => plus(j, c.give * am)));
    if (c.self) { const a = c.self({ near: nb.length, empty: E.around(i).filter(j => grid[j] == null).length, col: t => nb.filter(j => tg(j).includes(t)).length, colours: new Set(nb.flatMap(tg)).size, tr: T.tr, jobs: r.hires }); if (a) push(i, 'self', [plus(i, a * am)]); } }
  if (B.mid && on(4) && val[4]) push(4, 'mul', [times(4, B.mid)], { boss: 1 });
  for (const i of live()) { if (dead(i)) continue; const c = F(i); if (!c.mul) continue; let h = near(i).filter(j => val[j] > 0 && !dead(j) && (c.to === 'one' ? !isBag(j) : fits(c, j))); if (c.to === 'one' && h.length) h = [pick(r, h)]; push(i, 'mul', h.map(j => times(j, c.mul))); }
  for (const i of live()) if (F(i).copy && !dead(i)) { const b = near(i).filter(j => !F(j).copy).sort((a, z) => val[z] - val[a])[0]; if (b != null && val[b] > 0) push(i, 'copy', [Object.assign(plus(i, val[b]), { of: b }), { j: b, from: 1 }]); }
  const half = T.kind === 'boss' ? .5 : 1, pay = live().filter(i => val[i] > .05).sort((a, b) => val[a] - val[b]).map(i => ({ i, v: val[i] })); return { grid: grid0, start, ev, pay, sum: pay.reduce((a, p) => a + p.v, 0) * half, half, calm, fired };
};
E.ask = r => {
  const T = r.T; if (!T || T.over) return null; const s = E.resolve(r, E.land(r)), d = E.doom(r, s.calm), base_ = E.doom(r), from = T.offer, at = E.next(r) * 100, out = at < d; T.offer += T.open * s.sum / 100;
  for (const g of s.grid) if (g && g !== 'x') { const c = E.card(r, g.u), D = E.face2(g.id); if (D.grow) c.n = (c.n || 0) + D.grow; if (D.fire && s.fired != null) c.n = (c.n || 0) + D.fire; } if (s.fired != null) r.res = r.res.filter(c => c.u !== s.fired);
  Object.assign(s, { d, base: base_, at, out, from, to: T.offer, tr: T.tr }); T.tr++; T.last = s; if (out) T.over = 'out'; return s;
};
E.take = r => { if (!r.T || r.T.over) return false; r.T.over = 'deal'; return true; };
// Sign it. x = how far you talked them up
E.dealt = r => {
  const T = r.T; if (!T || !T.over) return null; const out = T.over === 'out', now = out ? T.floor : T.offer; if (out && T.kind === 'boss' && r.job > 0) { r.job--; r.injob = 0; E.logJob(r, T.co); } r.pay = now / E.payOf(r.job); if (T.kind === 'boss') { r.phase = 'board'; if (out) E.newBoard(r); } r.T = null; const x = now / T.open; if (!out && x > (r.bestDeal ? r.bestDeal.x : 1)) r.bestDeal = { x, open: T.open, to: now, lv: r.job }; return { kind: T.kind, out, x, now };
};
if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
