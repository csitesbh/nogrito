// Funções pequenas usadas no jogo inteiro.
import * as T from 'three';

export const lim = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const mist = (a, b, t) => a + (b - a) * t;
export const suave = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const sorte = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const escolhe = l => l[(Math.random() * l.length) | 0];
export const curva = {
  linear: t => t,
  sai: t => 1 - (1 - t) ** 3,
  entra: t => t ** 3,
  dois: t => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  volta: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
};
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

// Luzes de efeito compartilhadas pelos materiais do gramado, da casa e das plantas.
export const luzes = {
  uL: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, -999, 0, 1)) },
  uLc: { value: [0, 1, 2, 3].map(() => new T.Color(0, 0, 0)) },
};
const vagas = [0, 1, 2, 3].map(() => ({ vida: 0, dur: 1, cor: new T.Color(), f: 0 }));
export function acende(pos, cor, forca = 1, raio = 40, dur = .5) {
  let i = 0, m = 1e9;
  vagas.forEach((v, k) => { const r = v.vida > 0 ? v.vida * v.f : 0; if (r < m) { m = r; i = k; } });
  const v = vagas[i]; v.vida = v.dur = dur; v.f = forca; v.cor.set(cor);
  luzes.uL.value[i].set(pos.x, pos.y, pos.z, raio);
  return i;
}
export function atualizaLuzes(dt) {
  vagas.forEach((v, i) => {
    v.vida = Math.max(0, v.vida - dt);
    const k = v.vida / v.dur;
    luzes.uLc.value[i].copy(v.cor).multiplyScalar(v.f * k * k);
  });
}

export const RUIDO = `
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float vn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float fbm3(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn3(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
// soma das luzes de efeito em um ponto do mundo
export const LUZGL = `
uniform vec4 uL[4];uniform vec3 uLc[4];
vec3 luzFx(vec3 p){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec3 d=uL[i].xyz-p;float r=dot(d,d)/(uL[i].w*uL[i].w);s+=uLc[i]/(1.+7.*r+14.*r*r);}return s;}
`;

export function tela(w, h, desenha) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  desenha(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// Roteiros: funções geradoras que esperam segundos do tempo do jogo.
export class Roteiros {
  constructor() { this.l = []; }
  roda(g) { const o = { g, espera: 0, fim: false }; this.l.push(o); return o; }
  passo(dt) {
    for (const o of [...this.l]) {
      o.espera -= dt;
      let n = 0;
      while (o.espera <= 0 && !o.fim && n++ < 4) {
        const r = o.g.next(dt);
        if (r.done) o.fim = true; else o.espera += Math.max(1e-6, r.value || 1e-6);
        if (!r.value) break;
      }
    }
    this.l = this.l.filter(o => !o.fim);
  }
  limpa() { this.l = []; }
}
