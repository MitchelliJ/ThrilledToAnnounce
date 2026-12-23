// Pure game rules. No DOM. evalPull() is the ONLY thing that decides pay, and the
// odds table, the simulations and the real pulls all go through it.
(function (root) {
const C = typeof module !== 'undefined' ? require('./content.js') : root.C;
const E = {};

// ---------- RNG (mulberry32, state kept in the save so reloading cannot re-roll) ----------
E.next = o => { let t = (o.rng = (o.rng + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (o, a) => a[Math.floor(E.next(o) * a.length)];
E.pick = pick;
const simRng = { rng: (Date.now() ^ 0x5bd1e995) | 0 };

const BASE_TURNS = 4;
E.lv = (meta, k) => (meta.inh && meta.inh[k]) || 0;
E.slots = run => 5 + (run.boon.office || 0);
E.has = (run, id) => run.perks.some(p => p.id === id);
E.lines = run => Object.values(run.res).reduce((a, b) => a + b, 0);
E.reels = stage => stage >= 8 ? 5 : stage >= 4 ? 4 : 3; // how many lines you use at once
E.stageName = s => s < 0 ? 'Unemployed' : s < 12 ? C.STAGES[s].n : C.ENDLESS[Math.min(s - 12, C.ENDLESS.length - 1)];
E.baseTarget = s => { if (s < 12) return C.TARGETS[s]; const k = s - 11; return C.TARGETS[11] * Math.pow(1.9, k) * Math.pow(1.06, k * k); };
E.nm = (run, k) => { const l = (run.pol && run.pol[k]) || 0; return l ? C.SYM[k].up[l - 1] : C.SYM[k].n; };
E.polish = k => 3 + Math.ceil(C.SYM[k].v * .6); // points per inflation level
E.classOf = meta => { const t = Object.entries(meta.inh).reduce((a, [k, v]) => a + (k === 'build' ? v / 2 : k === 'auto' ? 0 : v), 0); let c = 0; C.CLASS.forEach((x, i) => { if (t >= x.at) c = i; }); return c; };
E.hcCount = s => s < 2 || s === 3 ? 0 : s === 11 ? 1 : s >= 10 ? 2 : 1;
E.bossInfo = id => C.BOSS[id] || C.FINAL[id];

// Exact chance of each birth condition. Standing (class 0-5) makes good luck likelier and bad luck rarer.
E.open = (o, f) => !o.unl || !!o.unl[f]; // no list = everything is open (tests, bots)
E.unlock = (meta, run) => { if (!meta.unl) return []; const n = Object.keys(C.UNLOCK).filter(f => !meta.unl[f] && run.stage >= C.UNLOCK[f]); for (const f of n) meta.unl[f] = 1; run.unl = Object.assign({}, meta.unl); return n; };
E.condOdds = (meta, cls = E.classOf(meta)) => {
  const o = {}; let t = 0;
  for (const k in C.COND) { const c = C.COND[k]; if (cls < (c.min || 0) || cls > (c.max == null ? 9 : c.max) || (c.need && !E.open(meta, c.need))) continue; o[k] = c.w * Math.pow(c.g > 0 ? 1.3 : c.g < 0 ? .7 : 1, cls); t += o[k]; }
  for (const k in o) o[k] /= t; return o;
};
const born = (run, id) => {
  const c = C.COND[id]; run.cond = id; run.mods = Object.assign({}, c.m); run.cash = Math.max(0, run.cash + (c.cash || 0));
  for (const k in c.add || {}) E.add(run, k, c.add[k]); if (c.life) { run.life += c.life; run.lifeMax += c.life; }
  if (c.ref) run.refs.push(c.ref); if (c.drop) run.refs = run.refs.filter(k => k !== c.drop); if (c.pol) run.pol[c.pol] = 1;
};
const mod = (run, k, d) => run.mods && run.mods[k] != null ? run.mods[k] : d;
// cond: a condition id, or null for none; leave out to draw one
E.newRun = (meta, eco, seed, cond) => {
  const l = k => E.lv(meta, k), ec = C.ECO[eco];
  const run = {
    rng: seed == null ? (Math.random() * 4294967296) | 0 : seed | 0, eco, stage: 0, cash: 4 + 3 * l('trust'),
    res: { reject: Math.max(0, 5 - l('tutor') + (ec.rej || 0)), coffee: 4, email: 3, sheet: 1, shake: 1 + l('friend') },
    pol: {}, refs: ['mum', 'mate', 'land'], perks: [], cert: {}, kpi: 0, trims: 0, infl: 0, hc: {}, hist: [], luck: { n: 0, s: 0 }, best: 0, seenEv: [], counter: 0, lied: 0, met: 0,
    life: 2 + l('base'), lifeMax: 2 + l('base'), waive: l('waive'), cls: E.classOf(meta),
    boon: { build: l('build'), phone: l('phone'), net: l('net'), poise: l('poise'), taste: l('taste'), office: l('office'), estate: l('estate') },
    phase: 'birth', job: null,
  };
  if (l('god') > 0) run.refs.unshift('uncle'); if (l('god') > 1) run.refs.unshift('dad');
  if (l('school')) run.res.tie = l('school');
  if (l('spoon')) run.res.nepo = 1;
  if (ec.burn) run.res.burn = ec.burn;
  if (meta.unl) run.unl = Object.assign({}, meta.unl);
  run.mods = {}; if (meta.unl && !meta.runs) { run.first = 1; run.mods.tgt0 = .7; cond = null; } // the first life starts with nothing, and an easier first letter
  if (cond === undefined) { const o = E.condOdds(meta, run.cls); let q = E.next(run); run.condP = 0; for (const k in o) { cond = k; run.condP = o[k]; q -= o[k]; if (q < 0) break; } }
  if (cond) born(run, cond);
  // handicaps for the whole career are drawn up front, so you can plan for them
  let ids = [];
  for (let s = 0; s < 12; s++) { run.hc[s] = []; for (let i = 0; i < E.hcCount(s); i++) { if (!ids.length) ids = Object.keys(C.BOSS); run.hc[s].push(ids.splice(Math.floor(E.next(run) * ids.length), 1)[0]); } }
  run.hc[11].push(pick(run, Object.keys(C.FINAL)));
  return run;
};
E.grownUp = run => { if (run.stage < run.waive) run.phase = 'waived'; else E.accept(Object.assign(run, { offers: [{ id: 'stay', co: 'Dobbs & Son' }] }), 0); };
E.hcFor = (run, s) => {
  if (!run.hc[s]) { const ids = [...Object.keys(C.BOSS), ...Object.keys(C.FINAL)]; run.hc[s] = []; for (let i = 0; i < 2; i++) run.hc[s].push(ids.splice(Math.floor(E.next(run) * ids.length), 1)[0]); }
  return run.hc[s];
};

// ---------- Applications: a job is a list of rounds; the live round's fields sit on the job ----------
E.roundsFor = (stage, id) => {
  const co = C.CO[id]; let r = stage < 12 ? C.STAGES[stage].r.slice() : ['int', 'int2', 'dinner', 'refs', 'board'];
  if (co.skip) r = r.filter(x => x !== co.skip);
  if (co.extra && !r.includes(co.extra)) r.splice(Math.min(r.length, r[0] === 'letter' ? 2 : 1), 0, co.extra);
  return r;
};
E.makeJob = (run, offer) => {
  const o = C.CO[offer.id], hc = E.open(run, 'hc') ? E.hcFor(run, run.stage) : [], h = id => E.has(run, id), b = id => hc.includes(id), rounds = E.roundsFor(run.stage, offer.id);
  const nofav = !E.open(run, 'reword') || b('micro') || b('press') || o.f <= -9;
  return { id: offer.id, co: offer.co, hc, rounds, nolie: mod(run, 'nolie', 0), ri: -1, reels: E.reels(run.stage), lies: 0, left: 0, ratio: 0, p: null,
    favors: nofav ? 0 : Math.max(0, 1 + rounds.length + run.boon.phone + o.f + (h('mentor') ? 1 : 0) + mod(run, 'fav', 0) + (C.ECO[run.eco].fav || 0)) };
};
E.beginRound = (run, j, src) => {
  const rng = src || run, o = C.CO[j.id], b = id => j.hc.includes(id); j.ri++; const type = j.rounds[j.ri], R = C.ROUND[type];
  Object.assign(j, { type, used: 0, score: 0, streak: 0, pend: null, seen: [], who: null, night: 0, crash: 0, nights: 0, picks: null, res: null, topics: null });
  if (type === 'refs') { j.calls = run.stage >= 9 ? 4 : 3; j.need = run.stage >= 9 ? 3 : 2; j.turns = 0; j.target = j.need; return j; }
  let t = E.baseTarget(run.stage) * R.t * o.t * C.ECO[run.eco].t;
  if (b('pip')) t *= 1.25; if (b('board')) t *= 1.2; if (E.has(run, 'union')) t *= .85; t *= mod(run, 'tgt', 1); if (run.stage === 0) t *= mod(run, 'tgt0', 1);
  j.target = E.nice(t); j.turns = R.turns + run.boon.net + o.p + (E.has(run, 'over') ? 1 : 0) - (b('rto') ? 1 : 0);
  if (type === 'int' || type === 'int2') { const g = ['exp', 'skill', 'charm']; j.topics = Array.from({ length: j.turns }, () => pick(rng, g)); }
  return j;
};
E.nice = n => { if (n < 100) return Math.round(n); const m = Math.pow(10, Math.floor(Math.log10(n)) - 1); return Math.round(n / m * 2) / 2 * m; };

// ---------- Evaluation ----------
E.ctx = (run, job) => {
  const h = {}; const hc = job ? job.hc : []; run.perks.forEach((p, i) => { if (!(i === 0 && (hc.includes('reorg') || hc.includes('board')))) h[p.id] = p.x || 1; });
  const type = job && job.type; let topic = null, on = 1, off = 1, xr = 1;
  if (type === 'int' || type === 'int2') { topic = job.topics[Math.min(job.used, job.topics.length - 1)]; on = h.listen ? 3 : 2; off = type === 'int2' ? .5 : 1; }
  else if (type === 'dinner') { topic = job.who || 'exp'; on = job.seen.includes(topic) ? 1.5 : 3; if (h.fork) xr = 1.6; }
  else if (type === 'board') { if (h.fork) xr = 1.6; }
  else if (type === 'letter') { if (h.form) xr = 1.6; }
  else if (type === 'task') { if (job.night) xr = 2.5; }
  return { h, hc, topic, on, off, xr, pol: run.pol || {}, used: job ? job.used : 2, turns: job ? job.turns : 99, streak: job ? job.streak : 0,
    cert: run.cert, kpi: run.kpi, cash: run.cash, lines: E.lines(run), empty: E.slots(run) - run.perks.length, a: mod(run, 'a', 1), z: mod(run, 'z', 1), build: (1 + .1 * (run.boon.build || 0)) * mod(run, 'imp', 1) };
};
const cnt = {};
E.evalPull = (syms, c, tr) => {
  const h = c.h, n = syms.length, dry = c.hc.includes('dry');
  let pts = 0, m = 0, x = 1, wild = 0, rej = 0, burn = 0, mail = 0, distinct = 0, pizza = 0;
  for (const k in cnt) delete cnt[k];
  const seen = {};
  for (let i = 0; i < n; i++) {
    const s = syms[i];
    if (!seen[s]) { seen[s] = 1; distinct++; }
    if (s === 'reject') rej++; else if (s === 'burn') burn++; else if (s === 'buzz') wild++;
    else if (dry && (s === 'coffee' || s === 'pizza')) ;
    else { const k = s === 'meeting' ? 'email' : s; cnt[k] = (cnt[k] || 0) + 1; if (k === 'email') mail++; if (k === 'pizza') pizza++; }
  }
  // hand: wilds join the biggest group
  let a = 0, b = 0;
  for (const k in cnt) { const v = cnt[k]; if (v > a) { b = a; a = v; } else if (v > b) b = v; }
  a += wild;
  let hand = a >= 5 ? 'five' : a === 4 ? 'four' : a === 3 ? (b >= 2 ? 'full' : 'three') : a === 2 ? (b >= 2 ? 'two' : 'pair') : 'none';
  if (hand === 'pair' && c.hc.includes('flat')) hand = 'none';
  const H = C.HANDS[hand], lvl = c.cert[hand] || 0;
  m = H.m; if (lvl) { pts += H.up[0] * lvl; m += H.up[1] * lvl; }
  const t = tr ? (src, txt) => tr.push([src, txt]) : null;
  // lines
  for (let i = 0; i < n; i++) {
    const s = syms[i]; let p = C.SYM[s].v, mm = 0, xx = 1;
    if (dry && (s === 'coffee' || s === 'pizza')) p = 0;
    else if (s === 'kpi') p += c.kpi;
    else if (s === 'shake') mm = 2;
    if (c.pol[s]) p += c.pol[s] * E.polish(s);
    if (s === 'coffee' && h.snacks && !dry) p += 8;
    if (h.reply && (s === 'email' || s === 'meeting')) p += 4 * mail;
    if (h.excel && s === 'sheet') mm += 3;
    if (h.skin && s === 'reject') { p += 5; mm += 1; }
    if (s === 'golf') xx *= 1.5; else if (s === 'nepo') xx *= 2; else if (s === 'burn') xx *= h.hustle ? 1.5 : .6;
    if (h.club && (s === 'golf' || s === 'shake')) xx *= 1.3;
    if (h.thought && s === 'buzz') xx *= 1.5;
    if (c.topic && p) { const g = C.SYM[s].g; p = p * (g === c.topic || g === 'any' ? c.on : c.off); }
    pts += p; m += mm; x *= xx;
    if (t) { let q = []; if (p) q.push('+' + +p.toFixed(1)); if (mm) q.push('+' + mm + ' delivery'); if (xx !== 1) q.push('×' + +xx.toFixed(2)); t(i, q.join(' ') || '0'); }
  }
  if (pizza + (wild && pizza ? wild : 0) >= 3) { x *= 4; t && t('pizza', '×4'); }
  // perks
  if (h.desk) { pts += 15; t && t('desk', '+15'); }
  if (h.pad) { pts += c.lines; t && t('pad', '+' + c.lines); }
  if (h.pong) { m += 3; t && t('pong', '+3 delivery'); }
  if (h.open) { m += distinct; t && t('open', '+' + distinct + ' delivery'); }
  if (h.dress) { const q = Math.min(15, Math.floor(c.cash / 4)); if (q > 0) { m += q; t && t('dress', '+' + q + ' delivery'); } }
  if (h.mom && c.streak > 0) { m += 2 * c.streak; t && t('mom', '+' + +(2 * c.streak).toFixed(1) + ' delivery'); }
  if (h.rank && (hand === 'pair' || hand === 'two')) { x *= 1.5; t && t('rank', '×1.5'); }
  if (h.imp && hand === 'none') { x *= 2.5; t && t('imp', '×2.5'); }
  if (h.syn && a >= 3) { x *= 2; t && t('syn', '×2'); }
  if (h.pto && c.used === 0) { x *= 3; t && t('pto', '×3'); }
  if (h.panic && c.turns - c.used === 1) { x *= 2.5; t && t('panic', '×2.5'); }
  if (h.stock && h.stock > 1) { x *= h.stock; t && t('stock', '×' + h.stock); }
  if (h.lean && c.lines <= 12) { x *= 2; t && t('lean', '×2'); }
  if (h.consult && c.empty > 0) { const q = Math.pow(1.4, c.empty); x *= q; t && t('consult', '×' + q.toFixed(2)); }
  if (h.name) { x *= 2.5; t && t('name', '×2.5'); }
  if (c.xr !== 1) { x *= c.xr; t && t('round', '×' + c.xr); }
  if (c.a !== 1 && c.used === 0) { x *= c.a; t && t('cond', '×' + c.a); }
  if (c.z !== 1 && c.turns - c.used === 1) { x *= c.z; t && t('cond', '×' + c.z); }
  if (c.hc.includes('late') && c.used === 0) { x *= .5; t && t('boss', '×0.5'); }
  x *= c.build;
  return { pts, m, x, pay: Math.round(pts * m * x), hand, rej, burn };
};

// ---------- Exact odds: enumerate every multiset of lines with its multinomial weight ----------
const FACT = [1, 1, 2, 6, 24, 120];
E.enumerate = (run, c, reels, cb) => {
  const ids = Object.keys(run.res).filter(k => run.res[k] > 0), N = E.lines(run), w = ids.map(k => run.res[k] / N), cur = [];
  (function go(i, left, p) {
    if (left === 0) { cb(cur, p * FACT[reels]); return; }
    if (i === ids.length) return;
    let q = p;
    for (let k = 0; k <= left; k++) {
      if (k) { cur.push(ids[i]); q = q * w[i] / k; }
      go(i + 1, left - k, q);
    }
    cur.length -= left;
  })(0, reels, 1);
};
// Full distribution of the next pull.
E.odds = (run, job) => {
  const c = E.ctx(run, job), hands = {}, pays = {}, m = new Map(); let ev = 0, win = 0, total = 0;
  const need = job.target - job.score;
  E.enumerate(run, c, job.reels, (s, p) => {
    const r = E.evalPull(s, c); total += p; ev += p * r.pay;
    hands[r.hand] = (hands[r.hand] || 0) + p; pays[r.hand] = (pays[r.hand] || 0) + p * r.pay;
    if (r.pay >= need) win += p; m.set(r.pay, (m.get(r.pay) || 0) + p);
  });
  for (const k in pays) pays[k] /= hands[k];
  return { hands, pays, ev, win, total, dist: [...m].sort((a, b) => a[0] - b[0]) };
};
// Exact average pay per pull over an ordinary job. Used for "before → after" labels.
E.avgPull = (run, reels) => {
  const n = BASE_TURNS + run.boon.net + (E.has(run, 'over') ? 1 : 0), c = E.ctx(run, null); c.turns = n; c.streak = 0;
  const ev = () => { let e = 0; E.enumerate(run, c, reels, (s, p) => { e += p * E.evalPull(s, c).pay; }); return e; };
  const st = Array(n).fill(0);
  if (c.h.mom) { let q = 0; E.enumerate(run, c, reels, (s, p) => { if (E.evalPull(s, c).hand !== 'none') q += p; }); for (let i = 1; i < n; i++) st[i] = q * (st[i - 1] + 1); }
  const g = {}; for (let i = 0; i < n; i++) { const k = ((c.h.pto || c.a !== 1) && i === 0 ? 'a' : '') + ((c.h.panic || c.z !== 1) && n - i === 1 ? 'b' : ''); (g[k] = g[k] || []).push(i); }
  let sum = 0; for (const k in g) { c.used = g[k][0]; c.streak = g[k].reduce((a, i) => a + st[i], 0) / g[k].length; sum += ev() * g[k].length; }
  return sum / n;
};
// What happens if you call a favor on reel i? Exact.
E.favorOdds = (run, job, i) => {
  const c = E.ctx(run, job), s = job.pend.slice(), now = E.evalPull(s, c).pay, N = E.lines(run); let up = 0, down = 0, ev = 0, win = 0;
  for (const k in run.res) { if (!run.res[k]) continue; const p = run.res[k] / N; s[i] = k; const v = E.evalPull(s, c).pay; ev += p * v; if (v > now) up += p; else if (v < now) down += p; if (job.score + v >= job.target) win += p; }
  return { up, down, ev, win, now };
};

// ---------- Side effects of a settled pull (shared by real play and simulations) ----------
E.effects = (run, job, syms, r) => {
  const out = []; let cash = 0, kpi = 0;
  for (const s of syms) {
    if (s === 'stapler') cash++;
    else if (s === 'degree') cash--;
    else if (s === 'kpi') kpi += E.has(run, 'okr') ? 4 : 2;
    else if (s === 'axe' && run.res.reject > 0) { run.res.reject--; out.push('cut'); }
  }
  if (job.hc.includes('freeze')) cash--;
  if (cash) { run.cash = Math.max(0, run.cash + cash); out.push(cash > 0 ? '+$' + cash : '−$' + -cash); }
  if (kpi) { run.kpi += kpi; out.push('KPI +' + kpi); }
  if (r.rej >= 3) { job.favors++; out.push('favor'); }
  job.streak = r.hand === 'none' ? 0 : job.streak + 1;
  const up = (job.type === 'board' ? 1.06 : 1) * (job.hc.includes('rise') ? 1.04 : 1); if (up > 1) job.target = Math.ceil(job.target * up);
  return out;
};
const passes = (run, job) => job.score >= job.target || (job.score >= .7 * job.target && E.has(run, 'sev'));

// ---------- References ----------
E.refP = (run, j, id) => { const r = C.REF[id]; return Math.max(.05, Math.min(.99, r.p + (E.has(run, 'burner') ? .15 : 0) + mod(run, 'ref', 0) - C.LIE * j.lies * (r.lie == null ? 1 : r.lie))); };
E.refsPass = (run, j, ids, have = 0) => { // exact chance the vouches reach what they need
  let d = { [have]: 1 }; for (const id of ids) { const p = E.refP(run, j, id), w = C.REF[id].w || 1, n = {}; for (const k in d) { n[+k + w] = (n[+k + w] || 0) + d[k] * p; n[k] = (n[k] || 0) + d[k] * (1 - p); } d = n; }
  let ok = 0; for (const k in d) if (+k >= j.need) ok += d[k]; return ok;
};
E.bestRefs = (run, j) => { let best = [], bp = -1; const R = run.refs; (function go(i, a) { if (a.length === Math.min(j.calls, R.length)) { const p = E.refsPass(run, j, a); if (p > bp) { bp = p; best = a.slice(); } return; } for (let k = i; k < R.length; k++) go(k + 1, [...a, R[k]]); })(0, []); return best; };
const refCash = (run, id) => { const c = C.REF[id].cash; if (c) run.cash = Math.max(0, run.cash + c); };
E.vouches = j => j.res.reduce((a, v, i) => a + (v ? C.REF[j.picks[i]].w || 1 : 0), 0);
E.callRefs = (run, picks) => { const j = run.job; if (j.type !== 'refs' || j.res || !picks.length || picks.length > j.calls) return null; j.picks = picks.slice(); j.res = picks.map(id => { const v = E.next(run) < E.refP(run, j, id); if (v) refCash(run, id); return v; }); return j.res; };
E.redial = (run, i) => { const j = run.job; if (!j.res || j.res[i] || j.favors < 1 || E.vouches(j) >= j.need) return null; j.favors--; j.res[i] = E.next(run) < E.refP(run, j, j.picks[i]); if (j.res[i]) refCash(run, j.picks[i]); return j.res[i]; };
E.endRefs = run => { const j = run.job; if (!j.res) return null; j.ratio = Math.max(j.ratio, 1); return advance(run, E.vouches(j) >= j.need); };

// ---------- Choices ----------
E.embP = (run, j) => Math.max(.05, Math.min(.95, .75 - .1 * j.lies + (E.has(run, 'tongue') ? .15 : 0) + mod(run, 'lie', 0) - (j.hc.includes('fact') || j.hc.includes('press') ? .25 : 0)));
E.crashP = run => E.has(run, 'owl') || mod(run, 'owl', 0) ? 0 : .3;
E.bestGuest = (run, j) => { const v = { exp: 0, skill: 0, charm: 0 }; for (const k in run.res) { const s = C.SYM[k], p = run.res[k] * (s.v + (k === 'kpi' ? run.kpi : 0) + (run.pol[k] || 0) * E.polish(k)); if (s.g === 'any') for (const g in v) v[g] += p; else if (s.g in v) v[s.g] += p; } const T = v.exp + v.skill + v.charm; let b = 'exp', bv = -1; for (const g in v) { const q = v[g] * (j.seen.includes(g) ? 1.5 : 3) + (T - v[g]); if (q > bv) { bv = q; b = g; } } return b; };

// ---------- Monte Carlo: play the rest of the process n times, honestly: no second thoughts, no lies, no all-nighters ----------
// Returns { round, job }: chance to clear the current round, and to be hired.
E.survival = (run, job, n) => {
  let okR = 0, okJ = 0; 
  const live = run.res.axe || run.res.kpi || run.res.stapler || run.res.degree || job.hc.includes('freeze');
  const bagOf = r => { const b = []; for (const k in r) for (let i = 0; i < r[k]; i++) b.push(k); return b; };
  const bag0 = bagOf(run.res), s = Array(job.reels); let rp = null;
  for (let q = 0; q < n; q++) {
    const R = Object.assign({}, run, live ? { res: Object.assign({}, run.res) } : {}), j = Object.assign({}, job, { seen: (job.seen || []).slice() }); let bag = bag0, first = true, sev = E.has(run, 'sev');
    if (j.ri < 0) E.beginRound(R, j, simRng);
    for (;;) {
      let pass;
      if (j.type === 'refs') { if (rp == null) rp = E.refsPass(run, j, E.bestRefs(run, j)); pass = E.next(simRng) < rp; }
      else {
        let c = null; j.pend = null; j.night = 0;
        pass = false;
        while (j.used < j.turns && !pass) {
          if (j.type === 'dinner') j.who = E.bestGuest(R, j);
          for (let i = 0; i < j.reels; i++) s[i] = bag[Math.floor(E.next(simRng) * bag.length)];
          if (!c || live || j.type !== 'letter') c = E.ctx(R, j); else { c.used = j.used; c.streak = j.streak; }
          const r = E.evalPull(s, c); j.score += r.pay; j.used++; if (j.who) j.seen.push(j.who);
          pass = j.score >= j.target; // side effects of the winning turn still carry into later rounds
          const rj = R.res.reject; E.effects(R, j, s, r); if (R.res.reject !== rj) bag = bagOf(R.res);
        }
        if (!pass && sev && j.score >= .7 * j.target) { pass = true; sev = false; }
      }
      if (first && pass) okR++; first = false;
      if (!pass) break; if (j.ri + 1 >= j.rounds.length) { okJ++; break; } E.beginRound(R, j, simRng);
    }
  }
  return { round: okR / n, job: okJ / n };
};

// ---------- Playing ----------
E.draw = run => { let q = E.next(run) * E.lines(run); for (const k in run.res) { q -= run.res[k]; if (q < 0) return k; } return Object.keys(run.res).find(k => run.res[k] > 0); };
// opt: who = dinner guest topic, night = all-nighter
E.spin = (run, track, opt = {}) => {
  const j = run.job; if (j.pend || j.type === 'refs' || j.used >= j.turns) return null;
  if (j.type === 'dinner') j.who = opt.who || E.bestGuest(run, j);
  j.night = j.type === 'task' && opt.night ? 1 : 0; j.crash = j.night && E.next(run) < E.crashP(run) ? 1 : 0;
  j.pend = Array.from({ length: j.reels }, () => E.draw(run));
  if (track) { // where this draw fell in its own exact distribution: honest luck
    const pay = E.evalPull(j.pend, E.ctx(run, j)).pay; let below = 0, at = 0;
    for (const [v, p] of E.odds(run, j).dist) { if (v < pay) below += p; else if (v === pay) at = p; }
    run.luck.n++; run.luck.s += below + at / 2;
  }
  return j.pend;
};
E.favor = (run, i) => { const j = run.job; if (!j.pend || j.crash || j.favors < 1) return null; j.favors--; j.pend[i] = E.draw(run); return j.pend[i]; };
E.canLie = j => !!j.pend && j.type !== 'task' && !j.nolie;
const advance = (run, pass) => {
  const j = run.job; let saved = false;
  if (!pass && j.type !== 'refs' && j.score >= .7 * j.target && E.has(run, 'sev')) { run.perks.splice(run.perks.findIndex(p => p.id === 'sev'), 1); pass = saved = true; }
  if (!pass) return { state: 'rejected' };
  if (j.ri + 1 < j.rounds.length) { E.beginRound(run, j); return { state: 'next', saved }; }
  return { state: 'hired', saved };
};
// Finish the turn. lie = double or nothing at embP, and the lie goes on your record either way.
E.settle = (run, lie) => {
  const j = run.job; if (!j.pend) return null;
  const syms = j.pend, r = E.evalPull(syms, E.ctx(run, j)); r.fx = [];
  if (j.crash) { r.pay = 0; E.add(run, 'burn', 1); r.fx.push('You collapsed: +1 Burnout'); } else if (j.night) j.nights++;
  if (lie && E.canLie(j)) { r.lie = E.next(run) < E.embP(run, j) ? 1 : -1; r.pay = r.lie > 0 ? r.pay * 2 : 0; j.lies++; run.lied++; }
  j.score += r.pay; j.used++; j.pend = null; if (j.who) j.seen.push(j.who); run.best = Math.max(run.best, r.pay);
  const won = j.score >= j.target; // a met target is met, whatever they decide next
  if (won) j.ratio = Math.max(j.ratio, j.score / j.target);
  if (!j.crash) r.fx.push(...E.effects(run, j, syms, r)); r.nights = j.nights; j.night = j.crash = 0;
  r.snap = Object.assign({}, j);
  if (won) j.left += j.turns - j.used;
  if (won || j.used >= j.turns) Object.assign(r, advance(run, won)); else r.state = 'on';
  return r;
};
E.rejected = run => { // costs a month of savings and leaves a letter behind
  const j = run.job; run.life--; E.add(run, 'reject', 1); run.phase = run.life > 0 ? 'rejected' : 'over'; run.lost = { co: j.co, round: j.type, ri: j.ri, of: j.rounds.length }; return run.life;
};

// ---------- Promotion ----------
E.promote = run => {
  const j = run.job, o = C.CO[j.id], left = j.left, rows = [];
  rows.push(['Signing bonus', 4 + Math.floor(run.stage / 3)]);
  if (o.b) rows.push([o.k + (o.b > 0 ? ' premium' : ' haircut'), o.b]);
  if (left) rows.push([left + (left === 1 ? ' turn' : ' turns') + ' to spare', Math.min(left, 5)]);
  const over = j.ratio, e = over >= 10 ? 4 : over >= 5 ? 3 : over >= 3 ? 2 : over >= 2 ? 1 : 0;
  if (e) rows.push(['Overqualified (' + (over >= 10 ? Math.floor(over) : over.toFixed(1)) + '× a target)', e]);
  let bonus = Math.max(0, rows.reduce((a, r) => a + r[1], 0)), coin = null;
  if (o.coin) { coin = E.next(run) < .5; if (!coin) bonus = 0; }
  const side = E.payday(run);
  if (o.perk) { const id = E.rollPerk(run, 0); if (id && run.perks.length < E.slots(run)) { E.gainPerk(run, id); side.push('New perk: ' + C.PERK[id].n); } else { run.cash += 6; side.push('No perk slot free, so +$6'); } }
  if (o.line) { const k = E.rollLine(run, 1); E.add(run, k, 1); side.push('New line: ' + C.SYM[k].n); }
  if (run.life < run.lifeMax) { run.life++; side.push('A salary: +1 month of savings'); }
  run.hist.push({ s: run.stage, co: j.co, p: j.p }); run.met += j.rounds.length; run.stage++;
  run.bonus = { rows, amt: bonus, coin, side, tries: 0 }; run.phase = 'bonus';
  return run.bonus;
};
E.payday = run => { // perks that act on every promotion
  const side = [];
  if (E.has(run, 'salary')) { run.cash += 3; side.push('Leaked salary sheet: +$3'); }
  if (E.has(run, 'k401')) { const q = Math.min(6, Math.floor(run.cash / 5)); if (q) { run.cash += q; side.push('Retirement plan: +$' + q); } }
  const st = run.perks.find(p => p.id === 'stock'); if (st) { st.x = +((st.x || 1) + .25).toFixed(2); side.push('Stock options vest to ×' + st.x); }
  if (E.has(run, 'over')) { E.add(run, 'burn', 1); side.push('Unpaid overtime: +1 Burnout'); }
  if (E.has(run, 'ai')) { const w = E.worst(run); if (w) { E.trim(run, w); side.push('AI pilot deleted 1 ' + C.SYM[w].n); } }
  return side;
};
E.takeWaived = run => { run.waivedN = (run.waivedN || 0) + 1; run.side = E.payday(run); run.cash += 4 + Math.floor(run.stage / 3); run.hist.push({ s: run.stage, p: 1, w: 1 }); run.stage++; E.openShop(run); };
E.counterP = run => .47 + .03 * run.boon.poise;
E.counterOffer = run => {
  const b = run.bonus; if (!b || b.amt <= 0 || b.tries >= 3) return null;
  const win = E.next(run) < E.counterP(run); b.tries++;
  if (win) { b.amt *= 2; run.counter++; } else { b.lost = b.amt; b.amt = 0; run.counter = 0; }
  return win;
};
E.bank = run => {
  run.cash += run.bonus.amt; run.bonus = null;
  if (run.stage === 12 && !run.won) { run.phase = 'crown'; return; }
  E.afterBonus(run);
};
E.afterBonus = run => {
  if (run.stage > 1 && E.open(run, 'event') && E.next(run) < .5) {
    const pool = C.EVENTS.map((_, i) => i).filter(i => !run.seenEv.includes(i));
    if (pool.length) { run.ev = { i: pick(run, pool) }; run.seenEv.push(run.ev.i); run.phase = 'event'; return; }
  }
  E.openShop(run);
};

E.add = (run, k, n) => { run.res[k] = (run.res[k] || 0) + (n || 1); };
E.trim = (run, k) => { if (run.res[k] > 0 && E.lines(run) > 5) { run.res[k]--; if (!run.res[k]) delete run.res[k]; return true; } return false; };
E.worst = run => ['burn', 'reject', 'coffee', 'pizza', 'email', 'meeting', 'stapler', 'sheet'].find(k => run.res[k] > 0 && E.lines(run) > 5 && !(k === 'burn' && E.has(run, 'hustle')));
E.applyFx = (run, ops) => ops.map(([op, a, n]) => {
  if (op === 'cash') { const b = run.cash; run.cash = Math.max(0, run.cash + a); return (a < 0 ? '−$' + (b - run.cash) : '+$' + a); }
  if (op === 'add') { E.add(run, a, n); return '+' + n + ' ' + C.SYM[a].n; }
  if (op === 'rm') { let k = 0; while (k < n && E.trim(run, a)) k++; return k ? '−' + k + ' ' + C.SYM[a].n : 'No ' + C.SYM[a].n + ' to remove'; }
  if (op === 'ref') { if (run.refs.includes(a)) { run.cash += 3; return 'Already in your phone, so +$3'; } run.refs.push(a); return 'New reference: ' + C.REF[a].n; }
  if (op === 'inflate') { const p = Object.keys(run.res).filter(k => run.res[k] > 0 && (run.pol[k] || 0) < 2); if (!p.length) return 'Nothing left to inflate'; const k = pick(run, p), was = E.nm(run, k); run.pol[k] = (run.pol[k] || 0) + 1; return was + ' is now ' + E.nm(run, k); }
  if (op === 'cert') { const k = pick(run, E.certPool(run)); run.cert[k] = (run.cert[k] || 0) + 1; return C.HANDS[k].n + ' levels up'; }
  if (op === 'perk') { const id = E.rollPerk(run, a); if (!id || run.perks.length >= E.slots(run)) { run.cash += 6; return 'No room for a perk, so +$6'; } E.gainPerk(run, id); return 'New perk: ' + C.PERK[id].n; }
  return '';
});
E.resolveEvent = (run, k) => {
  const o = C.EVENTS[run.ev.i].o[k]; if (run.ev.out || (o.need && run.cash < o.need)) return null;
  const ok = o.p >= 1 || E.next(run) < o.p; run.ev.pick = k; run.ev.ok = ok; run.ev.out = E.applyFx(run, ok ? o.w : o.x || []);
  return run.ev;
};

// ---------- Networking (shop) ----------
const rollR = (run, w) => { let q = E.next(run) * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) { q -= w[i]; if (q < 0) return i; } return 0; };
const rw = run => run.stage < 4 ? [62, 32, 6, 0] : run.stage < 8 ? [45, 38, 14, 3] : [30, 40, 23, 7];
E.rarityOdds = run => { const w = rw(run), t = w.reduce((a, b) => a + b); return w.map(v => v / t); };
E.rollPerk = (run, minR, not = []) => {
  for (let g = 0; g < 40; g++) { const r = Math.max(minR || 0, rollR(run, rw(run))); const p = Object.keys(C.PERK).filter(k => C.PERK[k].r === r && !E.has(run, k) && !not.includes(k)); if (p.length) return pick(run, p); }
  return null;
};
E.rollLine = (run, minR, not = []) => {
  for (let g = 0; g < 40; g++) { const r = Math.max(minR || 0, rollR(run, rw(run))); const p = Object.keys(C.SYM).filter(k => C.SYM[k].r === r && !not.includes(k)); if (p.length) return pick(run, p); }
  return 'sheet';
};
E.gainPerk = (run, id) => { run.perks.push(id === 'stock' ? { id, x: 1 } : { id }); };
E.certPool = run => { const n = E.reels(run.stage); return ['pair', 'three', ...(n >= 4 ? ['two', 'four'] : []), ...(n >= 5 ? ['full', 'five'] : [])]; };
E.price = (run, base) => base + (C.ECO[run.eco].tax || 0);
E.stock = run => {
  const s = run.shop, P = [], L = [];
  for (let i = 0; i < 3 + run.boon.taste; i++) { const k = E.rollPerk(run, 0, P); if (k) P.push(k); }
  for (let i = 0; i < 2; i++) L.push(E.rollLine(run, 0, L));
  s.perks = P.map(id => ({ id, $: E.price(run, C.PERK[id].$) }));
  s.lines = L.map(id => ({ id, $: E.price(run, C.SYM[id].$) }));
  const rp = Object.keys(C.REF).filter(k => C.REF[k].$ && !run.refs.includes(k)); s.ref = null; if (rp.length) { const k = pick(run, rp); s.ref = { id: k, $: E.price(run, C.REF[k].$) }; }
  const ck = pick(run, E.certPool(run)); s.cert = { id: ck, $: E.price(run, 4 + (run.cert[ck] || 0)) };
};
E.openShop = run => {
  const F = []; for (let i = 0; i < 3; i++) F.push(E.rollLine(run, 0, F));
  if (!E.open(run, 'perk')) F.splice(0, 3, 'sheet', 'email', 'shake'); // first pick: a big number, a repeat, or delivery
  run.shop = { free: F, freeDone: false, re: 2, trim: 0 }; run.ev = null; E.stock(run); run.phase = 'shop';
};
E.inflCost = run => E.price(run, 3 + run.infl);
E.trimCost = run => E.price(run, 2 + run.trims);
E.buy = (run, kind, i) => {
  const s = run.shop;
  if (kind === 'free') { if (s.freeDone) return false; if (i >= 0) E.add(run, s.free[i], 1); s.freeDone = true; s.took = i; return true; }
  if (kind === 'perk') { const it = s.perks[i]; if (!it || s.perkDone || run.cash < it.$ || run.perks.length >= E.slots(run)) return false; run.cash -= it.$; it.sold = 1; s.perkDone = 1; E.gainPerk(run, it.id); return true; }
  if (kind === 'line') { const it = s.lines[i]; if (!it || it.sold || run.cash < it.$) return false; run.cash -= it.$; it.sold = 1; E.add(run, it.id, 1); return true; }
  if (kind === 'cert') { const it = s.cert; if (it.sold || run.cash < it.$) return false; run.cash -= it.$; it.sold = 1; run.cert[it.id] = (run.cert[it.id] || 0) + 1; return true; }
  if (kind === 'ref') { const it = s.ref; if (!it || it.sold || run.cash < it.$) return false; run.cash -= it.$; it.sold = 1; run.refs.push(it.id); return true; }
  if (kind === 'inflate') { const c = E.inflCost(run); if (run.cash < c || !run.res[i] || (run.pol[i] || 0) >= 2) return false; run.cash -= c; run.infl++; run.pol[i] = (run.pol[i] || 0) + 1; return true; }
  if (kind === 'trim') { const c = E.trimCost(run); if (run.cash < c || !E.trim(run, i)) return false; run.cash -= c; run.trims++; return true; }
  if (kind === 'roll') { if (run.cash < s.re) return false; run.cash -= s.re; s.re++; E.stock(run); return true; }
  if (kind === 'sell') { const p = run.perks[i]; if (!p) return false; run.cash += E.sellPrice(p.id); run.perks.splice(i, 1); return true; }
};
E.sellPrice = id => Math.floor(C.PERK[id].$ / 2);
E.movePerk = (run, i) => { if (i > 0) { const [p] = run.perks.splice(i, 1); run.perks.splice(i - 1, 0, p); } };

// ---------- Job offers ----------
E.openOffers = run => {
  run.shop = null; run.job = null; run.side = null; if (run.stage < run.waive) { run.phase = 'waived'; return null; }
  if (!E.open(run, 'offers')) { run.offers = [{ id: 'stay', co: run.stage === 1 ? 'Bureau of Forms' : 'Hearts & Minutes' }]; run.phase = 'offers'; return run.offers; } // no choice of employer yet
  const pool = Object.keys(C.CO).filter(k => k !== 'stay'), out = [{ id: 'stay', co: run.stage ? 'Internal promotion' : 'Anywhere, honestly' }];
  for (let i = 0; i < 2; i++) { const id = pool.splice(Math.floor(E.next(run) * pool.length), 1)[0]; out.push({ id, co: pick(run, C.CO[id].n) }); }
  run.offers = out; run.phase = 'offers'; return out;
};
E.offerPreview = (run, o, n) => { const job = E.makeJob(run, o); job.p = n ? E.survival(run, job, n).job : null; return job; };
E.accept = (run, i, p) => {
  run.job = E.makeJob(run, run.offers[i]); run.job.p = p == null ? E.survival(run, run.job, 1500).job : p; run.offers = null; run.phase = 'work'; E.beginRound(run, run.job);
};

// ---------- End of a career ----------
E.wealth = run => {
  const s = run.stage; const v = Math.min(s, run.waive || 0); let w = 2 + (s * (s + 3) - v * (v + 3)) / 2; if (run.won) w += 70; if (s > 12) w += (s - 12) * 12;
  return Math.max(1, Math.round(w * C.ECO[run.eco].w * (1 + .15 * (run.boon.estate || 0))));
};
const erf = z => { const t = 1 / (1 + .3275911 * Math.abs(z)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-z * z); return z < 0 ? -y : y; };
E.luck = run => { const { n, s } = run.luck; if (!n) return .5; return .5 * (1 + erf((s / n - .5) / Math.sqrt(1 / (12 * n)) / Math.SQRT2)); };
E.careerOdds = run => run.hist.reduce((a, h) => a * (h.p == null ? 1 : Math.max(h.p, .0005)), 1);

// ---------- Inheritance ----------
E.inhCost = (meta, k) => { const d = C.INH[k], l = E.lv(meta, k); return l >= d.max ? null : typeof d.c === 'function' ? d.c(l) : d.c[l]; };
E.inherit = (meta, k) => { const c = E.inhCost(meta, k); if (c == null || meta.wealth < c) return false; meta.wealth -= c; meta.inh[k] = E.lv(meta, k) + 1; return true; };
E.accrue = (meta, now) => { // continuous growth, capped at 24h per gap
  const r = C.FUND[E.lv(meta, 'fund')], dt = Math.min(86400e3, Math.max(0, now - (meta.t || now))); meta.t = now; const g = r * dt / 3600e3; meta.wealth += g; return g;
};
E.newMeta = () => ({ v: 2, wealth: 0, inh: {}, runs: 0, best: 0, bestPull: 0, wins: 0, eco: 0, ecoMax: 0, ach: {}, t: 0, set: { snd: 1, spd: 1 }, life: 0, births: {}, story: {}, tips: {}, unl: null });

root.E = E;
if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
