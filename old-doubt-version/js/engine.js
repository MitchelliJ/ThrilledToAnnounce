// Pure game rules. No DOM. odds() decides what an answer can do, answer() rolls exactly that,
// and the cards on screen, the tests and the bots all read the same odds().
(function (root) {
const C = typeof module !== 'undefined' ? require('./content.js') : root.C;
const E = {};
E.next = o => { let t = (o.rng = (o.rng + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = E.pick = (o, a) => a[Math.floor(E.next(o) * a.length)], hit = (o, pct) => E.next(o) * 100 < pct, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
E.lv = (m, k) => (m.inh && m.inh[k]) || 0; E.has = (r, k) => r.perks.includes(k); E.open = (o, f) => !o.unl || !!o.unl[f];
E.SLOTS = 6; E.START = 22; E.STAY = 5; E.LINES = lv => lv >= 8 ? 5 : lv >= 4 ? 4 : 3;
E.title = i => i < 0 ? 'Unemployed' : i < 12 ? C.JOBS[i] : C.ENDLESS[Math.min(i - 12, C.ENDLESS.length - 1)];
E.cond = r => C.COND[r.cond] || {};
E.unlock = (m, r) => { if (!m.unl) return []; const n = Object.keys(C.UNLOCK).filter(f => { const u = C.UNLOCK[f]; return !m.unl[f] && (u.a ? r.sent >= u.a : r.hires >= u.j || r.age - E.START >= 9 * u.j); }).slice(0, 1); for (const f of n) m.unl[f] = 1; r.unl = Object.assign({}, m.unl); return n; }; // never two new things at once

// ---------- A life ----------
E.condOdds = (m, cls = E.lv(m, 'family')) => { const o = {}; let t = 0; for (const k in C.COND) { const c = C.COND[k]; if (cls < (c.min || 0) || cls > (c.max == null ? 9 : c.max) || (c.need && !E.open(m, c.need))) continue; o[k] = c.w * Math.pow(c.g > 0 ? 1.3 : c.g < 0 ? .7 : 1, cls); t += o[k]; } for (const k in o) o[k] /= t; return o; };
E.newRun = (m, eco, seed, cond) => {
  const l = k => E.lv(m, k), first = !!(m.unl && !m.runs);
  const r = { rng: seed == null ? (Math.random() * 4294967296) | 0 : seed | 0, eco, age: E.START, wk: 0, end: 65 + 3 * l('years'), job: -1, hires: 0, injob: 0, pay: 1, cash: 5 * l('trust'), res: [], uid: 0, perks: [], refs: ['mum', 'mate', 'land'], cls: l('family'), calm: l('calm'), waive: l('waive'), taste: l('taste'), estate: l('estate'), unl: m.unl ? Object.assign({}, m.unl) : null, first, phase: 'birth',
    board: null, I: null, sent: 0, thrown: 0, nos: 0, lies: 0, earned: 0, best: 0, ps: [], ys: 0, cuts: 0, practice: 0 };
  C.START.forEach(k => E.add(r, k)); if (l('school') > 0) E.add(r, 'course'); if (l('school') > 1) E.add(r, 'tie'); if (l('school') > 2) E.add(r, 'degree'); if (l('spoon')) E.add(r, 'nepo'); if (l('god') > 0) r.refs.unshift('uncle'); if (l('god') > 1) r.refs.unshift('dad');
  if (first) cond = null; if (cond === undefined) { const o = E.condOdds(m); let q = E.next(r); for (const k in o) { cond = k; r.condP = o[k]; q -= o[k]; if (q < 0) break; } }
  if (cond) { const c = C.COND[cond]; r.cond = cond; r.age += c.age || 0; r.cash += c.cash || 0; (c.add || []).forEach(k => E.add(r, k)); for (let i = 0; i < (c.bags || 0); i++) E.addBag(r); if (c.ref) r.refs.push(c.ref); } return r;
};
E.add = (r, id) => { const c = { u: ++r.uid, id }; r.res.push(c); return c; };
E.addBag = r => { const h = r.res.map(c => c.id), p = C.BAGS.filter(k => !h.includes(k)); return p.length ? E.add(r, pick(r, p)) : null; };
E.card = (r, u) => r.res.find(c => c.u === u);
// How impressive a line is. Baggage only counts when it is dressed up.
E.worth = (r, c, style) => { const L = C.LINE[c.id]; let v = L.v + (c.g || 0); if (E.has(r, 'modest') && v <= 7 && !L.bag) v += 5; if (L.bag) { if (E.has(r, 'vuln')) v *= 3; else if (style === 'h') v = 0; } return v; };

// ---------- This year's openings ----------
E.payOf = lv => lv < 0 ? 1 : lv < 12 ? C.PAY[lv] : C.PAY[11] + 20 * (lv - 11);
E.need = (r, o) => (o.lv < 12 ? C.NEED[o.lv] : C.NEED[11] * Math.pow(1.5, o.lv - 11)) * C.CO[o.co].want * C.ECO[r.eco].s * (1 - r.practice / 100) * (o.easy ? .5 : 1);
E.newBoard = r => { const cos = Object.keys(C.CO).filter(k => k !== 'start' || E.open(r, 'bull')), n = 3 - (C.ECO[r.eco].n1 || 0), up = [1, 1, E.next(r) < .65 ? 2 : 1].slice(0, n); r.board = up.map(u => { const co = cos.splice(Math.floor(E.next(r) * cos.length), 1)[0]; return { lv: Math.max(0, r.job + u), co, name: pick(r, C.CO[co].n) }; }); if (r.job < 0) r.board.forEach((o, i) => { o.lv = i === 2 ? 1 : 0; }); if (r.job < 11) r.board.forEach(o => { o.lv = Math.min(11, o.lv); }); if (r.first && !r.sent) r.board[0] = { lv: 0, co: 'plain', name: 'Dobbs & Son' }; };
E.salary = r => Math.max(1, Math.round(E.payOf(r.job) * r.pay)) + (E.has(r, 'hustle') ? 3 : 0);
const earn = (r, y) => { const $ = E.salary(r) * y; r.cash += $; r.earned += $; r.age += y; r.injob += y; return $; };
E.go = r => { r.wk = 0; r.filled = 0; r.asked = 0; r.I = null; if (r.age >= r.end) { r.phase = 'retire'; return; } if (r.hires < r.waive && r.job < 11) { r.phase = 'waived'; return; } E.newBoard(r); E.stock(r); r.phase = 'board'; };
E.nextYear = r => { const $ = earn(r, 1); E.go(r); if (r.phase === 'board' && r.sent > 1) E.maybe(r, 'year'); return $; };

// ---------- The letter: one roll from your résumé. It sets where the interview starts ----------
E.gain = r => (E.cond(r).gain || 1) * (E.has(r, 'plural') ? 1.4 : 1) * (E.has(r, 'name') ? 2 : 1);
E.scoreLetter = (r, us) => { const cs = us.map(u => E.card(r, u)), n = {}; let sum = 0, wild = 0; cs.forEach(c => { const L = C.LINE[c.id]; if (!L.bag || E.has(r, 'vuln')) sum += E.worth(r, c, 'h'); if (L.wild) wild++; else n[c.id] = (n[c.id] || 0) + 1; }); const a = Object.values(n).sort((x, y) => y - x); if (wild) a[0] = (a[0] || 0) + wild; const t = a[0] || 0, m = t >= 5 ? 5 : t >= 4 ? 4 : t === 3 ? 3 : t === 2 ? (a[1] >= 2 ? 22 : 2) : 0, x = m ? C.MATCH[m] * (E.has(r, 'brand') ? 1.5 : 1) : 1; return { sum, m, x, v: sum * x * E.gain(r) * (E.has(r, 'foot') ? 1.5 : 1) }; };
E.LETTER = .8; // a letter counts for a bit less than saying it to their face
E.write = (r, i) => {
  const o = r.board[i]; if (!o || o.done) return false; const pool = r.res.map(c => c.u), us = []; for (let k = 0; k < E.LINES(o.lv) && pool.length; k++) us.push(pool.splice(Math.floor(E.next(r) * pool.length), 1)[0]);
  const s = E.scoreLetter(r, us), need = E.need(r, o), fa = C.CLASS[r.cls].fa / C.ECO[r.eco].s, p = Math.min(90, fa + 100 * E.LETTER * s.v / need); r.sent++; us.forEach(u => { const c = E.card(r, u); if (C.LINE[c.id].grow) c.g = (c.g || 0) + C.LINE[c.id].grow; });
  r.I = { i, lv: o.lv, co: o.co, name: o.name, need, lines: us, m: s.m, x: s.x, fa, start: p, p, doubt: 0, q: 0, good: 0, roll: 0, used: 0, seen: [], lied: 0, log: [], last: null }; r.phase = 'letter'; return r.I;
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
  if (x.cash) { const b = r.cash; r.cash = Math.max(0, r.cash + x.cash); if (r.cash !== b) out.push((x.cash > 0 ? '+$' : '−$') + Math.abs(r.cash - b)); } if (x.line != null) { const k = E.rollAt(r, x.line); E.add(r, k); out.push('New on your résumé: ' + C.LINE[k].n); } if (x.bag) { const c = E.addBag(r); if (c) out.push('You will carry this around: ' + C.LINE[c.id].n); } if (x.pay) { r.pay *= x.pay; out.push('Salary ' + (x.pay > 1 ? '+' : '−') + Math.round(Math.abs(x.pay - 1) * 100) + '%'); }
  if (x.polish) { const c = pick(r, r.res.filter(c => !C.LINE[c.id].bag)); c.g = (c.g || 0) + x.polish; out.push(C.LINE[c.id].n + ' is ' + x.polish + ' more impressive'); } if (x.lead) r.lead = 1; if (I) { const p = I.p; if (x.up) I.p = Math.max(1, I.p * (1 + x.up / 100)); if (x.add) I.p = Math.max(0, I.p + x.add); if (Math.abs(I.p - p) >= .5) out.push((I.p > p ? '+' : '−') + Math.round(Math.abs(I.p - p)) + '%'); if (x.doubt) { I.doubt = Math.max(0, I.doubt + x.doubt); out.push((x.doubt > 0 ? '+' : '−') + Math.abs(x.doubt) + '% doubt'); } if (x.roll) { I.roll = 1; out.push('You are on a roll'); } } return out; };
E.rollAt = (r, q) => pick(r, Object.keys(C.LINE).filter(k => C.LINE[k].r === q));
E.choose = (r, i) => { const v = r.ev, o = v && C.EVENTS[v.id].o[i]; if (!o || v.done || (o.cost && r.cash < o.cost)) return null; if (o.cost) r.cash -= o.cost; const ok = o.p == null || hit(r, o.p), x = ok ? o.y : o.n; v.done = 1; v.pick = i; v.ok = ok; v.sure = o.p == null; v.word = x ? x.word : ''; v.p0 = r.I ? r.I.p : 0; v.fx = apply(r, x); if (o.owe) { r.owe = Object.assign({}, o.owe); v.word = 'You will find out next time.'; } if (r.lead) { r.lead = 0; r.lead1 = 1; } return v; };
E.endEvent = r => { const b = r.ev.back; r.ev = null; r.phase = b; if (r.lead1 && b === 'board') { r.lead1 = 0; const o = r.board[r.board.length - 1]; o.lv = r.job >= 11 ? r.job + 1 : Math.min(11, Math.max(0, r.job + 2)); o.easy = 1; o.done = 0; } };
// A promise comes due.
E.due = r => { const w = r.owe; if (r.phase !== 'promise' || !w) return null; const ok = hit(r, w.p), x = ok ? w.y : w.n, p0 = r.I.p, fx = apply(r, x); r.owe = null; r.due = { w, ok, word: x.word, fx, p0, p: r.I.p }; return r.due; };
E.afterDue = r => { const w = r.due.w; r.due = null; if (w.at === 'start') { r.phase = 'interview'; ask(r); } else r.phase = decideNext(r); };

// ---------- The interview ----------
const ask = r => {
  const I = r.I, K = Object.keys(C.QKIND), w = K.reduce((a, k) => a + C.QKIND[k].w, 0); let q = E.next(r) * w, kind = 'open'; if (I.q > 0 && !(r.first && r.sent < 2)) for (const k of K) { q -= C.QKIND[k].w; if (q < 0) { kind = k; break; } }
  const T = C.Q[kind], fresh = T.map((_, i) => kind + i).filter(k => !I.seen.includes(k)), id = pick(r, fresh.length ? fresh : T.map((_, i) => kind + i)); I.seen.push(id); I.kind = kind; I.qi = +id.slice(kind.length);
  const st = ['h', 's']; if (E.open(r, 'bull') && !E.cond(r).nobull) st.push('b'); if (E.has(r, 'four')) st.push(pick(r, st)); const pool = r.res.map(c => c.u);
  I.cards = st.map(s => { const from = s === 'b' || E.has(r, 'vuln') ? pool : pool.filter(u => !C.LINE[E.card(r, u).id].bag), u = pick(r, from.length ? from : pool); pool.splice(pool.indexOf(u), 1); return { u, s }; });
};
// Exactly what an answer can do, in % : great, good, bad (awkward), end (thrown out). They add up to 100.
E.odds = (r, I, c) => {
  const S = C.STYLE[c.s], Q = C.QKIND[I.kind], co = C.CO[I.co], cd = E.cond(r); let risk = S.risk + I.doubt + ((Q.risk && Q.risk[c.s]) || 0) + (Q.all || 0) + (co.all || 0) + (c.s === 'b' ? (E.has(r, 'tongue') ? -9 : 0) + (cd.bull || 0) : 0);
  if (I.roll || (E.has(r, 'small') && I.q < 2) || (r.first && r.sent < 2 && !I.q)) risk = 0; risk = clamp(risk, 0, 92); let end = risk * S.end, bad = risk - end; if (E.has(r, 'last') && !I.used) { bad += end; end = 0; }
  const great = (100 - risk) * clamp(12 + (co.bril || 0) + (cd.bril || 0) + (E.has(r, 'charm') ? 12 : 0), 0, 80) / 100;
  let v = E.worth(r, E.card(r, c.u), c.s) * S.m * ((Q.m && Q.m[c.s]) || 1) * (Q.gain || 1) * ((co.m && co.m[c.s]) || 1) * E.gain(r); if (c.s === 'h') v *= (E.has(r, 'face') ? 2 : 1) * (cd.nobull ? 1.6 : 1); if (c.s === 's' && E.has(r, 'spin')) v *= 1.4; if (c.s === 'b' && E.has(r, 'vision')) v *= 1.4; if (E.has(r, 'thrive') && I.doubt >= 25) v *= 1.6; if (E.has(r, 'over') && I.p >= 100) v *= 2;
  const up = 100 * v / I.need; return { great, good: 100 - risk - great, bad, end, up, up2: up * 2, down: E.has(r, 'recover') ? 0 : Math.min(I.p, Math.max(4, up * .6)) };
};
E.doubtOf = (r, I, s) => Math.max(1, C.STYLE[s].doubt - (C.CO[I.co].slow || 0) - (E.cond(r).slow || 0) - r.calm - (E.has(r, 'water') ? 2 : 0));
E.answer = (r, i) => {
  const I = r.I; if (r.phase !== 'interview' || !I.cards[i]) return null; const c = I.cards[i], o = E.odds(r, I, c), q = E.next(r) * 100, res = q < o.great ? 'great' : q < o.great + o.good ? 'good' : q < o.great + o.good + o.bad ? 'bad' : 'end', p0 = I.p, L = C.LINE[E.card(r, c.u).id]; I.q++; I.roll = 0;
  if (res === 'great') I.p += o.up2; else if (res === 'good') I.p += o.up; else if (res === 'bad') { I.p = Math.max(0, I.p - o.down); if (E.has(r, 'last') && !I.used && q >= 100 - (o.bad) * C.STYLE[c.s].end) I.used = 1; }
  if (L.grow) { const k = E.card(r, c.u); k.g = (k.g || 0) + L.grow; } if (c.s === 'b') { r.lies++; I.lied++; }
  I.doubt += E.doubtOf(r, I, c.s); if (res === 'great' || res === 'good') { if (E.open(r, 'roll') && ++I.good >= (E.has(r, 'roll') ? 2 : 3)) { I.good = 0; I.roll = 1; } } else I.good = 0;
  I.last = { res, s: c.s, id: L === undefined ? '' : E.card(r, c.u).id, from: p0, to: I.p }; I.log.push(res); r.best = Math.max(r.best, I.p); if (res === 'end') { r.thrown++; close(r, 'thrown'); } else { ask(r); if (r.sent > 2 && !I.mid && I.q > 0 && E.maybe(r, 'mid')) I.mid = 1; } return I.last;
};
const close = (r, o) => { const I = r.I; r.board[I.i].done = o === 'thrown' ? 2 : 1; r.wk += 2; const left = r.board.filter(x => !x.done); if (o !== 'yes' && left.length && !r.filled) { r.filled = 1; pick(r, left).done = 3; } /* someone else got one of the others meanwhile */ r.last = { o, p: I.p, name: I.name, lv: I.lv, co: I.co, q: I.q, lied: I.lied }; r.phase = 'result'; };

// ---------- One reference, then they decide ----------
E.leave = r => { const I = r.I; if (r.phase !== 'interview' || !I.q) return false; r.phase = r.owe && r.owe.at === 'end' && I.p < 100 ? 'promise' : decideNext(r); return true; };
const decideNext = r => E.open(r, 'refs') && r.I.p < 100 && r.I.p > 0 ? 'refs' : 'verdict';
E.refP = (r, k) => Math.min(99, C.REF[k].p + (E.has(r, 'burner') ? 15 : 0));
E.call = (r, k) => { if (r.phase !== 'refs') return null; let ok = null; if (k) { const f = C.REF[k]; ok = hit(r, E.refP(r, k)); r.I.p = Math.max(1, r.I.p * (1 + (ok ? f.up : -f.down) / 100)); } r.phase = 'verdict'; return ok; };
E.verdict = r => { if (r.phase !== 'verdict') return null; const p = clamp(r.I.p, 0, 100), roll = E.next(r) * 100, ok = roll < p; r.ps.push(p / 100); close(r, ok ? 'yes' : 'no'); r.last.roll = roll; if (ok) { r.ys++; r.practice = 0; r.last.skip = r.last.p >= 200 && (r.job >= 11 || r.last.lv < 11) ? 1 : 0; r.last.mult = clamp(r.last.p / 100, 1, 3); } else { r.nos++; r.practice = Math.min(30, r.practice + 3); } return r.last; };
E.proceed = r => { const l = r.last; if (l.o !== 'yes') { r.I = null; r.phase = 'board'; E.maybe(r, 'fail'); return; } r.job = l.lv + l.skip; r.hires++; r.injob = 0; r.pay = C.CO[l.co].pay * l.mult; r.gone = C.CO[l.co].coin && hit(r, 30) ? 1 : 0; const D = r.res.findIndex(c => c.id === 'dad'); if (D >= 0) r.res.splice(D, 1); r.offer = E.choices(r); r.phase = 'learn'; };

// ---------- What you take away from a job: choose one ----------
const rw = j => j < 2 ? [70, 28, 2, 0] : j < 5 ? [42, 46, 11, 1] : j < 8 ? [18, 50, 28, 4] : [8, 38, 42, 12];
E.rar = (r, w) => { let q = E.next(r) * 100; for (let i = 0; i < 4; i++) { q -= w[i]; if (q < 0) return i; } return 0; };
E.rollLine = (r, not = []) => { for (let g = 0; g < 60; g++) { const q = E.rar(r, rw(r.job)), p = Object.keys(C.LINE).filter(k => C.LINE[k].r === q && !not.includes(k)); if (p.length) return pick(r, p); } return 'sheet'; };
E.rollPerk = (r, not = []) => { for (let g = 0; g < 60; g++) { const q = E.rar(r, rw(r.job)), p = Object.keys(C.PERK).filter(k => C.PERK[k].r === q && !E.has(r, k) && !not.includes(k) && (!C.PERK[k].need || E.open(r, C.PERK[k].need))); if (p.length) return pick(r, p); } return null; };
E.choices = r => { const o = []; for (let i = 0; i < 3 + r.taste; i++) o.push(E.rollLine(r, o)); return o; };
E.stay = r => Math.max(1, E.STAY - (E.has(r, 'hopper') ? 1 : 0));
E.learn = (r, i) => { if (r.phase !== 'learn' || !r.offer[i]) return null; E.add(r, r.offer[i]); r.offer = null; let y = r.quick ? 1 : E.stay(r); if (r.gone) y = 1; r.quick = 0; const $ = earn(r, y); if (r.gone) { r.pay = Math.min(r.pay, .5); } const g = r.gone; r.gone = 0; E.go(r); return { y, $, g }; };
E.takeWaived = r => { r.job++; r.hires++; r.waived = (r.waived || 0) + 1; r.pay = 1; r.injob = 0; r.quick = 1; r.offer = E.choices(r); r.phase = 'learn'; };

// ---------- Asking for a raise: keep pushing, or take what you have ----------
E.canRaise = r => r.phase === 'board' && E.open(r, 'raise') && r.job >= 0 && r.injob >= 2 && !r.asked;
E.raiseP = (r, s) => clamp(C.RAISE[s].p + Math.min(15, 4 * (r.injob - 2)) + (E.has(r, 'haggle') ? 10 : 0), 5, 97);
E.raise = r => { if (!E.canRaise(r)) return false; r.asked = 1; r.ask = { s: 0, up: 0, last: null }; r.phase = 'raise'; return true; };
E.push = r => { const a = r.ask; if (r.phase !== 'raise' || a.over || a.s >= C.RAISE.length) return null; const S = C.RAISE[a.s], ok = hit(r, E.raiseP(r, a.s)); if (ok) { a.up = S.up; a.s++; a.last = 'yes'; } else { a.over = 1; a.up = 0; a.last = S.fire && hit(r, S.fire) ? 'fired' : 'no'; if (a.last === 'fired') { r.job = Math.max(-1, r.job - 1); r.pay = 1; r.injob = 0; } } return a.last; };
E.settle = r => { const a = r.ask; if (r.phase !== 'raise') return null; if (a.up) r.pay *= 1 + a.up / 100; r.ask = null; r.phase = 'board'; if (a.last === 'fired') E.newBoard(r); return a.up; };

// ---------- Spending money ----------
E.stock = r => { const P = []; for (let i = 0; i < 3; i++) { const k = E.rollPerk(r, P); if (k) P.push(k); } const R = Object.keys(C.REF).filter(k => C.REF[k].$ && !r.refs.includes(k)); r.shop = { perks: P, line: E.rollLine(r), ref: R.length && E.open(r, 'refs') ? pick(r, R) : null, got: null }; };
E.lineCost = k => [6, 11, 20, 35][C.LINE[k].r || 0]; E.cutCost = r => 2 + 2 * r.cuts;
E.buy = (r, kind, v) => { const s = r.shop, pay = $ => r.cash >= $ && (r.cash -= $, true); if (!s) return false;
  if (kind === 'perk') { if (s.got || !s.perks.includes(v) || r.perks.length >= E.SLOTS || !pay(C.PERK[v].$)) return false; s.got = v; r.perks.push(v); return true; } if (kind === 'line') { if (!s.line || !pay(E.lineCost(s.line))) return false; E.add(r, s.line); s.line = null; return true; }
  if (kind === 'ref') { if (!s.ref || !pay(C.REF[s.ref].$)) return false; r.refs.push(s.ref); s.ref = null; return true; } if (kind === 'cut') { const i = r.res.findIndex(c => c.u === +v); if (i < 0 || r.res.length <= 5 || !pay(E.cutCost(r))) return false; r.res.splice(i, 1); r.cuts++; return true; }
  if (kind === 'sell') { const i = r.perks.indexOf(v); if (i < 0) return false; r.perks.splice(i, 1); r.cash += Math.floor(C.PERK[v].$ / 2); return true; } };

// ---------- The end ----------
E.wealth = r => { const n = r.job + 1, v = Math.min(n, r.waived || 0); let w = 3 + (n * (n + 3) - v * (v + 3)) / 2 + Math.floor(r.earned / 25); if (r.won) w += 60 + Math.max(0, Math.floor((r.end - r.wonAt) / 2)); if (r.job > 11) w += (r.job - 11) * 14; return Math.max(1, Math.round(w * C.ECO[r.eco].w * (1 + .15 * r.estate))); };
E.luck = r => { let d = [1]; for (const p of r.ps) { const n = Array(d.length + 1).fill(0); d.forEach((q, i) => { n[i] += q * (1 - p); n[i + 1] += q * p; }); d = n; } let a = 0; for (let i = 0; i < r.ys; i++) a += d[i]; return a + (d[r.ys] || 0) / 2; };
E.inhCost = (m, k) => { const l = E.lv(m, k); return l >= C.INH[k].max ? null : C.INH[k].c[l]; }; E.inherit = (m, k) => { const c = E.inhCost(m, k); if (c == null || m.wealth < c) return false; m.wealth -= c; m.inh[k] = E.lv(m, k) + 1; return true; };
E.accrue = (m, now) => { const r = C.FUND[E.lv(m, 'fund')], dt = Math.min(86400e3, Math.max(0, now - (m.t || now))); m.t = now; const g = r * dt / 3600e3; m.wealth += g; return g; };
E.newMeta = () => ({ v: 5, wealth: 0, inh: {}, runs: 0, best: -1, wins: 0, eco: 0, ecoMax: 0, ach: {}, t: 0, set: { snd: 1, spd: 1 }, births: {}, story: {}, tips: {}, unl: null });
root.E = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
