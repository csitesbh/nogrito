// Escuta em português e descobre qual golpe foi gritado.
export const limpo = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
function dist(a, b) { const m = a.length, n = b.length; if (!m || !n) return m + n; let p = Array.from({ length: n + 1 }, (_, i) => i); for (let i = 1; i <= m; i++) { const q = [i]; for (let j = 1; j <= n; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[n]; }

// procura o melhor golpe dentro do que foi ouvido; devolve {id, nota, fim}
export function procura(texto, golpes) {
  const w = limpo(texto).split(' ').filter(Boolean); let m = null;
  for (const g of golpes) for (const f of g.falas) {
    const k = f.split(' ').length; for (const n of [k, k + 1, k - 1]) { if (n < 1) continue; for (let i = 0; i + n <= w.length; i++) { const t = w.slice(i, i + n).join(' '); const s = 1 - dist(t.replace(/ /g, ''), f.replace(/ /g, '')) / Math.max(f.replace(/ /g, '').length, t.replace(/ /g, '').length); const min = f.length <= 6 ? .82 : .74; if (s >= min && (!m || s + f.length * .004 > m.nota)) m = { id: g.id, nota: s + f.length * .004, fim: i + n }; } }
  }
  return m;
}

export class Voz {
  constructor(golpes, aoOuvir, aoMudar) { this.golpes = golpes; this.ouviu = aoOuvir; this.mudou = aoMudar; this.R = window.SpeechRecognition || window.webkitSpeechRecognition; this.ativa = false; this.android = /Android/i.test(navigator.userAgent); }
  get tem() { return !!this.R; }
  liga() {
    if (!this.R) { this.mudou('sem'); return; } if (this.ativa) return; this.ativa = true; this.falhas = 0; this.comeca();
  }
  desliga() { this.ativa = false; try { this.r?.abort(); } catch { /* já parou */ } this.mudou('off'); }
  comeca() {
    if (!this.ativa) return; const r = this.r = new this.R(); r.lang = 'pt-BR'; r.interimResults = true; r.maxAlternatives = 4; r.continuous = !this.android; let gasto = {};
    r.onstart = () => { this.inicio = Date.now(); this.mudou('ouvindo'); };
    r.onresult = e => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const q = e.results[i]; let melhor = null, dito = q[0].transcript;
        // a mesma frase chega várias vezes enquanto a pessoa fala: pula o pedaço que já virou golpe
        const t0 = limpo(dito).split(' '), g = gasto[i]; if (g && (t0.length < g.n || t0.slice(0, g.n).join(' ') !== g.pre)) gasto[i] = null; const n = gasto[i]?.n || 0;
        for (let a = 0; a < q.length; a++) { const w = limpo(q[a].transcript).split(' ').slice(n).join(' '); const m = procura(w, this.golpes); if (m && (!melhor || m.nota > melhor.nota)) melhor = m; }
        const agora = Date.now(), eco = melhor && this.ult?.id === melhor.id && agora - this.ult.t < 1500; if (melhor) gasto[i] = { n: n + melhor.fim, pre: t0.slice(0, n + melhor.fim).join(' ') };
        if (!eco) { if (melhor) this.ult = { id: melhor.id, t: agora }; this.ouviu({ texto: dito, id: melhor?.id, fim: q.isFinal }); }
      }
    };
    r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture') { this.ativa = false; this.mudou('negado'); } else if (e.error === 'network') { this.falhas++; if (this.falhas > 4) { this.ativa = false; this.mudou('rede'); } } };
    r.onend = () => { if (this.ativa) setTimeout(() => this.comeca(), Date.now() - (this.inicio || 0) < 400 ? 600 : 60); };
    try { r.start(); } catch { setTimeout(() => this.comeca(), 500); }
  }
}
