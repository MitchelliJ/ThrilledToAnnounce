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

const BASE_PULLS = 6, BASE_FAVORS = 2;
E.lv = (meta, k) => (meta.inh && meta.inh[k]) || 0;
E.slots = run => 5 + (run.boon.office || 0);
E.has = (run, id) => run.perks.some(p => p.id === id);
E.lines = run => Object.values(run.res).reduce((a, b) => a + b, 0);
E.reels = stage => stage >= 8 ? 5 : stage >= 4 ? 4 : 3;
E.stageName = s => s < 12 ? C.STAGES[s].n : C.ENDLESS[Math.min(s - 12, C.ENDLESS.length - 1)];
E.isBoss = s => s % 3 === 2;
E.baseTarget = s => { if (s < 12) return C.TARGETS[s]; const k = s - 11; return C.TARGETS[11] * Math.pow(1.9, k) * Math.pow(1.06, k * k); };

E.newRun = (meta, eco, seed) => {
  const l = k => E.lv(meta, k), ec = C.ECO[eco];
  const run = {
    rng: seed == null ? (Math.random() * 4294967296) | 0 : seed | 0, eco, stage: 0, cash: 4 + 3 * l('trust'),
    res: { reject: Math.max(0, 5 - l('tutor') + (ec.rej || 0)), coffee: 4, email: 3, sheet: 1, shake: 1 + l('friend') },
    perks: [], cert: {}, kpi: 0, trims: 0, boss: {}, hist: [], luck: { n: 0, s: 0 }, best: 0, seenEv: [], counter: 0,
    boon: { build: l('build'), phone: l('phone'), net: l('net'), poise: l('poise'), taste: l('taste'), office: l('office'), estate: l('estate') },
    phase: 'work', job: null,
  };
  if (l('school')) run.res.tie = l('school');
  if (l('spoon')) run.res.nepo = 1;
  if (ec.burn) run.res.burn = ec.burn;
  // managers for the whole career are drawn up front, so you can plan for them
  const ids = Object.keys(C.BOSS);
  for (const s of [2, 5, 8]) run.boss[s] = ids.splice(Math.floor(E.next(run) * ids.length), 1)[0];
  run.boss[11] = pick(run, Object.keys(C.FINAL));
  run.job = E.makeJob(run, { id: 'stay', co: 'The job market' });
  run.job.p = E.survival(run, run.job, 2000);
  return run;
};
E.bossFor = (run, s) => {
  if (!E.isBoss(s)) return null;
  if (!run.boss[s]) run.boss[s] = pick(run, [...Object.keys(C.BOSS), ...Object.keys(C.FINAL)]);
  return run.boss[s];
};
E.bossInfo = id => C.BOSS[id] || C.FINAL[id];

E.makeJob = (run, offer) => {
  const o = C.CO[offer.id], b = E.bossFor(run, run.stage), ec = C.ECO[run.eco], h = id => E.has(run, id);
  let t = E.baseTarget(run.stage) * o.t * ec.t;
  if (b === 'pip') t *= 1.3; if (b === 'board') t *= 1.25; if (h('union')) t *= .85;
  const nofav = b === 'micro' || b === 'press' || o.f <= -9;
  return {
    id: offer.id, co: offer.co, boss: b, reels: E.reels(run.stage),
    target: E.nice(t), pulls: BASE_PULLS + run.boon.net + o.p + (h('over') ? 2 : 0) - (b === 'rto' ? 1 : 0),
    favors: nofav ? 0 : Math.max(0, BASE_FAVORS + run.boon.phone + o.f + (h('mentor') ? 1 : 0) + (ec.fav || 0)),
    used: 0, score: 0, streak: 0, pend: null, p: null,
  };
};
E.nice = n => { if (n < 100) return Math.round(n); const m = Math.pow(10, Math.floor(Math.log10(n)) - 1); return Math.round(n / m * 2) / 2 * m; };

// ---------- Evaluation ----------
E.ctx = (run, job) => {
  const h = {}; run.perks.forEach((p, i) => { if (!(i === 0 && job && (job.boss === 'reorg' || job.boss === 'board'))) h[p.id] = p.x || 1; });
  return { h, boss: job ? job.boss : null, used: job ? job.used : 2, pulls: job ? job.pulls : 99, streak: job ? job.streak : 0,
    cert: run.cert, kpi: run.kpi, cash: run.cash, lines: E.lines(run), empty: E.slots(run) - run.perks.length, build: 1 + .1 * (run.boon.build || 0) };
};
const cnt = {};
E.evalPull = (syms, c, tr) => {
  const h = c.h, n = syms.length, dry = c.boss === 'dry';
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
  if (hand === 'pair' && c.boss === 'flat') hand = 'none';
  const H = C.HANDS[hand], lvl = c.cert[hand] || 0;
  m = H.m; if (lvl) { pts += H.up[0] * lvl; m += H.up[1] * lvl; }
  const t = tr ? (src, txt) => tr.push([src, txt]) : null;
  // lines
  for (let i = 0; i < n; i++) {
    const s = syms[i]; let p = C.SYM[s].v, mm = 0, xx = 1;
    if (dry && (s === 'coffee' || s === 'pizza')) p = 0;
    else if (s === 'kpi') p += c.kpi;
    else if (s === 'shake') mm = 2;
    if (s === 'coffee' && h.snacks && !dry) p += 8;
    if (h.reply && (s === 'email' || s === 'meeting')) p += 4 * mail;
    if (h.excel && s === 'sheet') mm += 3;
    if (h.skin && s === 'reject') { p += 5; mm += 1; }
    if (s === 'golf') xx *= 1.5; else if (s === 'nepo') xx *= 2; else if (s === 'burn') xx *= h.hustle ? 1.5 : .6;
    if (h.club && (s === 'golf' || s === 'shake')) xx *= 1.3;
    if (h.thought && s === 'buzz') xx *= 1.5;
    pts += p; m += mm; x *= xx;
    if (t) { let q = []; if (p) q.push('+' + p); if (mm) q.push('+' + mm + ' mult'); if (xx !== 1) q.push('×' + +xx.toFixed(2)); t(i, q.join(' ') || '0'); }
  }
  if (pizza + (wild && pizza ? wild : 0) >= 3) { x *= 4; t && t('pizza', '×4'); }
  // perks
  if (h.desk) { pts += 15; t && t('desk', '+15'); }
  if (h.pad) { pts += c.lines; t && t('pad', '+' + c.lines); }
  if (h.pong) { m += 3; t && t('pong', '+3 mult'); }
  if (h.open) { m += distinct; t && t('open', '+' + distinct + ' mult'); }
  if (h.dress) { const q = Math.min(15, Math.floor(c.cash / 4)); if (q > 0) { m += q; t && t('dress', '+' + q + ' mult'); } }
  if (h.mom && c.streak > 0) { m += 2 * c.streak; t && t('mom', '+' + +(2 * c.streak).toFixed(1) + ' mult'); }
  if (h.rank && (hand === 'pair' || hand === 'two')) { x *= 1.5; t && t('rank', '×1.5'); }
  if (h.imp && hand === 'none') { x *= 2.5; t && t('imp', '×2.5'); }
  if (h.syn && a >= 3) { x *= 2; t && t('syn', '×2'); }
  if (h.pto && c.used === 0) { x *= 3; t && t('pto', '×3'); }
  if (h.panic && c.pulls - c.used <= 2) { x *= 2; t && t('panic', '×2'); }
  if (h.stock && h.stock > 1) { x *= h.stock; t && t('stock', '×' + h.stock); }
  if (h.lean && c.lines <= 12) { x *= 2; t && t('lean', '×2'); }
  if (h.consult && c.empty > 0) { const q = Math.pow(1.4, c.empty); x *= q; t && t('consult', '×' + q.toFixed(2)); }
  if (h.name) { x *= 2.5; t && t('name', '×2.5'); }
  if ((c.boss === 'late' || c.boss === 'press') && c.used < 2) { x *= .5; t && t('boss', '×0.5'); }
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
  const n = BASE_PULLS + run.boon.net + (E.has(run, 'over') ? 2 : 0), c = E.ctx(run, null); c.pulls = n; c.streak = 0;
  const ev = () => { let e = 0; E.enumerate(run, c, reels, (s, p) => { e += p * E.evalPull(s, c).pay; }); return e; };
  const st = Array(n).fill(0);
  if (c.h.mom) { let q = 0; E.enumerate(run, c, reels, (s, p) => { if (E.evalPull(s, c).hand !== 'none') q += p; }); for (let i = 1; i < n; i++) st[i] = q * (st[i - 1] + 1); }
  const g = {}; for (let i = 0; i < n; i++) { const k = (c.h.pto && i === 0 ? 'a' : '') + (c.h.panic && n - i <= 2 ? 'b' : ''); (g[k] = g[k] || []).push(i); }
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
  if (job.boss === 'freeze') cash--;
  if (cash) { run.cash = Math.max(0, run.cash + cash); out.push(cash > 0 ? '+$' + cash : '−$' + -cash); }
  if (kpi) { run.kpi += kpi; out.push('KPI +' + kpi); }
  if (r.rej >= 3) { job.favors++; out.push('favor'); }
  job.streak = r.hand === 'none' ? 0 : job.streak + 1;
  if (job.boss === 'share') job.target = Math.ceil(job.target * 1.06);
  return out;
};
const passes = (run, job) => job.score >= job.target || (job.score >= .7 * job.target && E.has(run, 'sev'));

// ---------- Monte Carlo: play the rest of this job n times, without favors ----------
E.survival = (run, job, n) => {
  let ok = 0;
  const wild = run.res.axe || run.res.kpi || run.res.stapler || run.res.degree || job.boss === 'freeze';
  const bagOf = r => { const b = []; for (const k in r) for (let i = 0; i < r[k]; i++) b.push(k); return b; };
  const bag0 = bagOf(run.res), s = Array(job.reels);
  for (let q = 0; q < n; q++) {
    const R = wild ? Object.assign({}, run, { res: Object.assign({}, run.res) }) : run, j = Object.assign({}, job);
    let bag = bag0, c = E.ctx(R, j);
    while (j.used < j.pulls && j.score < j.target) {
      for (let i = 0; i < j.reels; i++) s[i] = bag[Math.floor(E.next(simRng) * bag.length)];
      if (wild) { c = E.ctx(R, j); } else { c.used = j.used; c.streak = j.streak; }
      const r = E.evalPull(s, c); j.score += r.pay; j.used++;
      if (j.score >= j.target) break;
      const rj = R.res.reject; E.effects(R, j, s, r); if (R.res.reject !== rj) bag = bagOf(R.res);
    }
    if (passes(R, j)) ok++;
  }
  return ok / n;
};

// ---------- Playing ----------
E.draw = run => { let q = E.next(run) * E.lines(run); for (const k in run.res) { q -= run.res[k]; if (q < 0) return k; } return Object.keys(run.res).find(k => run.res[k] > 0); };
E.spin = (run, track) => {
  const j = run.job; if (j.pend || j.used >= j.pulls) return null;
  j.pend = Array.from({ length: j.reels }, () => E.draw(run));
  if (track) { // where this pull fell in its own exact distribution: honest luck
    const pay = E.evalPull(j.pend, E.ctx(run, j)).pay; let below = 0, at = 0;
    for (const [v, p] of track.dist) { if (v < pay) below += p; else if (v === pay) at = p; }
    run.luck.n++; run.luck.s += below + at / 2;
  }
  return j.pend;
};
E.favor = (run, i) => { const j = run.job; if (!j.pend || j.favors < 1) return null; j.favors--; j.pend[i] = E.draw(run); return j.pend[i]; };
E.settle = run => {
  const j = run.job; if (!j.pend) return null;
  const syms = j.pend, r = E.evalPull(syms, E.ctx(run, j));
  j.score += r.pay; j.used++; j.pend = null; run.best = Math.max(run.best, r.pay);
  const won = j.score >= j.target; // a met target is met, whatever the shareholders say next
  r.fx = E.effects(run, j, syms, r);
  r.state = won ? 'won' : j.used < j.pulls ? 'on' : passes(run, j) ? 'saved' : 'fired';
  return r;
};

// ---------- Promotion ----------
E.promote = (run, saved) => {
  const j = run.job, o = C.CO[j.id], left = j.pulls - j.used, rows = [];
  if (saved) { run.perks.splice(run.perks.findIndex(p => p.id === 'sev'), 1); rows.push(['Severance clause used', 0]); }
  else {
    rows.push(['Base bonus', 4 + Math.floor(run.stage / 3)]);
    if (o.b) rows.push([o.k + (o.b > 0 ? ' premium' : ' haircut'), o.b]);
    if (left) rows.push([left + (left === 1 ? ' pull' : ' pulls') + ' left over', Math.min(left, 5)]);
    const over = j.score / j.target, e = over >= 10 ? 4 : over >= 5 ? 3 : over >= 3 ? 2 : over >= 2 ? 1 : 0;
    if (e) rows.push(['Overperformance (' + (over >= 10 ? Math.floor(over) : over.toFixed(1)) + '× target)', e]);
  }
  let bonus = Math.max(0, rows.reduce((a, r) => a + r[1], 0)), coin = null;
  if (o.coin && !saved) { coin = E.next(run) < .5; if (!coin) bonus = 0; }
  const side = [];
  if (E.has(run, 'salary')) { run.cash += 3; side.push('Leaked salary sheet: +$3'); }
  if (E.has(run, 'k401')) { const q = Math.min(6, Math.floor(run.cash / 5)); if (q) { run.cash += q; side.push('Retirement plan: +$' + q); } }
  const st = run.perks.find(p => p.id === 'stock'); if (st) { st.x = +((st.x || 1) + .25).toFixed(2); side.push('Stock options vest to ×' + st.x); }
  if (E.has(run, 'over')) { E.add(run, 'burn', 1); side.push('Unpaid overtime: +1 Burnout'); }
  if (E.has(run, 'ai')) { const w = E.worst(run); if (w) { E.trim(run, w); side.push('AI pilot deleted 1 ' + C.SYM[w].n); } }
  run.hist.push({ s: run.stage, co: j.co, p: j.p, used: j.used, pulls: j.pulls, r: j.score / j.target });
  run.stage++;
  run.bonus = { rows, amt: bonus, coin, side, tries: 0, start: bonus }; run.phase = 'bonus';
  return run.bonus;
};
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
  if (run.stage > 1 && E.next(run) < .5) {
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
  for (let i = 0; i < 2 + run.boon.taste; i++) { const k = E.rollPerk(run, 0, P); if (k) P.push(k); }
  for (let i = 0; i < 3; i++) L.push(E.rollLine(run, 0, L));
  s.perks = P.map(id => ({ id, $: E.price(run, C.PERK[id].$) }));
  s.lines = L.map(id => ({ id, $: E.price(run, C.SYM[id].$) }));
  const ck = pick(run, E.certPool(run)); s.cert = { id: ck, $: E.price(run, 4 + (run.cert[ck] || 0)) };
};
E.openShop = run => {
  const F = []; for (let i = 0; i < 3; i++) F.push(E.rollLine(run, 0, F));
  run.shop = { free: F, freeDone: false, re: 2, trim: 0 }; run.ev = null; E.stock(run); run.phase = 'shop';
};
E.trimCost = run => E.price(run, 2 + run.trims);
E.buy = (run, kind, i) => {
  const s = run.shop;
  if (kind === 'free') { if (s.freeDone) return false; if (i >= 0) E.add(run, s.free[i], 1); s.freeDone = true; s.took = i; return true; }
  if (kind === 'perk') { const it = s.perks[i]; if (!it || it.sold || run.cash < it.$ || run.perks.length >= E.slots(run)) return false; run.cash -= it.$; it.sold = 1; E.gainPerk(run, it.id); return true; }
  if (kind === 'line') { const it = s.lines[i]; if (!it || it.sold || run.cash < it.$) return false; run.cash -= it.$; it.sold = 1; E.add(run, it.id, 1); return true; }
  if (kind === 'cert') { const it = s.cert; if (it.sold || run.cash < it.$) return false; run.cash -= it.$; it.sold = 1; run.cert[it.id] = (run.cert[it.id] || 0) + 1; return true; }
  if (kind === 'trim') { const c = E.trimCost(run); if (run.cash < c || !E.trim(run, i)) return false; run.cash -= c; run.trims++; return true; }
  if (kind === 'roll') { if (run.cash < s.re) return false; run.cash -= s.re; s.re++; E.stock(run); return true; }
  if (kind === 'sell') { const p = run.perks[i]; if (!p) return false; run.cash += E.sellPrice(p.id); run.perks.splice(i, 1); return true; }
};
E.sellPrice = id => Math.floor(C.PERK[id].$ / 2);
E.movePerk = (run, i) => { if (i > 0) { const [p] = run.perks.splice(i, 1); run.perks.splice(i - 1, 0, p); } };

// ---------- Job offers ----------
E.openOffers = run => {
  run.shop = null; const pool = Object.keys(C.CO).filter(k => k !== 'stay'), out = [{ id: 'stay', co: 'Internal promotion' }];
  for (let i = 0; i < 2; i++) { const id = pool.splice(Math.floor(E.next(run) * pool.length), 1)[0]; out.push({ id, co: pick(run, C.CO[id].n) }); }
  run.offers = out; run.phase = 'offers'; return out;
};
// Offer odds include the lines you would certainly gain; random gifts are not counted.
E.offerPreview = (run, o, n) => {
  const R = Object.assign({}, run, { res: Object.assign({}, run.res), boss: run.boss }), co = C.CO[o.id];
  if (co.add) E.add(R, co.add[0], co.add[1]);
  const job = E.makeJob(R, o); job.p = n ? E.survival(R, job, n) : null; return job;
};
E.accept = (run, i, p) => {
  const o = run.offers[i], co = C.CO[o.id], got = [];
  if (co.add) { E.add(run, co.add[0], co.add[1]); got.push('+' + co.add[1] + ' ' + C.SYM[co.add[0]].n); }
  if (co.perk) { const id = E.rollPerk(run, 0); if (id && run.perks.length < E.slots(run)) { E.gainPerk(run, id); got.push('Perk: ' + C.PERK[id].n); } else { run.cash += 6; got.push('No perk slot free, so +$6'); } }
  if (co.line) { const k = E.rollLine(run, 1); E.add(run, k, 1); got.push('+1 ' + C.SYM[k].n); }
  run.job = E.makeJob(run, o); run.job.p = p == null ? E.survival(run, run.job, 2000) : p; run.offers = null; run.phase = 'work';
  return got;
};

// ---------- End of a career ----------
E.wealth = run => {
  const s = run.stage; let w = 2 + s * (s + 3) / 2; if (run.won) w += 40; if (s > 12) w += (s - 12) * 12;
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
E.newMeta = () => ({ v: 1, wealth: 0, inh: {}, runs: 0, best: 0, bestPull: 0, wins: 0, eco: 0, ecoMax: 0, ach: {}, t: 0, set: { snd: 1, spd: 1 }, life: 0 });

root.E = E;
if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
