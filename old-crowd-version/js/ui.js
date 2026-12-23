{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const KEY = 'atwill.v3', OLDS = ['atwill.v2', 'atwill.v1'], calm = matchMedia('(prefers-reduced-motion: reduce)');
let M, R = null, view = 'game', busy = false, skip = false, ask = null, tab = 'inh', sel = new Set(), mails = 0;
const SPD = [1, 1.8, 3.5], SPN = ['Normal', 'Brisk', 'Frantic'];
const wait = ms => new Promise(r => { const e = performance.now() + ms / SPD[M.set.spd - 1]; (function t() { skip || performance.now() >= e ? r() : setTimeout(t, 15); })(); });
const f = n => { n = Math.round(n); if (n < 1e5) return n.toLocaleString('en-US'); const u = ['', 'K', 'M', 'B', 'T'], i = Math.min(4, Math.floor(Math.log10(n) / 3)); return (n / Math.pow(1000, i)).toPrecision(3) + u[i]; };
const sg = n => (n > 0 ? '+' : '−') + Math.abs(n), one = a => a[Math.floor(Math.random() * a.length)], an = n => (/^[aeiou]/i.test(n) ? 'an ' : 'a ') + n.toLowerCase();
const icon = id => C.LINE[id].k === 'bag' && id !== 'burn' ? 'bag' : { email: 'email' }[id] || id, ic = id => `<svg class="ic" aria-hidden="true"><use href="#s-${icon(id)}"/></svg>`;
const btn = (a, t, o = {}) => `<button type="button" data-a="${a}" ${o.v != null ? `data-v="${o.v}"` : ''} class="${o.c || ''}" ${o.off ? 'disabled' : ''} ${o.id ? `id="${o.id}"` : ''} ${o.p != null ? `aria-pressed="${o.p}"` : ''}>${t}</button>`;
const U = k => E.open(M, k);
const chips = (e, o = {}) => [e.y ? `<i class="${e.y > 0 ? 'cy' : 'cl'}">${sg(e.y)} yes</i>` : '', e.n ? `<i class="cn">${sg(e.n)} kind no</i>` : '', e.l ? `<i class="${e.l > 0 ? 'cl' : 'cy'}">${sg(e.l)} laugh</i>` : ''].join('') || (o.none || '<i class="c0">nothing</i>');
const lineFx = (id, c) => chips(R ? E.eff(R, c || { id }, 'letter', null) : { y: C.LINE[id].y, n: C.LINE[id].n2, l: C.LINE[id].l });
const kindTag = id => C.LINE[id].k === 'bag' ? '' : `<small class="kd k-${C.LINE[id].k}">${C.KIND[C.LINE[id].k]}</small>`;
const LV = ['', 'Senior ', 'Global Head of '], nm = c => (c.up ? LV[c.up] : '') + (c.up ? C.LINE[c.id].n.charAt(0).toLowerCase() + C.LINE[c.id].n.slice(1) : C.LINE[c.id].n);
const say = id => C.LINE[id].s.replace(/\*(.+?)\*/g, '<b>$1</b>');

// ---------- Save ----------
const pack = () => JSON.stringify({ M, R, view });
const save = () => { if (!ask) try { localStorage.setItem(KEY, pack()); } catch (e) {} };
const fresh = () => { M = E.newMeta(); M.unl = {}; M.t = Date.now(); R = E.newRun(M, 0); view = 'game'; };
const load = s => { const d = JSON.parse(s); if (!d || !d.M) throw 0; if (d.M.v === 3) { M = Object.assign(E.newMeta(), d.M); R = d.R || null; view = d.view || 'game'; return; } if (!(d.M.runs || d.M.wealth)) throw 0; fresh(); ask = s; };
// Older saves used different rules: refund everything they spent.
const OLDC = { auto: [6], trust: [5, 12, 25, 45, 80, 140], base: [12, 45, 140], waive: [18, 28, 45, 70, 105, 155, 230, 340, 500], god: [30, 110], tutor: [8, 20, 45, 90], friend: [10, 30, 70], fund: [15, 30, 60, 110, 190, 300, 460, 700, 1000, 1500], phone: [35, 120], net: [90, 320], poise: [15, 35, 70, 120, 200], school: [25, 75], estate: [30, 65, 130, 240, 420], taste: [40, 130], office: [160], spoon: [220] };
const oldWorth = m => { let w = m.wealth || 0; for (const k in m.inh || {}) for (let i = 0; i < m.inh[k]; i++) w += k === 'build' ? Math.round(12 * Math.pow(1.32, i)) : (OLDC[k] || [])[i] || 0; return Math.floor(w); };

// ---------- Milestones, toasts, header ----------
const toast = (h, c = '') => { const d = document.createElement('div'); d.className = 'toast ' + c; d.innerHTML = h; $('#toasts').append(d); setTimeout(() => d.classList.add('bye'), 3600); setTimeout(() => d.remove(), 4100); };
const ach = k => { if (M.ach[k]) return; M.ach[k] = 1; const a = C.ACH[k]; M.wealth += a.w; if (M.runs) { toast(`<b>${a.n}</b><span>${a.d} +${a.w} wealth</span>`, 'gold'); SND.cash(); } headUI(); };
function headUI() { $('#wealth').hidden = !M.runs; $('#wealth').innerHTML = `<b>${f(Math.floor(M.wealth))}</b> wealth`; $('#b-spd').hidden = !M.runs && !(R && R.stage > 1); $('#b-snd').textContent = M.set.snd ? 'Sound on' : 'Sound off'; $('#b-spd').textContent = SPN[M.set.spd - 1]; SND.on = !!M.set.snd; }

// ---------- The tower ----------
function towerUI() {
  const s = R ? R.stage : 0, top = Math.max(12, s + 1), hc = i => (R && U('hc') && i >= R.waive && R.hc[i]) || []; let h = '';
  for (let i = top - 1; i >= Math.max(0, top - 12); i--) { const me = R && i === s && view === 'game'; h += `<li class="${me ? 'me' : R && i < s ? 'done' : ''}"><span>${E.stageName(i)}</span>${R && i >= s && i < R.waive ? '<small>They know your family</small>' : i >= s && hc(i).length ? `<small>${hc(i).map(x => `<b title="${E.info(x).d}">${E.info(x).n}</b>`).join(', ')}</small>` : ''}${me ? you('guy', R.cls) : ''}</li>`; }
  $('#tower').innerHTML = `<div class="hud"><b>${R ? 'Aiming for: ' + E.stageName(s) : 'Not yet born'}</b><i>${Array.from({ length: 12 }, (_, i) => `<u class="${i < s ? 'd' : i === s ? 'n' : ''}"></u>`).join('')}</i></div><div class="roof"></div><ol>${h}</ol><p class="cls">Born ${C.CLASS[R ? R.cls : E.lv(M, 'family')].n.toLowerCase()}${R && R.cond && R.drawn ? ', ' + C.COND[R.cond].n.toLowerCase() : ''}</p>`;
}

// ---------- Side panels: only what has been unlocked, each foldable ----------
const isOpen = (k, d) => M.set.open && M.set.open[k] != null ? M.set.open[k] : d;
const panel = (k, t, n, h, d) => `<details class="card ${k}" data-k="${k}" ${isOpen(k, d) ? 'open' : ''}><summary><b>${t}</b><small>${n}</small></summary>${h}</details>`;
document.addEventListener('click', e => { const d = e.target.closest('summary'); if (d) setTimeout(() => { (M.set.open = M.set.open || {})[d.parentNode.dataset.k] = d.parentNode.open; save(); }); });
function resUI() {
  const j = R.phase === 'app' && R.j, in_ = u => j && (j.lines.includes(u) || (j.hand || []).includes(u) || (j.opts || []).includes(u) || (j.seat || []).includes(u)), gone = u => j && !in_(u) && j.used.includes(u);
  const row = c => `<li class="${in_(c.u) ? 'in' : gone(c.u) || c.hid ? 'gone' : ''}">${ic(c.id)}<div><b>${nm(c)}</b>${C.LINE[c.id].d ? `<span>${C.LINE[c.id].d}</span>` : ''}<p>${lineFx(c.id, c)}${kindTag(c.id)}</p>${in_(c.u) ? '<small>On the table</small>' : gone(c.u) ? '<small>Crossed out for now</small>' : c.hid ? '<small>Hidden. They look you up: +2 laugh</small>' : ''}</div></li>`;
  const good = R.res.filter(c => !E.isBag(c)), bag = R.res.filter(E.isBag);
  return panel('res', 'Your résumé', E.active(R).length + ' lines', `<ul>${good.map(row).join('')}</ul>${bag.length ? `<h3>Things you carry around</h3><ul>${bag.map(row).join('')}</ul>` : ''}`, true);
}
const perksUI = () => panel('perks', 'Perks', `${R.perks.length} of ${E.SLOTS}`, R.perks.length ? '<ul>' + R.perks.map((k, i) => { const d = C.PERK[k], off = R.j && !E.perkOn(R, R.j, k); return `<li class="r${d.r}${off ? ' off' : ''}"><b>${d.n}</b><span>${off ? 'Switched off by whoever is hiring.' : d.d}</span>${R.phase === 'shop' ? btn('sell', 'Sell for $' + Math.floor(d.$ / 2), { v: i, c: 'mini' }) : ''}</li>`; }).join('') + '</ul>' : '<p class="sm">None yet.</p>', R.perks.length > 0);
const refsUI = () => panel('refs', 'People who will vouch for you', R.refs.length, `<ul class="mrefs">${R.refs.map(k => `<li><b>${C.REF[k].n}</b><span>${C.REF[k].p} in 100</span></li>`).join('')}</ul>`, false);
function sideUI(b) {
  const on = R && view === 'game' && !ask && !b && ['app', 'result', 'gap', 'shop', 'offers', 'again', 'bonus'].includes(R.phase) && (U('rewrite') || U('resume'));
  const h = !on ? '' : resUI() + (R.cond ? `<section class="card bornas"><p><b>${C.COND[R.cond].n}.</b> ${C.COND[R.cond].d}</p></section>` : '') + (U('perk') ? perksUI() : '') + (U('refs') ? refsUI() : '');
  $('#side').innerHTML = h; document.body.dataset.side = h ? 1 : 0; document.body.dataset.tower = U('tower') && !ask && !b && (R ? R.stage || M.runs : 1) ? 1 : 0;
}

// ---------- The crowd of 100 ----------
const CLS = { y: 'y', fa: 'fa', n: 'n', s: 's', l: 'l', fu: 'fu' };
const SAYS = { letter: ['say yes', 'send a kind no', 'never answer', 'read it aloud at lunch'], int: ['say yes', 'let you down gently', 'say “we’ll be in touch”', 'tell the story at parties'], refs: ['say yes', 'let you down gently', 'stop returning calls', 'play the recording to friends'], task: ['say yes', 'thank you for the free work', 'never open the file', 'use it as an example'], dinner: ['say yes', 'call it “a lovely evening”', 'forget your name', 'do your impression at work'], board: ['vote yes', 'table the motion', 'abstain', 'laugh, on the record'] };
const says = t => SAYS[t === 'int2' ? 'int' : t], person = () => { const j = R.j; return j.name === 'Dobbs & Son' && !j.stage ? C.PEOPLE[0] : C.PEOPLE[1 + hash(j.name + j.stage + (j.type === 'int2' ? 'b' : '')) % (C.PEOPLE.length - 1)]; }, first = () => person().split(' ')[0];
const order = v => E.OUT.flatMap(k => Array(v[k]).fill(k));
let shown = null; // what the crowd looked like a moment ago, so changes can be animated
function crowdUI(v, type, hit) {
  const w = says(type), rows = [['y', v.y, w[0]], ['fa', v.fa, 'say yes because of your father'], ['n', v.n, w[1]], ['s', v.s, w[2]], ['l', v.l, w[3]], ['fu', v.fu, 'are your funeral']].filter(r => r[1] || r[0] === 'y'), old = shown ? order(shown) : order(v);
  const who = { letter: `100 ${first()}s read this. You get one.`, int: `100 ways ${first()} could feel about this. You get one.`, dinner: 'The least impressed guest decides. 100 ways that could go.', board: '100 ways the vote could go. You get one.' }[type === 'int2' ? 'int' : type] || `100 ways ${first()} could decide. You get one.`;
  return `<div class="crowdbox"><h3>${who}</h3><div class="people" id="people" role="img" aria-label="${rows.map(r => r[1] + ' ' + r[2]).join(', ')}">${old.map(k => `<svg class="${k}"><use href="#p"/></svg>`).join('')}</div>
  <ul class="legend">${rows.map(r => `<li class="${r[0]}${hit === r[0] ? ' hit' : ''}"><b>${r[1]}</b><span>${r[2]}</span><em>${shown && shown[r[0]] != null && shown[r[0]] !== r[1] && !hit ? sg(r[1] - shown[r[0]]) : ''}</em></li>`).join('')}</ul>
  ${v.alts ? `<p class="alts">${v.alts.map(a => `<b>${a[1]}</b> if ${first()} really wants someone ${C.WANTS[a[0]]}`).join(', ')}.</p>` : ''}</div>`;
}
function settleCrowd(v) { const p = $$('#people svg'), o = order(v); requestAnimationFrame(() => requestAnimationFrame(() => p.forEach((e, i) => { e.classList.remove(...E.OUT); e.classList.add(o[i] || 's'); }))); shown = v; }
const why = v => { const r = v.parts.filter(p => !p.u); return `<ul class="why">${r.map((p, i) => `<li><span>${i ? p.t : p.y < 0 ? 'The job is out of your league' : 'Anyone at all'}</span>${chips(p)}</li>`).join('')}</ul>`; };

// ---------- An application ----------
const lineBtn = (c, part, a, v, o = {}) => btn(a, `${ic(c.id)}<span class="tx">${say(c.id)}${c.up ? ` <small>(${nm(c)})</small>` : ''}</span><span class="fx">${chips(part || {})}${part && part.liked ? '<small>just what they want</small>' : part && part.on ? '<small>on the subject</small>' : ''}${part && part.skip ? '<small>not read</small>' : ''}</span>`, Object.assign({}, o, { v, c: 'ln ' + (o.c || '') }));
const Qtext = () => { const j = R.j, q = C.Q[j.topic]; return q[hash(j.name + j.step + j.topic + j.stage) % q.length]; };
function scene(v) {
  const j = R.j, part = u => v.parts.find(p => p.u === u);
  if (j.type === 'letter') return `<div class="letter"><p>Dear ${first()},</p>${j.lines.map((u, i) => { const c = E.card(R, u), can = U("rewrite"); return `<div class="lw">${lineBtn(c, part(u), 'pick', i, { c: (sel.has(i) ? 'sel' : '') + (j.lie === u ? ' lied' : ''), p: sel.has(i), off: !can })}${U('lie') && R.cond !== 'honest' && E.eff(R, c, 'letter', j).y > 0 ? btn('lie', j.lie === u ? 'Tell the truth' : 'Exaggerate', { v: u, c: 'lie' + (j.lie === u ? ' on' : '') }) : ''}</div>`; }).join('')}<p>Yours, available immediately</p></div>`;
  if (j.type === 'int' || j.type === 'int2') return `<div class="room office"><div class="ask"><div class="who">${face(person(), j.press > 14 ? -1 : j.press > 6 ? 0 : 1)}</div><div class="bubble"><p>${j.opts ? Qtext() : 'I think that is everything. Is that everything?'}</p>${j.opts ? `<small>About: <b>${C.KIND[j.topic].toLowerCase()}</b></small>` : ''}</div></div>${j.lines.length ? `<ul class="said">${j.lines.map(u => `<li>${ic(E.card(R, u).id)}${nm(E.card(R, u))} ${chips(part(u))}</li>`).join('')}</ul>` : ''}${j.opts ? `<div class="mine"><small>You could say</small>${j.opts.map((u, i) => { const t = Object.assign({}, j, { topicOf: Object.assign({}, j.topicOf, { [u]: j.topic }) }), p = E.pool(R, t, '', [...j.lines, u]).parts.find(p => p.u === u); return lineBtn(E.card(R, u), p, 'answer', i); }).join('')}</div>` : ''}</div>`;
  if (j.type === 'board') return `<div class="room board"><div class="screen"><h3>${j.opts ? `Slide ${j.step + 1}` : 'Thank you. Questions?'}</h3>${j.opts ? `<p>${say(E.card(R, j.opts[0]).id)}</p>` : ''}</div><div class="heads">${[1, 2, 3, 4, 5].map(i => face('b' + i, j.press > 5 * i ? 0 : 1)).join('')}</div></div>${j.lines.length ? `<ul class="said">${j.lines.map(u => `<li>${ic(E.card(R, u).id)}${nm(E.card(R, u))} ${chips(part(u))}</li>`).join('')}</ul>` : ''}`;
  if (j.type === 'refs') { const n = Object.keys(j.called).length; return `<ul class="phones">${R.refs.map(k => { const c = C.REF[k], d = j.called[k], p = E.callP(R, j, k); return `<li class="${d ? (d > 0 ? 'yes' : 'no') : ''}">${btn('call', `${face(k, d ? (d > 0 ? 2 : -1) : 1)}<span><b>${c.n}</b><small>${d ? (d > 0 ? '“Wonderful. Very… present.”' : '“Who?”') : c.d}</small><small class="fx">${d ? chips(d > 0 ? { y: c.y } : { l: c.l }) : `${p} in 100 ${chips({ y: c.y })} otherwise ${chips({ l: c.l })}`}</small></span>`, { v: k, off: !!d || n >= 3 })}</li>`; }).join('')}</ul>`; }
  if (j.type === 'task') return `<div class="room night"><div class="clock">${['19:40', '21:05', '23:10', '02:15'][j.step]}<small>${j.step < 3 ? `Evening ${j.step + 1} of 3` : 'It is due'}</small></div><div class="laptop"><h3>${C.TASKS[hash(j.name + j.stage) % C.TASKS.length]}</h3><ul class="said">${j.nights.map((n, i) => `<li>Evening ${i + 1}: ${n === 1 ? 'you worked' : n > 1 ? 'you worked all night' : 'the keyboard wrote “ggggggggg”'} ${chips(n === 1 ? { y: E.NORMAL } : n > 1 ? { y: E.NIGHT } : { l: 6 })}</li>`).join('') || '<li>The document is empty. It has a good title.</li>'}</ul></div></div>`;
  const s = j.seat.length; return `<div class="room dinner"><div class="guests">${C.GUESTS.map((g, i) => { const p = E.seatPool(R, j, i, j.seat[i]); return `<div class="${i === s ? 'on' : ''}">${face(g.g + j.name, i < s ? (p.y > 25 ? 2 : p.y > 12 ? 1 : 0) : 1)}<b>${g.n}</b><small>${g.d}</small>${i < s ? `<small>${nm(E.card(R, j.seat[i]))}</small><em>${p.y} say yes</em>` : `<small>Likes ${C.KIND[g.g].toLowerCase()}</small>`}</div>`; }).join('')}</div>${s < 3 ? `<div class="cloth"><small>What do you tell ${C.GUESTS[s].n.replace('The', 'the')}?</small>${j.hand.map((u, i) => lineBtn(E.card(R, u), E.seatPool(R, j, s, u).parts.find(p => p.u === u), 'serve', i)).join('')}</div>` : ''}</div>`;
}
const cutRisk = () => { const j = R.j; if (!j.opts) return 0; const r = j.opts.map(u => E.pool(R, Object.assign({}, j, { press: j.press + E.awkward(R, j, j.step + 1), topicOf: Object.assign({}, j.topicOf, { [u]: j.topic }) }), '', [...j.lines, u]).l); return Math.max(...r); };
function ctl() {
  const j = R.j, B = (a, t, s, o = {}) => btn(a, `${t}${s ? `<small>${s}</small>` : ''}`, Object.assign({ c: 'pull' }, o)), main = (t, s) => B('send', t, s, { id: 'pull' });
  if (j.type === 'letter') { const n = sel.size, k = E.rwLaughs(R, j, j.rw + 1), can = E.canRewrite(R, j, Math.max(1, n)); return main('Post the letter', 'Then you wait three weeks') + (!U('rewrite') ? '' : B('rewrite', n ? `Write ${n === 1 ? 'that line' : 'those ' + n + ' lines'} again` : 'Write it again', !can ? 'Nothing else comes to mind' : n ? (k ? `${k} more people will laugh` : 'Nobody laughs, this time') : 'First tap the lines you do not like', { c: 'pull alt2', off: !n || !can })); }
  if (j.type === 'int' || j.type === 'int2') return `${j.opts ? `<p class="risk">Pick an answer above. <b>${cutRisk()} in 100</b> that they cut you off.</p>` : ''}${E.ready(j) ? main('Shake hands and leave', 'And find out') : ''}`;
  if (j.type === 'board') return (j.opts ? B('answer', 'Show this slide', `5 more get bored. ${cutRisk()} in 100 that they stop you`, { v: 0, c: 'pull alt2', id: j.step ? '' : 'pull' }) : '') + (j.step ? main('Sit down', 'And let them vote') : '');
  if (j.type === 'refs') return j.step ? main('That is enough', 'Let them decide') : '<p class="risk">Pick someone to ring. You can ring three at most.</p>';
  if (j.type === 'task') return (j.step < 3 ? B('eve', 'A normal evening', `+${E.NORMAL} yes, for certain`, { v: 0, id: j.step ? '' : 'pull' }) + B('eve', 'An all-nighter', `${E.nightP(R)} in 100: +${E.NIGHT} yes. Otherwise +6 laugh, and you are Tired`, { v: 1, c: 'pull alt2' }) : '') + (j.step >= 3 ? main('Hand it in', 'And wait') : '');
  return E.ready(j) ? main('Ask for the bill', 'And find out') : '<p class="risk">One story each. Whoever is least impressed decides.</p>';
}
const sign = (a, b) => `<div class="sign"><div><span>${a}</span><b>${b}</b></div><div class="chip"><small>You are</small>${Math.floor(R.age)}</div>${U('cash') ? `<div class="chip cash"><small>You have</small>$${R.cash}</div>` : ''}</div>`;
const place_ = j => j.name === 'Internal promotion' ? 'the place you already work' : j.name;
function frame(left, v, type, foot, hit) {
  const j = R.j; return `<div class="desk" id="mc">${sign(`${C.ROUND[type].n}, ${place_(j)}`, E.stageName(j.stage))}${j.rounds.length > 1 ? `<ol class="steps">${j.rounds.map((x, i) => `<li class="${i < j.ri ? 'd' : i === j.ri ? 'n' : ''}">${C.ROUND[x].n}</li>`).join('')}</ol>` : ''}
  ${j.hc.map(h => `<div class="note"><b>${E.info(h).n}.</b> ${E.info(h).d}</div>`).join('')}<div class="two"><div class="left">${left}</div>${crowdUI(v, type, hit)}</div><div class="ctl" id="ctl">${foot}</div></div>`;
}
function appUI() {
  const j = R.j, v = E.view(R, j);
  const ad = j.type === 'letter' ? `<div class="reader"><div class="who">${face(person(), 1)}</div><p><b>${person()}</b> ${j.taste ? (v.alts ? `wants someone <b>${C.WANTS[j.ad[0]]}</b> and <b>${C.WANTS[j.ad[1]]}</b>. Only means one.` : `really wants someone <b>${C.WANTS[j.taste]}</b>.`) : 'needs an intern.'.replace('an intern', an(E.stageName(j.stage)))}${j.turned ? ` Has turned you down ${j.turned === 1 ? 'once' : j.turned + ' times'}.` : ''}</p></div>` : '';
  $('#stage').innerHTML = frame(`${ad}${scene(v)}${why(v)}${hint()}`, v, j.type, `<p class="mini-odds"><b class="cy">${v.y} yes</b>${v.fa ? `<b class="cd">${v.fa} your father</b>` : ''}<b class="cn">${v.n} kind no</b><b class="cl">${v.l} laugh</b>${v.fu ? `<b class="cf">${v.fu} funeral</b>` : ''}</p><div class="btns">${ctl()}</div>`); settleCrowd(v);
}

// ---------- Posting it: one person out of the hundred turns around ----------
async function send() {
  if (busy) { skip = true; return; } if (!R || R.phase !== 'app' || !(E.ready(R.j) || R.j.cut)) return; busy = true; skip = false; sel.clear();
  const j = R.j, type = j.type, v = E.view(R, j), who = person(), rw = j.rw, r = E.send(R), slow = mails++ < 2 && !M.runs;
  R.last.v = v; R.last.who = who; R.last.text = (r.learn && r.o === 's' ? one(C.WEIRD[r.learn]) : one(C.REPLY[r.o])).split('{n}').join(who.split(' ')[0]); save();
  const pick = r.o === 'fa' ? 'fa' : r.o, lit = $$('#people svg'), of = lit.map((e, i) => i).filter(i => lit[i].classList.contains(pick)), end = of.length ? one(of) : Math.floor(Math.random() * 100);
  $('#ctl').innerHTML = `<div class="btns"><p class="waiting" id="waiting"></p></div>`; $('#people').classList.add('dark'); SND.stamp();
  const hops = calm.matches ? 3 : slow ? 30 : 20, W = C.WAIT[type]; let last = null;
  for (let i = 0; i < hops; i++) { if (i % Math.ceil(hops / 3) === 0) $('#waiting').textContent = W[Math.floor(i / Math.ceil(hops / 3))]; const k = i === hops - 1 ? end : Math.floor(Math.random() * 100); if (last != null) lit[last].classList.remove('look'); lit[k].classList.add('look'); last = k; SND.tick(i % 5); await wait((slow ? 70 : 45) + Math.pow(i / hops, 3) * (slow ? 260 : 170)); }
  lit[end].classList.add('chosen'); const good = r.o === 'y' || r.o === 'fa'; good ? SND.win(3) : r.o === 'l' ? SND.lose() : r.o === 'fu' ? SND.fired() : SND.dud(); await wait(slow ? 900 : 500);
  if (good) { if (v.y + v.fa <= 10) ach('odds'); if (rw >= 3) ach('desp'); if (r.o === 'fa') ach('father'); } else { if (r.o === 'l') ach('laugh'); if (v.y + v.fa >= 80 && r.o !== 'fu') ach('robbed'); if (R.j && R.j.turned >= 8) ach('ten'); }
  if (r.hired) { ach('hired'); if (j.letters === 1) ach('one'); if (j.lies) ach('liar'); if ((j.sent || []).some(u => E.card(R, u) && E.isBag(E.card(R, u)))) ach('growth'); if (R.age >= 65) ach('old'); }
  if (r.o === 'fu') finish('fu'); R.last.at = end; busy = false; skip = false; save(); render(); if (good) burst(r.hired ? 120 : 40, true);
}
function resultUI() {
  const r = R.last, j = R.j, n = r.who.split(' ')[0], good = r.o === 'y' || r.o === 'fa', head = r.hired ? 'You got the job' : r.next ? (r.type === 'letter' ? 'They want to meet you' : 'You are through') : { n: 'A kind no', s: 'Nothing', l: 'They laughed' }[r.o];
  const L = []; if (!good) { L.push(r.years === 2 ? 'You hide for a while. <b>Two years pass.</b>' : r.years < 1 ? '<b>Half a year passes.</b>' : `You wait, and then you wait to feel better. <b>A year passes.</b>`); if (r.fam) L.push(`${n} will recognise your name. <i class="cy">+${r.fam} yes</i> next time.`); if (r.learn) L.push(`Now you know: ${n} really wants someone <b>${C.WANTS[r.learn]}</b>.`); if (r.bag) L.push(`You will be carrying this around now: <b>${C.LINE[r.bag].n}</b> ${lineFx(r.bag)}`); }
  else if (r.next) L.push(`Next: <b>${C.ROUND[j.rounds[j.ri + 1]].n.toLowerCase()}</b>.`); else L.push(`You are now ${an(E.stageName(j.stage))}. You will be ${Math.floor(R.age) + 1} by the time it is signed.`);
  $('#stage').innerHTML = frame(`<div class="reply ${good ? 'good' : r.o}"><div class="who">${face(r.who, good ? 3 : r.o === 'n' ? 1 : r.o === 'l' ? 2 : 0)}</div><h2>${head}</h2><p class="q">${r.text}</p><ul>${L.map(x => `<li>${x}</li>`).join('')}</ul></div>`, r.v, r.type, `<div class="btns">${btn('proceed', r.hired ? 'Take the job' : r.next ? 'Go in' : U('gap') || (!M.runs && R.rej > 1) ? 'Go on' : 'Write again', { c: 'pull', id: 'pull' })}</div>`, r.o);
  shown = r.v; const p = $$('#people svg'); order(r.v).forEach((k, i) => { p[i].setAttribute('class', k); }); $('#people').classList.add('dark'); let i = r.at; if (i == null) i = order(r.v).indexOf(r.o); if (p[i]) p[i].classList.add('chosen');
}

// ---------- The gap, and what next ----------
function gapUI() {
  const g = R.gap, bags = R.res.filter(E.isBag), heal = R.res.length > E.FLOOR;
  $('#stage').innerHTML = `<div class="shop"><div class="top"><div><h2>What did you do with it?</h2><p>You are ${Math.floor(R.age)}. There is a gap on your résumé. Pick one thing to fill it with.</p></div>${U('cash') ? `<div class="purse">$${R.cash}</div>` : ''}</div>${hint()}
  <h3>You took a course</h3><div class="picks">${g.lines.map((id, i) => cardBtn(id, 'spend', 'course:' + i)).join('')}</div>
  ${bags.length ? `<h3>You sorted yourself out</h3><div class="picks">${bags.map(c => cardBtn(c.id, 'spend', 'heal:' + c.u, { pre: 'Let go of: ', off: !heal, c })).join('')}</div>` : ''}
  ${U('cash') ? `<h3>You worked shifts</h3><div class="picks">${btn('spend', `<b>Earn $${g.pay}</b><span>Your feet hurt in a way that is hard to put on a résumé.</span>`, { v: 'work', c: 'pk' })}</div>` : ''}</div>`;
}
const cardBtn = (id, a, v, o = {}) => btn(a, `${ic(id)}<b>${o.pre || ''}${o.c ? nm(o.c) : C.LINE[id].n}</b><span class="fx">${lineFx(id, o.c)}</span>${C.LINE[id].d ? `<span>${C.LINE[id].d}</span>` : ''}${kindTag(id)}${o.post || ''}`, { v, c: 'pk r' + (C.LINE[id].r || 0), off: o.off });
function againUI() { const j = R.j; $('#stage').innerHTML = `<div class="paper"><h2>Try again?</h2><p>${first()} has turned you down ${j.turned === 1 ? 'once' : j.turned + ' times'}, and recognises your name: <i class="cy">+${j.fam} yes</i>. Anyone else has never heard of you.</p><div class="row">${btn('same', `Write to ${first()} again`, { c: 'go', id: 'pull' })}${btn('other', 'Try someone else', { c: 'alt' })}</div></div>`; }

// ---------- Hired: bonus and shop ----------
function bonusUI() {
  const b = R.bonus, p = Math.round(E.counterP(R) * 100), live = b.amt > 0 && b.tries < 3 && U('counter');
  $('#stage').innerHTML = `<div class="paper"><h2>${R.stage === 12 ? 'You are the Chief executive' : 'You are now ' + an(E.stageName(R.stage - 1))}</h2><table>${b.rows.map(r => `<tr><td>${r[0]}</td><td>${r[1] < 0 ? '−' : ''}$${Math.abs(r[1])}</td></tr>`).join('')}${b.coin === false ? '<tr><td>Paid in company tokens, now worthless</td><td>$0</td></tr>' : ''}</table>${b.side.length ? `<p>${b.side.join('. ')}.</p>` : ''}
  <div class="offer ${b.lost ? 'lost' : ''}"><span>Your bonus</span><b>$${b.amt}</b></div>${hint()}<p>${b.lost ? `You asked for $${b.lost * 2}. They withdrew the $${b.lost}. They wish you well.` : b.tries && b.amt ? 'They blinked. Ask again?' : U('counter') ? 'You could take it. Or you could know your worth.' : 'It is the most money anyone has ever given you on purpose.'}</p>
  <div class="row">${live ? btn('counter', `Ask for $${b.amt * 2}<small>${p} in 100 they pay. Otherwise you get nothing</small>`, { c: 'alt' }) : ''}${btn('bank', b.amt ? 'Take the $' + b.amt : 'Carry on', { c: 'go', id: 'pull' })}</div>${U('counter') && p < 50 ? '<p class="sm">Asking loses money on average. It is there because you will press it.</p>' : ''}</div>`;
}
function shopUI() {
  const s = R.shop, full = R.perks.length >= E.SLOTS, H = U('hc') && R.stage >= R.waive ? E.hcFor(R, R.stage).map(E.info) : [], took = s.took != null, act = E.active(R), low = act.length <= E.FLOOR;
  $('#stage').innerHTML = `<div class="shop"><div class="top"><div><h2>${U('perk') ? 'Between jobs' : 'What did you learn?'}</h2><p>${s.said ? s.said + ' ' : ''}You are ${Math.floor(R.age)}. Next up: ${E.stageName(R.stage)}.</p></div>${U('cash') ? `<div class="purse">$${R.cash}</div>` : ''}</div>${hint()}
  ${H.map(b => `<div class="note"><b>${b.n}</b> does the hiring for the next one. ${b.d}</div>`).join('')}
  <h3>${took ? 'Added to your résumé: ' + C.LINE[s.free[s.took]].n : 'Take one thing from your old desk'}</h3>${took ? '' : `<div class="picks">${s.free.map((id, i) => cardBtn(id, 'buy', 'free:' + i)).join('')}</div>`}
  ${took && U('cut') ? `<h3>${s.cut ? 'Left out: ' + C.LINE[s.cut].n : 'Leave one thing out'}</h3>${s.cut ? '' : `<p class="sm">${low ? 'Your résumé is as short as it can get.' : 'It stops turning up in your letters. Baggage is only hidden: people look you up, and 2 more laugh every time.'}</p><div class="picks small">${act.map(c => btn('buy', `${ic(c.id)}<b>${nm(c)}</b><span class="fx">${lineFx(c.id, c)}</span>`, { v: 'cut:' + c.u, c: 'pk', off: low })).join('')}</div>`}` : ''}
  ${took && U('perk') ? `<h3>${s.perk ? 'Bought: ' + C.PERK[s.perk].n : 'Buy one perk'}</h3>${s.perk ? '' : `<div class="picks">${s.perks.map((p, i) => { const d = C.PERK[p.id]; return btn('buy', `<small>${C.RAR[d.r]}</small><b>${d.n}</b><span>${d.d}</span><q>${d.q}</q><strong>${full ? 'No room. Sell one first' : '$' + p.$}</strong>`, { v: 'perk:' + i, c: 'pk perk r' + d.r, off: full || R.cash < p.$ }); }).join('')}</div>`}` : ''}
  ${took && U('buy') && s.ref ? `<h3>Someone gave you a number</h3><div class="picks">${R.refs.includes(s.ref) ? `<p>${C.REF[s.ref].n} is in your phone now.</p>` : btn('buy', `<b>${C.REF[s.ref].n}</b><span>${C.REF[s.ref].d}</span><span class="fx">${C.REF[s.ref].p} in 100 ${chips({ y: C.REF[s.ref].y })} otherwise ${chips({ l: C.REF[s.ref].l })}</span><strong>$${C.REF[s.ref].$}</strong>`, { v: 'ref:0', c: 'pk', off: R.cash < C.REF[s.ref].$ })}</div>` : ''}
  ${took && U('title') ? `<h3>Give something a grander title, $${E.titleCost(R)}</h3><div class="picks small">${act.filter(c => !E.isBag(c) && (c.up || 0) < 2).map(c => btn('buy', `<b>${nm({ id: c.id, up: (c.up || 0) + 1 })}</b><span class="fx">${chips({ y: E.titleGain(c), l: 1 })}</span>`, { v: 'title:' + c.u, c: 'pk', off: R.cash < E.titleCost(R) })).join('')}</div>` : ''}
  ${took ? `<div class="row foot">${U('buy') && !s.perk ? btn('buy', 'See other perks, $' + s.re, { v: 'roll:0', c: 'alt', off: R.cash < s.re }) : ''}${btn('offers', R.stage < R.waive ? 'Accept the next title' : U('offers') ? 'See who is hiring' : 'Apply: ' + E.stageName(R.stage), { c: 'go', id: 'pull' })}</div>` : ''}</div>`;
}
function offersUI() {
  const H = U('hc') ? E.hcFor(R, R.stage).map(E.info) : [];
  $('#stage').innerHTML = `<div class="shop"><div class="top"><div><h2>Who is hiring</h2><p>The title is ${E.stageName(R.stage)} at all three. All three are “fast-paced.”</p></div></div>${hint()}${H.map(b => `<div class="note"><b>${b.n}</b> somehow does the hiring at all three. ${b.d}</div>`).join('')}
  <ul class="jobs">${R.offers.map((o, i) => { const c = C.CO[o.id]; return `<li><i>${c.k}</i><h3>${o.name}</h3><p>${c.d}</p><p>${chips({ y: c.y, n: c.nice, l: c.laugh }, { none: '<i class="c0">No better, no worse</i>' })}</p><ol class="path">${E.roundsFor(R.stage, o.id).map(x => `<li>${C.ROUND[x].n}</li>`).join('')}</ol><p>Pays <b>$${Math.max(0, 4 + R.stage + c.b)}</b> if they take you.</p>${btn('accept', 'Write to them', { v: i, c: 'go' })}</li>`; }).join('')}</ul></div>`;
}

// ---------- Birth ----------
let drawing = null;
function birthUI() {
  const c = C.CLASS[R.cls], k = C.COND[R.cond], ok = R.drawn || !k, adv = Object.keys(C.INH).filter(x => E.lv(M, x) && x !== 'family');
  $('#stage').innerHTML = `<div class="paper birth"><div class="top"><h2>Certificate of birth</h2>${you('bigyou', R.cls)}</div>${k ? `<div class="cond g${k.g + 1}" id="cond"><small>Condition at birth, drawn at random</small><b>${ok ? k.n : '…'}</b><p>${ok ? k.d : '&nbsp;'}</p><q>${ok ? k.q : '&nbsp;'}</q><em>${ok ? `${Math.round(R.condP * 100)} in 100 children born ${c.n.toLowerCase()} get this` : 'Drawing'}</em></div>` : ''}${ok ? hint() : ''}
  <dl><div><dt>Family</dt><dd>${c.n}</dd></div><div><dt>Parents</dt><dd>${c.par}</dd></div>${c.fa ? `<div><dt>Because of your father</dt><dd>${c.fa} in 100 say yes</dd></div>` : ''}</dl>${adv.length ? `<h3>Inherited</h3><ul class="adv">${adv.map(x => `<li><b>${C.INH[x].n}</b> ${C.INH[x].e(E.lv(M, x))}</li>`).join('')}</ul>` : ''}<div class="row">${btn('grow', ok ? (R.waive ? 'Grow up, briefly' : 'Grow up and get a job') : 'Being born', { c: 'go', off: !ok, id: 'grow' })}</div></div>`;
  if (!ok) drawBirth();
}
async function drawBirth() { // the result is already drawn; this only builds suspense
  if (drawing === R) return; const run = drawing = R, o = Object.keys(E.condOdds(M, R.cls)); busy = true; skip = false;
  if (!calm.matches) for (let i = 0; i < 15; i++) { const el = $('#cond b'); if (R !== run || !el) break; el.textContent = C.COND[one(o)].n; SND.tick(i % 6); await wait(50 + i * i * 1.3); }
  if (drawing === run) { drawing = null; busy = false; } if (R !== run || run.drawn || run.phase !== 'birth') return; run.drawn = 1; M.births[run.cond] = 1; if (Object.keys(M.births).length >= 10) ach('births'); C.COND[run.cond].g > 0 ? SND.win(2) : C.COND[run.cond].g < 0 ? SND.lose() : SND.stamp(); render();
}
function waivedUI() { const n = E.stageName(R.stage); $('#stage').innerHTML = `<div class="paper"><h2>${n}? It is yours</h2><ul class="wv">${(C.STAGES[R.stage] || C.STAGES[11]).r.map(x => `<li><s>${C.ROUND[x].n}</s><b>Waived</b></li>`).join('')}</ul><p class="cause">${C.WAIVED[R.stage % C.WAIVED.length]}</p><div class="row">${btn('waive', 'Accept, modestly', { c: 'go', id: 'pull' })}</div><p class="sm">Signing bonus $${4 + R.stage}. Jobs you never applied for add nothing to what you leave behind. You already had it.</p></div>`; }

// ---------- Endings ----------
function finish(how) {
  const w = how === 'quit' && !R.met ? 0 : E.wealth(R); R.phase = 'over'; R.end = { w, how, luck: E.luck(R), merit: one(C.MERIT) }; M.wealth += w; M.runs++; M.best = Math.max(M.best, R.stage); if (R.won) M.wins++;
}
function crownUI() { $('#stage').innerHTML = `<div class="paper"><h2>You won capitalism</h2><p>You are ${Math.floor(R.age)}, and Chief executive, and there is nothing left to climb. The view is mostly other buildings.</p>${R.waivedN ? `<p>${R.waivedN} of your ${R.stage} jobs came without an application. The profile piece will say “from the mailroom.”</p>` : '<p>Nobody waived anything for you. Your children will not have that problem.</p>'}<div class="row">${btn('stay', 'Stay on. It only gets harder', { c: 'alt' })}${btn('retire', 'Retire with honours', { c: 'go' })}</div></div>`; }
function overUI() {
  const e = R.end, L = Math.round(e.luck * 100), dead = e.how === 'fu';
  $('#stage').innerHTML = `<div class="paper slip"><h2>${R.won ? 'A life well spent, mostly at work' : dead ? 'In loving memory' : 'You stopped'}</h2><p class="cause">${dead ? C.REPLY.fu[0] : R.won ? 'Left at the top, by the private elevator.' : 'The form had a dropdown, and you picked “Other.”'}</p>
  <dl><div><dt>Highest title</dt><dd>${E.stageName(R.stage - 1)}</dd></div><div><dt>Age</dt><dd>${Math.floor(R.age)}</dd></div><div><dt>Turned down</dt><dd>${R.rej} ${R.rej === 1 ? 'time' : 'times'}</dd></div></dl>
  <h3>Performance review</h3><div class="luck"><i style="left:${Math.min(98, Math.max(2, L))}%"></i></div><p>${L >= 50 ? `You were luckier than ${L} in 100 people who made exactly the same choices. The official record credits ${R.cls > 2 ? 'hard work, and does not mention your father' : e.merit}.` : `You were unluckier than ${100 - L} in 100 people who made exactly the same choices. The official record says “attitude.”`}</p>
  <div class="offer"><span>Left to your child</span><b>${f(e.w)} wealth</b></div><div class="row">${btn('estate', 'Read the will', { c: 'go', id: 'pull' })}</div></div>`;
}
function estateUI() {
  const e = Math.min(M.eco, M.ecoMax), cl = E.lv(M, 'family'), rate = C.FUND[E.lv(M, 'fund')], show = k => { const d = C.INH[k]; return E.lv(M, k) || (M.runs >= (d.runs || 0) && (!d.need || U(d.need))); };
  $('#stage').innerHTML = `<div class="shop estate"><div class="top"><div><h2>The reading of the will</h2><p>Your child will be born <b>${C.CLASS[cl].n.toLowerCase()}</b>. ${C.CLASS[cl].fa ? `${C.CLASS[cl].fa} in 100 people will say yes to them because of you.` : 'Nobody will say yes to them because of you.'}</p></div><div class="purse">${f(Math.floor(M.wealth))}<small>wealth${rate ? `, +${rate} an hour` : ''}</small></div></div>${hint()}
  ${M.runs > 1 ? `<div class="tabs">${[['inh', 'The will'], ['births', `Births ${Object.keys(M.births).length} of ${Object.keys(C.COND).length}`], ['ach', `Milestones ${Object.keys(M.ach).filter(k => C.ACH[k]).length} of ${Object.keys(C.ACH).length}`]].map(t => btn('tab', t[1], { v: t[0], c: tab === t[0] ? 'on' : '' })).join('')}</div>` : ''}
  ${tab === 'births' ? (() => { const o = E.condOdds(M); return `<p>Every life draws one of these. Better families draw better ones.</p><ul class="ach">${Object.keys(C.COND).map(k => { const c = C.COND[k]; return `<li class="${M.births[k] ? 'got' : ''}"><b>${c.n}</b><span>${c.d}</span><em>${o[k] ? Math.round(o[k] * 100) + ' in 100 next life' : c.min > cl ? 'Only if born ' + C.CLASS[c.min].n.toLowerCase() + ' or better' : 'Not next life'}</em></li>`; }).join('')}</ul>`; })() : tab === 'ach' ? `<ul class="ach">${Object.keys(C.ACH).map(k => `<li class="${M.ach[k] ? 'got' : ''}"><b>${C.ACH[k].n}</b><span>${C.ACH[k].d}</span><em>${C.ACH[k].w} wealth</em></li>`).join('')}</ul>`
    : `<ul class="items inh">${Object.keys(C.INH).filter(show).map(k => { const d = C.INH[k], l = E.lv(M, k), c = E.inhCost(M, k); return `<li class="it${l ? ' own' : ''}${k === 'family' ? ' fam' : ''}"><b>${d.n}</b><p>${d.d}</p><small>${l ? 'Now: ' + d.e(l) + '. ' : ''}${c != null ? 'Next: ' + d.e(l + 1) : ''}</small>${c == null ? '<em class="max">Fully entitled</em>' : btn('inh', f(c) + ' wealth', { v: k, c: 'go', off: M.wealth < c })}</li>`; }).join('')}</ul>`}
  ${M.ecoMax ? `<h3>Economic conditions at birth</h3><div class="ecos">${C.ECO.map((x, i) => btn('eco', i <= M.ecoMax ? `<b>${x.n}</b><span>${x.d}</span><small>Wealth ×${x.w}</small>` : `<b>Locked</b><span>Become Chief executive in ${C.ECO[i - 1].n}.</span>`, { v: i, c: e === i ? 'on' : '', off: i > M.ecoMax })).join('')}</div>` : ''}
  <div class="row foot">${btn('born', `Be born again${M.ecoMax ? `<small>${C.ECO[e].n}</small>` : ''}`, { c: 'go huge', id: 'pull' })}</div>${M.runs > 1 ? `<p class="sm">Lives: ${M.runs}. Became Chief executive: ${M.wins}. Highest title: ${E.stageName(M.best - 1)}.</p>` : ''}</div>`;
}

// ---------- Hints: at most one per screen, inline, never on top of anything ----------
const app = t => R && R.phase === 'app' && (!t || R.j.type === t), ph = p => R && view === 'game' && R.phase === p;
const HON = { first: () => app('letter') && !R.rej && !R.stage, rewrite: () => app('letter') && U('rewrite'), lie: () => app('letter') && U('lie') && R.cond !== 'honest', taste: () => app('letter') && R.j.taste, hc: () => app() && R.j.hc.length, int: () => app('int'), refs: () => app('refs'), task: () => app('task'), dinner: () => app('dinner'), board: () => app('board'),
  gap: () => ph('gap'), free: () => ph('shop') && R.shop.took == null, cut: () => ph('shop') && R.shop.took != null && U('cut'), perk: () => ph('shop') && R.shop.took != null && U('perk'), buy: () => ph('shop') && R.shop.took != null && U('buy'), title: () => ph('shop') && R.shop.took != null && U('title'), offers: () => ph('offers'), counter: () => ph('bonus') && U('counter'), born: () => ph('birth') && R.cond && R.drawn, will: () => view === 'estate' };
let hintAt = '', hintId = null;
function hint() {
  const at = view + (R ? R.phase + R.stage + (R.shop ? R.shop.took : '') + (R.j ? R.j.type + R.j.name + R.j.letters : '') : ''); if (at !== hintAt) { if (hintId) M.tips[hintId] = 1; hintAt = at; hintId = null; }
  if (!hintId || !HON[hintId]()) hintId = Object.keys(HON).find(k => !M.tips[k] && HON[k]()) || null;
  return hintId ? `<div class="mum">${face('mum', 2)}<p><b>Your mother:</b> ${C.HINTS[hintId]}</p></div>` : '';
}

// ---------- Story ----------
function beat() { // the next unseen scene for this moment, or null
  if (!R || view !== 'game' || !M.unl) return null; const S = M.story, p = R.phase, j = R.j, s = k => ({ k, s: C.STORY[k] });
  if (p === 'birth') return R.first ? { k: 'pro', s: C.PROLOGUE[R.pro || 0] } : !S.rebirth ? s('rebirth') : null;
  if (p === 'over') return !S.death && R.end.how === 'fu' ? s('death') : null;
  if (p === 'gap') return S.gap ? null : s('gap');
  if ((p === 'bonus' || p === 'shop') && C.STORY[R.stage] && !S[R.stage] && !(R.bonus && R.bonus.tries) && !(R.shop && R.shop.took != null)) return s(R.stage);
  if (p === 'shop' && R.shop.took != null && U('cut') && !S.cut) return s('cut');
  if (p === 'app') { if (R.cls && !S.father && C.CLASS[R.cls].fa) return s('father'); if (j.type === 'letter') { if (U('rewrite') && !S.rewrite) return s('rewrite'); if (j.taste && !S.taste) return s('taste'); if (U('lie') && !S.lie && R.cond !== 'honest') return s('lie'); if (j.hc.length && !S.hc) return s('hc'); } if (j.type === 'int' && !S.int) return s('int'); if (j.type === 'refs' && !S.refs) return s('refs'); if (E.funerals(R) && !S.funeral) return s('funeral'); }
  return null;
}
const cv = () => `<ul class="cv">${R.res.map(c => `<li>${ic(c.id)}<span>${say(c.id)}</span>${chips(E.eff(R, c, 'letter', null))}</li>`).join('')}</ul>`;
function storyUI(b) { const S = b.s; $('#stage').innerHTML = `<div class="story" id="mc"><div class="art a-${S.art}">${S.art === 'resume' ? cv() : art[S.art](R.cls)}</div><h2>${S.t}</h2>${S.l.map((l, i) => `<p style="animation-delay:${.25 + i * .6}s">${l}</p>`).join('')}<div class="row">${btn('beat', S.b, { c: 'go huge', id: 'pull' })}</div></div>`; }
function askUI() { const m = JSON.parse(ask).M; $('#stage').innerHTML = `<div class="story" id="mc"><h2>The rules have been rewritten</h2><p>One letter, one answer, and a hundred ways it could go. Your old save is from before that.</p><p>Start from the beginning to see how it works now. Or keep what you left behind: everything you spent is refunded, ${f(oldWorth(m))} wealth in all.</p><div class="row">${btn('fresh', 'Start from the beginning', { c: 'go huge', id: 'pull' })}${btn('keep', 'Keep my wealth', { c: 'alt huge' })}</div></div>`; }

// ---------- Menu ----------
function sheet(h) { const s = $('#sheet'); s.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Menu">${h}${btn('close', 'Close', { c: 'go' })}</div>`; s.hidden = false; $('#b-menu').setAttribute('aria-expanded', true); s.querySelector('button').focus(); }
const shut = () => { $('#sheet').hidden = true; $('#b-menu').setAttribute('aria-expanded', false); };
function menu(m) {
  if (m === 'quit') return sheet(`<h2>Settle down?</h2><p>You stop applying for things. This life ends here and leaves ${f(R.met ? E.wealth(R) : 0)} wealth.</p>${btn('quit2', 'Settle down', { c: 'alt' })}`);
  if (m === 'wipe') return sheet(`<h2>Erase everything?</h2><p>All wealth, inheritance and milestones are gone for good. Copy your save code first if you might regret it.</p>${btn('wipe2', 'Erase my bloodline', { c: 'alt' })}`);
  sheet(`<h2>How this works</h2><p>A hundred people could answer you. The crowd shows exactly how many would say yes, refuse kindly, never answer, or laugh. <b>You get one of them.</b></p><p>Everything you put in a letter moves people from one group to another. The tags show how many.</p><p><b>Letters are free.</b> You can write as many as you like. Being turned down costs a year, being laughed at costs two and leaves you with something to carry around. From 50, some of the answers are your funeral.</p><p><b>When you die</b>, your child inherits.</p><p><b>The odds are real.</b> The person who turns around is picked at random from the crowd you see. Nothing adapts to you, and reloading does not change an answer.</p>${U('taste') ? '<p>If you do not know yet what someone likes, the crowd shows the average of the two possibilities.</p>' : ''}<p class="sm">Keys: Space presses the main button, 1 to 3 pick a line, R writes it again.</p>
  <label for="code">Save code</label><textarea id="code" rows="2" spellcheck="false"></textarea><div class="row">${btn('copy', 'Copy save', { c: 'alt' })}${btn('import', 'Load this code', { c: 'alt' })}</div><div class="row">${R && view === 'game' && !['over', 'birth'].includes(R.phase) ? btn('quit', 'Settle down', { c: 'alt' }) : ''}${btn('wipe', 'Erase save', { c: 'alt' })}</div>`);
  $('#code').value = btoa(unescape(encodeURIComponent(pack())));
}

// ---------- Render & actions ----------
function render() {
  const b = !ask && beat(); document.body.dataset.v = ask || b ? 'story' : view === 'estate' || !R ? 'estate' : R.phase; headUI(); towerUI(); sideUI(b);
  if (ask) askUI(); else if (b) storyUI(b); else if (view === 'estate' || !R) { view = 'estate'; estateUI(); }
  else ({ birth: birthUI, waived: waivedUI, app: appUI, result: resultUI, gap: gapUI, again: againUI, bonus: bonusUI, shop: shopUI, offers: offersUI, crown: crownUI, over: overUI })[R.phase]();
  save();
}
const go = () => { sel.clear(); render(); scrollTo(0, 0); };
// Unlocks follow the story: a mechanic exists from the scene that introduces it.
function open(extra = []) { if (!M.unl) return; E.unlock(M, R, extra); if (R.stage === 1 && !M.story.rewrite) for (const o of [M, R]) delete o.unl.taste; if (R.j && ['int', 'refs', 'task', 'dinner'].includes(R.j.type)) E.unlock(M, R, [R.j.type]); }
const A = {
  send: () => { send(); }, pick: v => { if (busy) return; v = +v; sel.has(v) ? sel.delete(v) : sel.add(v); SND.click(); render(); },
  rewrite: () => { if (busy || !sel.size) return; if (E.rewrite(R, [...sel])) { sel.clear(); SND.pull(); render(); } }, lie: v => { if (!busy && E.exaggerate(R, +v)) { SND.stamp(); render(); } },
  answer: v => { if (busy || !R.j.opts) return; const cut = E.answer(R, +v); SND.stop(2); if (cut) { ach('cut'); toast('<b>They stopped you there</b><span>Someone has started laughing.</span>'); save(); return send(); } render(); },
  call: async v => { if (busy) return; const li = $(`.phones [data-v="${v}"]`).parentNode; busy = true; const ok = E.call(R, v); save(); li.classList.add('ring'); for (let i = 0; i < 2; i++) { SND.ring(); await wait(380); } busy = false; ok ? SND.win(1) : SND.lose(); render(); },
  eve: v => { if (busy) return; const ok = E.evening(R, v === '1'); ok ? SND.win(1) : SND.lose(); render(); }, serve: v => { if (busy) return; E.serve(R, +v); SND.stop(1); render(); },
  proceed: () => { const r = R.last; if (!r.next && !r.hired && M.unl) open(M.unl.rewrite ? ['gap', 'resume'] : ['rewrite']); E.proceed(R); open(); shown = null; if (r.hired) { const s = R.stage - 1; if (s >= 5) ach('lead'); if (s >= 7) { ach('dir'); if (!R.lied) ach('saint'); } if (s >= 14) ach('jar'); if (!R.res.some(E.isBag)) ach('clean'); SND.promo(); if (!U('cash')) { R.bonus.amt = 0; E.bank(R); } } if (R.phase === 'again' && !U('offers')) E.again(R); go(); },
  spend: v => { const [k, i] = v.split(':'); if (E.spendGap(R, k, +i)) { k === 'work' ? SND.cash() : SND.stamp(); if (!R.res.some(E.isBag)) ach('clean'); if (!U('offers')) E.again(R); shown = null; go(); } },
  same: () => { E.again(R); shown = null; go(); }, other: () => { E.openOffers(R); go(); },
  counter: () => { const was = R.bonus.amt, w = E.counterOffer(R); if (w == null) return; if (w) { SND.win(R.bonus.tries); burst(20 * R.bonus.tries); if (R.streak >= 3) ach('counter'); } else { SND.lose(); if (was >= 12) ach('greedy'); } render(); },
  bank: () => { SND.cash(); E.bank(R); if (R.phase === 'crown') { R.won = 1; ach('ceo'); if (R.eco >= M.ecoMax && M.ecoMax < C.ECO.length - 1) { M.ecoMax = R.eco + 1; toast(`<b>New economy unlocked</b><span>${C.ECO[M.ecoMax].n}</span>`, 'gold'); } SND.promo(); burst(200, true); } go(); },
  buy: v => { const [k, i] = v.split(':'); if (E.buy(R, k, +i)) { ['free', 'cut'].includes(k) ? SND.stamp() : SND.cash(); k === 'free' ? go() : render(); } }, sell: v => { E.buy(R, 'sell', +v); SND.cash(); render(); },
  offers: () => { E.openOffers(R); open(); shown = null; SND.click(); go(); }, accept: v => { const o = R.offers[v]; E.apply(R, o.id, o.name); open(); shown = null; SND.stamp(); go(); }, waive: () => { const t = C.WAIVED[R.stage % C.WAIVED.length]; E.takeWaived(R); open(); R.shop.said = t; SND.promo(); burst(50, true); go(); },
  grow: () => { E.openOffers(R); open(); shown = null; SND.click(); go(); }, stay: () => { E.openShop(R); go(); }, retire: () => { finish('win'); go(); },
  estate: () => { view = 'estate'; R = null; tab = 'inh'; go(); }, tab: v => { tab = v; render(); }, eco: v => { M.eco = +v; SND.click(); render(); }, inh: v => { if (E.inherit(M, v)) { SND.cash(); burst(14); render(); } }, born: () => { R = E.newRun(M, Math.min(M.eco, M.ecoMax)); view = 'game'; SND.stamp(); go(); },
  beat: () => { const b = beat(); if (!b) return; SND.stamp(); if (b.k === 'pro') { R.pro = (R.pro || 0) + 1; if (R.pro >= C.PROLOGUE.length) { E.openOffers(R); shown = null; } } else M.story[b.k] = 1; go(); },
  fresh: () => { try { localStorage.setItem('atwill.backup', ask); } catch (e) {} ask = null; fresh(); go(); },
  keep: () => { const o = JSON.parse(ask).M; try { localStorage.setItem('atwill.backup', ask); } catch (e) {} ask = null; M = Object.assign(E.newMeta(), { wealth: oldWorth(o), runs: Math.max(1, o.runs || 1), wins: o.wins || 0, ecoMax: o.ecoMax || 0, set: { snd: o.set ? o.set.snd : 1, spd: 1 }, t: Date.now(), ach: Object.fromEntries(Object.keys(o.ach || {}).filter(k => C.ACH[k]).map(k => [k, 1])) }); R = null; view = 'estate'; go(); },
  close: shut, quit: () => menu('quit'), wipe: () => menu('wipe'), quit2: () => { if (busy) return; shut(); finish('quit'); go(); }, wipe2: () => { if (busy) return; shut(); fresh(); go(); },
  copy: () => { const c = $('#code'); c.select(); (navigator.clipboard ? navigator.clipboard.writeText(c.value) : Promise.reject()).then(() => toast('<b>Save copied</b>'), () => toast('<b>Select the code and copy it by hand</b>')); },
  import: () => { if (busy) return; const m = M, r = R, w = view; try { load(decodeURIComponent(escape(atob($('#code').value.trim())))); shut(); go(); toast('<b>Save loaded</b>'); } catch (e) { M = m; R = r; view = w; toast('<b>That code is not a valid save</b>'); } },
};
document.addEventListener('click', e => { SND.boot(); if (busy && !e.target.closest('header, #sheet')) skip = true; const b = e.target.closest('[data-a]'); if (b && !b.disabled) return void A[b.dataset.a](b.dataset.v); if (e.target.id === 'sheet') shut(); });
$('#b-snd').onclick = () => { M.set.snd = M.set.snd ? 0 : 1; headUI(); SND.boot(); SND.click(); save(); };
$('#b-spd').onclick = () => { M.set.spd = M.set.spd % 3 + 1; headUI(); SND.click(); save(); };
$('#b-menu').onclick = () => $('#sheet').hidden ? menu() : shut();
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') return shut(); if (!$('#sheet').hidden || e.ctrlKey || e.metaKey || e.altKey) return; const t = e.target.closest('button'), p = $('#pull');
  if (e.key === ' ' && (busy || (p && !p.disabled && (!t || t === p || t.disabled)))) { e.preventDefault(); if (e.repeat) return; SND.boot(); busy ? (skip = true) : p.click(); }
  else if (/^[1-3]$/.test(e.key) && app('letter') && U('rewrite') && !beat()) A.pick(e.key - 1); else if (e.key.toLowerCase() === 'r' && app('letter') && U('rewrite') && !beat()) A.rewrite();
});

// ---------- Paper and coins ----------
const cvs = $('#fx'), cx = cvs.getContext('2d'); let bits = [], raf = 0;
function burst(n, wide) {
  if (calm.matches) return; cvs.width = innerWidth; cvs.height = innerHeight; const m = ($('.two') || $('#stage')).getBoundingClientRect(), x = m.left + m.width / 2, y = Math.min(innerHeight * .6, Math.max(120, m.top + 90)); n = Math.min(n, 220);
  for (let i = 0; i < n; i++) bits.push({ x: x + (Math.random() - .5) * m.width * (wide ? 1 : .5), y, vx: (Math.random() - .5) * 13, vy: -5 - Math.random() * 12, r: Math.random() * 6, vr: (Math.random() - .5) * .4, w: 7 + Math.random() * 9, c: ['#ffe45c', '#ffffff', '#2337d8', '#ffe45c', '#e0263f'][i % 5], o: i % 3 === 0, l: 80 + Math.random() * 30 });
  if (!raf) raf = requestAnimationFrame(tick);
}
function tick() {
  cx.clearRect(0, 0, cvs.width, cvs.height); bits = bits.filter(b => --b.l > 0 && b.y < cvs.height + 20);
  for (const b of bits) { b.vy += .42; b.vx *= .985; b.x += b.vx; b.y += b.vy; b.r += b.vr; cx.save(); cx.translate(b.x, b.y); cx.rotate(b.r); cx.scale(1, Math.abs(Math.cos(b.r * 2)) * .8 + .2); cx.fillStyle = b.c; cx.strokeStyle = '#2a0e1c'; if (b.o) { cx.beginPath(); cx.arc(0, 0, b.w * .55, 0, 7); cx.fill(); cx.stroke(); } else { cx.fillRect(-b.w / 2, -b.w * .65, b.w, b.w * 1.3); cx.strokeRect(-b.w / 2, -b.w * .65, b.w, b.w * 1.3); } cx.restore(); }
  raf = bits.length ? requestAnimationFrame(tick) : (cx.clearRect(0, 0, cvs.width, cvs.height), 0);
}

// ---------- Boot ----------
const grow = () => { const g = E.accrue(M, Date.now()); headUI(); return g; };
function start(d) {
  let s = null; try { s = [KEY, ...OLDS].map(k => localStorage.getItem(k)).find(Boolean); } catch (e) {} s = s || (d && d.save);
  try { if (!s) throw 0; load(s); } catch (e) { fresh(); }
  if (!R && view === 'game') R = E.newRun(M, 0);
  const g = grow(); render(); if (g >= 1) toast(`<b>Your money made ${f(g)} wealth while you were away</b><span>You made nothing.</span>`, 'gold');
  setInterval(() => { if (E.lv(M, 'fund') && !document.hidden) { grow(); if (!busy) save(); } }, 5000); document.addEventListener('visibilitychange', () => { if (!document.hidden) grow(); });
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ save: ask || pack() }));
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
window.__g = { get R() { return R; }, get M() { return M; }, get busy() { return busy; }, A, render, set speed(v) { SPD[2] = v; } };
}
