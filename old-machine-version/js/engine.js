// Pure game rules. No DOM. gain() is the only thing that scores a pull; the printed odds,
// the tests, the bots and the real machine all use it.
(function (root) {
const C = typeof module !== 'undefined' ? require('./content.js') : root.C;
const E = {};
E.next = o => { let t = (o.rng = (o.rng + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = E.pick = (o, a) => a[Math.floor(E.next(o) * a.length)], hit = (o, pct) => E.next(o) * 100 < pct;
E.lv = (m, k) => (m.inh && m.inh[k]) || 0;
E.has = (r, k) => r.perks.includes(k);
E.open = (o, f) => !o.unl || !!o.unl[f];
E.SLOTS = 6; E.START = 22; E.ZONE = 12; E.TENURE = 5; // years you stay in a job before looking again
E.stay = r => E.TENURE - (E.has(r, 'hopper') ? 1 : 0);
E.title = i => i < 0 ? 'Unemployed' : i < 12 ? C.JOBS[i] : C.ENDLESS[Math.min(i - 12, C.ENDLESS.length - 1)];
E.cond = r => C.COND[r.cond] || {};
E.unlock = (m, r) => { if (!m.unl) return []; const p = Math.max(r.hires, Math.floor((r.age - E.START) / 6)), n = Object.keys(C.UNLOCK).filter(f => p >= C.UNLOCK[f] && !m.unl[f]); for (const f of n) m.unl[f] = 1; r.unl = Object.assign({}, m.unl); return n; };

// ---------- A life ----------
E.condOdds = (m, cls = E.lv(m, 'family')) => { const o = {}; let t = 0; for (const k in C.COND) { const c = C.COND[k]; if (cls < (c.min || 0) || cls > (c.max == null ? 9 : c.max) || (c.need && !E.open(m, c.need))) continue; o[k] = c.w * Math.pow(c.g > 0 ? 1.3 : c.g < 0 ? .7 : 1, cls); t += o[k]; } for (const k in o) o[k] /= t; return o; };
E.newRun = (m, eco, seed, cond) => {
  const l = k => E.lv(m, k), first = !!(m.unl && !m.runs);
  const r = { rng: seed == null ? (Math.random() * 4294967296) | 0 : seed | 0, eco, age: E.START, wk: 0, end: 65 + 3 * l('years'), job: -1, hires: 0, cash: 5 * l('trust'), res: Object.assign({}, C.START), kpi: 0, perks: [], refs: ['mum', 'mate', 'land'], used: {}, tipp: l('pa'), zone: 0, inzone: 0, pity: 0,
    cls: l('family'), luck: l('luck'), waive: l('waive'), estate: l('estate'), unl: m.unl ? Object.assign({}, m.unl) : null, first, phase: 'birth', board: null, L: null, sent: 0, ruined: 0, nos: 0, pulls: 0, best: 0, bestPull: 0, ps: [], ys: 0, therapy: 0 };
  if (l('tutor')) { delete r.res.door; delete r.res.play; } if (l('school') > 0) E.add(r, 'tie'); if (l('school') > 1) E.add(r, 'degree'); if (l('school') > 2) E.add(r, 'golf'); if (l('spoon')) E.add(r, 'nepo');
  if (l('god') > 0) r.refs.unshift('uncle'); if (l('god') > 1) r.refs.unshift('dad');
  if (first) cond = null; if (cond === undefined) { const o = E.condOdds(m); let q = E.next(r); for (const k in o) { cond = k; r.condP = o[k]; q -= o[k]; if (q < 0) break; } }
  if (cond) { const c = C.COND[cond]; r.cond = cond; r.age += c.age || 0; r.cash += c.cash || 0; r.tipp += c.tipp || 0; for (const k in c.add || {}) E.add(r, k, c.add[k]); for (let i = 0; i < (c.bags || 0); i++) E.addBag(r); if (c.ref) r.refs.push(c.ref); if (c.trim) { let n = c.trim; for (const k of ['coffee', 'email', 'plates', 'coffee', 'email']) if (n-- > 0) E.cut(r, k); } }
  return r;
};
E.add = (r, k, n = 1) => { r.res[k] = (r.res[k] || 0) + n; };
E.cut = (r, k) => { if (!r.res[k]) return false; if (!--r.res[k]) delete r.res[k]; return true; };
E.addBag = r => { const p = C.BAGS.filter(k => !r.res[k]); const k = p.length ? pick(r, p) : pick(r, C.BAGS); E.add(r, k); return k; };
E.size = r => Object.values(r.res).reduce((a, b) => a + b, 0);
E.bags = r => Object.keys(r.res).filter(k => C.SYM[k].bad).reduce((a, k) => a + r.res[k], 0);

// ---------- This year's openings ----------
E.pityGain = r => 4 * (1 + (E.has(r, 'follow') ? 1 : 0)) * (E.cond(r).pity || 1);
E.startAt = (r, o) => { return Math.max(0, (C.BASE[o.lv] || 0) + C.CLASS[r.cls].fa / C.ECO[r.eco].s); };
E.need = (r, lv, co = 'plain') => Math.round((lv < 12 ? C.NEED[lv] : C.NEED[11] * Math.pow(1.8, lv - 11)) * C.ECO[r.eco].s * C.CO[co].want * (E.cond(r).want || 1) * (E.has(r, 'foot') ? .85 : 1) * (1 - r.pity / 100));
E.CURVE = 1.6; // the chance climbs slowly at first and faster later, so the next pull is always worth more than the last
E.chance = L => L.base + 100 * Math.pow(L.w / L.need, E.CURVE);
E.payOf = lv => lv < 0 ? 1 : lv < 12 ? C.PAY[lv] : C.PAY[11] + 12 * (lv - 11);
E.bonusOf = o => Math.round((3 + E.payOf(o.lv)) * C.CO[o.co].pay);
E.newBoard = r => {
  const cos = Object.keys(C.CO).filter(k => k !== 'liar' || E.open(r, 'lie')), j = r.job, n = 3 - (C.ECO[r.eco].n1 || 0), up = [1, E.next(r) < .6 ? 2 : 1, 1].slice(0, n); r.board = up.map(u => { const co = cos.splice(Math.floor(E.next(r) * cos.length), 1)[0]; return { lv: Math.max(0, j + u), co, name: pick(r, C.CO[co].n) }; }); if (j < 0) { r.board[0].lv = 0; r.board.slice(1).forEach((o, i) => { o.lv = i ? 1 : 0; }); if (r.first && !r.sent) r.board[0] = { lv: 0, co: 'plain', name: 'Dobbs & Son' }; }
  if (j < 11) r.board.forEach(o => { o.lv = Math.min(11, o.lv); }); r.board.sort((a, b) => a.lv - b.lv);
};
E.go = r => { r.wk = 0; r.used = {}; if (r.age >= r.end) { r.phase = 'retire'; return; } if (r.hires < r.waive && r.job < 11) { r.phase = 'waived'; return; } E.newBoard(r); E.stock(r); r.phase = 'board'; };
E.nextYear = r => { const $ = E.payOf(r.job) + (E.has(r, 'side') ? 2 : 0); r.cash += $; r.age++; E.go(r); return $; };

// ---------- The letter ----------
E.reels = lv => lv >= 8 ? 5 : lv >= 4 ? 4 : 3;
E.maxStrikes = (r, o) => 3 + (E.has(r, 'skin') ? 1 : 0) + (C.CO[o.co].strikes || 0);
E.write = (r, i) => { const o = r.board[i]; if (!o || o.done) return false; r.L = { i, lv: o.lv, co: o.co, name: o.name, base: E.startAt(r, o), w: 0, need: E.need(r, o.lv, o.co), p: E.startAt(r, o), n: E.reels(o.lv), strikes: 0, max: E.maxStrikes(r, o), pulls: 0, typos: 0, tired: 0, last: null, lied: 0 }; r.phase = 'letter'; return true; };
// Score one pull: sum of the lines, times what matches, times everything else. tr collects what fired.
E.gain = (r, L, syms, tr) => {
  const h = k => r.perks.includes(k), co = C.CO[L.co], cnt = {}; let sum = 0, x = 1, wild = 0, bad = 0, shake = 0, good = 0, pizza = 0; const t = (k, s) => tr && tr.push([k, s]);
  for (const s of syms) if (s === 'shake') shake++;
  syms.forEach((s, i) => { const S = C.SYM[s]; let v = S.v || 0;
    if (S.bad) { bad++; if (S.bag && h('vuln')) v = 25; } else { good++; if (s === 'buzz') wild++; else cnt[s] = (cnt[s] || 0) + 1; if (s === 'pizza') pizza++; if (s === 'kpi') v += r.kpi; if (s === 'coffee' && h('barista')) v += 6; if (s === 'email' && h('reply')) v += 5; v += 3 * (shake - (s === 'shake' ? 1 : 0)); if (s === 'golf') x *= 2; }
    sum += v; t(i, S.bad && !v ? 'strike' : '+' + v); });
  const c = Object.values(cnt).sort((a, b) => b - a); if (wild) { if (c.length) c[0] += wild; else c[0] = wild; } const a = c[0] || 0, b = c[1] || 0, m = a >= 5 ? 5 : a === 4 ? 4 : a === 3 ? (b >= 2 ? 32 : 3) : a === 2 ? (b >= 2 ? 22 : 2) : 0;
  let flat = (h('pong') ? 5 : 0) + (co.flat || 0) + (E.cond(r).flat || 0) + (h('stock') ? 2 * r.hires : 0) + (h('imp') ? 8 * L.strikes : 0); if (flat) { sum += flat; t('flat', '+' + flat); }
  if (m) { let k = C.MATCH[m]; if (h('brand') && (m === 2 || m === 22)) k *= 1.5; if (co.match) k *= co.match; if (h('syn') && a >= 3) k *= 2; x *= k; t('match', '×' + +k.toFixed(1)); } if (pizza >= 3) { x *= 4; t('pizza', '×4'); }
  if (h('round') && !m && !bad && good) { x *= 2; t('round', '×2'); } if (h('opener') && !L.pulls) { x *= 2; t('opener', '×2'); } if (h('panic') && L.max - L.strikes === 1) { x *= 2; t('panic', '×2'); } if (h('name')) { x *= 1.8; t('name', '×1.8'); } if (h('double')) { x *= 1.5; t('double', '×1.5'); } if (h('rubber') && L.p >= 100) { x *= 1.5; t('rubber', '×1.5'); }
  return { g: Math.round(sum * x), m, bad, top: a };
};
const reelsOf = (r, L) => { const w = Object.assign({}, r.res); if (L.typos) w.typo = (w.typo || 0) + L.typos; return w; };
E.weights = reelsOf;
E.draw = (r, w) => { let t = 0; for (const k in w) t += w[k]; let q = E.next(r) * t; for (const k in w) { q -= w[k]; if (q < 0) return k; } return Object.keys(w)[0]; };
E.typoNext = (r, L) => r.inzone > 0 || L.pulls < (E.has(r, 'spell') ? 2 : 0) || L.pulls < (C.CO[L.co].notypo || 0) ? 0 : 1 + Math.floor(L.typos ? L.tired : 0); // you get tired: every pull adds more typos than the last
E.zoneNeed = r => E.ZONE - (E.has(r, 'flow') ? 4 : 0);
E.pull = r => {
  const L = r.L; if (r.phase !== 'letter') return null; const w = reelsOf(r, L), syms = Array.from({ length: L.n }, () => E.draw(r, w)), tr = [], s = E.gain(r, L, syms, tr), out = { syms, g: s.g, m: s.m, top: s.top, tr, fx: [], safe: r.inzone > 0 };
  let k = 0; out.caught = 0; for (const y of syms) if (C.SYM[y].bad) { if (r.inzone > 0) continue; if (E.has(r, 'proof') && hit(r, 25)) out.caught++; else k++; }
  const add = E.typoNext(r, L); out.p0 = L.p; L.w += s.g; L.p = E.chance(L); L.pulls++; r.pulls++; L.typos += add; if (add) L.tired++; L.strikes += k; out.k = k;
  for (const y of syms) { if (y === 'stapler') { r.cash++; out.fx.push('+$1'); } else if (y === 'degree' && r.cash > 0) { r.cash--; out.fx.push('−$1'); } else if (y === 'kpi') r.kpi++; else if (y === 'axe' && L.strikes > 0 && L.strikes < L.max) { L.strikes--; out.fx.push('strike removed'); } }
  r.bestPull = Math.max(r.bestPull, s.g); L.last = { g: s.g, syms }; L.lied = 0;
  if (r.inzone > 0) { r.inzone--; if (!r.inzone) out.fx.push('You are out of the zone'); } else if (E.open(r, 'zone') && ++r.zone >= E.zoneNeed(r)) { r.zone = 0; r.inzone = 3 + (E.has(r, 'deep') ? 2 : 0); out.zone = 1; }
  if (L.strikes >= L.max) { out.ruined = 1; ruin(r); } return out;
};
const close = r => { r.board[r.L.i].done = 1; r.wk += 2; r.sent++; };
const ruin = r => { r.ruined++; r.L.ruined = 1; close(r); r.phase = 'result'; r.last = { o: 'ruined', p: r.L.p, name: r.L.name, lv: r.L.lv }; };
// Double what you just pulled, or take a strike.
E.lieP = r => Math.min(95, 60 + (E.has(r, 'tongue') ? 15 : 0) + (E.cond(r).lie || 0) + (C.CO[r.L.co].lie || 0));
E.canLie = r => { const L = r.L; return r.phase === 'letter' && E.open(r, 'lie') && !E.cond(r).nolie && L.last && L.last.g > 0 && !L.lied; };
E.lie = r => { if (!E.canLie(r)) return null; const L = r.L, ok = hit(r, E.lieP(r)); L.lied = 1; if (ok) { L.w += L.last.g; L.p = E.chance(L); } else if (++L.strikes >= L.max) ruin(r); return ok; };
E.refP = (r, k) => Math.min(99, C.REF[k].p + (E.has(r, 'burner') ? 15 : 0));
E.call = (r, k) => { if (r.phase !== 'letter' || r.used[k] || !r.refs.includes(k)) return null; r.used[k] = 1; const L = r.L, ok = hit(r, E.refP(r, k)); if (ok) { L.w = Math.round(L.w * C.REF[k].y); L.p = E.chance(L); } else if (++L.strikes >= L.max) ruin(r); return ok; };
E.fix = r => { if (r.phase !== 'letter' || !r.tipp || !r.L.strikes) return false; r.tipp--; r.L.strikes--; return true; };

// ---------- Exact odds of the next pull ----------
E.odds = (r, L) => {
  const w = reelsOf(r, L), ids = Object.keys(w), N = ids.reduce((a, k) => a + w[k], 0), F = [1, 1, 2, 6, 24, 120], cur = [], left = L.max - L.strikes, ig = r.inzone > 0 ? 1 : E.has(r, 'proof') ? .25 : 0, m = new Map(), match = {}; let bust = 0, ev = 0, hits = 0; const B = (n, k) => F[n] / F[k] / F[n - k];
  (function go(i, n, p) { if (!n) { p *= F[L.n]; const g = E.gain(r, L, cur); let q = 0; for (let k = left; k <= g.bad; k++) q += B(g.bad, k) * Math.pow(1 - ig, k) * Math.pow(ig, g.bad - k); bust += p * q; ev += p * g.g; if (g.bad && ig < 1) hits += p; m.set(g.g, (m.get(g.g) || 0) + p); if (g.m) match[g.m] = (match[g.m] || 0) + p; return; } if (i === ids.length) return; let q = p; const f = w[ids[i]] / N; for (let k = 0; k <= n; k++) { if (k) { cur.push(ids[i]); q = q * f / k; } go(i + 1, n - k, q); } cur.length -= n; })(0, L.n, 1);
  const d = [...m].sort((a, b) => a[0] - b[0]), at = z => { let c = 0; for (const [g, p] of d) { c += p; if (c >= z) return g; } return d[d.length - 1][0]; };
  return { bust, ev, strike: hits, lo: at(.2), hi: at(.8), max: at(.99), match, total: d.reduce((a, x) => a + x[1], 0) };
};

// ---------- Send it ----------
E.tier = p => p >= 300 ? 3 : p >= 200 ? 2 : p >= 150 ? 1 : 0; // 1 = bigger welcome pack, 2 = also skip a rung, 3 = also the biggest pack
E.send = r => {
  if (r.phase !== 'letter' || !r.L.pulls) return null; const L = r.L, p = Math.max(0, Math.min(100, L.p)), roll = E.next(r) * 100, ok = roll < p; r.ps.push(p / 100); r.best = Math.max(r.best, L.p); close(r); r.last = { o: ok ? 'yes' : 'no', p: L.p, roll, name: L.name, lv: L.lv, co: L.co }; r.phase = 'result';
  if (ok) { r.ys++; r.last.skip = E.tier(L.p) >= 2 && (r.job >= 11 || L.lv < 11) ? 1 : 0; } else { r.nos++; r.pity = Math.min(40, r.pity + E.pityGain(r)); } return r.last;
};
E.proceed = r => { const l = r.last; r.L = null; if (l.o === 'yes') return E.hire(r, l); r.phase = 'board'; };
E.hire = (r, l) => {
  const o = { lv: l.lv, co: l.co }, co = C.CO[l.co]; r.job = l.lv + l.skip; r.hires++; r.pity = 0; let bonus = E.bonusOf(o); l.coin = co.coin ? E.next(r) < .5 : null; if (l.coin === false) bonus = 0; r.cash += bonus;
  if (r.res.dad) E.cut(r, 'dad'); r.pack = E.pack(r, [0, 1, 2, 5][E.tier(l.p)] + (co.chest || 0) + (E.has(r, 'haggle') ? 1 : 0) + r.luck * .5); r.pack.bonus = bonus; r.phase = 'pack';
};
// ---------- The welcome pack: 1, 3 or 5 things ----------
E.packOdds = q => { const five = Math.min(40, 5 + 9 * q), three = Math.min(55, 25 + 12 * q); return { 1: 100 - five - three, 3: three, 5: five }; };
const rw = r => r.job < 3 ? [66, 29, 5, 0] : r.job < 7 ? [40, 42, 16, 2] : [20, 42, 30, 8];
E.rar = (r, w) => { let q = E.next(r) * 100; for (let i = 0; i < 4; i++) { q -= w[i]; if (q < 0) return i; } return 0; };
E.rollSym = (r, not = []) => { for (let g = 0; g < 50; g++) { const q = E.rar(r, rw(r)), p = Object.keys(C.SYM).filter(k => C.SYM[k].r === q && !not.includes(k)); if (p.length) return pick(r, p); } return 'sheet'; };
E.rollPerk = (r, not = []) => { for (let g = 0; g < 50; g++) { const q = E.rar(r, rw(r)), p = Object.keys(C.PERK).filter(k => C.PERK[k].r === q && !E.has(r, k) && !not.includes(k) && (!C.PERK[k].need || E.open(r, C.PERK[k].need))); if (p.length) return pick(r, p); } return null; };
E.pack = (r, q) => {
  const o = E.packOdds(q), z = E.next(r) * 100, n = z < o[5] ? 5 : z < o[5] + o[3] ? 3 : 1, items = [];
  for (let i = 0; i < n; i++) { const t = E.next(r) * 100; if (i === 0 || t < 62) items.push({ t: 'sym', id: E.rollSym(r, items.map(x => x.id)) }); else if (t < 80) items.push({ t: 'cash', $: 3 + Math.floor(E.next(r) * (4 + E.payOf(r.job) / 2)) }); else if (t < 90) items.push({ t: 'tipp' }); else { const p = r.perks.length < E.SLOTS && E.open(r, 'shop') ? E.rollPerk(r, items.map(x => x.id)) : null; items.push(p ? { t: 'perk', id: p } : { t: 'sym', id: E.rollSym(r, items.map(x => x.id)) }); } }
  return { n, items, odds: o };
};
E.take = (r, bin = []) => { r.pack.items.forEach((x, i) => { if (bin.includes(i)) return; if (x.t === 'sym') E.add(r, x.id); else if (x.t === 'cash') r.cash += x.$; else if (x.t === 'tipp') r.tipp++; else if (r.perks.length < E.SLOTS) r.perks.push(x.id); }); r.pack = null; const n = r.quick ? 1 : E.stay(r); r.quick = 0; r.cash += n * (E.payOf(r.job) + (E.has(r, 'side') ? 2 : 0)); r.age += n; E.go(r); };
E.takeWaived = r => { r.job++; r.hires++; r.waived = (r.waived || 0) + 1; r.cash += E.payOf(r.job); r.pack = E.pack(r, r.luck * .5); r.pack.bonus = 0; r.quick = 1; r.phase = "pack"; };

// ---------- Spending money ----------
E.stock = r => { const P = []; for (let i = 0; i < 3; i++) { const k = E.rollPerk(r, P); if (k) P.push(k); } const R = Object.keys(C.REF).filter(k => C.REF[k].$ && !r.refs.includes(k)); r.shop = { perks: P, sym: [E.rollSym(r), E.rollSym(r)].filter((x, i, a) => a.indexOf(x) === i), ref: R.length && E.open(r, 'refs') ? pick(r, R) : null, got: null, re: 2, cut: 0 }; };
E.symCost = k => [4, 7, 12, 20][C.SYM[k].r || 0]; E.tippCost = r => 5; E.healCost = r => 4 + 2 * r.therapy; E.cutCost = r => 1 + r.shop.cut;
E.buy = (r, kind, v) => {
  const s = r.shop, pay = $ => r.cash >= $ && (r.cash -= $, true); if (!s) return false;
  if (kind === 'perk') { if (s.got || !s.perks.includes(v) || r.perks.length >= E.SLOTS || !pay(C.PERK[v].$)) return false; s.got = v; r.perks.push(v); return true; }
  if (kind === 'sym') { const i = s.sym.indexOf(v); if (i < 0 || !pay(E.symCost(v))) return false; s.sym.splice(i, 1); E.add(r, v); return true; }
  if (kind === 'ref') { if (!s.ref || !pay(C.REF[s.ref].$)) return false; r.refs.push(s.ref); s.ref = null; return true; }
  if (kind === 'tipp') { if (!pay(E.tippCost(r))) return false; r.tipp++; return true; }
  if (kind === 'cut') { const S = C.SYM[v], $ = S && S.bag ? E.healCost(r) : E.cutCost(r); if (!r.res[v] || E.size(r) <= 6 || !pay($)) return false; E.cut(r, v); if (S.bag) r.therapy++; else s.cut++; return true; }
  if (kind === 'roll') { if (s.got || !pay(s.re)) return false; const re = s.re + 1, cut = s.cut; E.stock(r); r.shop.re = re; r.shop.cut = cut; return true; }
  if (kind === 'sell') { const i = r.perks.indexOf(v); if (i < 0) return false; r.perks.splice(i, 1); r.cash += Math.floor(C.PERK[v].$ / 2); return true; }
};

// ---------- The end, and what is left ----------
E.wealth = r => { const n = r.job + 1, v = Math.min(n, r.waived || 0); let w = 3 + (n * (n + 3) - v * (v + 3)) / 2 + Math.floor(r.cash / 5); if (r.won) w += 60 + Math.max(0, Math.floor((r.end - r.wonAt) / 2)); if (r.job > 11) w += (r.job - 11) * 14; return Math.max(1, Math.round(w * C.ECO[r.eco].w * (1 + .15 * r.estate))); };
E.luck = r => { let d = [1]; for (const p of r.ps) { const n = Array(d.length + 1).fill(0); d.forEach((q, i) => { n[i] += q * (1 - p); n[i + 1] += q * p; }); d = n; } let a = 0; for (let i = 0; i < r.ys; i++) a += d[i]; return a + (d[r.ys] || 0) / 2; };
E.inhCost = (m, k) => { const l = E.lv(m, k); return l >= C.INH[k].max ? null : C.INH[k].c[l]; };
E.inherit = (m, k) => { const c = E.inhCost(m, k); if (c == null || m.wealth < c) return false; m.wealth -= c; m.inh[k] = E.lv(m, k) + 1; return true; };
E.accrue = (m, now) => { const r = C.FUND[E.lv(m, 'fund')], dt = Math.min(86400e3, Math.max(0, now - (m.t || now))); m.t = now; const g = r * dt / 3600e3; m.wealth += g; return g; };
E.newMeta = () => ({ v: 4, wealth: 0, inh: {}, runs: 0, best: -1, wins: 0, eco: 0, ecoMax: 0, ach: {}, t: 0, set: { snd: 1, spd: 1 }, births: {}, story: {}, tips: {}, unl: null });
root.E = E;
if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
