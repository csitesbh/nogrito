// Todos os sons são sintetizados na hora: nada gravado, nada baixado.
import { lim, sorte } from './util.js';

export class Som {
  constructor() { this.ctx = null; this.mudo = false; }
  liga() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C(), m = this.saida = c.createGain(); m.gain.value = .85; const k = c.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 7; k.attack.value = .004; k.release.value = .22; m.connect(k); k.connect(c.destination);
    const n = c.sampleRate * 2, b = this.ru = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const r = c.createBuffer(2, c.sampleRate * 2.2, c.sampleRate); for (let q = 0; q < 2; q++) { const x = r.getChannelData(q); let y = 0; for (let i = 0; i < x.length; i++) { const t = i / x.length; y += ((Math.random() * 2 - 1) - y) * (.6 - .5 * t); x[i] = y * Math.pow(1 - t, 2.6); } }
    const v = this.eco = c.createConvolver(); v.buffer = r; const g = c.createGain(); g.gain.value = .55; v.connect(g); g.connect(m); this.ambiente();
  }
  muda(v) { this.mudo = v; if (this.saida) this.saida.gain.setTargetAtTime(v ? 0 : .85, this.ctx.currentTime, .03); }
  // blocos de montar
  env(g, t, a, p, d) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  ruido(o) { const c = this.ctx, t = c.currentTime + (o.t || 0), s = c.createBufferSource(); s.buffer = this.ru; s.loop = true; const f = c.createBiquadFilter(); f.type = o.tipo || 'lowpass'; f.Q.value = o.q ?? .8; f.frequency.setValueAtTime(o.f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1 ?? o.f0), t + (o.a || .005) + o.d); const g = c.createGain(); this.env(g, t, o.a || .005, o.v ?? .5, o.d); s.connect(f); f.connect(g); g.connect(this.saida); if (o.eco !== 0) g.connect(this.eco); s.start(t, Math.random()); s.stop(t + (o.a || .005) + o.d + .05); return g; }
  tom(o) { const c = this.ctx, t = c.currentTime + (o.t || 0), s = c.createOscillator(); s.type = o.tipo || 'sine'; s.frequency.setValueAtTime(o.f0, t); if (o.f1) s.frequency.exponentialRampToValueAtTime(o.f1, t + (o.a || .005) + o.d); const g = c.createGain(); this.env(g, t, o.a || .005, o.v ?? .3, o.d); let u = s; if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, t); if (o.lp1) f.frequency.exponentialRampToValueAtTime(o.lp1, t + (o.a || .005) + o.d); f.Q.value = o.q ?? 1; s.connect(f); u = f; } if (o.am) { const l = c.createOscillator(), h = c.createGain(), k = c.createGain(); l.frequency.value = o.am; l.type = 'sawtooth'; h.gain.value = .5; k.gain.value = .5; l.connect(h); h.connect(k.gain); u.connect(k); u = k; l.start(t); l.stop(t + (o.a || .005) + o.d + .05); } u.connect(g); g.connect(this.saida); if (o.eco) g.connect(this.eco); s.start(t); s.stop(t + (o.a || .005) + o.d + .05); }
  vogal(f0, d, v, t = 0, f = [730, 1090, 2440]) { const c = this.ctx, T = c.currentTime + t; for (const de of [-9, 0, 8]) { const s = c.createOscillator(); s.type = 'sawtooth'; s.frequency.value = f0; s.detune.value = de; const vi = c.createOscillator(), vg = c.createGain(); vi.frequency.value = 5.2; vg.gain.value = 9; vi.connect(vg); vg.connect(s.detune); vi.start(T); vi.stop(T + d + .4); for (const [i, x] of f.entries()) { const b = c.createBiquadFilter(), g = c.createGain(); b.type = 'bandpass'; b.frequency.value = x; b.Q.value = 7; g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(v / (1 + i * .8), T + Math.min(.5, d * .3)); g.gain.setTargetAtTime(.0001, T + d * .75, d * .12 + .05); s.connect(b); b.connect(g); g.connect(this.saida); g.connect(this.eco); } s.start(T); s.stop(T + d + .5); } }
  metal(f, d, v, t = 0) { for (const [k, a] of [[1, 1], [2.76, .6], [5.40, .35], [8.93, .2]]) this.tom({ f0: f * k, d: d / Math.sqrt(k), v: v * a, t, eco: 1 }); }

  toca(n, k = 1) {
    if (!this.ctx || this.mudo) return; k = lim(k, .05, 1.6); const S = this;
    ({
      boom() { S.ruido({ f0: 2600, f1: 50, d: 1.9 * k + .5, v: .95 * k, a: .003 }); S.tom({ f0: 96, f1: 26, d: 1.2 * k + .3, v: .95 * k }); S.ruido({ f0: 900, f1: 220, d: .9, v: .30 * k, tipo: 'bandpass', t: .10 }); for (let i = 0; i < 7; i++) S.ruido({ f0: sorte(300, 1300), f1: 90, d: sorte(.06, .22), v: sorte(.05, .22) * k, t: sorte(.25, 1.6) }); },
      queda() { S.ruido({ f0: 420 * k + 160, f1: 60, d: .22 + .2 * k, v: .30 * k }); S.tom({ f0: 78, f1: 36, d: .20, v: .28 * k }); },
      carga() { S.tom({ tipo: 'sawtooth', f0: 90, f1: 420, a: .55, d: .12, v: .10 * k, lp: 500, lp1: 2600 }); S.ruido({ f0: 300, f1: 2400, a: .5, d: .15, v: .14 * k, tipo: 'bandpass', q: 2 }); },
      voz() { S.vogal(165, 1.5, .55 * k); S.vogal(247, 1.5, .30 * k, .02); S.tom({ tipo: 'sawtooth', f0: 82, f1: 74, d: 1.6, v: .26 * k, lp: 700, a: .03 }); S.ruido({ f0: 1400, f1: 500, d: 1.5, v: .34 * k, tipo: 'bandpass', a: .04 }); },
      sopro() { S.ruido({ f0: 500, f1: 1900, a: .10, d: .28, v: .34 * k, tipo: 'bandpass', q: 1.4 }); },
      corte() { S.ruido({ f0: 5200, f1: 900, a: .02, d: .22, v: .42 * k, tipo: 'bandpass', q: 2.2 }); S.tom({ f0: 2900, f1: 2300, d: .5, v: .05 * k, eco: 1 }); },
      estalo() { S.ruido({ f0: 3800, f1: 1200, d: .035, v: .7, tipo: 'bandpass', q: 1 }); S.tom({ f0: 1700, f1: 700, d: .05, v: .3 }); },
      raio() { S.ruido({ f0: 7000, f1: 500, d: .20, v: .85 * k, tipo: 'highpass', a: .001 }); S.ruido({ f0: 1700, f1: 60, d: 1.7, v: .6 * k, t: .03 }); for (let i = 0; i < 4; i++) S.ruido({ f0: 5200, f1: 1500, d: .04, v: .35 * k, tipo: 'bandpass', t: .03 + i * sorte(.03, .07) }); },
      vidro() { for (let i = 0; i < 22; i++) S.tom({ f0: sorte(1900, 7200), d: sorte(.08, .5), v: sorte(.02, .08) * k, t: Math.pow(Math.random(), 2) * .7, eco: 1 }); S.ruido({ f0: 6500, f1: 3500, d: .30, v: .28 * k, tipo: 'highpass' }); },
      cristal() { for (let i = 0; i < 12; i++) S.tom({ f0: 900 * Math.pow(1.122, i), d: .9, a: .02, v: .045 * k, t: i * .06, eco: 1 }); },
      solda() { S.tom({ tipo: 'sawtooth', f0: 118, d: .16, v: .16 * k, lp: 3200, am: 58 }); S.ruido({ f0: 5200, d: .15, v: .20 * k, tipo: 'bandpass', q: 1 }); },
      rebite() { S.ruido({ f0: 2400, f1: 200, d: .09, v: .5 * k }); S.tom({ f0: 210, f1: 70, d: .10, v: .4 * k }); S.metal(780, .16, .07 * k); },
      metal() { S.metal(310, 1.2, .16 * k); S.ruido({ f0: 3000, f1: 700, d: .2, v: .2 * k, tipo: 'bandpass' }); },
      pilar() { S.tom({ f0: 58, f1: 30, d: .9, v: .95 * k }); S.metal(96, 1.6, .20 * k); S.ruido({ f0: 1500, f1: 70, d: .8, v: .6 * k }); },
      rugido() { S.tom({ tipo: 'sawtooth', f0: 118, f1: 56, a: .12, d: 1.3, v: .55 * k, lp: 950, lp1: 330, am: 27, q: 3, eco: 1 }); S.tom({ tipo: 'sawtooth', f0: 82, f1: 44, a: .14, d: 1.4, v: .40 * k, lp: 700, lp1: 260, am: 21, eco: 1 }); S.ruido({ f0: 760, f1: 330, a: .12, d: 1.2, v: .34 * k, tipo: 'bandpass', q: 1.4 }); },
      agua() { S.ruido({ f0: 160, f1: 620, a: .9, d: 2.2, v: .5 * k, q: 2 }); for (let i = 0; i < 20; i++) S.tom({ f0: sorte(220, 700), f1: sorte(700, 1500), d: sorte(.05, .14), v: .05 * k, t: sorte(0, 2.6), eco: 1 }); },
      baleia() { S.tom({ f0: 210, f1: 120, a: .6, d: 1.7, v: .16 * k, eco: 1 }); S.tom({ f0: 330, f1: 240, a: .4, d: 1.4, v: .07 * k, t: .5, eco: 1 }); },
      noite() { S.tom({ f0: 220, f1: 46, a: .05, d: 2.4, v: .5 * k, tipo: 'sawtooth', lp: 900, lp1: 90, eco: 1 }); S.ruido({ f0: 2600, f1: 120, a: .10, d: 2.0, v: .4 * k, tipo: 'bandpass', q: 1.2 }); S.metal(174, 3.2, .12 * k, .25); },
      vazio() { S.tom({ f0: 40, f1: 92, a: 1.2, d: 2.0, v: .7 * k, eco: 1 }); S.tom({ tipo: 'sawtooth', f0: 60, f1: 240, a: 1.5, d: 1.6, v: .10 * k, lp: 500, eco: 1 }); S.ruido({ f0: 200, f1: 1300, a: 1.6, d: 1.4, v: .30 * k, tipo: 'bandpass', q: 3 }); },
      puxa() { S.ruido({ f0: 180, f1: 2600, a: 1.55, d: .12, v: .60 * k, tipo: 'bandpass', q: 1.1 }); S.tom({ tipo: 'sawtooth', f0: 44, f1: 175, a: 1.5, d: .15, v: .20 * k, lp: 300, lp1: 1500 }); S.ruido({ f0: 90, f1: 240, a: 1.4, d: .2, v: .5 * k }); for (let i = 0; i < 10; i++) S.ruido({ f0: sorte(900, 2600), f1: 700, d: .05, v: .10 * k, tipo: 'bandpass', q: 3, t: .5 + i * .11 }); },
      feixao() { S.vogal(110, 3.0, .60 * k); S.vogal(165, 3.0, .50 * k, .02); S.vogal(220, 2.8, .30 * k, .05); S.tom({ tipo: 'sawtooth', f0: 55, f1: 48, d: 3.2, v: .50 * k, lp: 420, a: .02 }); S.tom({ f0: 38, f1: 30, d: 3.2, v: .85 * k, a: .02 }); S.ruido({ f0: 3400, f1: 900, d: 3.0, v: .50 * k, tipo: 'bandpass', a: .02, q: .6 }); S.ruido({ f0: 160, f1: 70, d: 3.4, v: .95 * k, a: .02 }); },
      carrega() { S.tom({ tipo: 'sawtooth', f0: 62, f1: 540, a: 1.9, d: .14, v: .20 * k, lp: 320, lp1: 3400 }); S.tom({ f0: 124, f1: 1080, a: 1.9, d: .14, v: .12 * k, eco: 1 }); S.ruido({ f0: 260, f1: 5200, a: 1.85, d: .16, v: .46 * k, tipo: 'bandpass', q: 1.2 }); for (let i = 0; i < 18; i++) S.ruido({ f0: sorte(3000, 7000), f1: 1800, d: .04, v: .05 + .012 * i * k, tipo: 'bandpass', q: 2, t: .2 + i * .095 }); },
      canhao() { S.tom({ tipo: 'sawtooth', f0: 74, f1: 52, d: 2.5, v: .60 * k, lp: 1500, lp1: 420, a: .01 }); S.tom({ tipo: 'sawtooth', f0: 111, f1: 78, d: 2.4, v: .34 * k, lp: 2200, lp1: 600, a: .01 }); S.tom({ f0: 44, f1: 30, d: 2.7, v: .95 * k, a: .01 }); S.ruido({ f0: 6200, f1: 1100, d: 2.4, v: .62 * k, tipo: 'bandpass', a: .01, q: .5 }); S.ruido({ f0: 210, f1: 80, d: 2.8, v: .95 * k, a: .01 }); for (let i = 0; i < 14; i++) S.ruido({ f0: sorte(500, 1900), f1: 120, d: sorte(.10, .30), v: sorte(.15, .35) * k, t: .15 + i * .15 }); },
      suga() { S.ruido({ f0: 5200, f1: 240, a: 1.9, d: .18, v: .40 * k, tipo: 'bandpass', q: 1.6 }); S.tom({ f0: 1320, f1: 92, a: 1.9, d: .20, v: .13 * k, eco: 1 }); S.tom({ tipo: 'sawtooth', f0: 41, f1: 83, a: 2.0, d: .2, v: .34 * k, lp: 260, lp1: 900 }); for (let i = 0; i < 12; i++) S.tom({ f0: 1800 * Math.pow(.89, i), d: .5, a: .03, v: .035 * k, t: i * .15, eco: 1 }); },
      roxo() { S.tom({ f0: 150, f1: 24, d: 2.8, v: .98 * k, a: .004 }); S.tom({ tipo: 'sawtooth', f0: 98, f1: 31, d: 2.6, v: .42 * k, lp: 1300, lp1: 160, am: 31 }); S.ruido({ f0: 4200, f1: 90, d: 2.4, v: .70 * k, a: .004 }); S.metal(147, 2.8, .20 * k, .05); S.metal(207, 2.4, .10 * k, .5); },
      estala() { S.ruido({ f0: 7600, f1: 1800, d: .06, v: .30 * k, tipo: 'highpass', a: .001 }); for (let i = 0; i < 3; i++) S.ruido({ f0: sorte(3600, 6800), f1: 1500, d: .03, v: .20 * k, tipo: 'bandpass', t: .02 + i * sorte(.02, .06) }); },
      eco() { S.vogal(147, .9, .16 * k, 0, [560, 900, 2300]); S.vogal(147, .9, .09 * k, .75, [560, 900, 2300]); S.vogal(147, .9, .045 * k, 1.5, [560, 900, 2300]); },
      madeira() { S.tom({ f0: 92, f1: 44, d: .5, v: .9 * k }); S.ruido({ f0: 1900, f1: 160, d: .35, v: .6 * k }); for (let i = 0; i < 16; i++) S.ruido({ f0: sorte(1200, 3200), f1: 700, a: .02, d: sorte(.03, .09), v: sorte(.06, .2) * k, tipo: 'bandpass', q: 2.4, t: .12 + i * .045 }); },
      papel() { for (let i = 0; i < 14; i++) S.ruido({ f0: sorte(2600, 6200), f1: 1500, a: .02, d: sorte(.08, .26), v: sorte(.05, .16) * k, tipo: 'bandpass', q: 1, t: sorte(0, 1.1) }); },
      esfrega() { S.ruido({ f0: 520, f1: 1300, a: .12, d: .16, v: .42 * k, tipo: 'bandpass', q: 2.6 }); S.ruido({ f0: 2400, f1: 1500, a: .10, d: .14, v: .10 * k, tipo: 'bandpass', q: 3 }); },
      risco() { S.tom({ f0: 5200, f1: 3900, a: .02, d: 1.5, v: .05 * k, eco: 1 }); S.metal(1460, 1.6, .05 * k); S.ruido({ f0: 8200, f1: 5200, a: .01, d: .35, v: .16 * k, tipo: 'bandpass', q: 4 }); },
      parte() { S.tom({ f0: 70, f1: 24, d: 2.4, v: .95 * k }); S.ruido({ f0: 5200, f1: 60, d: 2.6, v: .85 * k, a: .003 }); S.metal(122, 2.6, .24 * k); S.ruido({ f0: 300, f1: 90, d: 3.0, v: .5 * k, t: .3 }); },
      trombeta() { for (const [t, f, d] of [[0, 196, .5], [.55, 293.7, .5], [1.1, 392, 2.6]]) for (const [m, v] of [[1, .13], [1.5, .06], [2, .05]]) S.tom({ tipo: 'sawtooth', f0: f * m, d, a: .05, v: v * k, t, lp: 900, lp1: 2300, eco: 1 }); },
      raiz() { for (let i = 0; i < 26; i++) S.ruido({ f0: sorte(260, 900), f1: 120, d: sorte(.03, .10), v: sorte(.1, .4) * k, t: i * .07 + sorte(.05), tipo: 'bandpass', q: 3 }); S.ruido({ f0: 130, f1: 70, a: .4, d: 1.9, v: .7 * k }); },
      rojao() { S.tom({ f0: 700, f1: 2100, a: .05, d: .5, v: .06 * k, tipo: 'triangle' }); S.ruido({ f0: 1700, f1: 3800, a: .05, d: .5, v: .12 * k, tipo: 'bandpass' }); },
      fogos() { S.ruido({ f0: 3200, f1: 120, d: .5, v: .55 * k }); S.tom({ f0: 130, f1: 46, d: .28, v: .5 * k }); for (let i = 0; i < 12; i++) S.ruido({ f0: sorte(4000, 7600), f1: 3000, d: .02, v: .10 * k, tipo: 'bandpass', t: .15 + Math.random() * .7 }); },
      sinos() { const e = [523.3, 587.3, 659.3, 784, 880, 1046.5]; for (let i = 0; i < 12; i++) S.metal(e[(i * 5 + (i >> 1)) % 6] * (i % 4 === 3 ? 2 : 1), .8, .045 * k, i * .10); },
      coro() { [130.8, 196, 261.6, 329.6, 392].forEach((f, i) => S.vogal(f, 6.2, .15 * k, i * .25, [600, 1000, 2500])); [174.6, 220, 349.2, 440, 523.3].forEach((f, i) => S.vogal(f, 5.0, .15 * k, 6.0 + i * .08, [640, 1100, 2600])); },
      metais() { for (const [t, l] of [[0, [196, 246.9, 293.7]], [.34, [196, 246.9, 293.7]], [.52, [261.6, 329.6, 392]], [1.5, [293.7, 370, 440]], [2.1, [392, 493.9, 587.3]]]) for (const f of l) S.tom({ tipo: 'sawtooth', f0: f, d: t > 2 ? 2.4 : .55, a: .04, v: .075 * k, t, lp: 1100, lp1: 2400, eco: 1 }); },
      elastico() { S.tom({ f0: 120, f1: 330, a: .5, d: .06, v: .16 * k, tipo: 'triangle' }); },
      fio() { for (let i = 0; i < 5; i++) S.tom({ f0: 700 + i * 190, f1: 640 + i * 180, d: .7, v: .05 * k, t: i * .035, eco: 1, tipo: 'triangle' }); },
      acerto() { S.tom({ f0: 880, d: .10, v: .10, tipo: 'triangle' }); S.tom({ f0: 1320, d: .20, v: .10, t: .07, tipo: 'triangle' }); },
      mosca() { [784, 988, 1175, 1568].forEach((f, i) => S.tom({ f0: f, d: .22, v: .13, t: i * .065, tipo: 'triangle', eco: 1 })); },
      erro() { S.tom({ tipo: 'sawtooth', f0: 230, f1: 150, d: .26, v: .10, lp: 900 }); S.tom({ tipo: 'sawtooth', f0: 180, f1: 88, d: .5, v: .10, lp: 800, t: .25 }); },
      remonta() { for (let i = 0; i < 30; i++) S.ruido({ f0: sorte(500, 1700), f1: 260, d: .04, v: .14, tipo: 'bandpass', q: 2, t: Math.pow(i / 30, .8) * 2.3 }); S.tom({ f0: 150, f1: 620, a: 2.1, d: .3, v: .10, tipo: 'triangle', eco: 1 }); },
      clique() { S.tom({ f0: 620, d: .05, v: .09, tipo: 'triangle' }); },
      tique() { S.tom({ f0: 1000, d: .06, v: .12 }); },
    })[n]?.();
  }
  ambiente() { // vento leve e passarinhos
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.ru; s.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 340; const g = this.vento = c.createGain(); g.gain.value = .035; s.connect(f); f.connect(g); g.connect(this.saida); s.start();
    const p = () => { if (!this.mudo && !this.calados && document.visibilityState === 'visible') { const f0 = sorte(2300, 4200), n = 2 + (Math.random() * 4 | 0); for (let i = 0; i < n; i++) this.tom({ f0: f0 * sorte(.9, 1.15), f1: f0 * sorte(.8, 1.3), a: .01, d: sorte(.05, .11), v: .012, t: i * sorte(.10, .17), eco: 1 }); } setTimeout(p, sorte(1800, 6500)); }; setTimeout(p, 1500);
  }
}
