// O casarão: mais de duas mil peças que se seguram umas nas outras, quebram, caem e se remontam.
import * as T from 'three';
import { luzes, LUZGL, RUIDO, V, lim, mist, sorte, suave, curva, tela } from './util.js';
import { uni, NOITEGL, carregaTex } from './cenario.js';

const Z = -150, P = 1.25;
export const RELOGIO = V(0, 28.7, Z + 1);

export class Casarao {
  constructor(cena, fx, som) {
    this.fx = fx; this.som = som; this.pecas = []; this.vivas = []; this.quando = [];
    this.uni = { uDanca: { value: 0 }, uTremor: { value: 0 }, uVidro: { value: 0 }, uAmassa: { value: 0 }, uCentro: { value: 0 }, uSil: { value: 0 } };
    this.monta(); this.malha(cena); this.liga();
    this.monte = new Float32Array(64 * 40); // altura do entulho
    this.g = V(0, -12, 0); this.poco = null; this.contaTotal = this.pecas.filter(p => p.conta).length; this.caiu = 0;
  }

  // ---------- peças ----------
  add(x, y, z, lx, ly, lz, tipo, cor, o = {}) {
    this.pecas.push({ x, y, z, lx, ly, lz, tipo, cor, inc: o.inc || 0, tex: o.tex || 0, conta: o.conta ?? (tipo < 2), chao: !!o.chao, alt: o.alt ?? Math.max(ly, .3) / 2, est: 0, viz: [], forte: o.forte ?? 5 });
  }

  monta() {
    const TIJ = [.62, .30, .20], TEL = [.60, .27, .15], MAD = [.40, .26, .16];
    // paredes laterais da frente
    for (const s of [-1, 1]) for (let i = 0; i < 24; i++) for (let j = 0; j < 12; j++) this.add(s * (10 + (i + .5) * P), (j + .5) * P, Z - .35, P, P, .7, 0, TIJ, { chao: j === 0 });
    // bloco central com frontão
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
      const x = (i + .5 - 8) * P, y = (j + .5) * P; if (j > 13 && y - .6 > 16.4 + 3.9 * Math.pow(Math.max(0, Math.cos(x / 10.4 * 1.571)), 1.25)) continue;
      this.add(x * (j === 13 || j === 12 ? 1.08 : 1), y, Z + 1.65, P * (j === 13 || j === 12 ? 1.08 : 1), P, .7, 0, TIJ, { chao: j === 0 });
    }
    for (const s of [-1, 1]) this.add(s * 9.8, 17.5, Z + 2.1, 1, 2.6, .8, 0, TIJ, { conta: false });
    // torre
    for (let j = 0; j < 14; j++) for (let i = 0; i < (j > 12 ? 10 : 8); i++) { const n = j > 12 ? 10 : 8; this.add((i + .5 - n / 2) * P * (n > 8 ? .96 : 1), 16.25 + (j + .5) * P, Z + .65, P, P, .7, 0, TIJ); }
    // telhado da torre
    const a = Math.atan2(5.1, 8.1), L = Math.hypot(6.1, 8.1);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 10; i++) { const t = (j + .5) / 8, x = (i + .5 - 5) * P; if (Math.abs(x) - .5 > 6.2 * (1 - t) + .3) continue; this.add(x, 33.5 + 8.1 * t, Z + 1.1 - 6.1 * t, P, L / 8, .32, 1, TEL, { inc: -Math.atan2(6.1, 8.1), alt: .3 }); }
    this.add(0, 43.6, Z - 5, .9, 5.6, .5, 0, MAD, { conta: false });
    // telhado principal
    const Lp = Math.hypot(7.45, 10.25), ip = -Math.atan2(10.25, 7.45);
    for (let j = 0; j < 10; j++) for (let i = 0; i < 66; i++) {
      const t = (j + .5) / 10, x = (i + .5 - 33) * P; if (Math.abs(x) - .7 > mist(41.3, 31.2, t)) continue;
      const y = 15.15 + 7.45 * t, z = Z + 1.25 - 10.25 * t; const esc = Math.abs(x) < 10.6 && y < 20.6 || Math.abs(x) < 5.9;
      this.add(x, y, z, P, Lp / 10, .34, 1, TEL, { inc: ip, alt: .3, tex: esc ? 3 : 0, conta: !esc });
    }
    // chaminés
    for (const x of [-24, 23]) for (let j = 0; j < 7; j++) this.add(x, 19.6 + j, Z - 5.6, 2.3, 1, 1.2, 0, TIJ, { conta: false });
    // telhado e colunas da varanda (pintura própria)
    const av = -Math.atan2(4.75, 1.39), Lv = Math.hypot(4.75, 1.39);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 23; i++) for (let j = 0; j < 3; j++) { const t = (j + .5) / 3; this.add(s * (11.2 + (i + .5) * 1.27), 4.36 + 1.39 * t, Z + 4.8 - 4.75 * t, 1.27, Lv / 3, .28, 1, TEL, { inc: av, tex: 1, alt: .28, forte: 4 }); }
      for (let i = 0; i < 23; i++) this.add(s * (11.2 + (i + .5) * 1.27), 4.25, Z + 3.95, 1.27, .55, .5, 0, MAD, { tex: 1, conta: false });
      for (let k = 0; k <= 7; k++) for (let j = 0; j < 3; j++) this.add(s * (12.2 + k * 3.86), .35 + (j + .5) * 1.25, Z + 3.9, .85, 1.25, .7, 0, [.86, .83, .76], { tex: 1, chao: j === 0, conta: false });
      for (let i = 0; i < 21; i++) this.add(s * (12.2 + (i + .5) * 1.29), .66, Z + 3.95, 1.29, 1.32, .2, 0, [.06, .18, .5], { tex: 1, chao: true, conta: false });
    }
    // escada
    for (let i = 0; i < 14; i++) this.add((i + .5 - 7) * 1.32, .5, Z + 4.1, 1.32, 1, .5, 0, [.5, .47, .42], { chao: true, conta: false, forte: 99 });
    // interior: divisórias com papel de parede, lajes, vigas e fundo
    for (let i = 0; i < 32; i++) for (let j = 0; j < 6; j++) this.add((i + .5 - 16) * 2.5, (j + .5) * 2.5, Z - 6, 2.5, 2.5, .3, 2, TIJ, { tex: 2, chao: j === 0 });
    for (let j = 1; j <= 3; j++) for (let i = 0; i < 32; i++) for (const k of [0, 1]) this.add((i + .5 - 16) * 2.5, j * 5 - .2, Z - 3.4 - k * 8.6, 2.5, .4, k ? 8.6 : 5.0, 3, MAD, { forte: 4 });
    for (let i = 0; i < 26; i++) this.add((i + .5 - 13) * 2.5, 18.6, Z - 8.8, .5, 7.2, .5, 3, MAD);
    for (let i = 0; i < 32; i++) for (let j = 0; j < 6; j++) this.add((i + .5 - 16) * 2.5, (j + .5) * 2.5, Z - 16.5, 2.5, 2.5, .5, 3, [.50, .47, .42], { chao: j === 0 });
    for (const s of [-1, 1]) for (let j = 0; j < 6; j++) for (let k = 0; k < 5; k++) this.add(s * 39.8, (j + .5) * 2.5, Z - 2 - k * 3.2, .5, 2.5, 3.2, 3, [.72, .69, .62], { chao: j === 0 });
    for (let j = 0; j < 7; j++) { for (let i = 0; i < 4; i++) this.add((i + .5 - 2) * 2.5, 16.25 + (j + .5) * 2.5, Z - 8, 2.5, 2.5, .5, 3, [.5, .46, .4]); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) this.add(s * 4.8, 16.25 + (j + .5) * 2.5, Z - 1.2 - k * 2.7, .5, 2.5, 2.7, 3, [.62, .58, .5]); }
    for (const x of [-7.5, -2.5, 2.5, 7.5]) for (let j = 0; j < 7; j++) this.add(x, (j + .5) * 2.4, Z - .9, .5, 2.4, 1.6, 3, [.6, .56, .5], { chao: j === 0 });
  }

  liga() {
    // vizinhança: quem encosta em quem
    const mapa = new Map(), ps = this.pecas, ch = (a, b, c) => a * 73856093 ^ b * 19349663 ^ c * 83492791, cx = 3;
    ps.forEach((p, i) => {
      const s = Math.abs(Math.sin(p.inc)), c = Math.abs(Math.cos(p.inc));
      p.hx = p.lx / 2; p.hy = (p.ly * c + p.lz * s) / 2; p.hz = (p.ly * s + p.lz * c) / 2; p.i = i;
      for (let a = Math.floor((p.x - p.hx - .3) / cx); a <= Math.floor((p.x + p.hx + .3) / cx); a++) for (let b = Math.floor((p.y - p.hy - .3) / cx); b <= Math.floor((p.y + p.hy + .3) / cx); b++) for (let d = Math.floor((p.z - p.hz - .3) / cx); d <= Math.floor((p.z + p.hz + .3) / cx); d++) { const k = ch(a, b, d); (mapa.get(k) || mapa.set(k, []).get(k)).push(i); }
    });
    for (const l of mapa.values()) for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) {
      const p = ps[l[a]], q = ps[l[b]]; if (p.viz.includes(q.i)) continue; const f = .28;
      if (Math.abs(p.x - q.x) < p.hx + q.hx + (p.tipo === q.tipo ? .1 : f) - (Math.abs(p.y - q.y) > .3 && p.tipo === q.tipo ? .25 : 0) && Math.abs(p.y - q.y) < p.hy + q.hy + f && Math.abs(p.z - q.z) < p.hz + q.hz + f + .1) { p.viz.push(q.i); q.viz.push(p.i); }
    }
  }

  // ---------- desenho ----------
  interior() {
    return tela(2048, 384, (c, W, H) => {
      const cor = ['#8d3b34', '#3f6657', '#c9a55b', '#46618c', '#b98a7a', '#6d7f56', '#d8c8a4', '#7a4b63']; const px = W / 80;
      for (let a = 0; a < 3; a++) { let x = 0, k = a * 3; const y = H - (a + 1) * H / 3; while (x < 80) { const l = Math.min(80 - x, 5 + (k * 7 % 4) * 1.25), X = x * px, L = l * px, B = y + H / 3; c.fillStyle = cor[k % cor.length]; c.fillRect(X, y, L, H / 3); c.globalAlpha = .16; c.fillStyle = '#fff'; for (let i = 0; i < L; i += 9) c.fillRect(X + i, y, 2, H / 3); c.globalAlpha = 1; c.fillStyle = '#efe6d2'; c.fillRect(X, B - 12, L, 5); c.fillStyle = '#3a2415'; c.fillRect(X, B - 7, L, 7); c.fillRect(X - 2, y, 4, H / 3);
        const t = k % 5; if (t === 0) { c.fillStyle = '#4a2e1a'; c.fillRect(X + 14, B - 92, 44, 80); for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { c.fillStyle = cor[(i * 3 + j) % 8]; c.fillRect(X + 17 + i * 4.4, B - 88 + j * 20, 3.4, 15); } } if (t === 1) { c.fillStyle = '#d9b25a'; c.fillRect(X + L / 2 - 26, B - 88, 52, 36); c.fillStyle = '#6f93a8'; c.fillRect(X + L / 2 - 22, B - 84, 44, 28); c.fillStyle = '#52733f'; c.fillRect(X + L / 2 - 22, B - 68, 44, 12); } if (t === 2) { c.fillStyle = '#5a3820'; c.fillRect(X + L / 2 - 14, B - 78, 28, 71); c.fillStyle = '#d9b25a'; c.fillRect(X + L / 2 + 8, B - 44, 3, 3); } if (t === 3) { c.fillStyle = '#7b2f2f'; c.fillRect(X + 16, B - 36, 60, 22); c.fillRect(X + 12, B - 52, 8, 40); c.fillRect(X + 72, B - 52, 8, 40); } if (t === 4) { c.fillStyle = '#ffdf96'; c.beginPath(); c.arc(X + L / 2, y + 30, 9, 0, 7); c.fill(); c.fillStyle = '#33241a'; c.fillRect(X + L / 2 - 1, y, 2, 22); c.fillStyle = '#e9e2d0'; c.fillRect(X + 12, B - 30, 34, 20); }
        x += l; k++; } }
    });
  }

  malha(cena) {
    const n = this.pecas.length, g = new T.InstancedBufferGeometry(), b = new T.BoxGeometry(1, 1, 1);
    g.setAttribute('position', b.attributes.position); g.setAttribute('normal', b.attributes.normal); g.setIndex(b.index);
    const nova = (k, usa) => { const a = new T.InstancedBufferAttribute(new Float32Array(n * k), k); if (usa) a.setUsage(T.DynamicDrawUsage); return a; };
    const rp = nova(3), rd = nova(3), rc = nova(3), rt = nova(4); this.aP = nova(4, true); this.aQ = nova(4, true);
    this.pecas.forEach((p, i) => { rp.setXYZ(i, p.x, p.y, p.z); rd.setXYZ(i, p.lx, p.ly, p.lz); const v = sorte(.86, 1.12); rc.setXYZ(i, p.cor[0] * v, p.cor[1] * v, p.cor[2] * v); rt.setXYZW(i, p.tipo, p.tex, p.inc, Math.random()); this.aP.setXYZW(i, p.x, p.y, p.z, 0); this.aQ.setXYZW(i, 0, 0, 0, 1); p.q = [0, 0, 0, 1]; p.v = [0, 0, 0]; p.w = [0, 0, 0]; p.p = [p.x, p.y, p.z]; });
    g.setAttribute('rp', rp); g.setAttribute('rd', rd); g.setAttribute('rc', rc); g.setAttribute('rt', rt); g.setAttribute('iP', this.aP); g.setAttribute('iQ', this.aQ); g.instanceCount = n;
    this.mat = new T.ShaderMaterial({
      uniforms: { ...uni, ...this.uni, casa: { value: carregaTex('img/casa.webp') }, varanda: { value: carregaTex('img/varanda.webp') }, dentro: { value: this.interior() } }, toneMapped: false,
      vertexShader: `attribute vec3 rp,rd,rc;attribute vec4 rt,iP,iQ;uniform float uT,uDanca,uTremor,uAmassa;varying vec3 vR,vW,vN,vC,vL;varying vec4 vT;varying float vS,vF;
      vec3 gira(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
      void main(){vec3 p=position*rd*(iP.w<.5?1.008:1.);float c=cos(rt.z),s=sin(rt.z);mat3 R=mat3(1.,0.,0.,0.,c,s,0.,-s,c);p=R*p;vec3 n=R*normal;vR=rp+p;vL=position;vT=rt;vC=rc;vS=iP.w;
       vF=(rt.x<.5&&normal.z>.5)||(rt.x>.5&&rt.x<1.5&&(normal.z>.5||normal.y>.5&&false))||(rt.x>1.5&&rt.x<2.5&&normal.z>.5)?1.:0.;
       vec3 w=iP.xyz+gira(iQ,p);vN=gira(iQ,n);
       if(iP.w<.5){float k=clamp(w.y/18.,0.,2.4);w.x+=uDanca*(sin(uT*7.+w.y*.10)*2.6*k+sin(uT*14.+w.x*.12)*.4);w.y+=uDanca*abs(sin(uT*7.))*1.6*step(1.,w.y)*(.4+.6*sin(w.x*.1+uT*3.));w.x+=uTremor*sin(uT*90.+rp.y*3.+rp.x)*.22;w.y+=uTremor*cos(uT*83.+rp.x*2.)*.16;
        if(uAmassa>0.){vec3 ce=vec3(0.,9.,-153.);vec3 d=w-ce;float r=sin(d.x*.55+d.y*.8)*cos(d.y*.6-d.x*.3);w=ce+d*mix(1.,.16,uAmassa)+vec3(sin(d.y*1.3),cos(d.x*1.1),r)*uAmassa*(1.-uAmassa*.6)*7.;}}
       vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `uniform sampler2D casa,varanda,dentro;uniform float uT,uVidro,uCentro,uSil;varying vec3 vR,vW,vN,vC,vL;varying vec4 vT;varying float vS,vF;${RUIDO}${LUZGL}${NOITEGL}
      void main(){vec2 u=vec2(vR.x/-vR.z*150.+62.,(vR.y-1.7)/-vR.z*150.+5.)/vec2(124.,52.);vec3 col;vec3 n=normalize(vN);float jan=0.;
       bool mold=vT.y<1.5||vT.y>2.5&&uCentro<.5;
       vec3 sol=normalize(vec3(.84,.40,.36));float lam=.34+.95*max(dot(n,sol),0.)+.16*n.y;
       if(vF>.5&&vT.x<1.5&&mold){vec4 t=vT.y<.5||vT.y>2.5?texture2D(casa,u):texture2D(varanda,u);if(t.a<.5)discard;col=t.rgb/max(t.a,.6);
         jan=vT.y<.5?smoothstep(.40,.16,max(col.r,max(col.g,col.b)))*step(vR.y,24.5)*step(1.5,vR.y):0.;
         col*=mix(1.,.45+lam*.62,vS);}
       else if(vF>.5&&vT.x>1.5&&vT.x<2.5){col=texture2D(dentro,vec2((vR.x+40.)/80.,vR.y/15.)).rgb;col=pow(col,vec3(1./2.2))*(.62+.3*vS);col*=.72+.28*smoothstep(0.,1.4,mod(vR.y,5.));}
       else if(vF>.5){vec3 c=vC*1.25;float f=.5+.5*sin(vL.x*37.7);col=c*(.55+.55*f)*(.85+.3*vT.w)*(.55+lam*.6);}
       else{ // miolo: tijolo com argamassa, madeira ou telha quebrada
         vec3 c=vC;if(vT.x<.5||vT.x>1.5&&vT.x<2.5){vec2 q=abs(vN.x)>.5&&vS<.5?vR.zy:vR.xz+vR.yy;q=vL.xy*vec2(2.6,5.)+vL.zz*2.;float l=floor(q.y);vec2 f=fract(vec2(q.x+mod(l,2.)*.5,q.y));float m=step(.09,f.x)*step(.14,f.y);c=mix(vec3(.72,.68,.60),vC*(.85+.4*h21(floor(vec2(q.x+mod(l,2.)*.5,l))+vT.w*9.)),m);}
         else c*=.8+.45*vn(vL.xy*vec2(3.,22.)+vT.w*20.);
         col=c*(.42+lam*.62);if(vS<.5)col*=vT.x>2.5?.60:.80;}
       col*=1.-.16*vS*vT.w;
       // vira vidro
       vec3 vid=mix(vec3(.46,.72,.86),vec3(.93,.99,1.),pow(.5+.5*sin(vR.x*1.7+vR.y*2.3+floor(vR.x/1.25)*2.1+uT*.7),7.));vid=mix(vid,col*1.2,.32);col=mix(col,vid,uVidro*.92);
       vec3 c0=col;col=ambiente(col,vW);col+=vec3(1.,.66,.28)*jan*uNoite*(1.-vS)*(.75+.25*sin(floor(vR.x*.25)*7.+floor(vR.y*.2)*3.))*1.05;
       col+=c0*luzFx(vW)*(vS>.5?.55+.6*max(n.z,0.):1.);
       col=mix(col,vec3(.115,.040,.022)+vec3(1.,.50,.18)*pow(1.-abs(n.z),2.)*.55*(.4+.6*vS),uSil);gl_FragColor=vec4(col,1.);}`,
    });
    this.m = new T.Mesh(g, this.mat); this.m.frustumCulled = false; this.m.renderOrder = 0; cena.add(this.m);
    // entulho miúdo que fica no chão
    const N = 900, ge = new T.IcosahedronGeometry(1, 0), gi = new T.InstancedBufferGeometry(); gi.setAttribute('position', ge.attributes.position); gi.setAttribute('normal', ge.attributes.normal);
    this.eA = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.eB = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.eA.setUsage(T.DynamicDrawUsage); this.eB.setUsage(T.DynamicDrawUsage); gi.setAttribute('a', this.eA); gi.setAttribute('b', this.eB); gi.instanceCount = N; this.eN = N; this.eI = 0; this.miudo = Array.from({ length: N }, () => ({ v: [0, 0, 0], vivo: 0 }));
    const em = new T.Mesh(gi, new T.ShaderMaterial({
      uniforms: { ...uni, uSil: this.uni.uSil }, toneMapped: false,
      vertexShader: `attribute vec4 a,b;varying vec3 vN,vW,vC;void main(){float r=b.x,s=a.w;vec3 p=position*vec3(1.2,.8,1.)*s;float c=cos(r),q=sin(r);mat3 A=mat3(c,q,0.,-q,c,0.,0.,0.,1.),B=mat3(1.,0.,0.,0.,c,q,0.,-q,c);p=A*B*p;vN=A*B*normal;vC=b.yzw;vec4 w=vec4(p+a.xyz,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `uniform float uSil;varying vec3 vN,vW,vC;${LUZGL}${NOITEGL}void main(){vec3 n=normalize(vN);float l=.42+.85*max(dot(n,normalize(vec3(.84,.40,.36))),0.)+.18*n.y;vec3 c=vC*l;gl_FragColor=vec4(mix(ambiente(c,vW)+c*luzFx(vW),vec3(.20,.07,.03),uSil),1.);}`,
    })); em.frustumCulled = false; cena.add(em);
  }

  // ---------- estrago ----------
  altura(x, z) { const i = lim(((x + 64) / 2) | 0, 0, 63), j = lim(((z + 185) / 2) | 0, 0, 39); return this.monte[j * 64 + i]; }
  empilha(x, z, v) { const i = lim(((x + 64) / 2) | 0, 1, 62), j = lim(((z + 185) / 2) | 0, 1, 38), m = this.monte; m[j * 64 + i] = Math.min(5.5, m[j * 64 + i] + v * .5); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (j + b) * 64 + i + a; m[k] = Math.min(5, m[k] + v * .13); } }

  solta(p, v = [0, 0, 0], giro = 1) {
    if (p.est) return false; p.est = 1; if (p.conta) this.caiu++;
    if (p.y > 14 && Math.abs(p.x) < 10.8 && p.tipo < 2) this.uni.uCentro.value = 1; p.v[0] = v[0]; p.v[1] = v[1]; p.v[2] = v[2]; for (let k = 0; k < 3; k++) p.w[k] = sorte(-2.4, 2.4) * giro;
    p.t = 0; this.aP.setW(p.i, 1); this.vivas.push(p); return true;
  }
  some(p) { if (p.est === 9) return; if (!p.est) { if (p.conta) this.caiu++; if (p.y > 14 && Math.abs(p.x) < 10.8) this.uni.uCentro.value = 1; } p.est = 9; p.p[1] = -60; this.aP.setXYZW(p.i, p.x, -60, p.z, 1); this.sujo = true; }
  lasca(x, y, z, v, cor, s) { const i = this.eI = (this.eI + 1) % this.eN, m = this.miudo[i]; this.eA.setXYZW(i, x, y, z, s); this.eB.setXYZW(i, sorte(6), cor[0], cor[1], cor[2]); m.v[0] = v[0]; m.v[1] = v[1]; m.v[2] = v[2]; m.vivo = 1; m.g = sorte(-6, 6); }

  // explosão redonda. Devolve quantas peças da fachada caíram.
  explode(c, R, F = 14, o = {}) {
    const antes = this.caiu; const COR = [[.88, .85, .78], [.62, .30, .20], [.60, .27, .15], [.88, .85, .78]]; let n = 0;
    for (const p of this.pecas) {
      if (p.est) { if (p.est < 9 && !o.leve) { const dx = p.p[0] - c.x, dy = p.p[1] - c.y, dz = p.p[2] - c.z, d = Math.hypot(dx, dy, dz); if (d < R * 1.3) { const k = F * .55 * (1 - d / R / 1.3) / (d + .5); this.acorda(p); p.v[0] += dx * k; p.v[1] += Math.abs(dy) * k + F * .25; p.v[2] += dz * k; } } continue; }
      if (p.forte > 90) continue;
      const dx = p.x - c.x, dy = (p.y - c.y) * (o.achata || 1), dz = (p.z - c.z) * (o.fundo ?? .55), d = Math.hypot(dx, dy, dz), r = R * (.80 + .34 * Math.sin(p.x * 1.9 + p.y * 2.7) * Math.cos(p.y * 1.3 - p.x * .8) + .1);
      if (d > r) continue;
      const k = 1 - d / (r + .01), a = F * (.35 + k * .9) * sorte(.7, 1.3), i = 1 / (d + .6);
      const v = [dx * i * a + (o.dir ? o.dir[0] : 0) * sorte(.5, 1.2), dy * i * a + F * .28 * sorte(.4, 1.3) + (o.dir ? o.dir[1] : 0), (o.frente ? Math.abs(dz * i * a) + F * .5 : dz * i * a * .8 + F * .35 * sorte(-.3, 1.1)) + (o.dir ? o.dir[2] : 0) * sorte(.5, 1.2)];
      if (k > .52 && Math.random() < .55 && p.tipo < 3) { this.some(p); } else this.solta(p, v, 1.6);
      if (n++ < 220 && p.tipo < 3) for (let q = 0; q < 2; q++) this.lasca(p.x + sorte(-.6, .6), p.y + sorte(-.6, .6), p.z + sorte(0, 1), [v[0] * sorte(.6, 1.7), v[1] * sorte(.6, 1.6) + 2, v[2] * sorte(.5, 1.6) + 2], COR[(Math.random() * 4) | 0], sorte(.18, .55));
    }
    this.apoio(); this.sujo = true; return this.caiu - antes;
  }

  // peça sem apoio até o chão despenca, em ondas
  apoio(extra = 0) {
    const ps = this.pecas, custo = new Float32Array(ps.length).fill(99), fila = [[], [], [], [], [], [], [], [], [], [], [], [], [], []];
    for (const p of ps) if (!p.est && p.chao) { custo[p.i] = 0; fila[0].push(p.i); }
    for (let c = 0; c < fila.length; c++) for (let h = 0; h < fila[c].length; h++) {
      const p = ps[fila[c][h]]; if (custo[p.i] * 2 < c - .1) continue;
      for (const j of p.viz) { const q = ps[j]; if (q.est) continue; const dy = q.y - p.y; const k = custo[p.i] + (dy > .5 ? 0 : dy < -.5 ? 1.5 : q.lx > 2 ? .5 : 1); if (k < custo[j] - .01) { custo[j] = k; const b = Math.round(k * 2); if (b < fila.length) fila[b].push(j); } }
    }
    let m = 0; for (const p of ps) if (!p.est && custo[p.i] > p.forte - extra) { p.cai = sorte(.05, .3) + Math.min(1.1, (p.y) * .018) + (custo[p.i] < 90 ? .12 * (custo[p.i] - 4) : .1); this.quando.push(p); p.est = 0; m++; }
    return m;
  }

  // corte reto na diagonal: tudo que está acima escorrega
  corta(y0, inc, nz = 0) { const lado = Math.sign(inc) || 1; const l = []; for (const p of this.pecas) if (!p.est && p.forte < 90 && p.y > y0 + p.x * inc) l.push(p); this.fatia = { l, t: 0, dx: -lado, inc, dur: 1.5 }; return l.length; }

  acorda(p) { if (p.est === 2) { p.est = 1; p.t = 0; this.vivas.push(p); } }
  forca(f) { for (const p of this.pecas) if (p.est === 1 || p.est === 2) f(p); }

  passo(dt) {
    if (this.quando.length) this.quando = this.quando.filter(p => { if (p.est) return false; p.cai -= dt; if (p.cai > 0) return true; this.solta(p, [sorte(-.6, .6), sorte(-1, 0), sorte(-.4, .9)], .5); if (Math.random() < .10) this.fx.poeira(p.x, p.y, p.z + .6, 1, 2.2); return false; });
    if (this.fatia) { const f = this.fatia; f.t += dt; const k = Math.min(1, f.t / f.dur), s = 11 * k * k; for (const p of f.l) if (!p.est) { p.p[0] = p.x + f.dx * s * .95; p.p[1] = p.y + f.dx * s * .95 * f.inc; this.aP.setXYZW(p.i, p.p[0], p.p[1], p.p[2], 0); } if (k >= 1) { for (const p of f.l) if (!p.est) this.solta(p, [f.dx * 9 + sorte(-1, 1), f.dx * 9 * f.inc + sorte(-1, 1), sorte(-.5, 1.5)], .35); this.fatia = null; } this.sujo = true; }
    if (this.volta) return this.passoVolta(dt);
    const g = this.g, po = this.poco; let bat = 0;
    if (this.vivas.length) {
      const l = this.vivas; let n = 0;
      for (let i = 0; i < l.length; i++) {
        const p = l[i]; if (p.est !== 1) continue; const a = p.p, v = p.v; p.t += dt;
        if (po) { const dx = po.c.x - a[0], dy = po.c.y - a[1], dz = po.c.z - a[2], d = Math.hypot(dx, dy, dz) + .1; if (d < po.r) { this.some(p); continue; } const f = po.f * dt / d * Math.min(2.5, 40 / d); v[0] += dx * f - dy * f * .5; v[1] += dy * f + dx * f * .5; v[2] += dz * f; const q = 1 - dt * .9; v[0] *= q; v[1] *= q; v[2] *= q; }
        else { v[0] += g.x * dt; v[1] += g.y * dt; v[2] += g.z * dt; }
        a[0] += v[0] * dt; a[1] += v[1] * dt; a[2] += v[2] * dt;
        const h = this.altura(a[0], a[2]) + p.alt;
        if (a[1] < h && g.y < 1 && !po) {
          const f = Math.abs(v[1]); a[1] = h; if (f > 5 && bat++ < 3) { { const e = lim(-a[2] / 95, .06, 1); if (e > .3 || Math.random() < .25) this.fx.poeira(a[0], h, a[2] + 1, 1, (2.4 + f * .10) * e); } if (this.somT < 0) { this.som.toca('queda', lim(f / 24)); this.somT = .07; } }
          v[1] = f > 3 ? f * .20 : 0; v[0] *= .55; v[2] *= .55; p.w[0] *= .5; p.w[1] *= .5; p.w[2] *= .5;
          if (f < 3 && Math.hypot(v[0], v[2]) < 1.2) { p.est = 2; this.empilha(a[0], a[2], p.lx * p.ly * p.lz * .22 + .05); }
        }
        const q = p.q, w = p.w, wx = w[0] * dt * .5, wy = w[1] * dt * .5, wz = w[2] * dt * .5; const x = q[0], y = q[1], z = q[2], s = q[3];
        q[0] += wx * s + wy * z - wz * y; q[1] += wy * s + wz * x - wx * z; q[2] += wz * s + wx * y - wy * x; q[3] += -wx * x - wy * y - wz * z; const m = 1 / Math.hypot(q[0], q[1], q[2], q[3]); q[0] *= m; q[1] *= m; q[2] *= m; q[3] *= m;
        this.aP.setXYZW(p.i, a[0], a[1], a[2], 1); this.aQ.setXYZW(p.i, q[0], q[1], q[2], q[3]);
        if (p.est === 1) l[n++] = p;
      }
      l.length = n; this.sujo = true;
    }
    this.somT = (this.somT || 0) - dt;
    let e = false; for (let i = 0; i < this.eN; i++) { const m = this.miudo[i]; if (!m.vivo) continue; e = true; let x = this.eA.getX(i), y = this.eA.getY(i), z = this.eA.getZ(i); const s = this.eA.getW(i); m.v[0] += g.x * dt; m.v[1] += g.y * dt; m.v[2] += g.z * dt; if (po) { const dx = po.c.x - x, dy = po.c.y - y, dz = po.c.z - z, d = Math.hypot(dx, dy, dz); const f = po.f * dt * 1.4 / d; m.v[0] += dx * f; m.v[1] += dy * f + 12 * dt; m.v[2] += dz * f; if (d < po.r) { m.vivo = 0; y = -50; } } x += m.v[0] * dt; y += m.v[1] * dt; z += m.v[2] * dt; this.eB.setX(i, this.eB.getX(i) + m.g * dt); const h = this.altura(x, z) * .8 + s * .4; if (y < h && y > -40 && g.y < 1) { y = h; if (Math.abs(m.v[1]) < 3) m.vivo = 0; m.v[1] = Math.abs(m.v[1]) * .28; m.v[0] *= .5; m.v[2] *= .5; m.g *= .4; } this.eA.setXYZ(i, x, y, z); }
    if (e) { this.eA.needsUpdate = true; this.eB.needsUpdate = true; }
    if (this.sujo) { this.aP.needsUpdate = true; this.aQ.needsUpdate = true; this.sujo = false; }
  }

  get estrago() { return lim(this.caiu / this.contaTotal); }

  derruba(extra = 5) { this.apoio(extra); }

  // remonta: cada peça volta voando para o lugar, de baixo para cima
  remonta(dur = 2.6) {
    this.quando = []; this.fatia = null; this.poco = null; this.vivas = []; this.volta = { t: 0, dur, l: this.pecas.filter(p => p.est).map(p => ({ p, a: p.est === 9 ? [p.x + sorte(-30, 30), -4, p.z + sorte(-4, 24)] : [...p.p], q: [...p.q], d: p.y / 46 * .55 + Math.random() * .12 })) };
    for (let i = 0; i < this.eN; i++) { this.eA.setY(i, -50); this.miudo[i].vivo = 0; } this.eA.needsUpdate = true; this.monte.fill(0); this.uni.uVidro.value = 0; this.uni.uDanca.value = 0; this.uni.uAmassa.value = 0; this.uni.uTremor.value = 0; this.g.set(0, -12, 0);
    for (const p of this.pecas) if (!p.est) { p.p[0] = p.x; p.p[1] = p.y; p.p[2] = p.z; this.aP.setXYZW(p.i, p.x, p.y, p.z, 0); }
  }
  passoVolta(dt) {
    const v = this.volta; v.t += dt / v.dur; for (const o of v.l) { const k = curva.dois(lim((v.t - o.d) / .33)), p = o.p, h = Math.sin(k * Math.PI) * 5; this.aP.setXYZW(p.i, mist(o.a[0], p.x, k), mist(o.a[1], p.y, k) + h, mist(o.a[2], p.z, k) + h * .6, k >= 1 ? 0 : 1); const s = 1 - k, q = [o.q[0] * s, o.q[1] * s, o.q[2] * s, o.q[3] * s + k * (o.q[3] < 0 ? -1 : 1)], m = 1 / Math.hypot(...q); this.aQ.setXYZW(p.i, q[0] * m, q[1] * m, q[2] * m, q[3] * m); }
    this.aP.needsUpdate = true; this.aQ.needsUpdate = true;
    if (v.t >= 1.05) { for (const p of this.pecas) { p.est = 0; p.p = [p.x, p.y, p.z]; p.q = [0, 0, 0, 1]; this.aP.setXYZW(p.i, p.x, p.y, p.z, 0); this.aQ.setXYZW(p.i, 0, 0, 0, 1); } this.caiu = 0; this.volta = null; this.uni.uCentro.value = 0; }
  }
}
