{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const KEY = 'atwill.v1', calm = matchMedia('(prefers-reduced-motion: reduce)');
let M, R = null, view = 'game', busy = false, skip = false, auto = false, tab = 'inh', evTok = 0;
const SPD = [1, 1.8, 3.5], SPN = ['Normal', 'Brisk', 'Frantic'];
const wait = ms => new Promise(r => { const e = performance.now() + ms / SPD[M.set.spd - 1]; (function t() { skip || performance.now() >= e ? r() : setTimeout(t, 12); })(); });
const f = n => { n = Math.round(n); if (n < 1e5) return n.toLocaleString('en-US'); const u = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx'], i = Math.floor(Math.log10(n) / 3); return i >= u.length ? n.toExponential(2) : (n / Math.pow(1000, i)).toPrecision(3) + u[i]; };
const f1 = n => n < 100 ? n.toFixed(1) : f(n);
const pc = p => p < 1e-9 ? '0%' : p >= .9995 ? '100%' : p > 0 && p < .0001 ? '<0.01%' : p < .01 ? (p * 100).toFixed(2) + '%' : p < .1 ? (p * 100).toFixed(1) + '%' : Math.round(p * 100) + '%';
const ic = (k, c = '') => `<svg class="ic ${c}" aria-hidden="true"><use href="#s-${k}"/></svg>`;
const btn = (act, txt, o = {}) => `<button type="button" data-a="${act}" ${o.v != null ? `data-v="${o.v}"` : ''} class="${o.c || ''}" ${o.off ? 'disabled' : ''} ${o.id ? `id="${o.id}"` : ''} ${o.t ? `title="${o.t}"` : ''}>${txt}</button>`;
const one = a => a[Math.floor(Math.random() * a.length)];

// ---------- Save ----------
const pack = () => JSON.stringify({ M, R, view });
const save = () => { try { localStorage.setItem(KEY, pack()); } catch (e) {} };
const load = s => { const d = JSON.parse(s); if (!d || !d.M || d.M.v !== 1) throw 0; M = Object.assign(E.newMeta(), d.M); R = d.R || null; view = d.view || 'game'; };

// ---------- Milestones & toasts ----------
const toast = (h, c = '') => { const d = document.createElement('div'); d.className = 'toast ' + c; d.innerHTML = h; $('#toasts').append(d); setTimeout(() => d.classList.add('bye'), 3600); setTimeout(() => d.remove(), 4100); };
const ach = k => { if (M.ach[k]) return; M.ach[k] = 1; const a = C.ACH[k]; M.wealth += a.w; toast(`<b>${a.n}</b><span>${a.d} +${a.w} wealth</span>`, 'gold'); SND.cash(); wealthUI(); };

// ---------- Header ----------
function wealthUI() { $('#wealth').innerHTML = `<b>${f(Math.floor(M.wealth))}</b> wealth`; }
function headUI() { $('#b-snd').textContent = M.set.snd ? 'Sound on' : 'Sound off'; $('#b-spd').textContent = SPN[M.set.spd - 1]; SND.on = !!M.set.snd; wealthUI(); }

// ---------- Tower ----------
function towerUI() {
  const s = R ? R.stage : 0, top = Math.max(12, s + 1); let h = '';
  for (let i = top - 1; i >= Math.max(0, top - 12); i--) {
    const b = R && E.isBoss(i) && R.boss[i], me = i === s && view === 'game';
    h += `<li class="${me ? 'me' : i < s ? 'done' : ''}${b ? ' boss' : ''}"${me ? ' aria-current="step"' : ''}><span>${E.stageName(i)}</span>${b ? `<small title="${E.bossInfo(b).d}">${i >= s ? E.bossInfo(b).n + '. ' + E.bossInfo(b).d : 'Survived'}</small>` : ''}${me ? '<svg class="guy"><use href="#guy"/></svg>' : ''}</li>`;
  }
  let nb = s; while (!E.isBoss(nb)) nb++;
  const b = R && R.boss[nb] && E.bossInfo(R.boss[nb]);
  $('#tower').innerHTML = `<div class="hud"><b>${E.stageName(s)}</b><i>${Array.from({ length: 12 }, (_, i) => `<u class="${i < s ? 'd' : i === s ? 'n' : ''}${E.isBoss(i) ? ' b' : ''}"></u>`).join('')}</i>${b ? `<small>${nb === s ? 'Your manager' : 'Coming up'}: ${b.n}. ${b.d}</small>` : ''}</div><div class="roof"></div><ol>${h}</ol>`;
}

// ---------- Side panel ----------
function crowd(p) { const n = Math.round(p * 100); return `<div class="crowd" role="img" aria-label="${n} of 100 make it">${Array.from({ length: 100 }, (_, i) => `<svg class="${i < n ? 'in' : ''}"><use href="#p"/></svg>`).join('')}</div>`; }
let od = null, liveP = null;
function calc() { od = E.odds(R, R.job); liveP = R.job.used ? E.survival(R, R.job, 2000) : (R.job.p != null ? R.job.p : (R.job.p = E.survival(R, R.job, 2000))); }
function oddsUI() {
  const j = R.job, left = j.pulls - j.used;
  return `<section class="card odds"><h2>At least you know the odds</h2>
  <p class="big"><b>${pc(liveP)}</b> of you ${R.stage ? 'keep this job' : 'get hired'}</p>${crowd(liveP)}
  <p class="sm">2,000 simulated futures with ${left} ${left === 1 ? 'pull' : 'pulls'} left and no favors called.</p>
  <table><thead><tr><th>Next pull</th><th>Chance</th><th>Pays, avg</th></tr></thead><tbody>${C.HAND_ORDER.filter(k => od.hands[k]).map(k => `<tr data-h="${k}"><td>${C.HANDS[k].n}${R.cert[k] ? ` <em>Lv ${R.cert[k] + 1}</em>` : ''}</td><td>${pc(od.hands[k])}</td><td>${f(od.pays[k])}</td></tr>`).join('')}</tbody></table>
  <dl><div><dt>Average pull</dt><dd>${f1(od.ev)}</dd></div><div><dt>Hits target now</dt><dd>${pc(od.win)}</dd></div></dl></section>`;
}
function perksUI() {
  const shop = R.phase === 'shop', off = R.job && R.phase === 'work' && ['reorg', 'board'].includes(R.job.boss);
  return `<section class="card perks"><h2>Perks <small>${R.perks.length} of ${E.slots(R)}</small></h2>${R.perks.length ? '<ul>' + R.perks.map((p, i) => { const d = C.PERK[p.id]; return `<li class="r${d.r}${off && i === 0 ? ' off' : ''}" data-p="${p.id}"><b>${d.n}${p.x ? ' ×' + p.x : ''}</b><span>${off && i === 0 ? 'Switched off by your manager.' : d.d}</span>${shop ? `<div>${i ? btn('move', 'Move up', { v: i, c: 'mini' }) : ''}${btn('sell', 'Sell for $' + E.sellPrice(p.id), { v: i, c: 'mini' })}</div>` : ''}</li>`; }).join('') + '</ul>' : '<p class="sm">None. You have your health. (Dental not included.)</p>'}</section>`;
}
function resUI() {
  const n = E.lines(R), shop = R.phase === 'shop', c = shop && E.trimCost(R);
  return `<section class="card res"><h2>Your résumé <small>${n} lines</small></h2><p class="sm">Every reel draws one of these lines at random.${shop ? ` Remove one for $${c}.` : ''}</p><ul>${Object.keys(C.SYM).filter(k => R.res[k] > 0).map(k => `<li title="${C.SYM[k].f}">${ic(k)}<div><b>${C.SYM[k].n}</b><span>${k === 'kpi' && R.kpi ? `${4 + R.kpi} points and growing.` : C.SYM[k].d}</span></div><em>${R.res[k]}<small>${pc(R.res[k] / n)}</small></em>${shop ? btn('trim', 'Cut', { v: k, c: 'mini', off: R.cash < c || n <= 5 }) : ''}</li>`).join('')}</ul></section>`;
}
function sideUI() { $('#side').innerHTML = !R || view !== 'game' || ['over', 'crown'].includes(R.phase) ? '' : (R.phase === 'work' ? oddsUI() : '') + perksUI() + resUI(); }

// ---------- Work screen ----------
const cell = k => `<div class="cell">${ic(k)}</div>`;
const rest = i => [E.draw({ rng: i * 99991 + R.job.used * 31, res: R.res }), null, E.draw({ rng: i * 77773 + R.job.used * 17, res: R.res })];
function workUI() {
  const j = R.job, b = j.boss && E.bossInfo(j.boss);
  $('#stage').innerHTML = `<div class="machine" id="mc">
    <div class="sign"><div><b>${E.stageName(R.stage)}</b><span>${R.stage ? 'at ' + (j.id === 'stay' ? 'the same place' : j.co) : 'seeking opportunities'}</span></div><div class="cash" id="cash"></div></div>
    ${b ? `<div class="note"><b>${b.n}</b> ${b.d}<q>${b.q}</q></div>` : ''}
    <div class="goal"><div class="nums"><span><b id="score"></b> of <span id="tgt"></span></span><span id="left"></span></div><div class="bar"><i id="fill"></i><i id="pend"></i></div></div>
    <div class="reels n${j.reels}" id="reels">${Array.from({ length: j.reels }, (_, i) => `<div class="reel"><div class="win" data-i="${i}"><div class="strip"></div><span class="pop"></span></div><button type="button" class="fav" data-a="fav" data-v="${i}" disabled></button></div>`).join('')}</div>
    <div class="calc"><span id="c-hand"></span><span class="eq"><b id="c-pts">0</b><i>×</i><b id="c-mult">0</b><i>=</i><b id="c-pay">0</b></span></div>
    <p id="msg"></p>
    <div class="ctl"><div class="favs" id="favs"></div>${btn('pull', '', { id: 'pull', c: 'pull' })}${E.lv(M, 'auto') ? btn('auto', '', { id: 'auto', c: 'side' }) : '<span class="side hint">Space bar works too</span>'}</div>
    <button type="button" class="lever" data-a="pull" aria-label="Pull the lever" tabindex="-1"><i></i></button>
  </div><p class="poster">${C.POSTERS[(R.stage * 3 + M.runs) % C.POSTERS.length]}</p>`;
  const syms = j.pend || Array.from({ length: j.reels }, (_, i) => E.draw({ rng: i * 4242 + 7 * R.stage, res: R.res }));
  $$('.strip').forEach((s, i) => { const q = rest(i); q[1] = syms[i]; setStrip(s, q); });
  $('#msg').textContent = C.STAGES[R.stage] ? C.STAGES[R.stage].memo : 'You could leave. You have always been able to leave.';
  if (j.pend) { const r = E.evalPull(j.pend, E.ctx(R, j)); calcUI(r); favUI(r); } else { calcUI(null); favUI(null); }
  goalUI();
}
const setStrip = (s, a) => { s.innerHTML = a.map(cell).join(''); s.dataset.s = JSON.stringify(a); s.style.transform = `translateY(${-100 / (a.length * 2)}%)`; };
function goalUI(pay = 0, snap) {
  const j = snap || R.job, l = j.pulls - j.used;
  $('#score').textContent = f(j.score); $('#tgt').textContent = f(j.target); $('#left').innerHTML = `<b>${l}</b> ${l === 1 ? 'pull' : 'pulls'} left`; $('#left').className = l <= 1 ? 'hot' : '';
  const a = Math.min(1, j.score / j.target), p = Math.min(1 - a, pay / j.target); $('#fill').style.width = a * 100 + '%'; $('#pend').style.cssText = `left:${a * 100}%;width:${p * 100}%`;
  $('#cash').textContent = '$' + R.cash;
}
function calcUI(r) { $('#c-hand').textContent = r ? C.HANDS[r.hand].n : 'Three alike beats talent'; $('#c-pts').textContent = r ? f(r.pts) : 0; $('#c-mult').textContent = r ? f1(r.m * r.x).replace('.0', '') : 0; $('#c-pay').textContent = r ? f(r.pay) : 0; $$('#side tr').forEach(t => t.classList.toggle('hit', !!r && t.dataset.h === r.hand)); }
function favUI(r) {
  const j = R.job, on = r && j.pend && j.favors > 0, last = j.used + 1 >= j.pulls;
  $('#favs').innerHTML = `<b>${j.favors}</b> ${j.favors === 1 ? 'favor' : 'favors'}<small>${on ? 'Tap under a reel to respin it' : j.favors ? 'Respin one reel' : 'Nobody owes you'}</small>`;
  $$('.fav').forEach((b, i) => { b.disabled = !on; if (on) { const o = E.favorOdds(R, j, i); b.innerHTML = `<b>${pc(o.up)}</b> better<small>${pc(o.down)} worse</small>`; b.title = `Average result ${f1(o.ev)}, now ${f(o.now)}. ${pc(o.win)} to hit the target.`; b.classList.toggle('good', o.ev > o.now); } else b.innerHTML = ''; });
  const p = $('#pull'); p.innerHTML = r && j.pend ? (last ? 'Accept your fate<small>keep ' + f(r.pay) + '</small>' : 'Pull again<small>keep ' + f(r.pay) + '</small>') : R.stage ? 'Pull' : 'Apply';
  const a = $('#auto'); if (a) { a.textContent = auto ? 'Auto is on' : 'Auto-pull'; a.classList.toggle('on', auto); }
}

// ---------- Reel animation ----------
async function roll(i, k, ms) {
  const w = $$('.win')[i]; if (!w) return; const s = w.firstElementChild, old = JSON.parse(s.dataset.s), n = calm.matches ? 2 : 8 + Math.round(ms / 45);
  const fin = [E.draw({ rng: Math.random() * 1e9 | 0, res: R.res }), k, E.draw({ rng: Math.random() * 1e9 | 0, res: R.res })];
  const mid = Array.from({ length: n }, () => E.draw({ rng: Math.random() * 1e9 | 0, res: R.res })), all = [...fin, ...mid, ...old], L = all.length;
  s.innerHTML = all.map(cell).join(''); w.classList.add('go');
  const y = q => `translateY(${-(q + .5) * 100 / L}%)`;
  const an = s.animate([{ transform: y(L - 3) }, { transform: y(0) }], { duration: (calm.matches ? 120 : ms) / SPD[M.set.spd - 1], easing: 'cubic-bezier(.2,.75,.3,1.03)', fill: 'forwards' });
  if (skip) an.finish(); const t = setInterval(() => { if (skip) an.finish(); }, 16);
  await an.finished.catch(() => {}); clearInterval(t); setStrip(s, fin); an.cancel(); w.classList.remove('go'); w.classList.add('land'); setTimeout(() => w.classList.remove('land'), 200); SND.stop(i);
}
const live = s => s !== 'reject' && s !== 'burn';
async function reveal(only) { // tally animation for the pending pull
  const j = R.job, tr = [], r = E.evalPull(j.pend, E.ctx(R, j), tr);
  $('#c-hand').textContent = C.HANDS[r.hand].n; $('#c-hand').className = r.hand === 'none' ? '' : 'stamp'; $('#c-pay').textContent = '…';
  $$('#side tr').forEach(t => t.classList.toggle('hit', t.dataset.h === r.hand));
  const wins = $$('.win'); let q = 0;
  if (r.hand !== 'none') { const n = {}; j.pend.forEach(s => { const k = s === 'meeting' ? 'email' : s; n[k] = (n[k] || 0) + 1; }); j.pend.forEach((s, i) => { const k = s === 'meeting' ? 'email' : s; if (live(s) && (n[k] > 1 || s === 'buzz' || n.buzz)) wins[i].classList.add('match'); }); }
  for (const [src, txt] of tr) {
    if (typeof src === 'number') { const p = wins[src].querySelector('.pop'); p.textContent = txt; p.className = 'pop show' + (txt === '0' ? ' zero' : ''); if (txt !== '0') SND.tick(q++); }
    else { const li = $(`#side [data-p="${src}"]`); if (li) { li.classList.remove('fire'); void li.offsetWidth; li.classList.add('fire'); li.dataset.t = txt; } SND.tick(q++); $('#c-hand').textContent = (C.PERK[src] ? C.PERK[src].n : src === 'pizza' ? 'Pizza party' : 'Your manager') + ' ' + txt; }
    await wait(typeof src === 'number' ? 75 : 130);
  }
  $('#c-hand').textContent = C.HANDS[r.hand].n; calcUI(r); $('#c-pay').className = 'bump'; setTimeout(() => $('#c-pay') && ($('#c-pay').className = ''), 300); goalUI(r.pay);
  const z = r.pay / j.target, lvl = C.WINS.findIndex(w => z < w[0]);
  if (lvl <= 0) { SND.dud(); $('#msg').textContent = one(C.LOSE); }
  else { SND.win(lvl - 1); $('#msg').textContent = C.WINS[lvl][1] + (lvl > 3 ? '!' : '.'); if (lvl > 1) burst(12 * lvl * lvl, lvl > 3); if (lvl > 2) shake(lvl); if (lvl > 3) banner(C.WINS[lvl][1], '+' + f(r.pay)); }
  await wait(lvl > 3 ? 900 : 160); return r;
}
const shake = l => { if (calm.matches) return; const m = $('#mc'); m && m.animate(Array.from({ length: 9 }, (_, i) => ({ transform: i === 8 ? 'none' : `translate(${(Math.random() - .5) * l * 5}px,${(Math.random() - .5) * l * 5}px) rotate(${(Math.random() - .5) * l * .4}deg)` })), 380); };
const banner = (a, b) => { const d = document.createElement('div'); d.className = 'banner'; d.innerHTML = `<b>${a}</b><span>${b}</span>`; $('#mc').append(d); setTimeout(() => d.remove(), 1500); };

async function pull() {
  if (!R || view !== 'game' || R.phase !== 'work') return;
  if (busy) { skip = true; return; }
  busy = true; skip = false; const j = R.job;
  if (j.pend) { const st = await settle(); if (st !== 'on') { busy = false; return; } skip = false; }
  $$('.win').forEach(w => { w.classList.remove('match'); w.querySelector('.pop').className = 'pop'; });
  SND.pull(); const lev = $('.lever i'); if (!calm.matches) lev.animate([{ transform: 'none' }, { transform: 'rotate(38deg)' }, { transform: 'none' }], 380);
  E.spin(R, od); save(); calcUI(null); $('#c-hand').textContent = 'Processing'; $('#msg').textContent = R.stage ? 'Working.' : 'Application sent.'; favUI(null); $('#pull').innerHTML = 'Skip';
  const s = j.pend; let tease = false;
  // The last reel slows when a big match is still genuinely possible. The result is already drawn.
  { const n = {}; s.slice(0, -1).forEach(k => { if (live(k)) { k = k === 'meeting' ? 'email' : k; n[k] = (n[k] || 0) + 1; } }); tease = Math.max(0, ...Object.values(n)) + (n.buzz || 0) >= Math.max(2, s.length - 2); }
  const base = 420, all = s.map((k, i) => roll(i, k, base + i * 170 + (tease && i === s.length - 1 ? 900 : 0)));
  if (tease && !skip) { await Promise.race([all[s.length - 2], wait(9999)]); if (!skip) { SND.tease(.9 / SPD[M.set.spd - 1]); const w = $$('.win')[s.length - 1]; w && w.classList.add('tease'); } }
  await Promise.all(all); $$('.win').forEach(w => w.classList.remove('tease'));
  await landed(); busy = false; if (auto) setTimeout(autoGo, 60);
}
async function landed() {
  const j = R.job, r = await reveal(), top = { three: 'three', full: 'three', four: 'four', five: 'five' }[r.hand];
  if (top) ach(top); if (r.pay >= 1e4) ach('k10'); if (r.pay >= 1e6) ach('m1');
  if (j.score + r.pay >= j.target || j.favors < 1) await settle(); else { favUI(r); save(); }
}
async function settle() {
  const j = R.job, r = E.settle(R), snap = Object.assign({}, j); M.bestPull = Math.max(M.bestPull, r.pay);
  if (R.cash >= 50) ach('rich');
  goalUI(0, snap); $$('.fav').forEach(b => { b.disabled = true; b.innerHTML = ''; });
  if (r.fx.length) { const t = r.fx.map(x => x === 'cut' ? 'Rejection letter deleted' : x === 'favor' ? 'Three rejections: +1 favor' : x); $('#msg').textContent = t.join('. ') + '.'; SND.cash(); await wait(260); }
  if (r.state === 'on') { calc(); sideUI(); $$('#side tr').forEach(t => t.classList.toggle('hit', t.dataset.h === r.hand)); favUI(null); save(); return 'on'; }
  auto = false;
  if (r.state === 'fired') { finish(one(C.CAUSE)); SND.fired(); $('#msg').textContent = `${f(snap.target - snap.score)} short.`; $('#mc').classList.add('dead'); save(); skip = false; await wait(1500); render(); return 'fired'; }
  if (r.state === 'won') { ach('hired'); if (snap.used === 1) ach('one'); if (snap.used === snap.pulls) ach('last'); if (snap.score >= 10 * snap.target) ach('ten'); if (snap.p < .2) ach('odds'); }
  E.promote(R, r.state === 'saved');
  if (R.stage === 6) ach('lead'); if (R.stage === 8) ach('dir'); if (R.stage >= 15) ach('jar'); if (R.stage > 4 && R.luck.n && E.luck(R) < .5) ach('bad');
  save(); skip = false; SND.promo(); burst(90, true); banner(r.state === 'saved' ? 'Technically retained' : R.stage === 1 ? 'Hired' : 'Promoted', E.stageName(R.stage)); await wait(1500); render(); return r.state;
}
async function favor(i) {
  if (busy || !R.job.pend || R.job.favors < 1) return; busy = true; skip = false;
  const k = E.favor(R, i); save(); SND.pull(); favUI(null); $$('.win').forEach(w => { w.classList.remove('match'); w.querySelector('.pop').className = 'pop'; }); $('#msg').textContent = 'You called in a favor.';
  await roll(i, k, 800); await landed(); busy = false;
}
function autoGo() { if (!auto || busy || !R || R.phase !== 'work' || view !== 'game' || document.hidden) return; const j = R.job; if (j.pend && j.used + 1 >= j.pulls) { auto = false; favUI(E.evalPull(j.pend, E.ctx(R, j))); $('#msg').textContent = 'Your assistant would like you to handle this one.'; return; } pull(); }

// ---------- Bonus ----------
function bonusUI() {
  const b = R.bonus, p = E.counterP(R), live = b.amt > 0 && b.tries < 3;
  $('#stage').innerHTML = `<div class="paper"><h2>${R.stage === 1 ? 'You got the job' : R.stage === 12 ? 'There is no floor above this one' : 'You are now ' + (/^[aeiou]/i.test(E.stageName(R.stage)) ? 'an ' : 'a ') + E.stageName(R.stage).toLowerCase()}</h2>
  <table>${b.rows.map(r => `<tr><td>${r[0]}</td><td>${r[1] < 0 ? '−' : ''}$${Math.abs(r[1])}</td></tr>`).join('')}${b.coin === false ? '<tr><td>Paid in company tokens (50% chance, now worthless)</td><td>$0</td></tr>' : ''}</table>
  ${b.side.length ? `<p class="sm">${b.side.join('. ')}.</p>` : ''}
  <div class="offer ${b.lost ? 'lost' : ''}"><span>Your bonus</span><b id="amt">$${b.amt}</b></div>
  <p>${b.lost ? `You asked for $${b.lost * 2}. They withdrew the $${b.lost}. They wish you well.` : b.tries && b.amt ? 'They blinked. Ask again?' : b.amt ? 'You could take it. Or you could know your worth.' : 'Nothing to negotiate.'}</p>
  <div class="row">${live ? btn('counter', `Counter-offer: $${b.amt * 2} or nothing<small>${pc(p)} yes, average result $${(b.amt * 2 * p).toFixed(1)}</small>`, { c: 'alt' }) : ''}${btn('bank', b.amt ? 'Take the $' + b.amt : 'Carry on', { c: 'go' })}</div>
  <p class="sm">You have $${R.cash}. ${p < .5 ? 'The counter-offer loses money on average. It is there because you will press it.' : p > .5 ? 'The counter-offer now favors you. This is what confidence is.' : 'A fair coin, for once.'}</p></div>`;
}

// ---------- Event ----------
const fxText = ops => ops && ops.length ? ops.map(([o, a, n]) => o === 'cash' ? (a < 0 ? 'lose $' + -a : 'gain $' + a) : o === 'add' ? `+${n} ${C.SYM[a].n}` : o === 'rm' ? `remove ${n > 5 ? 'all' : 'up to ' + n} ${C.SYM[a].n}${n > 1 ? 's' : ''}` : o === 'cert' ? 'level up a random hand' : `a random ${C.RAR[a].toLowerCase()}-or-better perk`).join(', ') : 'nothing';
function eventUI() {
  const e = C.EVENTS[R.ev.i], v = R.ev;
  $('#stage').innerHTML = `<div class="paper memo"><h2>${e.n}</h2><p>${e.t}</p>${v.out ? `<div class="offer ${v.ok ? '' : 'lost'}"><span>${e.o[v.pick].p < 1 ? (v.ok ? 'It worked' : 'It did not work') : e.o[v.pick].l}</span><b class="s">${v.out.join(', ') || 'Nothing happens'}</b></div><div class="row">${btn('evdone', 'Back to it', { c: 'go' })}</div>`
    : `<div class="opts">${e.o.map((o, i) => btn('ev', `<b>${o.l}</b><span>${pc(o.p)}: ${fxText(o.w)}</span>${o.p < 1 ? `<span>${pc(1 - o.p)}: ${fxText(o.x)}</span>` : ''}`, { v: i, c: 'opt', off: o.need && R.cash < o.need })).join('')}</div><p class="sm">You have $${R.cash}.</p>`}</div>`;
}

// ---------- Networking ----------
let preview = {};
function shopUI() {
  const s = R.shop, full = R.perks.length >= E.slots(R), b = E.isBoss(R.stage) && E.bossInfo(E.bossFor(R, R.stage)), nr = E.reels(R.stage);
  const line = (id, i, kind, $$_, sold) => `<li class="it r${C.SYM[id].r}${sold ? ' sold' : ''}">${ic(id)}<b>${C.SYM[id].n}</b><p>${C.SYM[id].d}</p><small class="ev" data-e="${kind}:${i}"></small>${sold ? '<em>' + (sold === 2 ? 'Left behind' : 'Yours') + '</em>' : btn('buy', kind === 'free' ? 'Take it' : '$' + $$_, { v: kind + ':' + i, c: 'go', off: kind !== 'free' && R.cash < $$_ })}</li>`;
  $('#stage').innerHTML = `<div class="shop"><div class="top"><div><h2>Networking event</h2><p>Next: ${E.stageName(R.stage)}, ${nr} reels${nr > E.reels(R.stage - 1) ? ' (one more than before)' : ''}. Average pull now <b id="avg">…</b></p></div><div class="purse">$${R.cash}</div></div>
  ${b ? `<div class="note"><b>${b.n}</b> runs the next job. ${b.d}</div>` : ''}
  <h3>Take one thing from your old desk</h3><ul class="items">${s.free.map((id, i) => line(id, i, 'free', 0, s.freeDone ? (s.took === i ? 1 : 2) : 0)).join('')}</ul>
  <h3>Perks</h3><ul class="items">${s.perks.map((p, i) => { const d = C.PERK[p.id]; return `<li class="it perk r${d.r}${p.sold ? ' sold' : ''}"><i>${C.RAR[d.r]}</i><b>${d.n}</b><p>${d.d}</p><q>${d.f}</q><small class="ev" data-e="perk:${i}"></small>${p.sold ? '<em>Yours</em>' : btn('buy', full ? 'No slot free' : '$' + p.$, { v: 'perk:' + i, c: 'go', off: full || R.cash < p.$ })}</li>`; }).join('')}
  <li class="it cert${s.cert.sold ? ' sold' : ''}"><i>Certificate</i><b>${C.HANDS[s.cert.id].cert}</b><p>${C.HANDS[s.cert.id].n}: +${C.HANDS[s.cert.id].up[0]} points, +${C.HANDS[s.cert.id].up[1]} mult, for good.</p><q>Suitable for framing.</q><small class="ev" data-e="cert:0"></small>${s.cert.sold ? '<em>Framed</em>' : btn('buy', '$' + s.cert.$, { v: 'cert:0', c: 'go', off: R.cash < s.cert.$ })}</li></ul>
  <h3>Embellish your résumé</h3><ul class="items">${s.lines.map((l, i) => line(l.id, i, 'line', l.$, l.sold)).join('')}</ul>
  <div class="row foot">${btn('roll', 'Work the room again, $' + s.re, { c: 'alt', off: R.cash < s.re })}${btn('offers', s.freeDone ? 'See job offers' : 'Take nothing, see job offers', { c: 'go' })}</div>
  <p class="sm">Perk odds in this room: ${E.rarityOdds(R).map((p, i) => p ? C.RAR[i].toLowerCase() + ' ' + pc(p) : '').filter(Boolean).join(', ')}. Averages leave out managers and anything that grows or pays later. You can sell perks and cut résumé lines in the panel.</p></div>`;
  const tok = ++evTok, base = E.avgPull(R, nr); $('#avg').textContent = f1(base);
  const todo = $$('.ev'); (function next() {
    if (tok !== evTok || !todo.length || !R || R.phase !== 'shop') return; const el = todo.shift(), [k, i] = el.dataset.e.split(':');
    const q = Object.assign({}, R, { res: Object.assign({}, R.res), perks: R.perks.slice(), cert: Object.assign({}, R.cert) }); let id;
    if (k === 'perk') { id = s.perks[i].id; if (s.perks[i].sold) return next(); E.gainPerk(q, id); } else if (k === 'cert') { if (s.cert.sold) return next(); q.cert[s.cert.id] = (q.cert[s.cert.id] || 0) + 1; } else { id = k === 'free' ? s.free[i] : s.lines[i].id; if (k === 'free' ? s.freeDone : s.lines[i].sold) return next(); E.add(q, id, 1); }
    const v = E.avgPull(q, nr), d = (v / base - 1) * 100; el.textContent = Math.abs(d) < .5 ? 'Average pull stays about the same' : `Average pull ${f1(base)} → ${f1(v)} (${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(0)}%)`; el.classList.add(d > .5 ? 'up' : d < -.5 ? 'dn' : 'same'); setTimeout(next, 0);
  })();
}

// ---------- Offers ----------
let offP = [];
function offersUI() {
  const b = E.isBoss(R.stage) && E.bossInfo(E.bossFor(R, R.stage));
  if (!R.offP) R.offP = R.offers.map(o => E.offerPreview(R, o, 2000).p); offP = R.offP; save();
  $('#stage').innerHTML = `<div class="shop"><div class="top"><div><h2>Pick your next job</h2><p>The title is ${E.stageName(R.stage)} at all three. All three are “fast-paced.”</p></div></div>
  ${b ? `<div class="note"><b>${b.n}</b> manages all three. ${b.d}<q>${b.q}</q></div>` : ''}
  <ul class="jobs">${R.offers.map((o, i) => { const c = C.CO[o.id], j = E.offerPreview(R, o, 0), p = offP[i]; return `<li><i>${c.k}</i><h3>${o.co}</h3><p>${c.d}</p><dl><div><dt>Target</dt><dd>${f(j.target)}</dd></div><div><dt>Pulls</dt><dd>${j.pulls}</dd></div><div><dt>Favors</dt><dd>${j.favors}</dd></div><div><dt>Bonus</dt><dd>$${Math.max(0, 4 + Math.floor(R.stage / 3) + c.b)}</dd></div></dl><div class="odd ${p > .75 ? 'hi' : p > .4 ? 'md' : 'lo'}"><b>${pc(p)}</b> of you survive</div>${crowd(p)}${btn('accept', 'Accept', { v: i, c: 'go' })}</li>`; }).join('')}</ul>
  <p class="sm">From 2,000 simulated careers each, playing without favors. Random gifts are not counted. You are not guaranteed to be one of the good ones.</p></div>`;
}

// ---------- Endings ----------
function finish(cause) {
  const w = E.wealth(R), od = E.careerOdds(R); R.phase = 'over'; R.end = { w, cause, luck: E.luck(R), odds: od, merit: one(C.MERIT) };
  M.wealth += w; M.life += w; M.runs++; M.best = Math.max(M.best, R.stage); if (R.won && !R.counted) { M.wins++; R.counted = 1; } if (!R.won && C.CAUSE.includes(cause)) ach('fired');
}
function crownUI() {
  $('#stage').innerHTML = `<div class="paper"><h2>You won capitalism</h2><p>You are Chief executive and there is nothing left to climb. The view is mostly other buildings.</p><p>The chance of a career like this one was ${oddsTxt(E.careerOdds(R))}. You will be asked for advice.</p><div class="row">${btn('stay', 'Stay on, targets nearly double each job', { c: 'alt' })}${btn('retire', 'Retire with honors', { c: 'go' })}</div><p class="sm">Staying on earns more wealth per job. You keep the win either way.</p></div>`;
}
const oddsTxt = p => p >= .67 ? pc(p) : '1 in ' + f(Math.max(2, 1 / p));
function overUI() {
  const e = R.end, L = Math.round(e.luck * 100), up = L >= 50;
  $('#stage').innerHTML = `<div class="paper slip"><h2>${R.won ? 'Happy retirement' : C.CAUSE.includes(e.cause) ? 'Notice of termination' : 'Letter of resignation'}</h2><p class="cause">${e.cause}</p>
  <dl><div><dt>Final title</dt><dd>${E.stageName(R.stage)}</dd></div><div><dt>Best pull</dt><dd>${f(R.best)}</dd></div><div><dt>Odds of getting this far</dt><dd>${R.hist.length ? oddsTxt(e.odds) : 'Certain'}</dd></div></dl>
  <h3>Performance review</h3><div class="luck"><i style="left:${Math.min(98, Math.max(2, L))}%"></i></div><p>${up ? `Your reels landed luckier than ${L}% of careers with the same choices. The official record credits ${e.merit}.` : `Your reels landed unluckier than ${100 - L}% of careers with the same choices. The official record says “attitude.”`}</p>
  <div class="offer"><span>Left to your heirs</span><b>${f(e.w)} wealth</b></div><div class="row">${btn('estate', 'Read the will', { c: 'go' })}</div></div>`;
}

// ---------- Estate (meta) ----------
function estateUI() {
  const e = Math.min(M.eco, M.ecoMax), rate = C.FUND[E.lv(M, 'fund')];
  $('#stage').innerHTML = `<div class="shop estate"><div class="top"><div><h2>The reading of the will</h2><p>You are your own heir. Arrange some advantages, then begin again and call it merit.</p></div><div class="purse">${f(Math.floor(M.wealth))}<small>wealth${rate ? `, +${rate} an hour` : ''}</small></div></div>
  <div class="row">${btn('born', `Start career ${M.runs + 1}<small>${C.ECO[e].n}</small>`, { c: 'go huge' })}</div>
  <div class="tabs">${[['inh', 'Inheritance'], ['ach', `Milestones ${Object.keys(M.ach).length} of ${Object.keys(C.ACH).length}`]].map(t => btn('tab', t[1], { v: t[0], c: tab === t[0] ? 'on' : '' })).join('')}</div>
  ${tab === 'inh' ? `<ul class="items inh">${Object.keys(C.INH).map(k => { const d = C.INH[k], l = E.lv(M, k), c = E.inhCost(M, k); return `<li class="it${l ? ' own' : ''}"><b>${d.n}${d.max > 1 && l ? ` <em>${l}</em>` : ''}</b><p>${d.d}</p><small>${l ? 'Now ' + d.e(l) : 'Not yours yet'}${c != null && l + 1 <= d.max && d.max > 1 ? ', next ' + d.e(l + 1) : ''}</small>${c == null ? '<em class="max">Fully entitled</em>' : btn('inh', f(c) + ' wealth', { v: k, c: 'go', off: M.wealth < c })}</li>`; }).join('')}</ul>`
    : `<ul class="ach">${Object.keys(C.ACH).map(k => `<li class="${M.ach[k] ? 'got' : ''}"><b>${C.ACH[k].n}</b><span>${C.ACH[k].d}</span><em>${C.ACH[k].w} wealth</em></li>`).join('')}</ul>`}
  <h3>Economic conditions at birth</h3><div class="ecos">${C.ECO.map((x, i) => btn('eco', i <= M.ecoMax ? `<b>${x.n}</b><span>${x.d}</span><small>Wealth ×${x.w}</small>` : `<b>Locked</b><span>Finish as Chief executive in ${C.ECO[i - 1].n}.</span>`, { v: i, c: e === i ? 'on' : '', off: i > M.ecoMax })).join('')}</div>
  <p class="sm">Careers ended: ${M.runs}. Retired as Chief executive: ${M.wins}. Highest title: ${E.stageName(M.best)}. Best pull: ${f(M.bestPull)}.</p></div>`;
}

// ---------- Menu ----------
function sheet(h) { const s = $('#sheet'); s.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Menu">${h}${btn('close', 'Close', { c: 'go' })}</div>`; s.hidden = false; $('#b-menu').setAttribute('aria-expanded', true); s.querySelector('button').focus(); }
const shut = () => { $('#sheet').hidden = true; $('#b-menu').setAttribute('aria-expanded', false); };
function menu(m) {
  if (m === 'quit') return sheet(`<h2>Resign?</h2><p>This career ends now and leaves ${f(E.wealth(R))} wealth. No one will remember the email you send.</p>${btn('quit2', 'Resign', { c: 'alt' })}`);
  if (m === 'wipe') return sheet(`<h2>Erase everything?</h2><p>All wealth, inheritance and milestones are gone for good. Copy your save code first if you might regret it.</p>${btn('wipe2', 'Erase my bloodline', { c: 'alt' })}`);
  sheet(`<h2>Employee handbook</h2>
  <p><b>The goal.</b> Earn the target before you run out of pulls. Do that and you are promoted. Do not and you are not.</p>
  <p><b>Pay is points × mult.</b> Matching lines raise the mult: ${['pair', 'two', 'three', 'full', 'four', 'five'].map(k => C.HANDS[k].n.toLowerCase() + ' ×' + C.HANDS[k].m).join(', ')}.</p>
  <p><b>The reels are your résumé.</b> Each reel draws one line at random. Fewer bad lines, better pulls.</p>
  <p><b>Favors</b> respin one reel. The odds are printed under it.</p>
  <p><b>The odds are real.</b> The same function pays you and fills the table. Nothing adapts to you, and reloading will not change a result. The half-symbols above and below the middle row are decoration. The last reel slows down when a big match is still possible, but its result is already drawn.</p>
  <p class="sm">Keys: Space pulls or skips, 1 to 5 call a favor, A toggles auto-pull.</p>
  <label for="code">Save code</label><textarea id="code" rows="2" spellcheck="false"></textarea><div class="row">${btn('copy', 'Copy save', { c: 'alt' })}${btn('import', 'Load this code', { c: 'alt' })}</div>
  <div class="row">${R && view === 'game' && R.phase !== 'over' ? btn('quit', 'Resign', { c: 'alt' }) : ''}${btn('wipe', 'Erase save', { c: 'alt' })}</div>`);
  $('#code').value = btoa(unescape(encodeURIComponent(pack())));
}

// ---------- Render & actions ----------
function render() {
  document.body.dataset.v = view === 'estate' ? 'estate' : R ? R.phase : 'estate';
  headUI(); towerUI();
  if (view === 'estate' || !R) { view = 'estate'; estateUI(); sideUI(); }
  else { if (R.phase === 'work') calc(); sideUI(); ({ work: workUI, bonus: bonusUI, event: eventUI, shop: shopUI, offers: offersUI, crown: crownUI, over: overUI })[R.phase](); }
  save();
}
const go = () => { render(); scrollTo(0, 0); };
const A = {
  pull, fav: v => favor(+v),
  auto: () => { auto = !auto; if (auto) autoGo(); const j = R.job; if (!busy) favUI(j.pend ? E.evalPull(j.pend, E.ctx(R, j)) : null); else $('#auto').textContent = auto ? 'Auto is on' : 'Auto-pull'; },
  counter: () => { const was = R.bonus.amt, w = E.counterOffer(R); if (w == null) return; if (w) { SND.win(R.bonus.tries); burst(20 * R.bonus.tries); if (R.counter >= 3) ach('counter'); } else { SND.lose(); if (was >= 10) ach('greedy'); } render(); const a = $('#amt'); a && !calm.matches && a.animate([{ transform: 'scale(1.7)' }, { transform: 'none' }], 300); },
  bank: () => { SND.cash(); E.bank(R); if (R.cash >= 50) ach('rich'); if (R.phase === 'crown') { R.won = 1; ach('ceo'); if (R.eco >= M.ecoMax && M.ecoMax < C.ECO.length - 1) { M.ecoMax = R.eco + 1; toast(`<b>New economy unlocked</b><span>${C.ECO[M.ecoMax].n}</span>`, 'gold'); } SND.promo(); burst(200, true); } go(); },
  ev: v => { if (E.resolveEvent(R, +v)) { R.ev.ok ? SND.win(1) : SND.lose(); render(); } },
  evdone: () => { E.openShop(R); go(); },
  buy: v => { const [k, i] = v.split(':'); if (E.buy(R, k, +i)) { k === 'free' ? SND.stamp() : SND.cash(); render(); } },
  sell: v => { E.buy(R, 'sell', +v); SND.cash(); render(); }, move: v => { E.movePerk(R, +v); SND.click(); render(); },
  trim: v => { if (E.buy(R, 'trim', v)) { SND.stamp(); render(); } }, roll: () => { if (E.buy(R, 'roll')) { SND.pull(); render(); } },
  offers: () => { E.openOffers(R); R.offP = null; SND.click(); go(); },
  accept: v => { const o = R.offers[v], c = C.CO[o.id], sure = !c.perk && !c.line, got = E.accept(R, +v, sure ? offP[v] : null); R.offP = null; SND.stamp(); got.length && toast(`<b>${o.co}</b><span>${got.join(', ')}</span>`); auto = false; go(); },
  stay: () => { E.afterBonus(R); go(); }, retire: () => { finish('Left at the top, by the private elevator.'); go(); },
  estate: () => { view = 'estate'; R = null; tab = 'inh'; go(); }, tab: v => { tab = v; render(); }, eco: v => { M.eco = +v; SND.click(); render(); },
  inh: v => { if (E.inherit(M, v)) { SND.cash(); burst(14); render(); } },
  born: () => { R = E.newRun(M, Math.min(M.eco, M.ecoMax)); view = 'game'; SND.stamp(); go(); },
  close: shut, quit: () => menu('quit'), wipe: () => menu('wipe'),
  quit2: () => { if (busy) return; shut(); auto = false; finish('Resigned. The form had a dropdown, and you picked “Other.”'); go(); },
  wipe2: () => { if (busy) return; shut(); auto = false; M = E.newMeta(); M.t = Date.now(); R = E.newRun(M, 0); view = 'game'; go(); },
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
  const t = e.target.closest('button'); if (e.key === ' ' && (!t || t.dataset.a === 'pull' || t.dataset.a === 'fav')) { e.preventDefault(); if (!e.repeat) { SND.boot(); pull(); } }
  else if (/^[1-5]$/.test(e.key) && +e.key <= R.job.reels) favor(e.key - 1); else if (e.key.toLowerCase() === 'a' && E.lv(M, 'auto')) A.auto();
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) { grow(); if (auto) autoGo(); } });

// ---------- Paper and coins ----------
const cv = $('#fx'), cx = cv.getContext('2d'); let bits = [], raf = 0;
function burst(n, wide) {
  if (calm.matches) return; cv.width = innerWidth; cv.height = innerHeight; const m = ($('#reels') || $('#stage')).getBoundingClientRect(), x = m.left + m.width / 2, y = Math.min(innerHeight * .6, m.top + 90); n = Math.min(n, 220);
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
  let s = null; try { s = localStorage.getItem(KEY); } catch (e) {} s = s || (d && d.save);
  try { if (!s) throw 0; load(s); } catch (e) { M = E.newMeta(); R = null; view = 'game'; }
  if (!R && view === 'game') R = E.newRun(M, 0);
  const g = grow(); render(); if (g >= 1) toast(`<b>Your money made ${f(g)} wealth while you were away</b><span>You made nothing.</span>`, 'gold');
  setInterval(() => { if (E.lv(M, 'fund') && !document.hidden) { grow(); if (!busy) save(); } }, 5000);
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ save: pack() }));
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
window.__g = { get R() { return R; }, get M() { return M; }, get busy() { return busy; }, A, render };
}
