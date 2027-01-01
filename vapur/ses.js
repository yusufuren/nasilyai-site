/* Bütün sesler tarayıcıda üretilir; kayıt ya da müzik dosyası yok. */
const SES = (() => {
  let c, ana, motor, acik = true;
  const osc = (tip, f, t, sure, v, son, q) => {
    const o = c.createOscillator(), g = c.createGain(); o.type = tip; o.frequency.setValueAtTime(f, t); if (son) o.frequency.exponentialRampToValueAtTime(son, t + sure);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (q || .01)); g.gain.exponentialRampToValueAtTime(.0001, t + sure); o.connect(g).connect(ana); o.start(t); o.stop(t + sure + .05);
  };
  const calis = f => (...a) => { if (c && acik) try { f(c.currentTime, ...a); } catch (e) {} };
  const gurultu = () => { const b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .03 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.2; } const s = c.createBufferSource(); s.buffer = b; return s; };
  return {
    basla() {
      if (c) { c.resume(); return; }
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      try {
        c = new A(); ana = c.createGain(); ana.gain.value = acik ? .8 : 0; ana.connect(c.destination);
        const d = gurultu(), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); d.loop = true; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = .16; l.frequency.value = .16; lg.gain.value = .06; l.connect(lg).connect(g.gain); l.start(); d.connect(f).connect(g).connect(ana); d.start();
        const o = c.createOscillator(), h = c.createOscillator(), m = c.createGain(), mf = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 41; h.type = 'square'; h.frequency.value = 20.7; mf.type = 'lowpass'; mf.frequency.value = 150; m.gain.value = .11; o.connect(mf); h.connect(mf); mf.connect(m).connect(ana); o.start(); h.start(); motor = o;
      } catch (e) { c = null; }
    },
    ac(v) { acik = v; if (c) { ana.gain.value = v ? .8 : 0; if (v) c.resume(); } },
    duraklat(v) { if (c) v ? c.suspend() : c.resume(); },
    duduk: calis((t, s = 1.5, v = 1) => { for (const [f, k] of [[139, .1], [140.3, .09], [175, .07], [208, .05], [278, .03]]) { const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .96, t); o.frequency.linearRampToValueAtTime(f, t + .18); lp.type = 'lowpass'; lp.frequency.value = 850; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k * v, t + .1); g.gain.setValueAtTime(k * v, t + s); g.gain.linearRampToValueAtTime(0, t + s + .35); o.connect(lp).connect(g).connect(ana); o.start(t); o.stop(t + s + .4); } }),
    simit: calis((t, n) => { const P = [0, 2, 4, 7, 9], f = 523 * 2 ** ((P[n % 5] + 12 * (Math.floor(n / 5) % 2)) / 12); osc('triangle', f, t, .28, .16); osc('sine', f * 2, t + .05, .3, .08); }),
    marti: calis(t => { for (let i = 0; i < 3; i++) osc('sawtooth', 1350 - i * 60, t + i * .17, .15, .022, 820, .03); }),
    carp: calis(t => { osc('sine', 120, t, .5, .5, 38); const n = gurultu(), g = c.createGain(); g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.001, t + .5); n.connect(g).connect(ana); n.start(t); n.stop(t + .5); for (let i = 0; i < 4; i++) osc('sine', 2300 + i * 410, t + i * .05, .2, .05); }),
    sip: calis(t => { osc('sine', 900 + Math.random() * 500, t, .09, .05, 500); }),
  };
})();
