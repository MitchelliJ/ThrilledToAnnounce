// Pure game rules. No DOM. pool() decides who is in the crowd of 100, and draw() picks one of them.
// The screen, the tests and the bots all use the same pool().
(function (root) {
const C = typeof module !== 'undefined' ? require('./content.js') : root.C;
const E = {};
// ---------- RNG (mulberry32, kept in the save so reloading cannot re-roll) ----------
E.next = o => { let t = (o.rng = (o.rng + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = E.pick = (o, a) => a[Math.floor(E.next(o) * a.length)];
const KINDS = ['work', 'brains', 'charm'];
E.lv = (meta, k) => (meta.inh && meta.inh[k]) || 0;
E.has = (run, id) => run.perks.includes(id);
E.open = (o, f) => !o.unl || !!o.unl[f]; // no list = everything is open (tests, bots)
E.unlock = (meta, run, extra = []) => { if (!meta.unl) return []; const n = [...Object.keys(C.UNLOCK).filter(f => run.stage >= C.UNLOCK[f]), ...extra].filter(f => !meta.unl[f]); for (const f of n) meta.unl[f] = 1; run.unl = Object.assign({}, meta.unl); return n; };
E.stageName = s => s < 0 ? 'Unemployed' : s < 12 ? C.STAGES[s].n : C.ENDLESS[Math.min(s - 12, C.ENDLESS.length - 1)];
E.info = id => C.HC[id] || C.FINAL[id];
E.SLOTS = 5; E.FLOOR = 6; // perk slots; a résumé never drops below six lines

// ---------- Birth ----------
E.condOdds = (meta, cls = E.lv(meta, 'family')) => {
  const o = {}; let t = 0;
  for (const k in C.COND) { const c = C.COND[k]; if (cls < (c.min || 0) || cls > (c.max == null ? 9 : c.max) || (c.need && !E.open(meta, c.need))) continue; o[k] = c.w * Math.pow(c.g > 0 ? 1.3 : c.g < 0 ? .7 : 1, cls); t += o[k]; }
  for (const k in o) o[k] /= t; return o;
};
E.newRun = (meta, eco, seed, cond) => {
  const l = k => E.lv(meta, k), first = !!(meta.unl && !meta.runs);
  const run = { rng: seed == null ? (Math.random() * 4294967296) | 0 : seed | 0, eco, stage: 0, age: 22, cash: 4 * l('trust'), res: [], refs: ['mum', 'mate', 'land'], perks: [], hc: {}, uid: 0, rej: 0, lied: 0, met: 0, first,
    ps: [], ys: 0, hist: [], cls: l('family'), waive: l('waive'), unl: meta.unl ? Object.assign({}, meta.unl) : null, boon: { poise: l('poise'), taste: l('taste'), estate: l('estate'), doctor: l('doctor') }, phase: 'birth', j: null };
  C.START.forEach(id => E.add(run, id));
  E.add(run, 'door'); for (let i = 1; i < 2 - (first ? 1 : 0); i++) E.addBag(run); // a first life carries one piece of baggage, later ones two
  for (let i = 0; i < l('tutor'); i++) { const b = run.res.findIndex(x => C.LINE[x.id].k === 'bag'); if (b >= 0) run.res.splice(b, 1); }
  if (l('school') > 0) E.add(run, 'tie'); if (l('school') > 1) E.add(run, 'degree'); if (l('spoon')) E.add(run, 'nepo');
  if (l('god') > 0) run.refs.unshift('uncle'); if (l('god') > 1) run.refs.unshift('dad');
  if (first) cond = null;
  if (cond === undefined) { const o = E.condOdds(meta); let q = E.next(run); for (const k in o) { cond = k; run.condP = o[k]; q -= o[k]; if (q < 0) break; } }
  if (cond) { const c = C.COND[cond]; run.cond = cond; run.age += c.age || 0; run.cash += c.cash || 0; (c.add || []).forEach(id => E.add(run, id)); if (c.bag) E.addBag(run); if (c.ref) run.refs.push(c.ref); if (c.drop) run.refs = run.refs.filter(k => k !== c.drop); }
  let ids = []; for (let s = 0; s < 12; s++) { run.hc[s] = []; for (let i = 0; i < (s < 4 ? 0 : s === 10 ? 2 : 1); i++) { if (!ids.length) ids = Object.keys(C.HC); run.hc[s].push(ids.splice(Math.floor(E.next(run) * ids.length), 1)[0]); } }
  run.hc[11].push(pick(run, Object.keys(C.FINAL)));
  return run;
};
E.hcFor = (run, s) => { if (!run.hc[s]) run.hc[s] = [pick(run, Object.keys(C.HC)), pick(run, Object.keys(C.FINAL))]; return run.hc[s]; };

// ---------- Résumé: each line is its own card { u, id, up, hid, g } ----------
E.add = (run, id) => { const c = { u: ++run.uid, id }; run.res.push(c); return c; };
E.addBag = run => { const have = run.res.map(c => c.id), p = Object.keys(C.BAG).filter(k => k !== 'burn' && !have.includes(k)); return p.length ? E.add(run, pick(run, p)) : null; };
E.active = run => run.res.filter(c => !c.hid);
E.card = (run, u) => run.res.find(c => c.u === u);
E.isBag = c => C.LINE[c.id].k === 'bag';
E.titleGain = c => Math.max(2, Math.ceil(C.LINE[c.id].y * .4));
// What a line does by itself in this round.
E.eff = (run, c, type, j) => {
  const L = C.LINE[c.id]; let y = L.y + (c.g || 0), n = L.n2 || 0, l = L.l || 0;
  if (c.up) { y += E.titleGain(c) * c.up; l += c.up; }
  if (L.iv && (type === 'int' || type === 'int2')) { y = L.iv; l = 0; }
  if (L.din && type === 'dinner') { y = L.din; l = 0; }
  if (L.per && j) y += L.per * j.turned;
  return { y, n, l };
};

// ---------- The crowd ----------
E.funerals = run => { if (!run.stage) return 0; const f = Math.max(0, Math.floor(run.age) - (50 + 4 * run.boon.doctor) + 1) * 2; return Math.min(60, E.has(run, 'gym') ? Math.floor(f / 2) : f); };
E.rwLaughs = (run, j, k) => (k === 1 && (E.perkOn(run, j, 'mentor') || run.cond === 'middle')) ? 0 : E.RW * k * (j.hc.includes('micro') ? 2 : 1);
E.RW = 2; // each rewrite of a letter: 2 more laugh, then 4 more, then 6
E.perkOn = (run, j, id) => { const i = run.perks.indexOf(id); return i > 0 || (i === 0 && !(j.hc.includes('reorg') || j.hc.includes('invest'))); };
E.lieLaughs = (run, j, y) => Math.ceil(y * (E.perkOn(run, j, 'tongue') ? .5 : 1) * (run.cond === 'liar' ? .5 : 1) * (j.hc.includes('fact') ? 2 : 1));
// taste: which kind this person likes ('' = nobody has a taste yet). lines: card ids, defaults to what is on the table.
E.pool = (run, j, taste, lines) => {
  const type = j.type, us = lines || j.lines, parts = [], p = { y: 0, n: 0, l: 0 }, kinds = { work: 0, brains: 0, charm: 0, bag: 0, any: 0 };
  const step = (t, fn, u) => { const a = p.y, b = p.n, c = p.l; fn(p); const d = { t, y: p.y - a, n: p.n - b, l: p.l - c }; if (u) d.u = u; if (d.y || d.n || d.l || u) parts.push(d); };
  const b = run.stage < 12 ? C.BASE[run.stage] : C.BASE[11] - 6 * (run.stage - 11);
  step('Anyone at all', p => { p.y += b + C.ROUND[type].y; p.n += type === 'letter' ? 14 : 8; p.l += 2; });
  let bagY = 0; const read = us.map(u => E.card(run, u)).filter(Boolean);
  read.forEach((c, i) => {
    const L = C.LINE[c.id], e = E.eff(run, c, type, j); let { y, n, l } = e;
    if (type === 'letter' && i >= 2 && j.hc.includes('short')) { step(L.n, () => {}, c.u); parts[parts.length - 1].skip = 1; return; }
    if (L.with && type === 'letter' && read.some(o => C.LINE[o.id].k === L.with || C.LINE[o.id].k === 'any')) y += 9;
    kinds[L.k]++; if (y < 0) bagY -= y;
    if (j.lie === c.u && y > 0) { l += E.lieLaughs(run, j, y); y *= 2; }
    const likes = taste && (L.k === taste || L.k === 'any'), on = (type === 'int' || type === 'int2') && j.topicOf[c.u] && (j.topicOf[c.u] === L.k || L.k === 'any');
    if (y > 0 && L.k === 'work' && j.hc.includes('dry')) y = 0;
    if (y > 0 && (likes || on)) y *= 2;
    step(L.n, p => { p.y += y; p.n += n; p.l += l; }, c.u); const d = parts[parts.length - 1]; if (likes && y > 0) d.liked = 1; if (on && y > 0) d.on = 1;
  });
  const top = Math.max(kinds.work, kinds.brains, kinds.charm) + kinds.any, distinct = ['work', 'brains', 'charm', 'any'].filter(k => kinds[k]).length;
  if (kinds.any) for (const k of KINDS) kinds[k] += kinds.any;
  if (type === 'letter' && top >= 2 && !j.hc.includes('flat')) step(top >= 3 ? 'Three of the same kind' : 'Two of the same kind', p => { p.y += top >= 3 ? 14 : 5; });
  if (j.fam) step('They recognise your name', p => { p.y += j.fam; });
  if (j.rw) step(j.rw === 1 ? 'You rewrote it' : 'You rewrote it ' + j.rw + ' times', p => { for (let k = 1; k <= j.rw; k++) p.l += E.rwLaughs(run, j, k); });
  if (j.press) step('It is dragging on', p => { p.l += j.press; });
  (j.mods || []).forEach(m => step(m.t, p => { p.y += m.y || 0; p.n += m.n || 0; p.l += m.l || 0; }));
  const hid = run.res.filter(c => c.hid).length; if (hid) step('They looked you up', p => { p.l += 2 * hid; });
  const co = C.CO[j.co]; if (co.y || co.nice || co.laugh) step(co.k, p => { p.y += co.y; p.n += co.nice || 0; p.l += co.laugh || 0; });
  const ec = C.ECO[run.eco]; if (ec.y) step(ec.n, p => { p.y += ec.y; p.l += ec.l || 0; });
  const c = { run, j, type, kinds, pair: top, distinct, bagY };
  if (run.cond && C.COND[run.cond].f) step(C.COND[run.cond].n, p => C.COND[run.cond].f(p, c));
  j.hc.forEach(h => { if (E.info(h).f) step(E.info(h).n, p => E.info(h).f(p, c)); });
  for (const late of [0, 1, 2]) run.perks.forEach(id => { const P = C.PERK[id]; if (P.f && (P.late || 0) === late && E.perkOn(run, j, id)) step(P.n, p => P.f(p, c)); });
  // make it exactly 100 people
  const fu = E.funerals(run), fa = Math.round(C.CLASS[run.cls].fa * (ec.fa || 1)), room = 100 - fu - fa; let { y, n, l } = p;
  l = Math.max(0, Math.min(room - 2, Math.round(l))); y = Math.max(2, Math.round(y)); n = Math.max(0, Math.round(n));
  if (y + n + l > room) n = Math.max(0, room - y - l); if (y + n + l > room) y = Math.max(2, room - l);
  return { y, fa, n, s: room - y - n - l, l, fu, parts };
};
// What the player can know: exact if the taste is known, otherwise the average of the two the ad allows.
E.view = (run, j, lines) => {
  if (j.type === 'dinner') return E.dinnerView(run, j);
  if (!j.taste || j.type !== 'letter') return Object.assign(E.pool(run, j, '', lines), { alts: null });
  if (j.known || E.perkOn(run, j, 'spy')) return Object.assign(E.pool(run, j, j.taste, lines), { alts: null });
  const a = E.pool(run, j, j.ad[0], lines), b = E.pool(run, j, j.ad[1], lines), m = k => (a[k] + b[k]) / 2, y = Math.floor(m('y')), n = Math.floor(m('n')), l = Math.floor(m('l'));
  return { y, n, l, fa: a.fa, fu: a.fu, s: 100 - y - n - l - a.fa - a.fu, parts: E.pool(run, j, '', lines).parts, alts: [[j.ad[0], a.y], [j.ad[1], b.y]] };
};
E.truth = (run, j) => j.type === 'dinner' ? E.dinnerView(run, j) : E.pool(run, j, j.type === 'letter' ? j.taste : '');

// ---------- Applications ----------
E.roundsFor = (stage, co) => { const r = stage < 12 ? C.STAGES[stage].r : ['int', 'int2', 'refs', 'dinner', 'board']; return C.CO[co].skip && r.length > 1 ? r.filter(x => x !== C.CO[co].skip) : r.slice(); };
E.apply = (run, co, name) => {
  const j = run.j = { co, name, stage: run.stage, hc: E.open(run, 'hc') ? E.hcFor(run, run.stage) : [], rounds: E.roundsFor(run.stage, co), ri: -1, fam: 0, turned: 0, lies: 0, taste: '', known: 0, ad: null, letters: 0 };
  if (E.open(run, 'taste')) { j.taste = pick(run, KINDS); const o = KINDS.filter(k => k !== j.taste); j.ad = [j.taste, pick(run, o)]; if (E.next(run) < .5) j.ad.reverse(); }
  run.offers = null; run.phase = 'app'; E.nextRound(run); return j;
};
const deck = (run, j) => E.active(run).map(c => c.u).filter(u => !j.used.includes(u));
const deal = (run, j) => { const d = deck(run, j); if (!d.length) return null; const u = pick(run, d); j.used.push(u); return u; };
E.unused = (run, j) => deck(run, j).map(u => E.card(run, u));
E.nextRound = run => {
  const j = run.j; j.ri++; j.type = j.rounds[j.ri]; Object.assign(j, { lines: [], used: [], rw: 0, press: 0, mods: [], lie: 0, topicOf: {}, opts: null, topic: null, step: 0, called: {}, nights: [], seat: [], hand: null, out: null });
  if (j.type === 'letter') { j.letters++; j.lies = 0; for (let i = 0; i < 3; i++) j.lines.push(deal(run, j)); }
  if (j.type === 'int' || j.type === 'int2') E.ask(run);
  if (j.type === 'board') E.slide(run);
  if (j.type === 'dinner') { j.hand = []; for (let i = 0; i < 4; i++) j.hand.push(deal(run, j)); }
};
// Letter: keep some lines, redraw the rest. Redrawn lines are gone for this letter.
E.canRewrite = (run, j, k) => j.type === 'letter' && !j.out && k > 0 && deck(run, j).length >= k;
E.rewrite = (run, slots) => { const j = run.j; if (!E.canRewrite(run, j, slots.length)) return false; j.rw++; for (const i of slots) { if (j.lie === j.lines[i]) j.lie = 0; j.lines[i] = deal(run, j); } return true; };
E.exaggerate = (run, u) => { const j = run.j; if (j.type !== 'letter' || !E.open(run, 'lie') || run.cond === 'honest' || E.eff(run, E.card(run, u), 'letter', j).y <= 0) return false; j.lie = j.lie === u ? 0 : u; return true; };
// Interview: answer with one of two lines; every answer makes it more awkward; they may cut you off.
E.ask = run => { const j = run.j; j.topic = pick(run, KINDS); const a = deal(run, j), b = deal(run, j); j.opts = [a, b].filter(Boolean); if (!j.opts.length) j.opts = null; };
E.awkward = (run, j, k) => E.perkOn(run, j, 'small') && k <= 2 && j.type !== 'board' ? 0 : j.type === 'board' ? 5 : j.type === 'int2' ? 1 + 2 * k : 2 * k;
E.answer = (run, i) => { // returns true if they cut you off
  const j = run.j, u = j.opts[i]; j.step++; j.lines.push(u); j.topicOf[u] = j.topic; j.press += E.awkward(run, j, j.step); j.opts = null; const l = E.pool(run, j, '').l;
  if (E.next(run) * 100 < l) { j.cut = 1; return true; } j.type === 'board' ? E.slide(run) : E.ask(run); return false;
};
E.slide = run => { const j = run.j, u = deal(run, j); j.topic = null; j.opts = u ? [u] : null; };
// References: call people one by one. Each call goes well or badly.
E.callP = (run, j, id) => { const r = C.REF[id]; return Math.max(5, Math.min(99, r.p + (E.perkOn(run, j, 'burner') ? 15 : 0) - (run.cond === 'liar' ? 10 : 0) - 10 * j.lies * (r.lie == null ? 1 : r.lie))); };
E.call = (run, id) => { const j = run.j, r = C.REF[id]; if (j.type !== 'refs' || j.called[id] || !run.refs.includes(id) || Object.keys(j.called).length >= 3) return null; const ok = E.next(run) * 100 < E.callP(run, j, id); j.called[id] = ok ? 1 : -1; j.mods.push(ok ? { t: r.n + ' was lovely', y: r.y } : { t: r.n + ' was not', l: r.l }); j.step++; return ok; };
// Assignment: three evenings, safe or not.
E.NORMAL = 4; E.NIGHT = 13; E.nightP = run => E.has(run, 'owl') ? 100 : 65;
E.evening = (run, all) => { const j = run.j; if (j.type !== 'task' || j.step >= 3) return null; j.step++; let ok = true; if (!all) j.mods.push({ t: 'A normal evening', y: E.NORMAL }); else { ok = E.next(run) * 100 < E.nightP(run); if (ok) j.mods.push({ t: 'An all-nighter', y: E.NIGHT }); else { j.mods.push({ t: 'You fell asleep on it', l: 6 }); if (!run.res.some(c => c.id === 'burn')) E.add(run, 'burn'); } } j.nights.push(all ? (ok ? 2 : -1) : 1); return ok; };
// Dinner: one line for each guest. The least impressed guest decides.
E.seatPool = (run, j, g, u) => E.pool(run, j, C.GUESTS[g].g, u ? [u] : []);
E.dinnerView = (run, j) => { let w = null; C.GUESTS.forEach((_, g) => { const p = E.seatPool(run, j, g, j.seat[g]); p.guest = g; if (!w || p.y - p.l / 2 < w.y - w.l / 2) w = p; }); return w; };
E.serve = (run, i) => { const j = run.j; if (j.type !== 'dinner' || j.seat.length >= 3) return false; j.seat.push(j.hand.splice(i, 1)[0]); return true; };
E.ready = j => ({ letter: true, int: j.step > 0, int2: j.step > 0, board: j.step > 0, refs: j.step > 0, task: j.step >= 1, dinner: j.seat && j.seat.length === 3 })[j.type];

// ---------- One of the hundred answers ----------
E.OUT = ['y', 'fa', 'n', 's', 'l', 'fu'];
E.draw = run => {
  const j = run.j, p = E.truth(run, j); run.ps.push((p.y + p.fa) / 100);
  if (j.cut) return 'l'; let q = Math.floor(E.next(run) * 100); for (const k of E.OUT) { q -= p[k]; if (q < 0) return k; } return 's';
};
E.famGain = o => o === 'n' ? 6 : o === 's' ? 4 : 2;
E.send = run => { // draw, then live with it
  const j = run.j; if (!E.ready(j) && !j.cut) return null; if (j.lie) { j.lies++; run.lied++; }
  const o = E.draw(run), r = { o, type: j.type, notes: [] }; j.out = o; if (j.type === 'letter') { j.sent = j.lines.slice(); j.lines.forEach(u => { const c = E.card(run, u); if (C.LINE[c.id].grow) c.g = (c.g || 0) + C.LINE[c.id].grow; }); }
  if (o === 'y' || o === 'fa') { run.ys++; run.met++; if (j.ri + 1 < j.rounds.length) r.next = 1; else r.hired = 1; run.last = r; run.phase = 'result'; return r; }
  if (o === 'fu') { run.phase = 'over'; run.last = r; return r; }
  const yrs = (o === 'l' ? 2 : 1) * (E.has(run, 'early') ? .5 : 1); run.age += yrs; r.years = yrs; run.rej++; j.turned++;
  r.fam = Math.min(30, j.fam + E.famGain(o)) - j.fam; j.fam += r.fam;
  if (j.taste && !j.known && (o === 'n' || (o === 's' && E.next(run) < .2))) { j.known = 1; r.learn = j.taste; }
  if (o === 'l') { const b = E.addBag(run); if (b) r.bag = b.id; }
  j.cut = 0; run.last = r; run.phase = 'result'; return r;
};
E.proceed = run => { // leave the result screen
  const r = run.last; if (r.next) { E.nextRound(run); run.phase = 'app'; } else if (r.hired) E.hire(run); else if (E.open(run, 'gap')) E.openGap(run); else E.again(run);
};
E.again = run => { const j = run.j; j.ri = -1; E.nextRound(run); run.phase = 'app'; }; // same person, from the top

// ---------- The gap on your résumé ----------
E.openGap = run => { const L = []; for (let i = 0; i < 3; i++) L.push(E.rollLine(run, 0, L)); run.gap = { lines: L, pay: 2 + run.stage + (E.has(run, 'hustle') ? 4 : 0) }; run.phase = 'gap'; };
E.spendGap = (run, how, v) => {
  const g = run.gap; if (!g || g.done) return false;
  if (how === 'work') run.cash += g.pay; else if (how === 'course') { if (!g.lines[v]) return false; E.add(run, g.lines[v]); } else if (how === 'heal') { const i = run.res.findIndex(c => c.u === v && E.isBag(c)); if (i < 0 || run.res.length <= E.FLOOR) return false; run.res.splice(i, 1); } else return false;
  g.done = how; run.gap = null; run.phase = 'again'; return true;
};

// ---------- Hired ----------
E.hire = run => {
  const j = run.j, co = C.CO[j.co], side = [], rows = [['Signing bonus', 4 + run.stage]]; if (co.b) rows.push([co.k, co.b]);
  let amt = Math.max(0, rows.reduce((a, r) => a + r[1], 0)), coin = null; if (co.coin) { coin = E.next(run) < .5; if (!coin) amt = 0; }
  if (E.has(run, 'leak')) { run.cash += 4; side.push('Leaked salary sheet: +$4'); }
  (j.sent || []).forEach(u => { const c = E.card(run, u); if (c && E.isBag(c)) { side.push(C.LINE[c.id].n + ' is now personal growth'); run.res[run.res.indexOf(c)] = { u: c.u, id: 'growth' }; } });
  const d = run.res.findIndex(c => c.id === 'dad'); if (d >= 0) { run.res.splice(d, 1); side.push('Your father saw. “We’ll see” is gone'); }
  if (co.perk) { const id = E.rollPerk(run, []); if (id && run.perks.length < E.SLOTS) { run.perks.push(id); side.push('New perk: ' + C.PERK[id].n); } else { run.cash += 6; side.push('No room for a perk, so +$6'); } }
  if (co.line) { const k = E.rollLine(run, 1); E.add(run, k); side.push('New on your résumé: ' + C.LINE[k].n); }
  run.hist.push({ s: run.stage, co: j.name, letters: j.letters }); run.age += 1; run.stage++; run.j = null; run.bonus = { rows, amt, coin, side, tries: 0 }; run.phase = 'bonus';
};
E.takeWaived = run => { run.waivedN = (run.waivedN || 0) + 1; run.cash += 4 + run.stage; run.hist.push({ s: run.stage, w: 1 }); run.age += 1; run.stage++; E.openShop(run); };
E.counterP = run => .47 + .03 * run.boon.poise;
E.counterOffer = run => { const b = run.bonus; if (!b || b.amt <= 0 || b.tries >= 3) return null; const win = E.next(run) < E.counterP(run); b.tries++; if (win) { b.amt *= 2; run.streak = (run.streak || 0) + 1; } else { b.lost = b.amt; b.amt = 0; run.streak = 0; } return win; };
E.bank = run => { run.cash += run.bonus.amt; run.bonus = null; if (run.stage === 12 && !run.won) run.phase = 'crown'; else E.openShop(run); };

// ---------- Between jobs ----------
const rollR = (run, w) => { let q = E.next(run) * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) { q -= w[i]; if (q < 0) return i; } return 0; };
const rw = run => run.stage < 3 ? [72, 25, 3, 0] : run.stage < 7 ? [48, 38, 12, 2] : [28, 42, 23, 7];
E.rarityOdds = run => { const w = rw(run), t = w.reduce((a, b) => a + b); return w.map(v => v / t); };
E.rollPerk = (run, not) => { for (let g = 0; g < 60; g++) { const r = rollR(run, rw(run)), p = Object.keys(C.PERK).filter(k => C.PERK[k].r === r && !E.has(run, k) && !not.includes(k) && (!C.PERK[k].need || !run.unl || run.unl[C.PERK[k].need])); if (p.length) return pick(run, p); } return null; };
E.rollLine = (run, min, not = []) => { for (let g = 0; g < 60; g++) { const r = Math.max(min || 0, rollR(run, rw(run))), p = Object.keys(C.LINE).filter(k => C.LINE[k].r === r && !not.includes(k)); if (p.length) return pick(run, p); } return 'sheet'; };
E.stock = run => { const s = run.shop, P = [], R = Object.keys(C.REF).filter(k => C.REF[k].$ && !run.refs.includes(k)); for (let i = 0; i < 3 + run.boon.taste; i++) { const k = E.rollPerk(run, P); if (k) P.push(k); } s.perks = P.map(id => ({ id, $: C.PERK[id].$ })); s.ref = R.length ? pick(run, R) : null; };
E.openShop = run => { const F = []; for (let i = 0; i < 3; i++) F.push(E.rollLine(run, 0, F)); run.shop = { free: F, re: 2 }; run.j = null; E.stock(run); run.phase = 'shop'; };
E.titleCost = run => 3 + (run.titles || 0);
E.canCut = (run, c) => !run.shop.cut && !c.hid && E.active(run).length > E.FLOOR;
E.buy = (run, kind, v) => {
  const s = run.shop;
  if (kind === 'free') { if (s.took != null) return false; s.took = v; if (s.free[v]) E.add(run, s.free[v]); return true; }
  if (kind === 'perk') { const it = s.perks[v]; if (!it || s.perk || run.cash < it.$ || run.perks.length >= E.SLOTS) return false; run.cash -= it.$; s.perk = it.id; run.perks.push(it.id); return true; }
  if (kind === 'ref') { if (!s.ref || run.refs.includes(s.ref) || run.cash < C.REF[s.ref].$) return false; run.cash -= C.REF[s.ref].$; run.refs.push(s.ref); return true; }
  if (kind === 'cut') { const c = E.card(run, v); if (!c || !E.canCut(run, c)) return false; s.cut = c.id; if (E.isBag(c)) c.hid = 1; else run.res.splice(run.res.indexOf(c), 1); return true; } // baggage can only be left out, not lost
  if (kind === 'title') { const c = E.card(run, v), $ = E.titleCost(run); if (!c || E.isBag(c) || (c.up || 0) >= 2 || run.cash < $) return false; run.cash -= $; run.titles = (run.titles || 0) + 1; c.up = (c.up || 0) + 1; return true; }
  if (kind === 'roll') { if (run.cash < s.re || s.perk) return false; run.cash -= s.re; s.re++; E.stock(run); return true; }
  if (kind === 'sell') { if (!run.perks[v]) return false; run.cash += Math.floor(C.PERK[run.perks[v]].$ / 2); run.perks.splice(v, 1); return true; }
};
E.openOffers = run => {
  run.shop = null; if (run.stage < run.waive) { run.phase = 'waived'; return; }
  if (!E.open(run, 'offers')) { E.apply(run, 'stay', run.stage === 0 ? 'Dobbs & Son' : run.stage === 1 ? 'Bureau of Forms' : 'Hearts & Minutes'); return; } // no choice of employer yet
  const pool = Object.keys(C.CO).filter(k => k !== 'stay'), out = [{ id: 'stay', name: run.stage ? 'Internal promotion' : 'Dobbs & Son' }]; for (let i = 0; i < 2; i++) { const id = pool.splice(Math.floor(E.next(run) * pool.length), 1)[0]; out.push({ id, name: pick(run, C.CO[id].n) }); }
  run.offers = out; run.phase = 'offers';
};

// ---------- The end ----------
E.wealth = run => { const s = run.stage, v = Math.min(s, run.waive || 0); let w = 3 + (s * (s + 3) - v * (v + 3)) / 2 + Math.floor(run.cash / 5); if (run.won) w += 60; if (s > 12) w += (s - 12) * 12; return Math.max(1, Math.round(w * C.ECO[run.eco].w * (1 + .15 * run.boon.estate))); };
// Exact: how many yeses did these odds deserve, and where did you land?
E.luck = run => { let d = [1]; for (const p of run.ps) { const n = Array(d.length + 1).fill(0); d.forEach((q, i) => { n[i] += q * (1 - p); n[i + 1] += q * p; }); d = n; } let a = 0; for (let i = 0; i < run.ys; i++) a += d[i]; return a + (d[run.ys] || 0) / 2; };
E.inhCost = (meta, k) => { const l = E.lv(meta, k); return l >= C.INH[k].max ? null : C.INH[k].c[l]; };
E.inherit = (meta, k) => { const c = E.inhCost(meta, k); if (c == null || meta.wealth < c) return false; meta.wealth -= c; meta.inh[k] = E.lv(meta, k) + 1; return true; };
E.accrue = (meta, now) => { const r = C.FUND[E.lv(meta, 'fund')], dt = Math.min(86400e3, Math.max(0, now - (meta.t || now))); meta.t = now; const g = r * dt / 3600e3; meta.wealth += g; return g; };
E.newMeta = () => ({ v: 3, wealth: 0, inh: {}, runs: 0, best: 0, wins: 0, eco: 0, ecoMax: 0, ach: {}, t: 0, set: { snd: 1, spd: 1 }, births: {}, story: {}, tips: {}, unl: null });
root.E = E;
if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
