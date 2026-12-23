// Tiny synth. No samples.
(function () {
let ac, out; const S = window.SND = { on: true };
const boot = () => { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .22; const k = ac.createDynamicsCompressor(); out.connect(k); k.connect(ac.destination); } catch (e) { S.on = false; } } if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); };
S.boot = boot;
const tone = (f, t = 0, d = .12, type = 'triangle', v = .5, to) => { if (!S.on || !ac) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, n); if (to) o.frequency.exponentialRampToValueAtTime(to, n + d); g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(v, n + .008); g.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(g); g.connect(out); o.start(n); o.stop(n + d + .02); };
const noise = (t, d, v, fq) => { if (!S.on || !ac) return; const l = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, l, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < l; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / l); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = fq; g.gain.value = v; s.connect(f); f.connect(g); g.connect(out); s.start(ac.currentTime + t); };
const N = i => 261.63 * Math.pow(2, [0, 2, 4, 7, 9][((i % 5) + 5) % 5] / 12 + Math.floor(i / 5));
S.click = () => tone(700, 0, .04, 'square', .12);
S.pull = () => { noise(0, .09, .8, 500); tone(150, 0, .16, 'sawtooth', .25, 70); };
S.stop = i => { noise(0, .05, .9, 900); tone(N(i), 0, .1, 'square', .16); };
S.tease = d => { for (let i = 0; i < 9; i++) tone(N(3 + i), i * d / 9, d / 9, 'triangle', .22); };
S.tick = i => tone(N(4 + i), 0, .07, 'triangle', .35);
S.dud = () => tone(180, 0, .16, 'triangle', .3, 130);
S.win = lvl => { for (let i = 0; i < 3 + lvl * 2; i++) { tone(N(4 + i), i * .055, .16, 'triangle', .45); if (lvl > 1) tone(N(9 + i), i * .055, .16, 'square', .1); } if (lvl > 2) noise(.1, .5, .3, 5000); };
S.promo = () => { [0, 0, 0, 3, 5, 8].forEach((n, i) => { const t = [0, .12, .24, .36, .54, .72][i]; tone(N(n + 5), t, .32, 'sawtooth', .22); tone(N(n), t, .32, 'triangle', .45); }); };
S.fired = () => { [392, 370, 349, 330].forEach((f, i) => tone(f, i * .24, i === 3 ? .8 : .22, 'sawtooth', .2, i === 3 ? 240 : f)); };
S.cash = () => { tone(1320, 0, .06, 'square', .14); tone(1760, .06, .18, 'square', .14); };
S.stamp = () => { noise(0, .12, 1.2, 250); tone(90, 0, .14, 'sine', .8, 50); };
S.ring = () => { for (let i = 0; i < 6; i++) tone(i % 2 ? 880 : 740, i * .045, .05, 'square', .12); };
S.pack = (i, n) => { tone(N(i % 15 + 2), 0, .1, 'square', .12); tone(N(i % 15 + 7), 0, .12, 'triangle', .3); if (i % 4 === 0) noise(0, .05, .3, 3000 + i * 40); };
S.bang = n => { noise(0, .35, 1, 700); [0, 4, 7, 12].forEach((k, i) => tone(N(k + n), i * .03, .5, 'sawtooth', .16)); };
S.strike = () => { noise(0, .1, 1, 300); tone(140, 0, .3, 'sawtooth', .35, 60); };
S.zone = () => { for (let i = 0; i < 12; i++) tone(N(i + 3), i * .04, .25, 'triangle', .3); };
S.key = () => noise(0, .025, .5, 1800 + Math.random() * 1400);
S.lose = () => tone(300, 0, .4, 'sawtooth', .22, 80);
})();
