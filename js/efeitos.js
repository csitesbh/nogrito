// Partículas, explosões, feixes, anéis, raios e rastros.
import * as T from 'three';
import { V, lim, mist, sorte, acende, RUIDO, LUZGL } from './util.js';
import { uni, NOITEGL, carregaTex } from './cenario.js';

const OLHO = V(0, 1.7, 0);
const cAux = new T.Color(), v1 = V(), v2 = V(), v3 = V();
const mAdd = { transparent: true, depthWrite: false, toneMapped: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor };
const mPre = { transparent: true, depthWrite: false, toneMapped: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };

class Sistema {
  constructor(cena, n, mat, ordem) {
    this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ v: 0 }));
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = {}; for (const k of ['iA', 'iB', 'iC', 'iD']) { const t = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); t.setUsage(T.DynamicDrawUsage); g.setAttribute(k, t); this.a[k] = t; }
    g.instanceCount = 0; this.g = g; this.m = new T.Mesh(g, mat); this.m.frustumCulled = false; this.m.renderOrder = ordem; cena.add(this.m);
  }
  novo(o) { const p = this.p[this.i = (this.i + 1) % this.n]; Object.assign(p, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, v: 1, d: 1, t0: 1, t1: 1, r: sorte(6.28), vr: 0, cr: 1, cg: 1, cb: 1, a: 1, g: 0, ar: 0, e: 0, k: 0, ent: 0, chao: 0, puxa: null, f0: 0 }, o); p.v = p.d; return p; }
  passo(dt) {
    const { iA, iB, iC, iD } = this.a; let n = 0;
    for (const p of this.p) {
      if (p.v <= 0) continue; p.v -= dt; if (p.v <= 0) continue;
      p.vy += p.g * dt; if (p.ar) { const k = Math.exp(-p.ar * dt); p.vx *= k; p.vy *= k; p.vz *= k; }
      if (p.puxa) { const c = p.puxa, dx = c.x - p.x, dy = c.y - p.y, dz = c.z - p.z, d = Math.hypot(dx, dy, dz) + .5, f = c.f * dt / d; p.vx += dx * f - dy * f * (c.gira || 0); p.vy += dy * f + dx * f * (c.gira || 0); p.vz += dz * f; if (d < (c.r || 1)) { p.v = 0; continue; } }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.chao && p.y < p.chao) { p.y = p.chao; p.vy *= -.35; p.vx *= .6; p.vz *= .6; }
      p.r += p.vr * dt; const t = 1 - p.v / p.d, s = mist(p.t0, p.t1, 1 - (1 - t) * (1 - t)); const al = p.a * (p.ent ? Math.min(1, t / p.ent) : 1) * Math.min(1, (1 - t) * (p.some || 2.2));
      iA.setXYZW(n, p.x, p.y, p.z, s); iB.setXYZW(n, p.vx, p.vy, p.vz, p.e); iC.setXYZW(n, p.cr, p.cg, p.cb, al); iD.setXYZW(n, p.r, p.k, t, p.f0); n++;
    }
    this.g.instanceCount = n; this.m.visible = n > 0; if (n) for (const k in this.a) { const t = this.a[k]; t.clearUpdateRanges(); t.addUpdateRange(0, n * 4); t.needsUpdate = true; }
  }
}

const VQ = `attribute vec4 iA,iB,iC,iD;varying vec2 vU;varying vec4 vC,vD;varying vec3 vW;
void main(){vU=position.xy;vC=iC;vD=iD;vW=iA.xyz;vec4 v=viewMatrix*vec4(iA.xyz,1.);vec2 o;
 if(iB.w>0.){vec3 w=mat3(viewMatrix)*iB.xyz;vec2 d=w.xy-v.xy*(w.z/min(v.z,-.1));float l=length(d);d=l>1e-4?d/l:vec2(1.,0.);o=d*position.x*(iA.w+l*iB.w)+vec2(-d.y,d.x)*position.y*iA.w;}
 else{float c=cos(iD.x),s=sin(iD.x);o=mat2(c,s,-s,c)*position.xy*iA.w;}
 v.xy+=o;gl_Position=projectionMatrix*v;}`;

export class Efeitos {
  constructor(cena, q) {
    this.cena = cena; this.q = q; const f = q.movel ? .55 : 1; this.f = f;
    this.brilho = new Sistema(cena, (2400 * f) | 0, new T.ShaderMaterial({
      ...mPre, vertexShader: VQ,
      fragmentShader: `varying vec2 vU;varying vec4 vC,vD;void main(){float r=length(vU),a;int k=int(vD.y+.5);
       if(k==0)a=exp(-r*r*5.5)*.8+exp(-r*r*40.)*1.1;else if(k==1){float x=abs(vU.x),y=abs(vU.y);a=smoothstep(1.,0.,x)*exp(-y*y*14.)*1.6;}
       else if(k==2){vec2 u=abs(vU);a=exp(-r*r*18.)+.9*exp(-u.x*26.)*smoothstep(1.,0.,u.y)+.9*exp(-u.y*26.)*smoothstep(1.,0.,u.x);}
       else if(k==3)a=exp(-pow((r-.78)*13.,2.));else a=smoothstep(.62,.45,r);
       a*=smoothstep(1.,.8,r)*vC.a;gl_FragColor=vec4((vC.rgb+vec3(.65)*pow(max(a,0.),2.)*.42)*a,clamp(a,0.,1.)*.62);}`,
    }), 20);
    const tf = carregaTex('img/fumaca.webp'), te = carregaTex('img/explosao.webp');
    this.fumo = new Sistema(cena, (620 * f) | 0, new T.ShaderMaterial({
      ...mPre, uniforms: { ...uni, t: { value: tf } }, vertexShader: VQ,
      fragmentShader: `uniform sampler2D t;varying vec2 vU;varying vec4 vC,vD;varying vec3 vW;${LUZGL}${NOITEGL}
      void main(){vec2 u=vU*.5+.5;float k=vD.y;vec2 c=vec2(mod(k,4.),floor(k/4.));vec4 s=texture2D(t,vec2((c.x+u.x)/4.,1.-(c.y+1.-u.y)/2.));float a=s.a*vC.a;if(a<.004)discard;vec3 col=s.rgb*vC.rgb;col=ambiente(col,vW)+col*luzFx(vW);gl_FragColor=vec4(col*a,a);}`,
    }), 12);
    this.fogo = new Sistema(cena, 70, new T.ShaderMaterial({
      ...mPre, uniforms: { ...uni, t: { value: te } }, vertexShader: VQ,
      fragmentShader: `uniform sampler2D t;varying vec2 vU;varying vec4 vC,vD;
      vec4 q(float f,vec2 u){f=clamp(floor(f),0.,63.);return texture2D(t,vec2((mod(f,8.)+u.x)/8.,1.-(floor(f/8.)+1.-u.y)/8.));}
      void main(){vec2 u=clamp(vU*.5+.5,.01,.99);float f=vD.z*62.;vec4 a=q(f,u),b=q(f+1.,u);float k=fract(f);float al=mix(a.a,b.a,k);vec3 c=mix(a.rgb*a.a,b.rgb*b.a,k);float br=1.+1.1*exp(-vD.z*6.);c*=mix(vec3(1.),vC.rgb,clamp(1.6-vD.z*3.,0.,1.));c*=1.-vD.w*smoothstep(.16,.5,vD.z);gl_FragColor=vec4(c*br*vC.a,al*vC.a);}`,
    }), 14);

    // anéis (som, choque)
    this.an = []; const na = 90, ga = new T.InstancedBufferGeometry(); ga.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); ga.setIndex([0, 1, 2, 0, 2, 3]);
    this.anA = {}; for (const k of ['iP', 'iX', 'iY', 'iC']) { const t = new T.InstancedBufferAttribute(new Float32Array(na * 4), 4); t.setUsage(T.DynamicDrawUsage); ga.setAttribute(k, t); this.anA[k] = t; }
    ga.instanceCount = 0; this.anG = ga; this.anN = na;
    const ma = new T.Mesh(ga, new T.ShaderMaterial({
      ...mPre, side: T.DoubleSide, uniforms: { ...uni },
      vertexShader: `attribute vec4 iP,iX,iY,iC;varying vec2 vU;varying vec4 vC;varying vec2 vE;void main(){vU=position.xy;vC=iC;vE=vec2(iX.w,iY.w);vec3 w=iP.xyz+(iX.xyz*position.x+iY.xyz*position.y)*iP.w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `uniform float uT;varying vec2 vU;varying vec4 vC;varying vec2 vE;${RUIDO}
      void main(){float r=length(vU);if(r>1.)discard;float an=atan(vU.y,vU.x);float n=vn(vec2(an*5.+vE.y,uT*7.+vE.y));float c=.82+(n-.5)*.05;float d=(r-c)/vE.x;float a=exp(-d*d*3.)*(.75+.5*n)+.30*exp(-abs(d)*1.1)+.10*smoothstep(0.,c,r)*step(r,c);a*=smoothstep(1.,.94,r)*vC.a;vec3 col=mix(vC.rgb,vec3(1.),clamp(exp(-d*d*26.)*.85,0.,1.));gl_FragColor=vec4(col*a,clamp(a,0.,1.)*.65);}`,
    })); ma.frustumCulled = false; ma.renderOrder = 18; cena.add(ma);

    // fitas: raios, fios e rastros
    this.fi = []; const nf = 9000; this.fN = nf; const gf = new T.BufferGeometry(); this.fp = new T.BufferAttribute(new Float32Array(nf * 3), 3); this.fu = new T.BufferAttribute(new Float32Array(nf * 4), 4); this.fc = new T.BufferAttribute(new Float32Array(nf * 4), 4);
    for (const a of [this.fp, this.fu, this.fc]) a.setUsage(T.DynamicDrawUsage); gf.setAttribute('position', this.fp); gf.setAttribute('u4', this.fu); gf.setAttribute('cor', this.fc); this.fg = gf;
    const mf = new T.Mesh(gf, new T.ShaderMaterial({
      ...mPre, side: T.DoubleSide, vertexShader: `attribute vec4 u4,cor;varying vec4 vU,vC;void main(){vU=u4;vC=cor;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec4 vU,vC;void main(){float v=abs(vU.y);float g=pow(max(0.,1.-v),2.2),n=vU.z>.001?smoothstep(vU.z,vU.z*.35,v):0.;float a=(g*.55+n*1.3)*vC.a;gl_FragColor=vec4(mix(vC.rgb,vec3(1.),n*vU.w*.9)*a,clamp(a,0.,1.)*.7);}`,
    })); mf.frustumCulled = false; mf.renderOrder = 19; cena.add(mf);

    this.feixes = [];
    const gc = new T.CylinderGeometry(1, 1, 1, 28, 24, true); gc.rotateX(Math.PI / 2); gc.translate(0, 0, .5); this.gFeixe = gc;
  }

  // ---------- atalhos ----------
  cor(c) { cAux.set(c); return { cr: cAux.r, cg: cAux.g, cb: cAux.b }; }
  faisca(p, n, o = {}) {
    const c = this.cor(o.cor || '#ffb45a'), v = o.vel ?? 14, e = o.esp ?? 1, d = o.dir || [0, 0, 0]; n = Math.max(1, (n * this.f) | 0);
    for (let i = 0; i < n; i++) { const a = sorte(6.283), u = sorte(-1, 1), q = Math.sqrt(1 - u * u), k = v * Math.pow(Math.random(), .6); this.brilho.novo({ x: p.x + sorte(-e, e), y: p.y + sorte(-e, e), z: p.z + sorte(-e, e), vx: d[0] + q * Math.cos(a) * k, vy: d[1] + u * k + (o.sobe || 0), vz: d[2] + q * Math.sin(a) * k, d: (o.vida ?? 1) * sorte(.5, 1.3), t0: (o.tam ?? .16) * sorte(.6, 1.4), t1: (o.tam1 ?? .04), ...c, a: o.a ?? 1, g: o.grav ?? -12, ar: o.arrasto ?? .6, e: o.estica ?? .035, k: o.k ?? 1, chao: o.chao ?? .1, puxa: o.puxa || null, some: o.some }); }
  }
  luz(p, tam, cor, d = .4, a = 1, o = {}) { return this.brilho.novo({ x: p.x, y: p.y, z: p.z, t0: tam, t1: o.t1 ?? tam * 1.25, d, ...this.cor(cor), a, k: o.k ?? 0, r: o.r ?? 0, some: o.some ?? 2 }); }
  poeira(x, y, z, n = 1, tam = 3, cor = '#e2d5bd', o = {}) {
    cAux.set(cor).convertLinearToSRGB(); const c = { cr: cAux.r, cg: cAux.g, cb: cAux.b }; for (let i = 0; i < n; i++) { if (this.f < 1 && Math.random() < .35) continue; this.fumo.novo({ x: x + sorte(-1, 1) * tam * .4, y: y + sorte(0, .5) * tam * .4, z: z + sorte(-.4, .6) * tam * .4, vx: sorte(-1.6, 1.6) * (o.vel ?? 1), vy: sorte(.3, 1.8) * (o.sobe ?? 1), vz: sorte(-.3, 1.4) * (o.vel ?? 1), d: sorte(2.2, 4.4) * (o.vida ?? 1), t0: tam * sorte(.5, .8), t1: tam * sorte(1.7, 2.8), ...c, a: (o.a ?? .62) * sorte(.7, 1), ar: .7, vr: sorte(-.35, .35), k: (Math.random() * 8) | 0, ent: .05, some: 1.5 }); }
  }
  explosao(p, tam = 8, o = {}) {
    const c = this.cor(o.cor || '#ffffff'), n = o.n ?? 3;
    for (let i = 0; i < n; i++) { const k = i ? sorte(.55, .9) : 1; this.fogo.novo({ x: p.x + (i ? sorte(-.6, .6) * tam : 0), y: p.y + (i ? sorte(-.4, .6) * tam : 0), z: p.z + (i ? sorte(0, .5) * tam : tam * .3), vy: 1.2, t0: tam * 1.25 * k, t1: tam * 1.75 * k, d: (o.dur ?? 1.9) * sorte(.85, 1.2), r: sorte(6.28), ...c, some: 6, f0: o.escuro || 0 }); }
    this.luz(p, tam * 3.6, o.luz || '#ffd9a0', .28, .9); this.faisca(p, 46, { cor: o.fagulha || '#ffab4a', vel: tam * 3.6, esp: tam * .3, vida: 1.5, tam: tam * .028 + .05, sobe: tam * .7 });
    this.poeira(p.x, p.y, p.z + tam * .3, 7, tam * .85, o.fumaca || '#8d8379', { vel: 3, sobe: 2 }); acende(p, o.luz || '#ffb066', o.forca ?? 3.2, tam * 4.5, .7); if (o.anel !== 0) this.anel(p, V(0, 0, 1), tam * .5, tam * 5, .55, o.anelCor || '#ffe6c4', { esp: .12, a: .55 });
  }
  anel(p, normal, r0, r1, d, cor, o = {}) { const a = Math.abs(normal.y) > .95 ? V(1, 0, 0) : V(0, 1, 0), x = v1.crossVectors(a, normal).normalize().clone(), y = v2.crossVectors(normal, x).normalize().clone(); const n = { p: V().copy(p), x, y, r0, r1, d, v: d, c: new T.Color(cor), a: o.a ?? 1, esp: o.esp ?? .1, vel: o.vel || null, s: sorte(9), ent: o.ent || 0, cur: o.cur || 1 }; this.an.push(n); if (this.an.length > this.anN) this.an.shift(); return n; }

  fita(o) { const f = Object.assign({ pts: [], larg: .3, cor: '#ffffff', a: 1, nuc: .22, br: 1, vivo: true, some: 0, afina: 1 }, o); f.c = new T.Color(f.cor); this.fi.push(f); return f; }

  // relâmpago: volta a tremer enquanto está vivo
  raio(a, b, o = {}) {
    const n = o.n ?? 22, am = o.amp ?? .09; o.larg = (o.larg ?? .9) * 1.7; const f = this.fita({ larg: o.larg, cor: o.cor || '#9fd0ff', a: o.a ?? 1, nuc: .24, afina: o.afina ?? .3 }); const dur = o.dur ?? .35; const ram = [];
    for (let i = 0; i < (o.galhos ?? 3); i++) ram.push(this.fita({ larg: (o.larg ?? .9) * .5, cor: o.cor || '#9fd0ff', a: (o.a ?? 1) * .7, nuc: .2, afina: 0 }));
    const A = a.isVector3 ? a.clone() : a, B = b.isVector3 ? b.clone() : b; let t = 0, tr = 0;
    const faz = () => { const p = A.isVector3 ? A : A(), q = B.isVector3 ? B : B(), L = p.distanceTo(q); f.pts = zig(p, q, n, L * am); ram.forEach(r => { const i = 2 + (Math.random() * (n * .7)) | 0, s = f.pts[i]; const e = s.clone().lerp(q, sorte(.15, .4)).add(V(sorte(-1, 1), sorte(-.7, .4), sorte(-.4, .4)).multiplyScalar(L * .16)); r.pts = zig(s, e, 8, L * am * .5); }); };
    faz(); const h = { fim: () => { t = dur; }, a: 1 }; f.passo = dt => { t += dt; tr += dt; if (tr > (o.tremor ?? .05)) { tr = 0; faz(); } const k = lim(1 - t / dur) * (.65 + .35 * Math.random()) * h.a; f.k = k; ram.forEach(r => { r.k = k; if (t >= dur) r.vivo = false; }); if (t >= dur) f.vivo = false; }; return h;
  }

  // feixe do punho até o alvo
  feixe(o) {
    const u = { ...uni, c1: { value: new T.Color(o.cor1 || '#ffffff') }, c2: { value: new T.Color(o.cor2 || '#ff7a55') }, uP: { value: 0 }, uF: { value: 0 }, uA: { value: 1 }, uR0: { value: o.r0 ?? .1 }, uR1: { value: o.r1 ?? 4 }, uL: { value: 1 }, uE: { value: o.nervo ?? 1 } };
    delete u.uL; u.uComp = { value: 1 };
    const mk = (casca) => { const m = new T.Mesh(this.gFeixe, new T.ShaderMaterial({ ...mAdd, side: T.DoubleSide, uniforms: { ...u, uCasca: { value: casca } },
      vertexShader: `uniform float uR0,uR1,uP,uF,uCasca,uT,uE,uComp;varying vec3 vN,vV;varying vec2 vS;${RUIDO}
      void main(){vec3 p=position;float t=p.z;float r=mix(uR0,uR1,pow(t,1.))*uCasca;float a=atan(p.y,p.x);r*=1.+(vn(vec2(t*uComp*.16-uT*9.,a*1.3))-.5)*.55*uE*(.4+.6*t);r*=smoothstep(uP+.001,uP-.05*(1.-uP)-.004,t)*.999+.001;r*=smoothstep(uF-.02,uF+.10,t);vS=vec2(a,t);vec3 q=vec3(p.xy*r,t*uComp);vN=normalize(mat3(modelViewMatrix)*vec3(p.xy,0.));vec4 v=modelViewMatrix*vec4(q,1.);vV=normalize(-v.xyz);gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform vec3 c1,c2;uniform float uT,uA,uP,uF,uCasca,uComp,uE;varying vec3 vN,vV;varying vec2 vS;${RUIDO}
      void main(){float f=abs(dot(normalize(vN),vV));float s=fbm(vec2(vS.x*1.6+vS.y*uComp*.05,vS.y*uComp*.22-uT*13.));float l=pow(.5+.5*sin(vS.x*3.+vS.y*uComp*.5-uT*32.+s*5.),4.);float a=uCasca<1.05?pow(f,1.3)*(.85+.5*s):pow(f,2.6)*(.20+.55*s*uE+.35*l*uE);
       if(vS.y>uP||vS.y<uF)discard;vec3 c=uCasca<1.05?mix(c1,vec3(1.),pow(f,2.)*.8):mix(c2,c1,pow(f,5.)*.6);gl_FragColor=vec4(c*a*uA,1.);}` })); m.frustumCulled = false; m.renderOrder = 17; m.position.copy(o.de); m.lookAt(o.ate); return m; };
    const A = mk(1), B = mk(o.casca ?? 2.1); this.cena.add(A, B); const f = { u, A, B, vivo: true, aponta: (d, a) => { for (const m of [A, B]) { m.position.copy(d); m.lookAt(a); } u.uComp.value = d.distanceTo(a); }, tira: () => { f.vivo = false; for (const m of [A, B]) { this.cena.remove(m); m.material.dispose(); } } };
    f.aponta(o.de, o.ate); this.feixes.push(f); return f;
  }

  limpa() { for (const s of [this.brilho, this.fumo, this.fogo]) for (const p of s.p) p.v = 0; for (const f of [...this.feixes]) f.tira(); this.feixes = []; this.fi = []; this.an = []; }

  passo(dt) {
    this.brilho.passo(dt); this.fumo.passo(dt); this.fogo.passo(dt); this.feixes = this.feixes.filter(f => f.vivo);
    // anéis
    let n = 0; const { iP, iX, iY, iC } = this.anA; this.an = this.an.filter(a => { a.v -= dt; if (a.v <= 0) return false; const t = 1 - a.v / a.d, r = mist(a.r0, a.r1, Math.pow(t, a.cur)); if (a.vel) a.p.addScaledVector(a.vel, dt); iP.setXYZW(n, a.p.x, a.p.y, a.p.z, r); iX.setXYZW(n, a.x.x, a.x.y, a.x.z, a.esp); iY.setXYZW(n, a.y.x, a.y.y, a.y.z, a.s); iC.setXYZW(n, a.c.r, a.c.g, a.c.b, a.a * Math.min(1, (1 - t) * 2.4) * (a.ent ? Math.min(1, t / a.ent) : 1)); n++; return true; });
    this.anG.instanceCount = n; for (const k in this.anA) this.anA[k].needsUpdate = true;
    // fitas
    let k = 0; const P = this.fp, U = this.fu, C = this.fc;
    this.fi = this.fi.filter(f => { if (f.passo) f.passo(dt); if (f.some) { f.k = (f.k ?? 1) - dt / f.some; if (f.k <= 0) f.vivo = false; } return f.vivo; });
    for (const f of this.fi) {
      const l = f.pts, m = l.length; if (m < 2 || k + m * 2 + 4 > this.fN) continue; const al = f.a * (f.k ?? 1);
      for (let i = 0; i < m; i++) {
        const p = l[i], q = l[Math.min(m - 1, i + 1)], o = l[Math.max(0, i - 1)]; v1.subVectors(q, o); v2.subVectors(p, OLHO); if (f.chao) v3.set(-v1.z, 0, v1.x).normalize(); else v3.crossVectors(v1, v2).normalize(); const t = i / (m - 1), w = (typeof f.larg === 'function' ? f.larg(t) : f.larg * mist(1, f.afina, t)) * .5; const a = typeof f.alfa === 'function' ? al * f.alfa(t) : al;
        const po = (s) => { P.setXYZ(k, p.x + v3.x * w * s, p.y + v3.y * w * s, p.z + v3.z * w * s); U.setXYZW(k, t, s, f.nuc, f.br); C.setXYZW(k, f.c.r, f.c.g, f.c.b, a); k++; };
        if (i === 0) po(-1); po(-1); po(1); if (i === m - 1) po(1);
      }
    }
    this.fg.setDrawRange(0, 0); if (k > 3) { this.indices(k); this.fg.setDrawRange(0, this.fq); for (const a of [P, U, C]) { a.clearUpdateRanges(); a.addUpdateRange(0, k * a.itemSize); a.needsUpdate = true; } }
  }
  // tiras de triângulos emendadas viram índices
  indices(k) { if (!this.fx) { const x = new Uint32Array(this.fN * 3); let n = 0; for (let i = 0; i + 2 < this.fN; i++) { x[n++] = i; x[n++] = i + 1; x[n++] = i + 2; } this.fg.setIndex(new T.BufferAttribute(x, 1)); this.fx = 1; } this.fq = (k - 2) * 3; }
}

export function zig(a, b, n, amp) {
  let l = [a.clone(), b.clone()], s = amp; const d = v1.subVectors(b, a).normalize().clone(), x = v2.crossVectors(d, Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).normalize().clone(), y = v3.crossVectors(d, x).clone();
  while (l.length < n) { const m = []; for (let i = 0; i < l.length - 1; i++) { m.push(l[i]); m.push(l[i].clone().lerp(l[i + 1], .5).addScaledVector(x, sorte(-s, s)).addScaledVector(y, sorte(-s, s))); } m.push(l[l.length - 1]); l = m; s *= .55; } return l;
}
