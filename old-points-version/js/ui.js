{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const KEY = 'atwill.v2', OLD = 'atwill.v1', calm = matchMedia('(prefers-reduced-motion: reduce)');
let M, R = null, view = 'game', busy = false, skip = false, auto = false, tab = 'inh', evTok = 0, picks = [], ask = 0;
const SPD = [1, 1.8, 3.5], SPN = ['Normal', 'Brisk', 'Frantic'];
const wait = ms => new Promise(r => { const e = performance.now() + ms / SPD[M.set.spd - 1]; (function t() { skip || performance.now() >= e ? r() : setTimeout(t, 12); })(); });
const f = n => { n = Math.round(n); if (n < 1e5) return n.toLocaleString('en-US'); const u = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx'], i = Math.floor(Math.log10(n) / 3); return i >= u.length ? n.toExponential(2) : (n / Math.pow(1000, i)).toPrecision(3) + u[i]; };
const f1 = n => n < 100 ? n.toFixed(1) : f(n);
const pc = p => p < 1e-9 ? '0%' : p >= .9995 ? '100%' : p > 0 && p < .0001 ? '<0.01%' : p < .01 ? (p * 100).toFixed(2) + '%' : p < .1 ? (p * 100).toFixed(1) + '%' : Math.round(p * 100) + '%';
const ic = (k, c = '') => `<svg class="ic ${c}" aria-hidden="true"><use href="#s-${k}"/></svg>`;
const btn = (act, txt, o = {}) => `<button type="button" data-a="${act}" ${o.v != null ? `data-v="${o.v}"` : ''} class="${o.c || ''}" ${o.off ? 'disabled' : ''} ${o.id ? `id="${o.id}"` : ''} ${o.t ? `title="${o.t}"` : ''}>${txt}</button>`;
const an = n => (/^[aeiou]/i.test(n) ? 'an ' : 'a ') + n.toLowerCase();
const hash = t => { let h = 7; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h >>> 1; };
const one = a => a[Math.floor(Math.random() * a.length)];

// ---------- Save ----------
const U = f => E.open(M, f); // has the game opened this up yet?
const plain = t => U('sum') ? t : t.replace(/(\d+) substance, \+\d+ delivery/, '$1 interest, and the rest lands better').replace(/substance/g, 'interest');
const pack = () => JSON.stringify({ M, R, view });
const save = () => { try { localStorage.setItem(KEY, pack()); } catch (e) {} };
const load = s => { const d = JSON.parse(s); if (!d || !d.M || ![1, 2].includes(d.M.v)) throw 0; const old = d.M.v === 1; const prior = d.M.unl === undefined; M = Object.assign(E.newMeta(), d.M, { v: 2 }); R = old ? null : d.R || null; view = old ? 'estate' : d.view || 'game'; if (prior) { if (!M.runs && !old) throw 0; ask = 1; } };
const fresh = () => { M = E.newMeta(); M.unl = {}; M.t = Date.now(); R = E.newRun(M, 0); view = 'game'; }; // a v1 career used reels, so only the inheritance carries over

// ---------- Milestones & toasts ----------
const toast = (h, c = '') => { const d = document.createElement('div'); d.className = 'toast ' + c; d.innerHTML = h; $('#toasts').append(d); setTimeout(() => d.classList.add('bye'), 3600); setTimeout(() => d.remove(), 4100); };
const ach = k => { if (M.ach[k]) return; M.ach[k] = 1; const a = C.ACH[k]; M.wealth += a.w; if (M.runs) toast(`<b>${a.n}</b><span>${a.d} +${a.w} wealth</span>`, 'gold'); SND.cash(); wealthUI(); };

// ---------- Header ----------
function wealthUI() { $('#wealth').innerHTML = `<b>${f(Math.floor(M.wealth))}</b> wealth`; }
function headUI() { $('#wealth').hidden = !M.runs; $('#b-spd').hidden = !M.runs && !(R && R.stage > 1); $('#b-snd').textContent = M.set.snd ? 'Sound on' : 'Sound off'; $('#b-spd').textContent = SPN[M.set.spd - 1]; SND.on = !!M.set.snd; wealthUI(); }

// ---------- Tower ----------
function towerUI() {
  const s = R ? R.stage : 0, top = Math.max(12, s + 1), hc = i => (R && R.hc[i]) || []; let h = '';
  for (let i = top - 1; i >= Math.max(0, top - 12); i--) {
    const me = i === s && view === 'game' && R, w = R && i < R.waive, b = hc(i);
    h += `<li class="${me ? 'me' : i < s && R ? 'done' : ''}"${me ? ' aria-current="step"' : ''}><span>${E.stageName(i)}</span>${w && i >= s ? '<small>Waived. They know your family.</small>' : b.length && i >= s && !w ? `<small>${b.map(x => `<b title="${E.bossInfo(x).d}">${E.bossInfo(x).n}</b>`).join(', ')}</small>` : ''}${me ? you('guy') : ''}</li>`;
  }
  let nb = s; while (nb < s + 6 && !(hc(nb).length && !(R && nb < R.waive))) nb++;
  const b = hc(nb).map(E.bossInfo);
  $('#tower').innerHTML = `<div class="hud"><b>${R ? 'Aiming for: ' + E.stageName(s) : 'Not yet born'}</b><i>${Array.from({ length: 12 }, (_, i) => `<u class="${i < s ? 'd' : i === s ? 'n' : ''}${hc(i).length ? ' b' : ''}"></u>`).join('')}</i>${b.length && nb !== s ? `<small>Coming up for ${E.stageName(nb)}: ${b.map(x => x.n + '. ' + x.d).join(' ')}</small>` : ''}</div><div class="roof"></div><ol>${h}</ol><p class="cls">Born ${C.CLASS[R ? R.cls : E.classOf(M)].n.toLowerCase()}${R && R.cond && R.drawn ? ', ' + C.COND[R.cond].n.toLowerCase() : ''}</p>`;
}

// ---------- People ----------
const SKIN = ['#f0b48f', '#c98a62', '#8a5638', '#f6cfb3', '#a96d48'], HAIR = ['#2a0e1c', '#6d3d24', '#b9742f', '#d8d2d6', '#8f2436'], SUIT = ['#2337d8', '#55213a', '#2f4a5e', '#7a2140', '#3b3f58'];
// mood: -1 hostile, 0 bored, 1 polite, 2 pleased, 3 astonished
const CAST = {"mum":"mum11","greg":"greg1342","land":"land20","mate":"mate4","dad":"dad140"}; // recurring people keep their looks
function face(seed, mood = 1, c = '') {
  const h = hash(CAST[seed] || seed), sk = SKIN[h % 5], hr = HAIR[(h >> 3) % 5], su = SUIT[(h >> 6) % 5], st = (h >> 9) % 4, gl = (h >> 12) % 3 === 0;
  const hair = ['<path fill="H" d="M30 50Q26 14 60 12t31 38Q84 30 62 30T30 50z"/>', '<path fill="H" d="M28 78Q18 12 60 10t33 68l-8 2q4-40-10-48-22 10-36 2-8 12-3 44z"/>', '<path fill="H" d="M29 54q-6-14 3-24 1 14-1 24zM91 54q6-14-3-24-1 14 1 24z"/>', '<path fill="H" d="M29 48Q28 16 60 16t31 32Q74 40 70 30 52 42 29 48z"/><circle cx="60" cy="10" r="11" fill="H"/>'][st].replace(/H/g, hr);
  const m = Math.max(-1, Math.min(3, mood)), mouth = { '-1': 'M48 78q12-8 24 0', 0: 'M49 76h22', 1: 'M49 74q11 5 22 0', 2: 'M46 72q14 14 28 0z', 3: 'M53 72q7-6 14 0 2 14-7 14t-7-14z' }[m], brow = { '-1': 'M42 44l12 5M78 44l-12 5', 0: 'M41 47h13M66 47h13', 1: 'M41 45q6-3 13 0M66 45q7-3 13 0', 2: 'M41 43q6-5 13 0M66 43q7-5 13 0', 3: 'M41 38q6-6 13 0M66 38q7-6 13 0' }[m];
  const eyes = m === 0 ? '<path d="M43 55h10M67 55h10" stroke="#2a0e1c" stroke-width="4" stroke-linecap="round"/>' : `<circle cx="48" cy="55" r="${m === 3 ? 5 : 3.5}" fill="#2a0e1c"/><circle cx="72" cy="55" r="${m === 3 ? 5 : 3.5}" fill="#2a0e1c"/>`;
  return `<svg class="face ${c}" viewBox="0 0 120 130" aria-hidden="true"><path fill="${su}" stroke="#2a0e1c" stroke-width="3" d="M6 131q2-30 34-35h40q32 5 34 35z"/><path fill="#fff" d="M46 96h28L60 120z"/><path fill="#e0263f" d="M56 102h8l4 20-8 9-8-9z"/><path fill="${sk}" d="M50 80h20v18q-10 8-20 0z"/><ellipse cx="60" cy="56" rx="30" ry="35" fill="${sk}" stroke="#2a0e1c" stroke-width="3"/>${hair}<path d="${brow}" fill="none" stroke="#2a0e1c" stroke-width="3.5" stroke-linecap="round"/>${eyes}${gl ? '<path d="M38 50h20v12H38zM62 50h20v12H62zM58 54h4" fill="#ffffff55" stroke="#2a0e1c" stroke-width="2.5"/>' : ''}<path d="M60 58l-4 9h6" fill="none" stroke="#2a0e1c88" stroke-width="2.5"/><path d="${mouth}" fill="${m > 1 ? '#7a1328' : 'none'}" stroke="#2a0e1c" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
// You, dressed by whoever raised you
function you(c = '') {
  const k = R ? R.cls : E.classOf(M), su = ['#8b93a8', '#55637e', '#2337d8', '#2a2f52', '#7a2140', '#5b1f78'][k];
  return `<svg class="${c}" viewBox="0 -14 40 70" aria-hidden="true"><path fill="#2a0e1c" d="M12 38h7v16h-9v-3h2zM22 38h7l1 13h2v3h-9z"/><path fill="${su}" stroke="#2a0e1c" stroke-width="2" d="M9 22q11-5 22 0l1 18H8z"/>${k ? '<path fill="#fff" d="M16 20h8l-4 10z"/><path fill="#e0263f" d="M19 22h3l1 10-2.500 3-2.500-3z"/>' : '<path fill="none" stroke="#2a0e1c" stroke-width="1.500" d="M15 20q5 5 10 0M17 23v6M23 23v6"/>'}<circle cx="20" cy="11" r="8" fill="#f0b48f" stroke="#2a0e1c" stroke-width="2"/><path fill="#2a0e1c" d="M11 10q0-9 9-9t9 8q-6 0-9-4-4 4-9 5z"/>${k > 1 ? '<path fill="#8a5233" stroke="#2a0e1c" stroke-width="2" d="M28 36h11v10H28z"/>' : ''}${k === 4 ? '<path fill="#2a0e1c" d="M8 2h24v3H8zM12-11h16V3H12z"/>' : k === 5 ? '<path fill="#ffe45c" stroke="#2a0e1c" stroke-width="2" stroke-linejoin="round" d="M10 3L8-9l7 5 5-8 5 8 7-5-2 12z"/>' : ''}</svg>`;
}

// ---------- Side panel ----------
function crowd(p) { const n = Math.round(p * 100); return `<div class="crowd" role="img" aria-label="${n} of 100 make it">${Array.from({ length: 100 }, (_, i) => `<svg class="${i < n ? 'in' : ''}"><use href="#p"/></svg>`).join('')}</div>`; }
let od = null, liveP = null, tMode = 0;
function calc() { const j = R.job; if (j.type === 'refs') { od = null; liveP = null; return; } od = E.odds(R, j.type === 'dinner' && !j.who ? Object.assign({}, j, { who: E.bestGuest(R, j) }) : j); liveP = j.ri === 0 && !j.used && j.p != null && j.rounds.length === 1 ? { round: j.p, job: j.p } : E.survival(R, j, 1500); }
// Collapsible panels; each remembers whether you like it open.
const isOpen = (k, d) => M.set.open && M.set.open[k] != null ? M.set.open[k] : d;
const panel = (k, t, n, h, d = true) => `<details class="card ${k.split('-')[0]}" data-k="${k}" ${isOpen(k, d) ? 'open' : ''}><summary><b>${t}</b><small>${n}</small></summary>${h}</details>`;
document.addEventListener('click', e => { const d = e.target.closest('summary'); if (d) setTimeout(() => { (M.set.open = M.set.open || {})[d.parentNode.dataset.k] = d.parentNode.open; save(); }); });
function oddsUI() {
  const j = R.job; if (j.type === 'refs') return '';
  const left = j.turns - j.used, w = C.ROUND[j.type].turn, more = j.rounds.length - j.ri - 1;
  return panel('odds', 'Your chances', '', `
  <p class="big"><b>${pc(liveP.round)}</b> of you get through this round</p>${crowd(liveP.round)}
  ${more ? `<p><b>${pc(liveP.job)}</b> get the job, with ${more} more ${more === 1 ? 'round' : 'rounds'} after this.</p>` : ''}
  <details class="inner" data-k="table" ${isOpen('table', false) ? 'open' : ''}><summary>All the numbers</summary><p class="sm">From 1,500 simulated futures, all honest, none of them rewording anything.</p><table><thead><tr><th>Next ${w}${j.type === 'dinner' ? `, with ${C.GUESTS.find(g => g.g === (j.who || E.bestGuest(R, j))).n.slice(4)}` : ''}</th><th>Chance</th><th>Interest, avg</th></tr></thead><tbody>${C.HAND_ORDER.filter(k => od.hands[k]).map(k => `<tr data-h="${k}"><td>${C.HANDS[k].n}${R.cert[k] ? ` <em>Lv ${R.cert[k] + 1}</em>` : ''}<small>${C.HANDS[k].k}</small></td><td>${pc(od.hands[k])}</td><td>${f(od.pays[k])}</td></tr>`).join('')}</tbody></table>
  <dl><div><dt>Average ${w}</dt><dd>${f1(od.ev)}</dd></div><div><dt>Clears it at once</dt><dd>${pc(od.win)}</dd></div></dl></details>`);
}
function perksUI() {
  const shop = R.phase === 'shop', off = R.job && R.phase === 'work' && R.job.hc.some(x => x === 'reorg' || x === 'board');
  return panel('perks' , 'Perks', `${R.perks.length} of ${E.slots(R)}`, `${R.perks.length ? '<ul>' + R.perks.map((p, i) => { const d = C.PERK[p.id]; return `<li class="r${d.r}${off && i === 0 ? ' off' : ''}" data-p="${p.id}"><b>${d.n}${p.x ? ' ×' + p.x : ''}</b><span>${off && i === 0 ? 'Switched off by whoever is hiring.' : d.d}</span>${shop ? `<div>${i ? btn('move', 'Move up', { v: i, c: 'mini' }) : ''}${btn('sell', 'Sell for $' + E.sellPrice(p.id), { v: i, c: 'mini' })}</div>` : ''}</li>`; }).join('') + '</ul>' : '<p class="sm">None yet.</p>'}`, R.perks.length > 0);
}
function resUI() {
  const n = E.lines(R), shop = R.phase === 'shop', c = shop && E.trimCost(R), ic$ = shop && E.inflCost(R);
  return panel(shop ? 'res-shop' : 'res', 'Your résumé', `${n} lines`, `<p class="sm">Whatever you write or say comes from here, at random.${shop && U('cut') ? ` Cut a line for $${c}${U('inflate') ? `, or give it a grander title for $${ic$}` : ''}.` : ''}</p>${Object.keys(C.SEC).map(g => { const ks = Object.keys(C.SYM).filter(k => C.SYM[k].g === g && R.res[k] > 0); if (!ks.length) return ''; return `<h3>${C.SEC[g]} <small>${U('odds') ? pc(ks.reduce((a, k) => a + R.res[k], 0) / n) : ''}</small></h3><ul>` + ks.map(k => { const l = R.pol[k] || 0, x = l * E.polish(k); return `<li title="${C.SYM[k].f}">${ic(k)}<div><b>${E.nm(R, k)}</b><span>${l ? `${C.SYM[k].n}, inflated: +${x}. ` : ''}${k === 'kpi' && R.kpi ? `${4 + R.kpi} substance and growing.` : plain(C.SYM[k].d)}</span>${shop && U('cut') ? `<div class="acts">${btn('trim', 'Cut', { v: k, c: 'mini', off: R.cash < c || n <= 5 })}${l < 2 && U('inflate') ? btn('inflate', `“${C.SYM[k].up[l]}” +${E.polish(k)}`, { v: k, c: 'mini', off: R.cash < ic$ }) : ''}</div>` : ''}</div><em>${R.res[k]}${U('odds') ? `<small>${pc(R.res[k] / n)}</small>` : ''}</em></li>`; }).join('') + '</ul>'; }).join('')}`, shop || !U('perk'));
}
function refsUI() { return panel('refs', 'References', R.refs.length, `<ul class="mrefs">${R.refs.map(k => `<li><b>${C.REF[k].n}</b><span>${pc(E.refP(R, { lies: 0 }, k))}</span></li>`).join('')}</ul>`, false); }
function sideUI() {
  const w = R && R.phase === 'work'; const h = !R || view !== 'game' || ask || beat() || ['over', 'crown', 'birth'].includes(R.phase) || !U('resume') ? '' : (w && U('odds') ? oddsUI() : '') + (R.cond ? `<section class="card bornas"><p>${condLine()}</p></section>` : '') + (U('perk') ? perksUI() : '') + (R.phase === 'shop' && !U('cut') && !U('perk') ? '' : resUI()) + (U('refs') && !(w && R.job.type === 'refs') ? refsUI() : '');
  $('#side').innerHTML = h; document.body.dataset.side = h ? 1 : 0; document.body.dataset.tower = U('tower') && !ask && !(R && view === 'game' && beat()) && (R ? R.stage || M.runs : 1) ? 1 : 0;
}

// ---------- The hiring process ----------
const pop = '<span class="pop"></span>', said = k => `<span class="said">${ic(k)}<b>${E.nm(R, k)}</b></span>`;
const slot = (i, j, pre) => `<div class="slot" data-i="${i}">${pre ? `<span class="pre">${pre}</span>` : ''}<div class="put">${j.pend ? said(j.pend[i]) : ''}</div>${pop}<button type="button" class="fav" data-a="fav" data-v="${i}" disabled></button></div>`;
const months = () => `<div class="life" title="Months of savings. Each rejection costs one.">${Array.from({ length: R.lifeMax }, (_, i) => `<u class="${i < R.life ? 'on' : ''}"></u>`).join('')}<span>${R.life} ${R.life === 1 ? 'month' : 'months'} of savings</span></div>`;
const who = () => R.job.co + R.stage + (R.job.type === 'int2' ? 'b' : '');
const person = () => R.stage || R.job.co !== 'Dobbs & Son' ? C.PEOPLE[1 + hash(who()) % (C.PEOPLE.length - 1)] : C.PEOPLE[0];
const mood = () => { const j = R.job; return j.score / j.target >= (j.used + .5) / j.turns ? 2 : j.used && j.score / j.target < (j.used - .8) / j.turns ? 0 : 1; };
const feels = z => z <= 0 ? (R.job.ri ? 'is holding your résumé upside down' : 'has never heard of you') : z < 0 ? 'has never heard of you' : z < .35 ? 'is mildly aware of you' : z < .7 ? 'is curious' : z < 1 ? 'is nearly convinced' : 'is convinced';
const unit = () => C.ROUND[R.job.type].unit || C.ROUND[R.job.type].turn;
function scene() {
  const j = R.job, n = Array.from({ length: j.reels }, (_, i) => i), t = j.type;
  if (t === 'letter') return `<div class="letter"><p>Dear ${person()},</p>${n.map(i => slot(i, j, C.LETTER[i])).join('')}<p>Yours, available immediately</p></div>`;
  if (t === 'board') return `<div class="room board"><div class="screen"><h3>Slide ${Math.min(j.used + 1, j.turns)}: the future</h3>${n.map(i => slot(i, j, C.SLIDES[i])).join('')}</div><div class="heads">${[1, 2, 3, 4, 5].map(i => face('b' + i + R.stage, mood())).join('')}</div></div>`;
  if (t === 'task') return `<div class="room night"><div class="clock">${['19:40', '20:15', '21:05', '22:30', '23:10', '23:55'][Math.min(5, j.used)]}<small>Evening ${Math.min(j.used + 1, j.turns)}</small></div><div class="laptop"><h3>${C.TASKS[hash(who()) % C.TASKS.length]}</h3><div class="cards n${j.reels}">${n.map(i => slot(i, j)).join('')}</div></div></div>`;
  if (t === 'dinner') return `<div class="room dinner"><div class="guests">${C.GUESTS.map(g => { const seen = j.seen.includes(g.g); return `<button type="button" data-a="guest" data-v="${g.g}" class="${j.who === g.g && j.pend ? 'on' : ''}" ${j.pend ? 'disabled' : ''}>${face(g.g + R.job.co, j.who === g.g && j.used ? 2 : seen ? 0 : 1)}<b>${g.n}</b><small>${g.d}</small><small>${C.SEC[g.g]} ${seen ? '×1.5' : '×3'}</small><em class="gev"></em></button>`; }).join('')}</div><div class="cloth"><div class="cards n${j.reels}">${n.map(i => slot(i, j)).join('')}</div></div></div>`;
  const tp = j.topics[Math.min(j.used, j.turns - 1)];
  return `<div class="room office"><div class="ask"><div class="who">${face(person(), mood())}</div><div class="bubble" id="q"><p>${C.Q[tp][hash(who() + j.used) % C.Q[tp].length]}</p><small>${person()} wants to hear about your <b>${C.SEC[tp].toLowerCase()}</b></small></div></div>
  <div class="bubble mine"><div class="cards n${j.reels}">${n.map(i => slot(i, j)).join('')}</div></div><ol class="agenda">${j.topics.map((g, i) => `<li class="${i < j.used ? 'd' : i === j.used ? 'n' : ''}">${C.SEC[g]}</li>`).join('')}</ol></div>`;
}
function workUI() {
  const j = R.job, D = C.ROUND[j.type];
  const withFace = ['letter', 'refs'].includes(j.type);
  $('#stage').innerHTML = `<div class="desk" id="mc">
    <div class="sign"><div><span>${D.n} ${j.type === 'letter' ? 'to' : 'at'} ${j.id === 'stay' && R.stage > 2 ? 'your own company' : j.co}</span><b>${E.stageName(R.stage)}</b></div>${U('cash') ? '<div class="cash" id="cash"></div>' : ''}</div>
    ${j.rounds.length > 1 ? `<ol class="steps">${j.rounds.map((x, i) => `<li class="${i < j.ri ? 'd' : i === j.ri ? 'n' : ''}">${C.ROUND[x].n}</li>`).join('')}</ol>` : ''}
    ${j.hc.map(b => { b = E.bossInfo(b); return `<div class="note"><b>${b.n}.</b> ${b.d}</div>`; }).join('')}
    ${j.type === 'refs' ? '<div id="refs"></div>' : `<div class="meter">${withFace ? `<div class="who">${face(person(), mood())}</div>` : ''}<div><div class="nums"><span id="feels"></span><span class="pips ${unit()}" id="left"></span></div><div class="bar" id="goal"><i id="fill"></i><i id="pend"></i><em id="score"></em></div></div></div>
    <div id="scene">${scene()}</div>
    <p id="plain" ${U('sum') ? 'hidden' : ''}></p>
    <div class="calc" ${U('sum') ? '' : 'hidden'}><span id="c-hand"></span><span class="eq"><span class="sub"><b id="c-pts">0</b><small>substance</small></span><i>×</i><span class="del"><b id="c-mult">0</b><small>delivery</small></span><i>=</i><span><b id="c-pay">0</b><small>interest</small></span></span></div>
    <p id="msg"></p><div id="hint">${hint()}</div><div class="ctl" id="ctl"></div>`}
  </div>${U('sum') ? `<div class="under">${months()}</div>` : ''}`;
  if ($('#cash')) $('#cash').textContent = '$' + R.cash;
  if (j.type === 'refs') { picks = j.picks || picks.filter(k => R.refs.includes(k)); if (!j.picks && !picks.length) picks = E.bestRefs(R, j); return refRound(); }
  const r = j.pend && E.evalPull(j.pend, E.ctx(R, j)); calcUI(r && j.crash ? null : r); goalUI(r && !j.crash ? r.pay : 0); ctl(r); if (r) pops();
}
function goalUI(pay = 0, snap) {
  const j = snap || R.job, l = j.turns - j.used, u = C.ROUND[j.type].unit || C.ROUND[j.type].turn; if (!$('#score')) return;
  $('#score').textContent = `${f(j.score)} of ${f(j.target)} interest`; const z = j.score / j.target;
  $('#feels').innerHTML = ['letter', 'int', 'int2'].includes(j.type) ? `<b>${person()}</b> ${feels(z)}` : `<b>${{ task: 'The assignment', dinner: 'The table', board: 'The board' }[j.type]}</b> ${z < .35 ? 'is not there yet' : z < .7 ? 'is getting there' : z < 1 ? 'is nearly there' : 'is won over'}`;
  $('#left').innerHTML = `<i>${Array.from({ length: j.turns }, (_, i) => `<u class="${i < l ? 'on' : ''}"></u>`).join('')}</i> <b>${l} ${u}${l === 1 ? '' : 's'} left</b>`; $('#left').classList.toggle('hot', l <= 1);
  const a = Math.min(1, z), p = Math.min(1 - a, pay / j.target); $('#fill').style.width = a * 100 + '%'; $('#pend').style.cssText = `left:${a * 100}%;width:${p * 100}%`;
  if ($('#cash')) $('#cash').textContent = '$' + R.cash;
}
// The sum in words, for before you know what substance and delivery are.
function wordy(r) {
  const j = R.job, v = j.pend.map(k => C.SYM[k].v + (R.pol[k] || 0) * E.polish(k)), n = {}; j.pend.forEach(k => { const q = k === 'meeting' ? 'email' : k; if (live(k)) n[q] = (n[q] || 0) + 1; });
  const rep = Object.keys(n).find(k => n[k] > 1), sum = j.pend.map((k, i) => `${E.nm(R, k)} <b>${v[i]}</b>`).join(' + ');
  if (r.m * r.x === 1) return `${sum} = <b>${f(r.pay)} interest</b>`;
  const why = [rep ? `You mention ${E.nm(R, rep).toLowerCase()} ${n[rep] > 2 ? 'three times' : 'twice'}, and repeating yourself sticks` : '', n.shake ? (rep ? 'and the handshake helps too' : 'A handshake makes everything else land better') : ''].filter(Boolean).join(', ') || 'It lands well';
  return `${sum} = <b>${f(r.pts)}</b>.<br>${why}: <b>${f(r.pts)} × ${+(r.m * r.x).toFixed(1)} = ${f(r.pay)} interest</b>`;
}
function calcUI(r) { const e = $('#c-hand'); if (!e) return; e.className = ''; e.textContent = r ? `${C.HANDS[r.hand].n} (${C.HANDS[r.hand].k})` : ''; $('#plain').innerHTML = r && R.job.pend ? wordy(r) : ''; $('#c-pts').textContent = r ? f1(r.pts).replace('.0', '') : 0; $('#c-mult').textContent = r ? f1(r.m * r.x).replace('.0', '') : 0; $('#c-pay').textContent = r ? f(r.pay) : 0; $$('#side tr').forEach(t => t.classList.toggle('hit', !!r && t.dataset.h === r.hand)); }
// Tags on a line: blue adds substance, red adds delivery
const tag = txt => txt.replace(/\+([\d.]+) delivery/g, '|+$1|').replace(/(×[\d.]+)/g, '|$1|').split('|').map(x => x.trim()).filter(Boolean).map((x, i, a) => { const red = txt.includes(x + ' delivery') || x[0] === '×'; return red && !U('sum') ? '' : `<i class="${red ? 'del' : 'sub'}">${x}</i>`; }).join('');
function pops() { const tr = [], els = $$('.slot'); if (R.job.crash) return; E.evalPull(R.job.pend, E.ctx(R, R.job), tr); tr.forEach(([i, t]) => { if (typeof i === 'number') { const p = els[i].querySelector('.pop'); p.innerHTML = tag(t); p.className = 'pop show' + (t === '0' ? ' zero' : ''); } }); }
// Buttons under the scene. r = the evaluated answer on the table, or null before one is drawn.
function ctl(r) {
  const j = R.job, D = C.ROUND[j.type], box = $('#ctl'); if (!box) return;
  const on = r && j.pend && !j.crash && j.favors > 0;
  $$('.fav').forEach((b, i) => { b.disabled = !on; if (on) { const o = E.favorOdds(R, j, i); b.innerHTML = U('odds') ? `Reword<small><span>${pc(o.up)} better</span> <span>${pc(o.down)} worse</span></small>` : 'Reword'; b.setAttribute('aria-label', 'Reword line ' + (i + 1)); b.title = `Average result ${f1(o.ev)}, now ${f(o.now)}`; b.classList.toggle('good', U('odds') && o.ev > o.now); } else b.innerHTML = ''; });
  const bits = [U('reword') ? (j.favors ? `You can reword <b>${j.favors}</b> more ${j.favors === 1 ? 'line' : 'lines'}.` : 'No rewording left.') : '', U('lie') ? (j.nolie ? 'You were raised not to lie.' : j.lies ? `<b>${j.lies}</b> ${j.lies === 1 ? 'lie' : 'lies'} told so far.` : '') : ''].filter(Boolean).join(' '), auto$ = E.lv(M, 'auto') ? btn('auto', auto ? 'Ghostwriter is on' : 'Use ghostwriter', { id: 'auto', c: auto ? 'on' : '' }) : '';
  const th = bits || auto$ ? `<p class="think"><span>${bits}</span>${auto$}</p>` : '';
  let h = '';
  if (r && j.pend) {
    if (j.crash) h = btn('say', 'Wake up on the keyboard<small>the evening is lost, +1 Burnout</small>', { id: 'pull', c: 'pull' });
    else { h = btn('say', `${D.say}<small>+${f(r.pay)} interest${j.type === 'letter' ? ', uses a stamp' : ''}</small>`, { id: 'pull', c: 'pull' }); if (E.canLie(j) && U('lie')) { const p = E.embP(R, j); h += btn('lie', `${D.lie}<small>${pc(p)} believed, +${f(r.pay * 2)}<br>${pc(1 - p)} caught, +0</small>`, { id: 'lie', c: 'pull lie' }); } }
  } else if (j.type === 'task') h = btn('turn', 'Work the evening<small>no risk</small>', { id: 'pull', c: 'pull' }) + btn('night', `Pull an all-nighter<small>${pc(1 - E.crashP(R))}: ×2.5. ${pc(E.crashP(R))}: nothing, +1 Burnout</small>`, { c: 'pull lie' });
  else if (j.type === 'dinner') { h = `<p class="pickme">Course ${j.used + 1}. Pick who to charm.</p>`; $$('.guests button').forEach(b => { b.querySelector('.gev').textContent = 'about ' + f(E.odds(R, Object.assign({}, j, { who: b.dataset.v })).ev); }); }
  else h = '<p class="pickme">…</p>'; // these rounds start themselves
  box.innerHTML = `<div class="btns">${h}</div>${th}`;
}

// ---------- Saying things ----------
const live = s => s !== 'reject' && s !== 'burn';
async function put(i, k, ms) { // a line comes to mind, or gets typed
  const el = $$('.slot')[i]; if (!el) return; const p = el.querySelector('.put'); p.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>'; el.classList.remove('match');
  await wait(calm.matches ? 60 : ms); p.innerHTML = said(k); el.classList.add('land'); setTimeout(() => el.classList.remove('land'), 260); SND.stop(i);
}
async function reveal() { // tally the answer on the table
  const j = R.job, tr = [], r = E.evalPull(j.pend, E.ctx(R, j), tr), els = $$('.slot'); let q = 0;
  $('#c-hand').textContent = `${C.HANDS[r.hand].n} (${C.HANDS[r.hand].k})`; $('#c-hand').className = r.hand === 'none' ? '' : 'stamp'; $('#c-pay').textContent = '…'; $$('#side tr').forEach(t => t.classList.toggle('hit', t.dataset.h === r.hand));
  if (r.hand !== 'none') { const n = {}, K = s => s === 'meeting' ? 'email' : s; j.pend.forEach(s => { n[K(s)] = (n[K(s)] || 0) + 1; }); j.pend.forEach((s, i) => { if (live(s) && (n[K(s)] > 1 || s === 'buzz')) els[i].classList.add('match'); }); }
  for (const [src, txt] of tr) {
    if (typeof src === 'number') { const p = els[src].querySelector('.pop'); p.innerHTML = tag(txt); p.className = 'pop show' + (txt === '0' ? ' zero' : ''); if (txt !== '0') SND.tick(q++); }
    else { const li = $(`#side [data-p="${src}"]`); if (li) { li.classList.remove('fire'); void li.offsetWidth; li.classList.add('fire'); li.dataset.t = txt; } SND.tick(q++); $('#c-hand').textContent = (C.PERK[src] ? C.PERK[src].n : { pizza: 'Pizza party', round: j.type === 'task' ? 'All-nighter' : 'Knows the format' }[src] || (src === 'cond' ? C.COND[R.cond].n : 'The Late Arrival')) + ' ' + txt; }
    await wait(typeof src === 'number' ? 75 : 130);
  }
  calcUI(r); if (r.hand !== 'none') $('#c-hand').className = 'stamp'; $('#c-pay').className = 'bump'; setTimeout(() => $('#c-pay') && ($('#c-pay').className = ''), 300); goalUI(r.pay); return r;
}
function react(pay, j) { // how it went down
  const z = pay / j.target, lvl = C.WINS.findIndex(w => z < w[0]);
  const letter = R.job && R.job.type === 'letter' && $('.letter');
  $('#msg').textContent = letter ? one(C.READS[z < .15 ? 'low' : z < .5 ? 'mid' : 'high']).replace('{n}', person()) : lvl <= 0 ? one(C.LOSE) : C.WINS[lvl][1] + (lvl > 3 ? '!' : '.');
  if (lvl <= 0) SND.dud(); else { SND.win(lvl - 1); if (lvl > 1) burst(10 * lvl * lvl, lvl > 3); if (lvl > 2) shake(lvl); if (lvl > 3) banner(C.WINS[lvl][1], '+' + f(pay)); }
  const m = lvl <= 0 ? 0 : Math.min(3, lvl); const w = $('.who'); if (w) w.innerHTML = face(person(), m); const g = $(`.guests [data-v="${j.who}"] .face`); if (g) g.outerHTML = face(j.who + j.co, m); const b = $('.heads'); if (b) b.innerHTML = [1, 2, 3, 4, 5].map(i => face('b' + i + R.stage, m)).join(''); return lvl;
}
const shake = l => { if (calm.matches) return; const m = $('#mc'); m && m.animate(Array.from({ length: 9 }, (_, i) => ({ transform: i === 8 ? 'none' : `translate(${(Math.random() - .5) * l * 5}px,${(Math.random() - .5) * l * 5}px) rotate(${(Math.random() - .5) * l * .4}deg)` })), 380); };
const banner = (a, b, c = '') => { const d = document.createElement('div'); d.className = 'banner ' + c; d.innerHTML = `<b>${a}</b><span>${b}</span>`; $('#mc') && $('#mc').append(d); setTimeout(() => d.remove(), 1500); };
const working = () => R && view === 'game' && R.phase === 'work';

const SELF = ['letter', 'int', 'int2', 'board']; // rounds where the next answer starts by itself
const roll = () => setTimeout(() => { if (working() && !busy && !ask && !beat() && SELF.includes(R.job.type) && !R.job.pend && !auto) turn(); }, 420);
async function turn(opt = {}) { // draw an answer
  if (!working() || R.job.type === 'refs' || R.job.pend) return; if (busy) { skip = true; return; }
  busy = true; skip = false; const j = R.job; E.spin(R, true, opt); save(); SND.pull();
  if (j.type === 'dinner') $$('.guests button').forEach(b => { b.disabled = true; b.classList.toggle('on', b.dataset.v === j.who); b.querySelector('.gev').textContent = ''; });
  if (j.type === 'dinner') { calc(); sideUI(); }
  $('#ctl').innerHTML = `<div class="btns">${btn('say', { letter: 'Writing…', task: 'Working…' }[j.type] || 'Thinking…', { id: 'pull', c: 'pull wait' })}</div>`; calcUI(null); $('#c-hand').textContent = '…'; $('#msg').textContent = '';
  await deal(j.pend.map((_, i) => i)); busy = false; again();
}
async function deal(ix) {
  const j = R.job;
  if (j.crash) { for (const i of ix) await put(i, j.pend[i], 260); SND.lose(); $$('.slot .put').forEach(p => { p.innerHTML = '<span class="said"><b>zzz</b></span>'; }); $('#c-hand').textContent = 'You fell asleep'; $('#msg').textContent = 'The keyboard has written “gggggggggg.” It is your best work.'; ctl(E.evalPull(j.pend, E.ctx(R, j))); save(); return; }
  const n = {};
  for (const i of ix) { // slows down only when a theme or better is still possible; the answer is already drawn
    const best = Math.max(0, ...Object.values(n)), last = i === j.pend.length - 1 && ix.length > 1, k = j.pend[i] === 'meeting' ? 'email' : j.pend[i];
    if (last && best >= Math.max(2, j.pend.length - 2) && !skip) { SND.tease(.8 / SPD[M.set.spd - 1]); $$('.slot')[i].classList.add('tease'); await put(i, j.pend[i], 900); $$('.slot')[i].classList.remove('tease'); } else await put(i, j.pend[i], ix.length > 1 ? 230 : 600);
    if (live(k)) n[k] = (n[k] || 0) + 1;
  }
  const r = await reveal(), top = { three: 'three', full: 'three', four: 'four', five: 'five' }[r.hand]; if (top) ach(top);
  ctl(r); if (R.first && !R.stage && !j.used) $('#msg').textContent = 'You cannot choose what comes to mind. You can mail it.'; save();
}
async function say(lie) {
  if (busy) { skip = true; return; } const j = R && R.job; if (!working() || !j || !j.pend) return; busy = true; skip = false;
  const type = j.type, r = E.settle(R, lie), s = r.snap; M.bestPull = Math.max(M.bestPull, r.pay); $('#ctl').innerHTML = ''; $$('.fav').forEach(b => { b.disabled = true; b.innerHTML = ''; });
  if (r.lie) { SND.stamp(); if (r.lie > 0) { $('#c-pay').textContent = f(r.pay); banner('They believed you', 'doubled to ' + f(r.pay)); } else { ach('caught'); banner('Caught', 'they had it open in another tab', 'bad'); shake(3); SND.lose(); const w = $('.who'); if (w) w.innerHTML = face(person(), -1); $('#c-pay').textContent = 0; } await wait(850); }
  goalUI(0, Object.assign({}, s)); if (!(r.lie < 0) && type !== 'task') { const l = react(r.pay, s); await wait(type === 'letter' ? 1300 : l > 3 ? 900 : l > 1 ? 600 : 500); } else if (type === 'task' && r.pay) { react(r.pay, s); await wait(450); }
  if (r.pay >= 1e4) ach('k10'); if (r.pay >= 1e6) ach('m1'); if (R.cash >= 50) ach('rich'); if (r.nights >= 2) ach('night');
  if (r.fx.length) { $('#msg').textContent = r.fx.map(x => x === 'cut' ? 'Rejection letter deleted' : x === 'favor' ? 'Three rejections: +1 reword' : x).join('. ') + '.'; await wait(420); }
  if (r.state === 'on') { busy = false; skip = false; render(); if (!auto && SELF.includes(type)) { if (type === 'letter' && !R.stage) $('#msg').textContent = `No reply yet. You write to ${person()} again.`; return turn(); } return again(); }
  if (r.state !== 'rejected') { if (s.used === 1) ach('one'); if (s.used === s.turns) ach('last'); if (s.score >= 10 * s.target) ach('ten'); }
  await outcome(r, s);
}
async function outcome(r, s) {
  skip = false; if (r.saved) toast('<b>Severance clause invoked</b><span>Close enough, legally.</span>');
  if (r.state === 'rejected') { auto = false; const left = E.rejected(R); if (left <= 0) finish(one(C.CAUSE)); save(); SND.fired(); banner('Rejected', left > 0 ? 'one month of savings gone' : 'that was the last of your savings', 'bad'); $('#mc').classList.add('dead'); await wait(1500); busy = false; return go(); }
  if (r.state === 'next') { save(); SND.promo(); burst(40, true); banner('You are through', 'Next: ' + C.ROUND[R.job.type].n.toLowerCase()); await wait(1200); busy = false; render(); return again(); }
  auto = false; const j = R.job, st = R.stage; ach('hired'); if (j.p != null && j.p < .15) ach('odds'); if (j.lies >= 4) ach('liar'); E.promote(R); E.unlock(M, R); steps(st);
  save(); SND.promo(); burst(120, true); banner('Hired', E.stageName(st)); await wait(1500); if (!U('cash')) { R.bonus.amt = 0; E.bank(R); } busy = false; go();
}
function steps(st) { if (st >= 5) ach('lead'); if (st >= 7) { ach('dir'); if (!R.lied && R.met) ach('saint'); } if (st >= 5 && !R.met) ach('waived'); if (st >= 14) ach('jar'); }
async function favor(i) {
  if (busy || !working() || !R.job.pend || R.job.favors < 1 || R.job.crash) return; busy = true; skip = false; E.favor(R, i); save(); SND.pull(); $$('.slot').forEach(e => { e.classList.remove('match'); e.querySelector('.pop').className = 'pop'; }); $$('.fav').forEach(b => { b.disabled = true; b.innerHTML = ''; }); $('#msg').textContent = 'You cross it out and think again.';
  await deal([i]); busy = false;
}
// ghostwriter: honest and cautious
function again() { if (auto) setTimeout(() => { if (!auto || busy || !working() || document.hidden) return; const j = R.job; if (j.type === 'refs') { if (!j.res) call(); else if (E.vouches(j) >= j.need || !j.favors) endRefs(); else redial(j.res.findIndex(v => !v)); } else if (j.pend) say(false); else turn(); }, 140); }

// ---------- Reference check ----------
function refRound() {
  const j = R.job, done = !!j.res, p = done ? null : E.refsPass(R, j, picks), v = done ? E.vouches(j) : 0, ok = done && v >= j.need, full = picks.length >= Math.min(j.calls, R.refs.length);
  $('#refs').innerHTML = `<div class="goal"><div class="nums"><span><b>${done ? v : j.need}</b> ${done ? `said yes, ${j.need} needed` : 'of them have to say something nice'}</span><span>${picks.length} of ${j.calls} calls</span></div></div>
  <ul class="phones">${(done ? picks : R.refs).map((k, i) => { const c = C.REF[k], on = picks.includes(k), P = E.refP(R, j, k); return `<li class="${done ? (j.res[i] ? 'yes' : 'no') : on ? 'on' : ''}" data-i="${i}"><button type="button" data-a="pick" data-v="${k}" ${done ? 'disabled' : ''} aria-pressed="${on}">${face(k, done ? (j.res[i] ? 2 : -1) : 1)}<span><b>${c.n}</b><small>${c.d}</small></span><em>${pc(P)}</em></button>${done ? `<p>${j.res[i] ? '“Yes. Wonderful. Very… present.”' : '“Who?”'} ${!j.res[i] && !ok && j.favors ? btn('redial', `Call again, ${pc(P)}`, { v: i, c: 'mini' }) : ''}</p>` : ''}</li>`; }).join('')}</ul>
  ${done ? '' : `<div id="hint">${hint()}</div>`}<p id="msg">${done ? (ok ? 'They have heard enough. Mostly good.' : j.favors ? `You can call ${j.favors} more ${j.favors === 1 ? 'time' : 'times'}. Have them try again?` : 'A long silence on the line, then a dial tone.') : j.lies ? `You told ${j.lies} ${j.lies === 1 ? 'lie' : 'lies'} on the way here. Each one costs every reference ${pc(C.LIE)}.` : 'You told no lies on the way here. They have nothing to contradict.'}</p>
  <div class="ctl"><div class="btns">${done ? btn('endrefs', ok ? 'Thank them all' : 'Accept the silence', { id: 'pull', c: 'pull' }) : btn('call', `Hand over the list<small>${pc(p)} chance this goes well</small>`, { id: 'pull', c: 'pull', off: !picks.length })}</div>${done ? '' : `<p class="think">${full ? 'Tap a name to swap it out.' : 'Tap names to add them.'}${E.lv(M, 'auto') ? btn('auto', auto ? 'Ghostwriter is on' : 'Use ghostwriter', { id: 'auto', c: auto ? 'on' : '' }) : ''}</p>`}</div>`;
}
async function ring(el) { if (!el) return; el.classList.add('ring'); for (let i = 0; i < 2; i++) { SND.ring(); await wait(420); } el.classList.remove('ring'); }
async function call() {
  if (busy || !working() || R.job.type !== 'refs' || R.job.res || !picks.length) return; busy = true; skip = false; const j = R.job; if (auto) picks = E.bestRefs(R, j); E.callRefs(R, picks); picks = j.picks.slice(); save(); $('#refs .ctl').innerHTML = '';
  for (let i = 0; i < picks.length; i++) { const el = $(`.phones [data-v="${picks[i]}"]`), li = el && el.parentNode; await ring(li); if (li) { li.className = j.res[i] ? 'yes' : 'no'; const fc = li.querySelector('.face'); fc.outerHTML = face(picks[i], j.res[i] ? 2 : -1); } j.res[i] ? SND.win(1) : SND.lose(); await wait(300); }
  busy = false; workUI(); again();
}
async function redial(i) { if (busy || !working()) return; const v = E.redial(R, i); if (v == null) return; busy = true; skip = false; save(); await ring($(`.phones li[data-i="${i}"]`)); v ? SND.win(2) : SND.lose(); busy = false; workUI(); again(); }
async function endRefs() { if (busy || !working() || !R.job.res) return; busy = true; const r = E.endRefs(R); picks = []; await outcome(r, R.job); }

// ---------- Bonus ----------
function bonusUI() {
  const b = R.bonus, p = E.counterP(R), live = b.amt > 0 && b.tries < 3 && U('counter');
  $('#stage').innerHTML = `<div class="paper"><h2>${R.stage === 12 ? 'You are the Chief executive' : 'You are now ' + an(E.stageName(R.stage - 1))}</h2>
  <table>${b.rows.map(r => `<tr><td>${r[0]}</td><td>${r[1] < 0 ? '−' : ''}$${Math.abs(r[1])}</td></tr>`).join('')}${b.coin === false ? '<tr><td>Paid in company tokens (50% chance, now worthless)</td><td>$0</td></tr>' : ''}</table>
  ${b.side.length ? `<p class="sm">${b.side.join('. ')}.</p>` : ''}
  <div class="offer ${b.lost ? 'lost' : ''}"><span>Your bonus</span><b id="amt">$${b.amt}</b></div>
  ${U('counter') ? `<div id="hint">${hint()}</div>` : ''}<p>${b.lost ? `You asked for $${b.lost * 2}. They withdrew the $${b.lost}. They wish you well.` : b.tries && b.amt ? 'They blinked. Ask again?' : b.amt ? (U('counter') ? 'You could take it. Or you could know your worth.' : 'It is the most money you have ever been given on purpose.') : 'Nothing to negotiate.'}</p>
  <div class="row">${live ? btn('counter', `Counter-offer: $${b.amt * 2} or nothing<small>${pc(p)} yes, average result $${(b.amt * 2 * p).toFixed(1)}</small>`, { c: 'alt' }) : ''}${btn('bank', b.amt ? 'Take the $' + b.amt : 'Carry on', { c: 'go' })}</div>
  <p class="sm">You have $${R.cash}. ${!U('counter') ? '' : p < .5 ? 'The counter-offer loses money on average. It is there because you will press it.' : p > .5 ? 'The counter-offer now favors you. This is what confidence is.' : 'A fair coin, for once.'}</p></div>`;
}

// ---------- Event ----------
const fxText = ops => ops && ops.length ? ops.map(([o, a, n]) => o === 'cash' ? (a < 0 ? 'lose $' + -a : 'gain $' + a) : o === 'add' ? `+${n} ${C.SYM[a].n}` : o === 'rm' ? `remove ${n > 5 ? 'all' : 'up to ' + n} ${C.SYM[a].n}${n > 1 ? 's' : ''}` : o === 'cert' ? 'level up a random combination' : o === 'ref' ? 'new reference: ' + C.REF[a].n : o === 'inflate' ? 'a random line gets a grander title' : `a random ${C.RAR[a].toLowerCase()}-or-better perk`).join(', ') : 'nothing';
function eventUI() {
  const e = C.EVENTS[R.ev.i], v = R.ev;
  $('#stage').innerHTML = `<div class="paper memo"><h2>${e.n}</h2><p>${e.t}</p><div id="hint">${v.out ? '' : hint()}</div>${v.out ? `<div class="offer ${v.ok ? '' : 'lost'}"><span>${e.o[v.pick].p < 1 ? (v.ok ? 'It worked' : 'It did not work') : e.o[v.pick].l}</span><b class="s">${v.out.join(', ') || 'Nothing happens'}</b></div><div class="row">${btn('evdone', 'Back to it', { c: 'go' })}</div>`
    : `<div class="opts">${e.o.map((o, i) => btn('ev', `<b>${o.l}</b><span>${pc(o.p)}: ${fxText(o.w)}</span>${o.p < 1 ? `<span>${pc(1 - o.p)}: ${fxText(o.x)}</span>` : ''}`, { v: i, c: 'opt', off: o.need && R.cash < o.need })).join('')}</div><p class="sm">You have $${R.cash}.</p>`}</div>`;
}

// ---------- Networking ----------
let preview = {};
function shopUI() {
  const s = R.shop, full = R.perks.length >= E.slots(R), nr = E.reels(R.stage), H = U('hc') ? E.hcFor(R, R.stage).map(E.bossInfo) : [], wv = R.stage < R.waive;
  const line = (id, i, kind, $$_, sold) => `<li class="it r${C.SYM[id].r}${sold ? ' sold' : ''}">${ic(id)}<b>${E.nm(R, id)}</b><p>${plain(C.SYM[id].d)}</p>${U('perk') ? `<i>${C.SEC[C.SYM[id].g]}</i>` : ''}<small class="ev" data-e="${kind}:${i}"></small>${sold ? '<em>' + (sold === 2 ? 'Left behind' : 'Yours') + '</em>' : btn('buy', kind === 'free' ? 'Take it' : '$' + $$_, { v: kind + ':' + i, c: 'go', off: kind !== 'free' && R.cash < $$_ })}</li>`;
  $('#stage').innerHTML = `<div class="shop"><div class="top"><div><h2>${U('perk') ? 'Between jobs' : 'What did you learn?'}</h2><p>${R.side ? `${C.WAIVED[(R.stage - 1) % C.WAIVED.length]} You are now ${an(E.stageName(R.stage - 1))}. ` : ''}${U('perk') ? `Next up: ${E.stageName(R.stage)}.${nr > E.reels(R.stage - 1) ? ` You will use ${nr} lines at once, one more than before.` : ''}` : 'Pick one thing to put on your résumé.'} ${U('odds') ? 'Average answer now <b id="avg">…</b>' : ''}</p></div>${U('cash') ? `<div class="purse">$${R.cash}</div>` : ''}</div>
  <div id="hint">${hint()}</div>
  ${wv ? '' : H.map(b => `<div class="note"><b>${b.n}</b> does the hiring for the next one. ${b.d}</div>`).join('')}
  ${U('perk') ? '<h3>Take one thing from your old desk</h3>' : ''}<ul class="items">${s.free.map((id, i) => line(id, i, 'free', 0, s.freeDone ? (s.took === i ? 1 : 2) : 0)).join('')}</ul>
  ${U('perk') ? `<h3>${s.perkDone ? 'Perk bought' : 'Buy one perk'}</h3><ul class="items" id="perks">${s.perks.map((p, i) => { const d = C.PERK[p.id]; return `<li class="it perk r${d.r}${s.perkDone && !p.sold ? ' sold' : ''}"><i>${C.RAR[d.r]}</i><b>${d.n}</b><p>${d.d}</p><q>${d.f}</q><small class="ev" data-e="perk:${i}"></small>${p.sold ? '<em>Yours</em>' : s.perkDone ? '<em>Off the table</em>' : btn('buy', full ? 'No slot free' : '$' + p.$, { v: 'perk:' + i, c: 'go', off: full || R.cash < p.$ })}</li>`; }).join('')}
  </ul>` : ''}
  ${U('buy') ? `<h3>Courses, contacts and other additions</h3><ul class="items add">${s.lines.map((l, i) => line(l.id, i, 'line', l.$, l.sold)).join('')}
  <li class="it cert${s.cert.sold ? ' sold' : ''}"><i>Course</i><b>${C.HANDS[s.cert.id].cert}</b><p>${C.HANDS[s.cert.id].n} (${C.HANDS[s.cert.id].k}): +${C.HANDS[s.cert.id].up[0]} substance, +${C.HANDS[s.cert.id].up[1]} delivery, for good.</p><small class="ev" data-e="cert:0"></small>${s.cert.sold ? '<em>Framed</em>' : btn('buy', '$' + s.cert.$, { v: 'cert:0', c: 'go', off: R.cash < s.cert.$ })}</li>
  ${s.ref ? `<li class="it${s.ref.sold ? ' sold' : ''}"><i>Reference</i><b>${C.REF[s.ref.id].n}</b><p>${C.REF[s.ref.id].d}</p><small class="ev up">${pc(C.REF[s.ref.id].p)} chance to vouch</small>${s.ref.sold ? '<em>In your phone</em>' : btn('buy', '$' + s.ref.$, { v: 'ref:0', c: 'go', off: R.cash < s.ref.$ })}</li>` : ''}</ul>` : ''}
  <div class="row foot">${U('buy') ? btn('roll', 'See other options, $' + s.re, { c: 'alt', off: R.cash < s.re }) : ''}${U('perk') ? btn('offers', (s.freeDone ? '' : 'Take nothing, ') + (wv ? 'accept the next title' : !U('offers') ? (s.freeDone ? 'Next: ' + E.stageName(R.stage) : 'move on') : s.freeDone ? 'See who is hiring' : 'see who is hiring'), { c: 'go' }) : ''}</div>
  ${!U('buy') ? '' : `<p class="sm">Perk odds here: ${E.rarityOdds(R).map((p, i) => p ? C.RAR[i].toLowerCase() + ' ' + pc(p) : '').filter(Boolean).join(', ')}. Averages leave out who is asking and anything that grows or pays later. Cut or inflate résumé lines and sell perks in the panel.</p>`}</div>`;
  const tok = ++evTok, base = E.avgPull(R, nr); if (!U('odds')) return; $('#avg').textContent = f1(base);
  const todo = $$('.ev[data-e]'); (function next() {
    if (tok !== evTok || !todo.length || !R || R.phase !== 'shop') return; const el = todo.shift(), [k, i] = el.dataset.e.split(':');
    const q = Object.assign({}, R, { res: Object.assign({}, R.res), perks: R.perks.slice(), cert: Object.assign({}, R.cert) }); let id;
    if (k === 'perk') { id = s.perks[i].id; if (s.perks[i].sold) return next(); E.gainPerk(q, id); } else if (k === 'cert') { if (s.cert.sold) return next(); q.cert[s.cert.id] = (q.cert[s.cert.id] || 0) + 1; } else { id = k === 'free' ? s.free[i] : s.lines[i].id; if (k === 'free' ? s.freeDone : s.lines[i].sold) return next(); E.add(q, id, 1); }
    const v = E.avgPull(q, nr), d = (v / base - 1) * 100; el.textContent = Math.abs(d) < .5 ? 'Average answer stays about the same' : `Average answer ${f1(base)} → ${f1(v)} (${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(0)}%)`; el.classList.add(d > .5 ? 'up' : d < -.5 ? 'dn' : 'same'); setTimeout(next, 0);
  })();
}

// ---------- Offers ----------
let offP = [];
function offersUI() {
  if (!U('offers')) { E.accept(R, 0); picks = []; return render(); } // no choice yet: life offers you exactly one thing
  const H = U('hc') ? E.hcFor(R, R.stage).map(E.bossInfo) : [];
  if (!R.offP) R.offP = R.offers.map(o => E.offerPreview(R, o, 1500).p); offP = R.offP; save();
  $('#stage').innerHTML = `<div class="shop"><div class="top"><div><h2>Who is hiring</h2><p>The title is ${E.stageName(R.stage)} at all three. All three are “fast-paced.”</p></div></div>
  <div id="hint">${hint()}</div>${months()}
  ${H.map(b => `<div class="note"><b>${b.n}</b> somehow does the hiring at all three. ${b.d} <q>${b.q}</q></div>`).join('')}
  <ul class="jobs">${R.offers.map((o, i) => { const c = C.CO[o.id], j = E.offerPreview(R, o, 0), p = offP[i]; return `<li><i>${c.k}</i><h3>${o.co}</h3><p>${c.d}</p><ol class="path">${j.rounds.map(x => `<li title="${C.ROUND[x].d}">${C.ROUND[x].n}</li>`).join('')}</ol><dl><div><dt>Rewords</dt><dd>${j.favors}</dd></div><div><dt>Bonus</dt><dd>$${Math.max(0, 4 + Math.floor(R.stage / 3) + c.b)}</dd></div></dl><div class="odd ${p > .75 ? 'hi' : p > .4 ? 'md' : 'lo'}"><b>${pc(p)}</b> of you get it</div>${crowd(p)}${btn('accept', 'Apply', { v: i, c: 'go' })}</li>`; }).join('')}</ul>
  <p class="sm">From 1,500 simulated applications each, honest and without rewording. A rejection costs a month of savings and adds a Rejection letter to your résumé.</p></div>`;
}

// ---------- Birth, waivers, rejection ----------
const condLine = () => R.cond ? `<b>${C.COND[R.cond].n}</b> ${C.COND[R.cond].d}` : '';
function birthUI() {
  const c = C.CLASS[R.cls], k = C.COND[R.cond], adv = Object.keys(C.INH).filter(k => E.lv(M, k) && k !== 'auto'), shown = R.drawn || !k;
  $('#stage').innerHTML = `<div class="paper birth"><div class="top"><h2>Certificate of birth</h2>${you('bigyou')}</div>
  ${k ? `<div class="cond g${k.g + 1}" id="cond"><small>Condition at birth, drawn at random</small><b>${shown ? k.n : '…'}</b><p>${shown ? k.d : '&nbsp;'}</p><q>${shown ? k.f : '&nbsp;'}</q><em>${shown ? pc(R.condP) + ` of children born ${c.n.toLowerCase()} get this` : 'Drawing'}</em></div>` : ''}
  <div id="hint">${shown ? hint() : ''}</div><dl><div><dt>Family standing</dt><dd>${c.n}</dd></div><div><dt>Parents</dt><dd>${c.par}</dd></div><div><dt>Savings</dt><dd>${R.life} months, $${R.cash}</dd></div></dl>
  ${adv.length ? `<h3>Inherited advantages</h3><ul class="adv">${adv.map(k => `<li><b>${C.INH[k].n}</b> ${C.INH[k].e(E.lv(M, k))}</li>`).join('')}</ul>` : ''}
  <div class="row">${btn('grow', shown ? (R.waive ? 'Grow up, briefly' : 'Grow up and get a job') : 'Being born', { c: 'go', off: !shown, id: 'grow' })}</div></div>`;
  if (!shown) drawBirth();
}
let drawing = null;
async function drawBirth() { // the result is already drawn; this only builds suspense
  if (drawing === R) return; const run = drawing = R, o = Object.keys(E.condOdds(M, R.cls)); busy = true; skip = false;
  if (!calm.matches) for (let i = 0; i < 16; i++) { const el = $('#cond b'); if (R !== run || !el) break; el.textContent = C.COND[o[Math.floor(Math.random() * o.length)]].n; SND.tick(i % 6); await wait(50 + i * i * 1.3); }
  if (drawing === run) { drawing = null; busy = false; } if (R !== run || run.drawn || run.phase !== 'birth') return; run.drawn = 1; M.births[run.cond] = 1; if (Object.keys(M.births).length >= 10) ach('births'); const g = C.COND[run.cond].g; g > 0 ? SND.win(2) : g < 0 ? SND.lose() : SND.stamp(); render(); const c = $('#cond'); c && !calm.matches && c.animate([{ transform: 'scale(1.12) rotate(-1.5deg)' }, { transform: 'none' }], 260); if (g > 0) burst(24);
}
function waivedUI() {
  const n = E.stageName(R.stage), rs = R.stage < 12 ? C.STAGES[R.stage].r : [];
  $('#stage').innerHTML = `<div class="paper waived"><h2>${n}? It is yours</h2><ul class="wv">${rs.map(x => `<li><s>${C.ROUND[x].n}</s><b>Waived</b></li>`).join('')}</ul><p class="cause">${C.WAIVED[R.stage % C.WAIVED.length]}</p><div class="row">${btn('waive', 'Accept, modestly', { c: 'go' })}</div><p class="sm">Signing bonus $${4 + Math.floor(R.stage / 3)}. Jobs you did not interview for add nothing to the wealth you leave behind. You already had it.</p></div>`;
}
function rejectedUI() {
  const l = R.lost;
  $('#stage').innerHTML = `<div class="paper slip"><h2>We regret to inform you</h2><p class="cause">${C.REGRET[hash(R.rng) % C.REGRET.length]}</p><p>You reached round ${l.ri + 1} of ${l.of} at ${/^(Internal|Any|the)/.test(l.co) ? 'the place that knows you best' : l.co} and fell at the ${C.ROUND[l.round].n.toLowerCase()}.</p>${months()}<div id="hint">${hint()}</div><p>A Rejection letter has been added to your résumé. It will come up.</p><div class="row">${btn('retry', R.life === 1 ? 'Apply elsewhere, on your last month' : 'Apply elsewhere', { c: 'go' })}</div></div>`;
}

// ---------- Endings ----------
function finish(cause) {
  const w = !R.met && !C.CAUSE.includes(cause) ? 0 : E.wealth(R), od = E.careerOdds(R); R.phase = 'over'; R.end = { w, cause, luck: E.luck(R), odds: od, merit: one(C.MERIT) };
  M.wealth += w; M.life += w; M.runs++; M.best = Math.max(M.best, R.stage); if (R.won && !R.counted) { M.wins++; R.counted = 1; } if (!R.won && C.CAUSE.includes(cause)) ach('fired');
}
function crownUI() {
  $('#stage').innerHTML = `<div class="paper"><h2>You won capitalism</h2><p>You are Chief executive and there is nothing left to climb. The view is mostly other buildings.</p>${R.waivedN ? `<p>${R.waivedN} of your ${R.stage} jobs came without an interview. The profile piece will say “from the mailroom.”</p>` : '<p>Nobody waived anything for you. Your children will not have that problem.</p>'}<p>The chance of a career like this one was ${oddsTxt(E.careerOdds(R))}. You will be asked for advice.</p><div class="row">${btn('stay', 'Stay on, targets nearly double each job', { c: 'alt' })}${btn('retire', 'Retire with honors', { c: 'go' })}</div><p class="sm">Staying on earns more wealth per job. You keep the win either way.</p></div>`;
}
const oddsTxt = p => p >= .67 ? pc(p) : '1 in ' + f(Math.max(2, 1 / p));
function overUI() {
  const e = R.end, L = Math.round(e.luck * 100), up = L >= 50;
  $('#stage').innerHTML = `<div class="paper slip"><h2>${R.won ? 'Happy retirement' : C.CAUSE.includes(e.cause) ? 'Savings: zero' : 'Letter of resignation'}</h2><p class="cause">${e.cause}</p>
  <dl><div><dt>Highest title</dt><dd>${E.stageName(R.stage - 1)}</dd></div><div><dt>Best answer</dt><dd>${f(R.best)}</dd></div><div><dt>Odds of getting this far</dt><dd>${R.hist.length ? oddsTxt(e.odds) : 'Certain'}</dd></div></dl>
  <h3>Performance review</h3><div class="luck"><i style="left:${Math.min(98, Math.max(2, L))}%"></i></div><p>${up ? `Your words came out luckier than ${L}% of careers with the same choices. The official record credits ${R.waivedN ? 'hard work, not the ' + R.waivedN + ' waived interviews' : e.merit}.` : `Your words came out unluckier than ${100 - L}% of careers with the same choices. The official record says “attitude.”`}</p>
  <div class="offer"><span>Left to your heirs</span><b>${f(e.w)} wealth</b></div><div class="row">${btn('estate', 'Read the will', { c: 'go' })}</div></div>`;
}

// ---------- Estate (meta) ----------
function estateUI() {
  const e = Math.min(M.eco, M.ecoMax), rate = C.FUND[E.lv(M, 'fund')];
  $('#stage').innerHTML = `<div class="shop estate"><div class="top"><div><h2>The reading of the will</h2><p>You are your own heir. ${(() => { const k = E.classOf(M), n = C.CLASS[k + 1]; return `Next life you are born <b>${C.CLASS[k].n.toLowerCase()}</b>${n ? `. A few more advantages and it is <b>${n.n.toLowerCase()}</b>` : ''}.`; })()} Call it merit.</p></div><div class="purse">${f(Math.floor(M.wealth))}<small>wealth${rate ? `, +${rate} an hour` : ''}</small></div></div>
  <div class="row">${btn('born', `Be born again<small>Career ${M.runs + 1}, ${C.ECO[e].n}</small>`, { c: 'go huge' })}</div>
  <div id="hint">${hint()}</div>${M.runs > 1 ? `<div class="tabs">${[['inh', 'Inheritance'], ['births', `Births ${Object.keys(M.births).length} of ${Object.keys(C.COND).length}`], ['ach', `Milestones ${Object.keys(M.ach).length} of ${Object.keys(C.ACH).length}`]].map(t => btn('tab', t[1], { v: t[0], c: tab === t[0] ? 'on' : '' })).join('')}</div>` : ''}
  ${tab === 'inh' ? `<ul class="items inh">${Object.keys(C.INH).filter(k => { const w = C.INHWHEN[k]; return E.lv(M, k) || (M.runs >= (w.runs || 0) && (!w.need || U(w.need))); }).map(k => { const d = C.INH[k], l = E.lv(M, k), c = E.inhCost(M, k); return `<li class="it${l ? ' own' : ''}"><b>${d.n}${d.max > 1 && l ? ` <em>${l}</em>` : ''}</b><p>${d.d}</p><small>${l ? 'Now ' + d.e(l) : 'Not yours yet'}${c != null && l + 1 <= d.max && d.max > 1 ? ', next ' + d.e(l + 1) : ''}</small>${c == null ? '<em class="max">Fully entitled</em>' : btn('inh', f(c) + ' wealth', { v: k, c: 'go', off: M.wealth < c })}</li>`; }).join('')}</ul>`
    : tab === 'births' ? (() => { const o = E.condOdds(M); return `<p>Every life draws one of these. Better families draw better ones.</p><ul class="ach">${Object.keys(C.COND).map(k => { const c = C.COND[k]; return `<li class="${M.births[k] ? 'got' : ''}"><b>${c.n}</b><span>${c.d}</span><em>${o[k] ? pc(o[k]) + ' next life' : c.min && E.classOf(M) < c.min ? 'Only if born ' + C.CLASS[c.min].n.toLowerCase() + ' or better' : 'Not at your standing'}</em></li>`; }).join('')}</ul>`; })() : `<ul class="ach">${Object.keys(C.ACH).map(k => `<li class="${M.ach[k] ? 'got' : ''}"><b>${C.ACH[k].n}</b><span>${C.ACH[k].d}</span><em>${C.ACH[k].w} wealth</em></li>`).join('')}</ul>`}
  ${!M.ecoMax ? '' : `<h3>Economic conditions at birth</h3><div class="ecos">${C.ECO.map((x, i) => btn('eco', i <= M.ecoMax ? `<b>${x.n}</b><span>${x.d}</span><small>Wealth ×${x.w}</small>` : `<b>Locked</b><span>Finish as Chief executive in ${C.ECO[i - 1].n}.</span>`, { v: i, c: e === i ? 'on' : '', off: i > M.ecoMax })).join('')}</div>`}
  <p class="sm">Careers ended: ${M.runs}. Retired as Chief executive: ${M.wins}. Highest title: ${E.stageName(M.best - 1)}. Best answer: ${f(M.bestPull)}.</p></div>`;
}

// ---------- Menu ----------
function sheet(h) { const s = $('#sheet'); s.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Menu">${h}${btn('close', 'Close', { c: 'go' })}</div>`; s.hidden = false; $('#b-menu').setAttribute('aria-expanded', true); s.querySelector('button').focus(); }
const shut = () => { $('#sheet').hidden = true; $('#b-menu').setAttribute('aria-expanded', false); };
function menu(m) {
  if (m === 'quit') return sheet(`<h2>Resign?</h2><p>This career ends now and leaves ${f(R.met ? E.wealth(R) : 0)} wealth. No one will remember the email you send.</p>${btn('quit2', 'Resign', { c: 'alt' })}`);
  if (m === 'wipe') return sheet(`<h2>Erase everything?</h2><p>All wealth, inheritance and milestones are gone for good. Copy your save code first if you might regret it.</p>${btn('wipe2', 'Erase my bloodline', { c: 'alt' })}`);
  sheet(`<h2>Employee handbook</h2>
  <p><b>The goal.</b> Every job is a hiring process. Get them interested enough in every round and it is yours. Fail a round and you lose a month of savings. No savings, no career.</p>
  <p><b>What you say comes from your résumé,</b> at random. Interest is substance × delivery, and repeating yourself raises delivery: ${['pair', 'two', 'three', 'full', 'four', 'five'].map(k => C.HANDS[k].k + ' ×' + C.HANDS[k].m).join(', ')}.</p>
  ${Object.keys(C.ROUND).filter(k => !M.unl || M.tips[k] || k === 'letter').map(k => `<p><b>${C.ROUND[k].n}.</b> ${C.ROUND[k].d}</p>`).join('')}
  ${!U('lie') ? '' : `<p><b>Exaggerate</b> to double an answer or get nothing for it. Each lie makes the next one 10% less likely to work and every reference ${pc(C.LIE)} less likely to vouch, until the job is decided.</p>`}
  ${!U('reword') ? '' : '<p><b>Reword</b> swaps one line for another random one, or calls a reference again. You get a few per application.</p>'}
  <p><b>The odds are real.</b> The same function scores you and fills the panel. Nothing adapts to you, and reloading will not change a result. The last line comes slower when a big match is possible, but it is already drawn.</p>
  <p class="sm">Keys: Space presses the main button, E exaggerates, 1 to 5 reword a line.</p>
  <label for="code">Save code</label><textarea id="code" rows="2" spellcheck="false"></textarea><div class="row">${btn('copy', 'Copy save', { c: 'alt' })}${btn('import', 'Load this code', { c: 'alt' })}</div>
  <div class="row">${R && view === 'game' && R.phase !== 'over' ? btn('quit', 'Resign', { c: 'alt' }) : ''}${btn('wipe', 'Erase save', { c: 'alt' })}</div>`);
  $('#code').value = btoa(unescape(encodeURIComponent(pack())));
}

// ---------- Hints: at most one per screen, inline, never on top of anything ----------
const wk = t => R && R.phase === 'work' && R.job.type === t, ph = p => R && view === 'game' && R.phase === p;
const HON = { resume: () => ph('shop') && !R.shop.freeDone && !U('perk'), perk: () => ph('shop') && U('perk'), cut: () => ph('shop') && U('cut'), buy: () => ph('shop') && U('buy'), inflate: () => ph('shop') && U('inflate'),
  refs: () => wk('refs'), task: () => wk('task'), int: () => wk('int'), int2: () => wk('int2'), dinner: () => wk('dinner'), board: () => wk('board'), hc: () => ph('work') && R.job.hc.length, lie: () => ph('work') && U('lie') && !R.job.nolie && R.job.type !== 'refs', reword: () => ph('work') && U('reword') && R.job.favors > 0 && R.job.type !== 'refs', sum: () => ph('work') && U('sum') && R.job.type !== 'refs',
  offers: () => ph('offers'), counter: () => ph('bonus') && U('counter'), event: () => ph('event'), reject: () => ph('rejected'), born: () => ph('birth') && R.cond && R.drawn, will: () => view === 'estate' };
let hintAt = '', hintId = null;
function hint() {
  const at = view + (R ? R.phase + R.stage + (R.job ? R.job.type + R.job.co : '') : ''); if (at !== hintAt) { if (hintId) M.tips[hintId] = 1; hintAt = at; hintId = null; }
  if (!hintId || !HON[hintId]()) hintId = Object.keys(HON).find(k => !M.tips[k] && HON[k]()) || null;
  return hintId ? `<div class="mum">${face('mum', 2)}<p><b>Your mother:</b> ${C.HINTS[hintId]}</p></div>` : '';
}

// ---------- Story ----------
function beat() { // the next unseen scene for this moment, or null
  if (!R || view !== 'game') return null; const S = M.story, p = R.phase, st = R.stage;
  if (p === 'birth') return R.first ? { k: 'pro', s: C.PROLOGUE[R.pro || 0] } : M.unl && !S.rebirth ? { k: 'rebirth', s: C.REBIRTH } : null;
  if (p === 'over') return M.unl && !S.death && !R.won ? { k: 'death', s: C.DEATH } : null;
  if (['bonus', 'shop', 'event', 'offers'].includes(p) && C.STORY[st] && !S[st] && !R.side && !(R.bonus && R.bonus.tries)) return { k: st, s: C.STORY[st] };
  if (p === 'offers') for (const k of ['1b', '2b', '4b']) if (!S[k] && st >= parseInt(k)) return { k, s: C.STORY[k] };
  if (p === 'work' && R.job.type === 'refs' && !S['3b']) return { k: '3b', s: C.STORY['3b'] };
  if (p === 'work' && U('lie') && !S['3c'] && !R.job.nolie && !R.job.ri && !R.job.used && !R.job.pend) return { k: '3c', s: C.STORY['3c'] };
  return null;
}
const wall = '<rect width="440" height="170" fill="#ffd3de"/><rect y="128" width="440" height="42" fill="#c9728a"/>', art = {
  birth: () => `<svg viewBox="0 0 440 170">${wall}<rect x="40" y="22" width="78" height="64" fill="#cfd6f7" stroke="#2a0e1c" stroke-width="4"/><path d="M79 22v64M40 54h78" stroke="#2a0e1c" stroke-width="3"/><path d="M160 84h124l-14 46h-96z" fill="#fff" stroke="#2a0e1c" stroke-width="4"/><path d="M270 86h12l-13 42h-12z" fill="#d9ccd6"/><path d="M182 130v20M262 130v20" stroke="#2a0e1c" stroke-width="5"/><circle cx="180" cy="154" r="7" fill="#2a0e1c"/><circle cx="264" cy="154" r="7" fill="#2a0e1c"/><path d="M172 86q50-26 102 0z" fill="#ffe45c" stroke="#2a0e1c" stroke-width="4"/><circle cx="194" cy="70" r="17" fill="#f0b48f" stroke="#2a0e1c" stroke-width="4"/><path d="M187 70h4M198 70h4M190 78q4-4 8 0" stroke="#2a0e1c" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M194 53q-2-9 6-9" fill="none" stroke="#2a0e1c" stroke-width="3" stroke-linecap="round"/><g transform="rotate(5 330 100)"><rect x="296" y="88" width="66" height="28" fill="#fff" stroke="#2a0e1c" stroke-width="3"/><path d="M306 98h20M306 107h44" stroke="#b99aa5" stroke-width="3"/></g></svg>`,
  table: () => `<svg viewBox="0 0 440 170">${wall}<rect x="286" y="18" width="104" height="70" fill="#2a2f6b" stroke="#2a0e1c" stroke-width="4"/><path d="M300 88V60h16v28M322 88V46h20v42M350 88V64h22v24" fill="#4a52a8" stroke="#2a0e1c" stroke-width="2"/><circle cx="372" cy="34" r="8" fill="#fff3b8"/><path d="M70 104h220v11H70z" fill="#b9743f" stroke="#2a0e1c" stroke-width="4"/><path d="M88 115v44M272 115v44" stroke="#2a0e1c" stroke-width="7"/><path d="M196 104q-6-40 24-40t24 40z" fill="#8b93a8" stroke="#2a0e1c" stroke-width="4"/><path d="M244 80l16-10" stroke="#2a0e1c" stroke-width="7" stroke-linecap="round"/><path d="M206 64q14-20 28 0" fill="none" stroke="#2a0e1c" stroke-width="5"/><g fill="#fff" stroke="#2a0e1c" stroke-width="3"><path d="M96 96l40-6 4 12-42 2z"/><path d="M104 84l42 4-4 12-40-4z"/></g><path d="M112 90h22" stroke="#e0263f" stroke-width="4"/><path d="M330 104h44M334 104v52M370 104v52M374 104V62" stroke="#2a0e1c" stroke-width="6" stroke-linecap="round"/></svg>`,
  office: () => `<svg viewBox="0 0 440 170"><rect width="440" height="170" fill="#cfd6f7"/><rect y="132" width="440" height="38" fill="#8f5a45"/><path d="M0 14h440M0 24h440" stroke="#aab4e6" stroke-width="4"/><rect x="36" y="58" width="120" height="74" fill="#d9ccc0" stroke="#2a0e1c" stroke-width="4"/><rect x="156" y="58" width="120" height="74" fill="#ece4d2" stroke="#2a0e1c" stroke-width="4"/><rect x="276" y="58" width="120" height="74" fill="#d9ccc0" stroke="#2a0e1c" stroke-width="4"/><g fill="#fff" stroke="#2a0e1c" stroke-width="3"><rect x="184" y="76" width="58" height="38" fill="#2337d8"/><path d="M206 114h14v10h-14z"/><rect x="54" y="72" width="24" height="18"/><rect x="86" y="76" width="18" height="24" fill="#ffe45c"/><rect x="330" y="72" width="40" height="26"/></g><path d="M192 86h30M192 96h20" stroke="#fff" stroke-width="3"/><path d="M302 132q-8-30 6-34 14 4 6 34z" fill="#4aa564" stroke="#2a0e1c" stroke-width="3"/></svg>`,
  phone: () => `<div class="duo">${face('mum', 2)}<svg viewBox="0 0 120 130"><path d="M34 14q-16 6-14 28 6 50 54 74 16 6 24-10l-18-20-14 8Q48 82 44 58l12-10z" fill="#e0263f" stroke="#2a0e1c" stroke-width="4" stroke-linejoin="round"/><path d="M76 34q14 6 16 22M84 16q24 8 28 36" fill="none" stroke="#2a0e1c" stroke-width="5" stroke-linecap="round"/></svg></div>`,
  greg: () => `<div class="duo">${face('greg', 2)}<div class="you2">${you()}</div></div>`,
  refs: () => `<div class="trio">${['mum', 'mate', 'land'].map(k => `<div>${face(k, 1)}<b>${C.REF[k].n}</b><small>${C.REF[k].d}</small></div>`).join('')}</div>`,
  resume: () => `<ul class="cv">${Object.keys(R.res).map(k => `<li>${ic(k)}<span><b>${C.SYM[k].n}</b>${{ reject: 'You have been looking for a while', coffee: 'You can make it', email: 'You have sent some', sheet: 'You opened one once', shake: 'Firm, but not weird' }[k] || ''}</span><em>${C.SYM[k].v}</em><small>× ${R.res[k]}</small></li>`).join('')}</ul>`,
  ad: () => `<div class="ad"><small>SITUATIONS VACANT</small><b>Unpaid intern</b><p>Must have five years of experience. No timewasters. No wage.</p><p>Write to Dana Harmon, Dobbs & Son.</p></div><div class="stamps">${'<i></i>'.repeat(4)}</div>`,
};
function storyUI(b) {
  const S = b.s; $('#stage').innerHTML = `<div class="story" id="mc"><div class="art a-${S.art}">${art[S.art]()}</div><h2>${S.t}</h2>${S.l.map((l, i) => `<p style="animation-delay:${.25 + i * .7}s">${l}</p>`).join('')}<div class="row">${btn('beat', S.b, { c: 'go huge', id: 'beat' })}</div></div>`;
}
function askUI() { $('#stage').innerHTML = `<div class="story" id="mc"><h2>The beginning has been rewritten</h2><p>The game now starts as a story and opens up slowly. You have an older save with ${f(Math.floor(M.wealth))} wealth and ${M.runs} ${M.runs === 1 ? 'career' : 'careers'} behind it.</p><p>If you start from the beginning, the old save is kept as a backup in this browser.</p><div class="row">${btn('fresh', 'Start from the beginning', { c: 'go huge' })}${btn('keep', 'Keep my old save', { c: 'alt huge' })}</div></div>`; }

// ---------- Render & actions// ---------- Render & actions ----------
function render() {
  document.body.dataset.v = view === 'estate' ? 'estate' : R ? R.phase : 'estate';
  const b = !ask && beat(); if (ask || b) document.body.dataset.v = 'story';
  headUI(); towerUI();
  if (ask) { sideUI(); askUI(); } else if (b) { sideUI(); storyUI(b); }
  else if (view === 'estate' || !R) { view = 'estate'; estateUI(); sideUI(); }
  else { if (R.phase === 'work') calc(); sideUI(); ({ birth: birthUI, waived: waivedUI, rejected: rejectedUI, work: workUI, bonus: bonusUI, event: eventUI, shop: shopUI, offers: offersUI, crown: crownUI, over: overUI })[R.phase](); }
  if (!ask) save(); if (R && R.phase === 'work') roll();
}
const go = () => { render(); scrollTo(0, 0); };
const A = {
  turn: () => turn(), night: () => turn({ night: true }), guest: v => turn({ who: v }), say: () => say(false), lie: () => say(true), fav: v => favor(+v),
  pick: v => { if (busy) return; const j = R.job, i = picks.indexOf(v); if (i >= 0) picks.splice(i, 1); else { if (picks.length >= j.calls) picks.shift(); picks.push(v); } SND.click(); refRound(); }, call: () => call(), redial: v => redial(+v), endrefs: () => endRefs(),
  grow: () => { E.grownUp(R); SND.click(); go(); }, retry: () => { E.openOffers(R); R.offP = null; SND.click(); go(); },
  waive: () => { const st = R.stage; E.takeWaived(R); E.unlock(M, R); steps(st); SND.promo(); burst(50, true); go(); },
  inflate: v => { if (E.buy(R, 'inflate', v)) { if (R.pol[v] === 2) ach('inflate'); SND.win(1); render(); } },
  auto: () => { auto = !auto; if (busy) return; R.job.type === 'refs' ? refRound() : ctl(R.job.pend ? E.evalPull(R.job.pend, E.ctx(R, R.job)) : null); again(); },
  counter: () => { const was = R.bonus.amt, w = E.counterOffer(R); if (w == null) return; if (w) { SND.win(R.bonus.tries); burst(20 * R.bonus.tries); if (R.counter >= 3) ach('counter'); } else { SND.lose(); if (was >= 10) ach('greedy'); } render(); const a = $('#amt'); a && !calm.matches && a.animate([{ transform: 'scale(1.7)' }, { transform: 'none' }], 300); },
  bank: () => { SND.cash(); E.bank(R); if (R.cash >= 50) ach('rich'); if (R.phase === 'crown') { R.won = 1; ach('ceo'); if (R.eco >= M.ecoMax && M.ecoMax < C.ECO.length - 1) { M.ecoMax = R.eco + 1; toast(`<b>New economy unlocked</b><span>${C.ECO[M.ecoMax].n}</span>`, 'gold'); } SND.promo(); burst(200, true); } go(); },
  ev: v => { if (E.resolveEvent(R, +v)) { R.ev.ok ? SND.win(1) : SND.lose(); render(); } },
  evdone: () => { E.openShop(R); go(); },
  buy: v => { const [k, i] = v.split(':'); if (E.buy(R, k, +i)) { k === 'free' ? SND.stamp() : SND.cash(); if (k === 'free' && !U('perk')) return A.offers(); render(); } },
  sell: v => { E.buy(R, 'sell', +v); SND.cash(); render(); }, move: v => { E.movePerk(R, +v); SND.click(); render(); },
  trim: v => { if (E.buy(R, 'trim', v)) { SND.stamp(); render(); } }, roll: () => { if (E.buy(R, 'roll')) { SND.pull(); render(); } },
  offers: () => { E.openOffers(R); R.offP = null; SND.click(); go(); },
  accept: v => { E.accept(R, +v, offP[v]); R.offP = null; picks = []; SND.stamp(); auto = false; go(); },
  stay: () => { E.afterBonus(R); go(); }, retire: () => { finish('Left at the top, by the private elevator.'); go(); },
  estate: () => { view = 'estate'; R = null; tab = 'inh'; go(); }, tab: v => { tab = v; render(); }, eco: v => { M.eco = +v; SND.click(); render(); },
  inh: v => { if (E.inherit(M, v)) { SND.cash(); burst(14); render(); } },
  born: () => { R = E.newRun(M, Math.min(M.eco, M.ecoMax)); picks = []; view = 'game'; SND.stamp(); go(); },
  beat: () => { const b = beat(); if (!b) return; SND.stamp(); if (b.k === 'pro') { R.pro = (R.pro || 0) + 1; if (R.pro >= C.PROLOGUE.length) E.grownUp(R); } else M.story[b.k] = 1; go(); },
  fresh: () => { try { localStorage.setItem('atwill.backup', pack()); } catch (e) {} ask = 0; fresh(); go(); }, keep: () => { ask = 0; M.unl = null; for (const k of ['1b', '2b', '3c', '4b']) M.story[k] = 1; go(); },
  close: shut, quit: () => menu('quit'), wipe: () => menu('wipe'),
  quit2: () => { if (busy) return; shut(); auto = false; finish('Resigned. The form had a dropdown, and you picked “Other.”'); go(); },
  wipe2: () => { if (busy) return; shut(); auto = false; fresh(); go(); },
  copy: () => { const c = $('#code'); c.select(); (navigator.clipboard ? navigator.clipboard.writeText(c.value) : Promise.reject()).then(() => toast('<b>Save copied</b>'), () => toast('<b>Select the code and copy it by hand</b>')); },
  import: () => { if (busy) return; const m = M, r = R, w = view; try { load(decodeURIComponent(escape(atob($('#code').value.trim())))); shut(); auto = false; go(); toast('<b>Save loaded</b>'); } catch (e) { M = m; R = r; view = w; toast('<b>That code is not a valid save</b>'); } },
};
document.addEventListener('click', e => {
  SND.boot(); const b = e.target.closest('[data-a]'); if (b && !b.disabled) { A[b.dataset.a](b.dataset.v); return; }
  if (e.target.id === 'sheet') shut();
});
$('#b-snd').onclick = () => { M.set.snd = M.set.snd ? 0 : 1; headUI(); SND.boot(); SND.click(); save(); };
$('#b-spd').onclick = () => { M.set.spd = M.set.spd % 3 + 1; headUI(); SND.click(); save(); };
$('#b-menu').onclick = () => $('#sheet').hidden ? menu() : shut();
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') return shut(); if (!$('#sheet').hidden || e.ctrlKey || e.metaKey || e.altKey || !R || view !== 'game' || R.phase !== 'work') return;
  const t = e.target.closest('button'), p = $('#pull'); if (e.key === ' ' && p && (!t || ['pull', 'lie', 'beat'].includes(t.id) || t.dataset.a === 'fav')) { e.preventDefault(); if (!e.repeat) { SND.boot(); p.click(); } }
  else if (e.key.toLowerCase() === 'e' && !busy && $('#lie')) $('#lie').click(); else if (/^[1-5]$/.test(e.key) && +e.key <= R.job.reels) favor(e.key - 1);
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) { grow(); again(); } });

// ---------- Paper and coins ----------
const cv = $('#fx'), cx = cv.getContext('2d'); let bits = [], raf = 0;
function burst(n, wide) {
  if (calm.matches) return; cv.width = innerWidth; cv.height = innerHeight; const m = ($('#scene') || $('#stage')).getBoundingClientRect(), x = m.left + m.width / 2, y = Math.min(innerHeight * .6, m.top + 90); n = Math.min(n, 220);
  for (let i = 0; i < n; i++) bits.push({ x: x + (Math.random() - .5) * m.width * (wide ? 1 : .5), y, vx: (Math.random() - .5) * 13, vy: -5 - Math.random() * 12, r: Math.random() * 6, vr: (Math.random() - .5) * .4, w: 7 + Math.random() * 9, c: ['#ffe45c', '#ffffff', '#2337d8', '#ffe45c', '#e0263f'][i % 5], o: i % 3 === 0, l: 90 + Math.random() * 40 });
  if (!raf) raf = requestAnimationFrame(tick);
}
function tick() {
  cx.clearRect(0, 0, cv.width, cv.height); bits = bits.filter(b => --b.l > 0 && b.y < cv.height + 20);
  for (const b of bits) { b.vy += .42; b.vx *= .985; b.x += b.vx; b.y += b.vy; b.r += b.vr; cx.save(); cx.translate(b.x, b.y); cx.rotate(b.r); cx.scale(1, Math.abs(Math.cos(b.r * 2)) * .8 + .2); cx.fillStyle = b.c; cx.strokeStyle = '#2a0e1c'; if (b.o) { cx.beginPath(); cx.arc(0, 0, b.w * .55, 0, 7); cx.fill(); cx.stroke(); } else { cx.fillRect(-b.w / 2, -b.w * .65, b.w, b.w * 1.3); cx.strokeRect(-b.w / 2, -b.w * .65, b.w, b.w * 1.3); } cx.restore(); }
  raf = bits.length ? requestAnimationFrame(tick) : (cx.clearRect(0, 0, cv.width, cv.height), 0);
}

// ---------- Boot ----------
function grow() { const g = E.accrue(M, Date.now()); wealthUI(); return g; }
function start(d) {
  let s = null; try { s = localStorage.getItem(KEY) || localStorage.getItem(OLD); } catch (e) {} s = s || (d && d.save);
  try { if (!s) throw 0; load(s); } catch (e) { fresh(); }
  if (!R && view === 'game') R = E.newRun(M, 0);
  const g = grow(); render(); if (g >= 1) toast(`<b>Your money made ${f(g)} wealth while you were away</b><span>You made nothing.</span>`, 'gold');
  setInterval(() => { if (E.lv(M, 'fund') && !document.hidden) { grow(); if (!busy) save(); } }, 5000);
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ save: pack() }));
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
window.__g = { get R() { return R; }, get M() { return M; }, get busy() { return busy; }, A, render, set speed(v) { SPD[2] = v; } };
}
