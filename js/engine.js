// Pure game rules. No DOM. odds() decides what an answer can do, answer() rolls exactly that,
// and the cards on screen, the tests and the bots all read the same odds().
(function (root) {
const C = typeof module !== 'undefined' ? require('./content.js') : root.C;
const E = {};
E.next = o => { let t = (o.rng = (o.rng + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = E.pick = (o, a) => a[Math.floor(E.next(o) * a.length)], hit = (o, pct) => E.next(o) * 100 < pct, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
E.lv = (m, k) => (m.inh && m.inh[k]) || 0; E.sum = (r, f) => r.res.reduce((a, c) => a + (C.LINE[c.id][f] || 0), 0); /* adds up a trait of everything on the résumé */ E.open = (o, f) => !o.unl || !!o.unl[f];
E.START = 22; E.STAY = 6; E.MAXQ = 8; E.LINES = lv => lv >= 8 ? 5 : lv >= 4 ? 4 : 3;
E.title = i => i < 0 ? 'Unemployed' : i < 12 ? C.JOBS[i] : C.ENDLESS[Math.min(i - 12, C.ENDLESS.length - 1)];
E.cond = r => C.COND[r.cond] || {};
E.unlock = (m, r) => { if (!m.unl) return []; const n = Object.keys(C.UNLOCK).filter(f => { const u = C.UNLOCK[f]; return !m.unl[f] && (u.a ? r.sent >= u.a : r.hires >= u.j || r.age - E.START >= 9 * u.j); }).slice(0, 1); for (const f of n) m.unl[f] = 1; r.unl = Object.assign({}, m.unl); return n; }; // never two new things at once

// ---------- A life ----------
E.condOdds = (m, cls = E.lv(m, 'family')) => { const o = {}; let t = 0; for (const k in C.COND) { const c = C.COND[k]; if (cls < (c.min || 0) || cls > (c.max == null ? 9 : c.max) || (c.need && !E.open(m, c.need))) continue; o[k] = c.w * Math.pow(c.g > 0 ? 1.3 : c.g < 0 ? .7 : 1, cls); t += o[k]; } for (const k in o) o[k] /= t; return o; };
E.newRun = (m, eco, seed, cond) => {
  const l = k => E.lv(m, k), first = !!(m.unl && !m.runs);
  const r = { rng: seed == null ? (Math.random() * 4294967296) | 0 : seed | 0, eco, age: E.START, wk: 0, end: 65 + 3 * l('years'), job: -1, hires: 0, injob: 0, pay: 1, cash: 5 * l('trust'), res: [], uid: 0, refs: ['mum', 'mate', 'land'], cls: l('family'), calm: l('calm'), waive: l('waive'), taste: l('taste'), estate: l('estate'), unl: m.unl ? Object.assign({}, m.unl) : null, first, phase: 'birth', heir: (m.heir || []).slice(),
    board: null, I: null, sent: 0, thrown: 0, nos: 0, lies: 0, earned: 0, best: 0, ps: [], ys: 0, cuts: 0, practice: 0, past: [] };
  C.START.forEach(k => E.add(r, k)); r.end += E.fx(r, 'years'); r.cash += E.fx(r, 'cash'); r.heir.forEach(k => { const g = (C.THINGS[k] || { fx: {} }).fx.give; if (g) E.add(r, g); }); if (l('school') > 0) E.add(r, 'tie'); if (l('school') > 1) E.add(r, 'degree'); if (l('school') > 2) E.add(r, 'shake'); if (l('spoon')) E.add(r, 'nepo'); if (l('god') > 0) r.refs.unshift('uncle'); if (l('god') > 1) r.refs.unshift('dad');
  if (first) cond = null; if (cond === undefined) { const o = E.condOdds(m); let q = E.next(r); for (const k in o) { cond = k; r.condP = o[k]; q -= o[k]; if (q < 0) break; } }
  if (cond) { const c = C.COND[cond]; r.cond = cond; r.age += c.age || 0; r.cash += c.cash || 0; (c.add || []).forEach(k => E.add(r, k)); for (let i = 0; i < (c.bags || 0); i++) E.addBag(r); if (c.ref) r.refs.push(c.ref); } if (E.fx(r, 'clean')) r.res = r.res.filter(c => !C.LINE[c.id].bag); return r;
};
// What your parents bought works for you, for one life.
E.fx = (r, k) => (r.heir || []).reduce((a, x) => a + (C.THINGS[x] && C.THINGS[x].fx[k] || 0), 0);
E.add = (r, id) => { const c = { u: ++r.uid, id, at: r.hires || 0 }; r.res.push(c); return c; };
E.addBag = r => { const h = r.res.map(c => c.id), p = C.BAGS.filter(k => !h.includes(k)); return p.length ? E.add(r, pick(r, p)) : null; };
E.card = (r, u) => r.res.find(c => c.u === u);
// ---------- How well you fit a job: how many of the three things it wants do you have? ----------
E.tags = r => { const t = {}; for (const k in C.TAG) t[k] = 0; for (const c of r.res) { C.LINE[c.id].tags.forEach(k => { t[k]++; }); if (c.t) t[c.t]++; } return t; };
E.wantN = (r, lv) => Math.max(1, (lv < 12 ? C.WANTS[lv] : 5) + (C.ECO[r.eco].want || 0) - E.fx(r, 'want'));
E.fit = (r, o) => { const t = E.tags(r), n = o.easy ? 1 : E.wantN(r, o.lv), met = o.wants.map(k => t[k] >= n), k = met.filter(Boolean).length + (E.sum(r, 'meet') ? 1 : 0); return { n, met, have: t, f: Math.min(3, k) }; };

// ---------- This year's openings ----------
// Money is counted in tens of thousands: 1 is $10K.
E.money = n => { const v = Math.abs(n) * 1e4, u = [[1e15, 'Q'], [1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']].find(x => v >= x[0] * .9995); if (!u) return '$' + Math.round(v); const k = v / u[0]; return '$' + (k >= 100 ? Math.round(k) : k >= 10 || u[1] === 'K' ? k.toFixed(1) : k.toFixed(2)).toString().replace(/\.0+$|(\.\d)0$/, '$1') + u[1]; };
E.payOf = lv => lv < 0 ? 1 : lv < 12 ? C.PAY[lv] : C.PAY[11] + 20 * (lv - 11);
E.newBoard = r => { const cos = Object.keys(C.CO).filter(k => k !== 'start' || E.open(r, 'bull')), n = 3 - (C.ECO[r.eco].n1 || 0), up = Array(n).fill(1); if (r.job >= 0 && E.next(r) < C.JUMP) up[n - 1] = E.next(r) < .65 ? 2 : 3; /* now and then the paper aims higher than you would */ r.board = up.map(u => { const co = cos.splice(Math.floor(E.next(r) * cos.length), 1)[0]; const T = Object.keys(C.TAG), wants = []; while (wants.length < 3) wants.push(T.splice(Math.floor(E.next(r) * T.length), 1)[0]); return { lv: Math.max(0, r.job + u), co, name: pick(r, C.CO[co].n), wants }; }); if (r.job < 0) r.board.forEach((o, i) => { o.lv = i === 2 ? 1 : 0; }); if (r.job < 11) r.board.forEach(o => { o.lv = Math.min(11, o.lv); }); if (r.first && !r.sent) r.board[0] = { lv: 0, co: 'plain', name: 'Dobbs & Son', wants: ['grit', 'people', 'numbers'] }; };
E.salary = r => Math.round(100 * Math.max(.5, E.payOf(r.job) * r.pay)) / 100 + E.sum(r, 'year');
// What a job pays before you say anything. A new employer half believes what you earn now.
E.offer = (r, o, fit = E.fit(r, o).f) => { const b = E.payOf(o.lv) * C.CO[o.co].pay * C.FIT[fit].pay, cur = r.job < 0 ? 0 : E.payOf(r.job) * r.pay; return b * Math.pow(Math.max(1, cur / b), .35) * (1 + E.fx(r, 'offer')); };
const earn = (r, y) => { const $ = E.salary(r) * y; r.cash += $; r.earned += $; r.age += y; r.injob += y; return $; };
E.go = r => { r.wk = 0; r.filled = 0; r.I = null; if (r.age >= r.end) { if (!E.splurge(r, 'end')) r.phase = 'retire'; return; } if (r.age >= E.halfLife(r) && E.splurge(r, 'mid')) return; if (r.hires < r.waive && r.job < 11) { r.phase = 'waived'; return; } E.newBoard(r); E.stock(r); r.phase = 'board'; };
// ---------- Two moments to spend it: halfway, and at the end ----------
E.halfLife = r => (E.START + r.end) / 2;
E.splurge = (r, kind) => { r.spent = r.spent || {}; if (r.spent[kind] || !r.hires || r.cash < 1) return false; r.spent[kind] = 1; if (kind === 'end') r.spent.mid = 1; r.S = { kind, thing: null, part: .5 }; r.phase = 'splurge'; return true; };
E.canWant = (r, k) => !!(r.S && C.THINGS[k] && r.cash >= C.THINGS[k].$ && !(r.bought || []).includes(k));
E.want = (r, k) => { if (!r.S) return false; if (r.S.thing === k) { r.S.thing = null; return true; } if (!E.canWant(r, k)) return false; r.S.thing = k; return true; };
E.toKids = r => (r.cash - (r.S.thing ? C.THINGS[r.S.thing].$ : 0)) * r.S.part; // what goes into the fund now
E.kids = $ => Math.floor(E.saved($)); // what the fund is worth to the family
E.spend = r => { const S = r.S; if (r.phase !== 'splurge' || !S) return null; const put = E.toKids(r), was = E.kids(r.fund || 0); if (S.thing) { r.cash -= C.THINGS[S.thing].$; (r.bought = r.bought || []).push(S.thing); } r.cash = Math.max(0, r.cash - put); r.fund = (r.fund || 0) + put * C.KIDS[S.kind]; r.S = null; if (S.kind === 'end') r.phase = 'retire'; else E.go(r); return { thing: S.thing, put, w: E.kids(r.fund) - was, kind: S.kind }; };
E.nextYear = r => { const $ = earn(r, 1); E.go(r); if (r.phase === 'board' && r.sent > 1) E.maybe(r, 'year'); return $; };

// ---------- The bar: five shares that add up to 100 ----------
// Everything that bends an answer goes through here, in this order. why collects it for the screen.
const bend = (r, w, c, fit) => {
  const I = c.I, F = C.FIT[fit]; w.y *= F.y; w.n *= F.n_; w.r *= F.r; w.o *= Math.sqrt(F.r);
  if (I && I.kind && !c.letter && !E.sum(r, 'calm') && C.QKIND[I.kind].f) C.QKIND[I.kind].f(w, c); if (I && !c.letter) { const t = E.tough(r, I); w.o *= t; w.r *= t; w.y *= 1 + .16 * I.vibe; w.o *= 1 - .09 * I.vibe; w.r *= 1 - .12 * I.vibe; }
  const co = C.CO[c.co]; if (co.f) co.f(w, c); if (E.cond(r).f) E.cond(r).f(w, c); r.res.forEach(x => { const L = C.LINE[x.id]; if (L.f) { c.card = x; L.f(w, c); } });
  if (c.bag) { if (c.s === 'b') w.gain += 4; else { w.n += w.g + w.y; w.g = w.y = 0; } }
  // What the interview so far does to this answer: first what is added, then what multiplies. The order on your résumé does not matter.
  if (I && !c.letter) { w.gain += E.sum(r, 'awk') * (I.awk || 0); w.gain *= 1 + E.sum(r, 'row') * (I.run || 0); if (I.sore && E.sum(r, 'sore')) w.gain *= 2; } if (I && I.vibe >= 5 && !c.letter) { w.r = 0; w.gain *= E.sum(r, 'zen') ? 2 : 1.5; }
  if (I && !c.letter && I.p >= 100 && !E.sum(r, 'full')) w.gain /= 2; /* past certain, everything counts for half, unless someone negotiates for you */ if (c.safe) { w.n += w.r + w.o; w.r = w.o = 0; } const t = w.y + w.g + w.n + w.o + w.r; for (const k of E.ORDER) w[k] = 100 * Math.max(0, w[k]) / t; return w;
};
E.ORDER = ['y', 'g', 'n', 'o', 'r'];
E.tough = (r, I) => 1 + C.TOUGH * (1 + .05 * I.lv) * I.q * C.ECO[r.eco].t * Math.max(.2, (1 - (C.CO[I.co].slow || 0)) * Math.pow(1 - .33, E.sum(r, 'slow') ? 1 : 0) * (1 - .12 * r.calm));
const land = (o, q) => { for (const k of E.ORDER) { q -= o[k]; if (q < 0) return k; } return 'n'; };

// ---------- The letter: a few lines from your résumé, and they react to each one. It sets where you start ----------
E.lineOdds = (r, co, fit, u) => { const L = C.LINE[E.card(r, u).id], w = Object.assign({ shrug: 0 }, C.LETTER), o = bend(r, w, { r, co, letter: 1, I: null }, fit); if (L.bag) { o.o = o.y + o.g; o.y = o.g = 0; } return o; };
E.write = (r, i) => {
  const o = r.board[i]; if (!o || o.done) return false; const pool = r.res.map(c => c.u), lines = [], fit = E.fit(r, o).f, base = Math.round(C.CLASS[r.cls].fa / Math.sqrt(C.ECO[r.eco].t)) + E.sum(r, 'start') + E.fx(r, 'start') + (E.cond(r).start || 0) + (C.CO[o.co].start || 0) + r.practice; let p = base;
  for (let k = 0; k < E.LINES(o.lv) && pool.length; k++) { const u = pool.splice(Math.floor(E.next(r) * pool.length), 1)[0], w = E.lineOdds(r, o.co, fit, u), at = E.next(r) * 100, res = land(w, at), d = res === 'y' ? w.gain * 2 : res === 'g' ? w.gain : res === 'o' ? -w.lose : 0; p = Math.max(0, p + d); lines.push({ u, res, d }); }
  r.sent++; r.I = { i, lv: o.lv, co: o.co, name: o.name, fit, base, lines, start: p, p, vibe: Math.min(4, E.sum(r, 'vibe0') + E.fx(r, 'vibe') + (E.cond(r).vibe || 0) + (C.CO[o.co].vibe || 0)), q: 0, bs: 0, run: 0, awk: 0, sore: 0, used: 0, seen: [], lied: 0, log: [], last: null }; r.phase = 'letter'; return r.I;
};
E.sitDown = r => { if (r.owe && r.owe.at === 'start' && r.phase === 'letter') { r.phase = 'promise'; return; } r.phase = 'interview'; ask(r); };

// ---------- Things that happen ----------
const EVP = { fail: 45, year: 32, mid: 13 };
E.maybe = (r, on) => { // something may happen now; returns true if it does
  if (r.owe && on === 'fail') return false; const firstTime = on === 'fail' && r.first && !(r.evs || []).length; if (!firstTime && !hit(r, EVP[on])) return false; const seen = r.evs = r.evs || [];
  let p = Object.keys(C.EVENTS).filter(k => { const e = C.EVENTS[k]; return e.on === on && (!e.need || E.open(r, e.need)) && (!e.job || r.job >= 0) && (!e.cash || r.cash >= e.cash) && !(e.who === 'mum' && !r.refs.includes('mum') && k !== 'mirror'); }); const fresh = p.filter(k => !seen.slice(-6).includes(k)); if (fresh.length) p = fresh; if (firstTime) p = p.filter(k => C.EVENTS[k].first); if (!p.length) return false;
  r.ev = { id: pick(r, p), back: r.phase }; seen.push(r.ev.id); r.phase = 'event'; return true;
};
const apply = (r, x) => { const I = r.I, out = []; if (!x) return out;
  if (x.cash) { const b = r.cash; r.cash = Math.max(0, r.cash + x.cash); if (r.cash !== b) out.push((x.cash > 0 ? '+' : '−') + E.money(r.cash - b)); } if (x.line != null) { const k = E.rollAt(r, x.line); E.add(r, k); out.push('New on your résumé: ' + C.LINE[k].n); } if (x.bag) { const c = E.addBag(r); if (c) out.push('You will carry this around: ' + C.LINE[c.id].n); } if (x.pay) { r.pay *= x.pay; out.push('Salary ' + (x.pay > 1 ? '+' : '−') + Math.round(Math.abs(x.pay - 1) * 100) + '%'); }
  if (x.tag) { const c = pick(r, r.res.filter(c => !C.LINE[c.id].bag && !c.t)) || r.res[0], T = Object.keys(C.TAG).filter(k => !C.LINE[c.id].tags.includes(k)); if (T.length) { c.t = pick(r, T); out.push(C.LINE[c.id].n + ' now also counts as ' + C.TAG[c.t].toLowerCase()); } } if (x.lead) r.lead = 1; if (I) { const p = I.p; if (x.up) I.p = Math.max(1, I.p * (1 + x.up / 100)); if (x.add) I.p = Math.max(0, I.p + x.add); if (Math.abs(I.p - p) >= .5) out.push((I.p > p ? '+' : '−') + Math.round(Math.abs(I.p - p)) + '%'); if (x.vibe) { const v = I.vibe; I.vibe = clamp(v + x.vibe, 0, 5); if (I.vibe !== v) out.push((I.vibe > v ? '+' : '−') + Math.abs(I.vibe - v) + ' vibe'); } } return out; };
E.rollAt = (r, q) => { const p = Object.keys(C.LINE).filter(k => C.LINE[k].r === q), f = p.filter(k => !r.res.some(c => c.id === k)); return pick(r, f.length ? f : p); };
E.choose = (r, i) => { const v = r.ev, o = v && C.EVENTS[v.id].o[i]; if (!o || v.done || (o.cost && r.cash < o.cost)) return null; if (o.cost) r.cash -= o.cost; const ok = o.p == null || hit(r, o.p), x = ok ? o.y : o.n; v.done = 1; v.pick = i; v.ok = ok; v.sure = o.p == null; v.word = x ? x.word : ''; v.p0 = r.I ? r.I.p : 0; v.fx = apply(r, x); if (o.owe) { r.owe = Object.assign({}, o.owe); v.word = 'You will find out next time.'; } if (r.lead) { r.lead = 0; r.lead1 = 1; } return v; };
E.endEvent = r => { const b = r.ev.back; r.ev = null; r.phase = b; if (r.lead1 && b === 'board') { r.lead1 = 0; const o = r.board[r.board.length - 1]; o.lv = r.job >= 11 ? r.job + 1 : Math.min(11, Math.max(0, r.job + 2)); o.easy = 1; o.done = 0; } };
// A promise comes due.
E.due = r => { const w = r.owe; if (r.phase !== 'promise' || !w) return null; const ok = hit(r, w.p), x = ok ? w.y : w.n, p0 = r.I.p, fx = apply(r, x); r.owe = null; r.due = { w, ok, word: x.word, fx, p0, p: r.I.p }; return r.due; };
E.afterDue = r => { const w = r.due.w; r.due = null; if (w.at === 'start') { r.phase = 'interview'; ask(r); } else r.phase = decideNext(r); };

// ---------- The interview ----------
const ask = r => {
  const I = r.I, K = Object.keys(C.QKIND), w = K.reduce((a, k) => a + C.QKIND[k].w, 0); let q = E.next(r) * w, kind = 'open'; if (I.q > 0 && !(r.first && r.sent < 2)) for (const k of K) { q -= C.QKIND[k].w; if (q < 0) { kind = k; break; } }
  const T = C.Q[kind], fresh = T.map((_, i) => kind + i).filter(k => !I.seen.includes(k)), id = pick(r, fresh.length ? fresh : T.map((_, i) => kind + i)); I.seen.push(id); I.kind = kind; I.qi = +id.slice(kind.length);
  const st = ['h', 's']; if (E.open(r, 'bull') && !E.cond(r).nobull) st.push('b'); if (E.sum(r, 'four')) st.push(pick(r, st)); const pool = r.res.map(c => c.u);
  I.cards = st.map(s => { const from = s === 'b' ? pool : pool.filter(u => !C.LINE[E.card(r, u).id].bag), u = pick(r, from.length ? from : pool); pool.splice(pool.indexOf(u), 1); return { u, s }; });
};
// Exactly what an answer can do: y, g, n, o, r in %, plus what it adds or costs.
E.odds = (r, I, c) => bend(r, Object.assign({ shrug: 0 }, C.STYLE[c.s]), { r, co: I.co, I, s: c.s, q: I.q, bag: C.LINE[E.card(r, c.u).id].bag, safe: r.first && r.sent < 2 && !I.q }, I.fit);
E.answer = (r, i) => {
  const I = r.I; if (r.phase !== 'interview' || !I.cards || !I.cards[i]) return null; const c = I.cards[i], o = E.odds(r, I, c), at = E.next(r) * 100, p0 = I.p, v0 = I.vibe; let res = land(o, at), saved = 0; I.q++; if (res === 'r' && E.sum(r, 'save') && !I.used) { I.used = 1; saved = 1; res = 'o'; }
  if (res === 'y') { I.p += o.gain * 2; I.vibe += 2; } else if (res === 'g') { I.p += o.gain; I.vibe += 1; } else if (res === 'n') I.p += o.shrug; else if (res === 'o') { I.p = Math.max(0, I.p - o.lose); if (!E.sum(r, 'keep')) I.vibe = v0 >= 5 ? 2 : v0 - 2; }
  const ok = res === 'y' || res === 'g'; I.run = ok ? (I.run || 0) + 1 : 0; I.sore = res === 'o' ? 1 : 0; if (res === 'o') I.awk = (I.awk || 0) + 1; /* in a row, still smarting, and how often it went wrong */ if (ok && c.s === 'h' && E.sum(r, 'hvibe')) I.vibe++; I.vibe = clamp(I.vibe, 0, 5); if (c.s === 'b') { r.lies++; I.lied++; if (ok) I.bs++; }
  I.last = { res, s: c.s, id: E.card(r, c.u).id, from: p0, to: I.p, at, v0, saved }; I.log.push(res); r.best = Math.max(r.best, I.p); if (res === 'r') { r.thrown++; close(r, 'thrown'); } else if (I.q >= E.MAXQ) I.cards = null; /* time is up: all that is left is to leave */ else { ask(r); if (r.sent > 2 && !I.mid && I.q > 0 && E.maybe(r, 'mid')) I.mid = 1; } return I.last;
};
// Every job you have had, for the résumé. h = which hire it was, so lines can be listed under the job they came from.
const log = E.logJob = (r, name) => { const p = r.past = r.past || [], l = p[p.length - 1]; if (l) l.to = r.age; if (r.job >= 0) p.push({ lv: r.job, name, from: r.age, h: r.hires }); };
const close = (r, o) => { const I = r.I; r.board[I.i].done = o === 'thrown' ? 2 : 1; r.wk += 2; const left = r.board.filter(x => !x.done); if (o !== 'yes' && left.length && !r.filled) { r.filled = 1; pick(r, left).done = 3; } /* someone else got one of the others meanwhile */ r.last = { o, p: I.p, name: I.name, lv: I.lv, co: I.co, q: I.q, lied: I.lied, fit: I.fit }; r.phase = 'result'; };

// ---------- One reference, then they decide ----------
E.leave = r => { const I = r.I; if (r.phase !== 'interview' || !I.q) return false; r.phase = r.owe && r.owe.at === 'end' && I.p < 100 ? 'promise' : decideNext(r); return true; };
const decideNext = r => E.open(r, 'refs') && r.I.p < 100 && r.I.p > 0 ? 'refs' : 'verdict';
E.refP = (r, k) => Math.min(99, C.REF[k].p );
E.call = (r, k) => { if (r.phase !== 'refs') return null; let ok = null; if (k) { const f = C.REF[k]; ok = hit(r, E.refP(r, k)); r.I.p = Math.max(1, r.I.p * (1 + (ok ? f.up : -f.down) / 100)); } r.phase = 'verdict'; return ok; };
// What they offer when you leave above 100%: that many times the salary, up to a point.
E.cap = r => E.sum(r, 'full') ? 8 : 4; E.mult = (r, p) => clamp(1 + (p / 100 - 1) * (E.sum(r, 'over') ? 2 : 1), 1, E.cap(r));
E.verdict = r => { if (r.phase !== 'verdict') return null; const p = clamp(r.I.p, 0, 100), roll = E.next(r) * 100, ok = roll < p; r.ps.push(p / 100); close(r, ok ? 'yes' : 'no'); r.last.roll = roll; if (ok) { r.ys++; r.practice = 0; r.last.mult = E.mult(r, r.last.p); } else { r.nos++; r.practice = Math.min(10, r.practice + 2); } return r.last; };
E.proceed = r => { const l = r.last; if (l.o !== 'yes') { r.I = null; r.phase = 'board'; E.maybe(r, 'fail'); return; } r.pay = E.offer(r, l, l.fit) / E.payOf(l.lv) * l.mult; r.job = l.lv; r.hires++; r.injob = 0; r.gone = C.CO[l.co].coin && hit(r, 30) ? 1 : 0; const D = r.res.findIndex(c => c.id === 'dad'); if (D >= 0) r.res.splice(D, 1); r.offer = E.choices(r, C.FIT[l.fit].up); log(r, l.name); r.post = E.like(r); r.phase = 'learn'; };

// ---------- What you take away from a job: choose one ----------
const rw = j => j < 2 ? [70, 28, 2, 0] : j < 5 ? [42, 46, 11, 1] : j < 8 ? [18, 50, 28, 4] : [8, 38, 42, 12];
E.rar = (r, w) => { let q = E.next(r) * 100; for (let i = 0; i < 4; i++) { q -= w[i]; if (q < 0) return i; } return 0; };
E.rollLine = (r, not = [], up = 0) => { for (let g = 0; g < 80; g++) { const q = Math.min(3, Math.max(up, E.fx(r, 'rare'), E.rar(r, rw(r.job)))), p = Object.keys(C.LINE).filter(k => C.LINE[k].r === q && !not.includes(k) && !r.res.some(c => c.id === k)); if (p.length) return pick(r, p); if (g > 50) up = 0; } const p = Object.keys(C.LINE).filter(k => C.LINE[k].r != null && !not.includes(k)); return pick(r, p); };
E.choices = (r, up = 0) => { const o = []; for (let i = 0; i < 3 + r.taste; i++) o.push(E.rollLine(r, o, i === 0 ? up : 0)); return o; }; // a job that was out of your league always has one rare thing to teach
E.stay = r => Math.max(1, E.STAY + E.sum(r, 'stay'));
// First you do the job, for years. Then you see what you picked up.
E.work = r => { if (r.phase !== 'learn' || r.worked) return null; const y = r.quick || r.gone ? 1 : E.stay(r), g = r.gone, $ = earn(r, y); if (g) r.pay = Math.min(r.pay, .5); r.quick = r.gone = 0; r.worked = { y, $, g }; return r.worked; };
E.learn = (r, i) => { if (r.phase !== 'learn' || !r.offer[i]) return null; const w = r.worked || E.work(r); E.add(r, r.offer[i]); r.offer = null; r.worked = null; E.go(r); return w; };
E.takeWaived = r => { r.job++; r.hires++; r.waived = (r.waived || 0) + 1; r.pay = 1; r.injob = 0; r.quick = 1; r.offer = E.choices(r); log(r, 'A friend of the family'); r.post = E.like(r); r.phase = 'learn'; };

// ---------- Posting about it. The one thing in the game with hidden odds: nobody knows how the algorithm works ----------
E.like = r => { const viral = E.next(r) < C.VIRAL, x = E.next(r); return { viral, n: viral ? Math.round(8000 * Math.pow(150, x)) : 3 + Math.floor(x * x * 40), t: Math.floor(E.next(r) * C.POSTS.length) }; };
E.posted = (r, yes) => { const p = r.post, l = (r.past || [])[(r.past || []).length - 1]; if (!p) return null; if (yes && p.viral && l) l.likes = p.n; r.post = null; return p; };

// ---------- Spending money ----------
E.stock = r => { const P = []; for (let i = 0; i < 3; i++) P.push(E.rollLine(r, P)); const R = Object.keys(C.REF).filter(k => C.REF[k].$ && !r.refs.includes(k)); r.shop = { lines: P, ref: R.length && E.open(r, 'refs') ? pick(r, R) : null, got: null, rolls: 0 }; };
E.rollCost = r => 3 * ((r.shop.rolls || 0) + 1); // looking around costs more every time, until next year
E.lineCost = k => [6, 11, 19, 32][C.LINE[k].r || 0]; E.cutCost = r => 2 + 2 * r.cuts;
E.buy = (r, kind, v) => { const s = r.shop, pay = $ => r.cash >= $ && (r.cash -= $, true); if (!s) return false;
  if (kind === 'line') { if (s.got || !s.lines.includes(v) || !pay(E.lineCost(v))) return false; s.got = v; E.add(r, v); return true; }
  if (kind === 'roll') { if (s.got || !pay(E.rollCost(r))) return false; const P = []; for (let i = 0; i < 3; i++) P.push(E.rollLine(r, s.lines.concat(P))); s.lines = P; s.rolls = (s.rolls || 0) + 1; return true; }
  if (kind === 'ref') { if (!s.ref || !pay(C.REF[s.ref].$)) return false; r.refs.push(s.ref); s.ref = null; return true; } if (kind === 'cut') { const i = r.res.findIndex(c => c.u === +v); if (i < 0 || r.res.length <= 4 || !pay(E.cutCost(r))) return false; r.res.splice(i, 1); r.cuts++; return true; } };

// ---------- The end ----------
// Every $250K earned leaves 1 wealth, up to a point: after that, most of it goes to yachts and lawyers.
E.saved = $ => { const x = $ / 25; return x <= 60 ? x : 60 * Math.sqrt(x / 60); };
E.wealth = r => { const n = r.job + 1, v = Math.min(n, r.waived || 0); let w = 3 + (n * (n + 3) - v * (v + 3)) / 2 + Math.floor(E.saved(r.earned)) + E.kids(r.fund || 0); if (r.won) w += 60 + Math.max(0, Math.floor((r.end - r.wonAt) / 2)); if (r.job > 11) w += (r.job - 11) * 14; return Math.max(1, Math.round(w * C.ECO[r.eco].w * (1 + .15 * r.estate))); };
E.luck = r => { let d = [1]; for (const p of r.ps) { const n = Array(d.length + 1).fill(0); d.forEach((q, i) => { n[i] += q * (1 - p); n[i + 1] += q * p; }); d = n; } let a = 0; for (let i = 0; i < r.ys; i++) a += d[i]; return a + (d[r.ys] || 0) / 2; };
E.inhCost = (m, k) => { const l = E.lv(m, k); return l >= C.INH[k].max ? null : C.INH[k].c[l]; }; E.inherit = (m, k) => { const c = E.inhCost(m, k); if (c == null || m.wealth < c) return false; m.wealth -= c; m.inh[k] = E.lv(m, k) + 1; return true; };
E.accrue = (m, now) => { const r = C.FUND[E.lv(m, 'fund')], dt = Math.min(86400e3, Math.max(0, now - (m.t || now))); m.t = now; const g = r * dt / 3600e3; m.wealth += g; return g; };
E.newMeta = () => ({ v: 6, wealth: 0, inh: {}, runs: 0, best: -1, wins: 0, eco: 0, ecoMax: 0, ach: {}, t: 0, set: { snd: 1, spd: 1 }, births: {}, story: {}, tips: {}, unl: null, heir: [] });
root.E = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
