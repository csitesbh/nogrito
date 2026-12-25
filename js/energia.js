// Os dois golpes desenhados pelo César: Max Energy (raio dourado) e Purple (o mundo perde a cor e só o roxo sobra).
import * as T from 'three';
import { V, lim, mist, suave, sorte, curva, escolhe, acende, RUIDO, LUZGL } from './util.js';
import { uni, NOITEGL } from './cenario.js';
import { POSES } from './maos.js';

const FZ = V(0, 0, 1), G = Math.PI / 180;
const pre = { transparent: true, depthWrite: false, toneMapped: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
const plano = () => new T.PlaneGeometry(2, 2);
const VUV = 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const VTELA = 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}';
const anima = (j, dur, f) => j.roda((function* () { for (let t = 0; t < dur; t += j.dt) { f(t / dur); yield 0; } f(1); })());
const apaga = (j, pu) => { for (const p of j.fx.brilho.p) if (p.puxa === pu) p.v = 0; };
const meio = (a, b) => a.clone().add(b).multiplyScalar(.5);

// ---------- o chão depois do golpe: pedras, labaredas e colunas de fumaça ----------
let moldes = null;
function pedraGeo(s) { // pedra lascada: esfera cortada por planos sorteados
  let r = s * 97.3; const al = () => { r = (r * 16807 + 11) % 2147483647; return (r % 10007) / 10007; }; const pl = Array.from({ length: 13 }, () => { const u = al() * 2 - 1, a = al() * 6.283, q = Math.sqrt(1 - u * u); return [q * Math.cos(a), u, q * Math.sin(a), .52 + .42 * al()]; });
  const g = new T.IcosahedronGeometry(1, 5), p = g.attributes.position, e = [1 + .5 * al(), .62 + .3 * al(), .8 + .4 * al()];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let m = 1; for (const [a, b, c, d] of pl) { const k = a * x + b * y + c * z; if (k > .01) m = Math.min(m, d / k); } p.setXYZ(i, x * m * e[0], y * m * e[1], z * m * e[2]); }
  g.computeVertexNormals(); return g;
}
const QUADRO = (n, f) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4), b = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const o = f(i); a.set([o.x, o.y, o.z, o.l], i * 4); b.set([o.h, Math.random()], i * 2); } g.setAttribute('iP', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('iS', new T.InstancedBufferAttribute(b, 2)); g.instanceCount = n; return g; };
const VQ = 'attribute vec4 iP;attribute vec2 iS;varying vec2 v;varying float s;varying vec3 vW;void main(){v=position.xy;s=iS.y;vec4 c=viewMatrix*vec4(iP.xyz,1.);c.xy+=vec2(position.x*iP.w,position.y*iS.x);vW=vec3(iP.x+position.x*iP.w,iP.y+position.y*iS.x,iP.z);gl_Position=projectionMatrix*c;}';

function chao(j, o) {
  j.limpaChao?.(true); moldes ||= [1, 2, 3, 4].map(pedraGeo); const n = j.movel ? 96 : 210, N = Math.ceil(n / 4), g = new T.Group(), u = { ...uni, uBase: { value: new T.Color(o.pedra) }, uGlow: { value: new T.Color(o.brilho) }, uQ: { value: 1 } }, uA = { value: 0 }, uF = { value: 0 };
  const mat = new T.ShaderMaterial({ uniforms: u, toneMapped: false, vertexShader: `varying vec3 vW,vO,vN;varying float vS;${RUIDO}void main(){vO=position;mat4 M=modelMatrix*instanceMatrix;vec4 w=M*vec4(position,1.);vW=w.xyz;vN=mat3(M)*normal;vS=h21(vec2(float(gl_InstanceID)+.5,3.7));gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `uniform float uT,uQ;uniform vec3 uBase,uGlow;varying vec3 vW,vO,vN;varying float vS;${RUIDO}${LUZGL}${NOITEGL}
    void main(){vec3 n=normalize(vN);vec3 q=vO+vS*23.;float g=fbm3(q*2.6),h=fbm3(q*8.);n=normalize(n+(vec3(vn3(q*5.),vn3(q*5.+7.),vn3(q*5.+13.))-.5)*.95+(vec3(vn3(q*14.),vn3(q*14.+7.),vn3(q*14.+13.))-.5)*.5);
     vec3 c=uBase*(.50+1.0*g)*(.62+.76*h)*(.75+.5*vS);c*=1.-.34*smoothstep(.045,.0,abs(g-.47));float l=.36+1.20*max(dot(n,normalize(vec3(.84,.40,.36))),0.)+.14*n.y;
     float fo=(.55+.45*vn(vec2(uT*6.+vS*40.,3.)))*smoothstep(9.,0.,vW.y)*max(0.,.62-n.y*.55);gl_FragColor=vec4(ambiente(c*l,vW)+c*luzFx(vW)*1.3+(c*1.5+.015)*uGlow*fo*uQ,1.);}` });
  const ms = moldes.map(q => { const m = new T.InstancedMesh(q, mat, N); m.frustumCulled = false; g.add(m); return m; }); const l = [], mx = new T.Matrix4(), qt = new T.Quaternion(), ce = V(), eu = new T.Euler();
  for (let i = 0; i < N * 4; i++) {
    const k = i / (N * 4); let x, z, s; if (k < .70) { x = sorte(-1, 1); x = Math.sign(x) * Math.abs(x) ** .8 * 88 + o.x * .5; z = sorte(-158, -136); s = sorte(1.5, 4.6) * (1.25 - .5 * Math.abs(x) / 88); } else if (k < .78) { x = sorte(-80, 80); z = sorte(-140, -128); s = sorte(5.6, 9.4); } else { z = -sorte(16, 128); x = sorte(-1, 1) * (6 + -z * .42); s = sorte(.12, .30) + -z * .008; }
    l.push({ a: V(o.x + sorte(-22, 22), sorte(3, 20), sorte(-152, -146)), b: V(x, s * sorte(.05, .34), z), s, r: [sorte(6), sorte(6), sorte(6)], w: [sorte(-6, 6), sorte(-6, 6), sorte(-6, 6)], t0: sorte(0, o.solta ?? 1.1), T: sorte(1.3, 2.5) * (z > -120 ? 1.15 : 1), t: 0, ok: false });
  }
  const poe = () => { l.forEach((r, i) => { const m = ms[i % 4], id = i >> 2; mx.compose(ce.copy(r.p), qt.setFromEuler(eu.set(...r.r)), a1.setScalar(r.e)); m.setMatrixAt(id, mx); }); ms.forEach(m => { m.instanceMatrix.needsUpdate = true; }); }, a1 = V(); for (const r of l) { r.p = V(0, -90, 0); r.e = .001; } poe();
  const lab = new T.Mesh(QUADRO(j.movel ? 10 : 22, i => { const x = (i / (j.movel ? 9 : 21) * 2 - 1) * 74 + sorte(-5, 5) + o.x * .4; const h = sorte(13, 29) * (1.15 - .5 * Math.abs(x) / 80); return { x, y: -1, z: sorte(-154, -139), l: h * sorte(.55, .95), h }; }), new T.ShaderMaterial({ ...pre, uniforms: { uT: uni.uT, uA, c1: { value: new T.Color(o.fogo[0]) }, c2: { value: new T.Color(o.fogo[1]) }, c3: { value: new T.Color(o.fogo[2]) } }, vertexShader: VQ, fragmentShader: `uniform float uT,uA;uniform vec3 c1,c2,c3;varying vec2 v;varying float s;varying vec3 vW;${RUIDO}
    void main(){float t=uT*(1.5+s*.5)+s*31.;vec2 q=vec2(v.x*1.5+s*17.,v.y*2.0-t*1.35);q+=(vec2(vn(q*1.7+vec2(0.,t*.4)),vn(q*1.7+9.))-.5)*.75;float n=fbm(q*1.75);float sh=1.-abs(v.x+(vn(vec2(v.y*2.4-t*1.1,s*9.))-.5)*.55*v.y)*(1.05+v.y*1.5);float f=sh*1.15+(n-.47)*2.0-v.y*1.02;f*=smoothstep(0.,.05,v.y+.03);float a=smoothstep(.06,.50,f)*uA;
     vec3 c=mix(c1,c2,smoothstep(.12,.48,f));c=mix(c,c3,smoothstep(.45,.95,f));gl_FragColor=vec4(c*a*1.15,a*.72);}` })); lab.frustumCulled = false; lab.renderOrder = 13; g.add(lab);
  const fum = new T.Mesh(QUADRO(j.movel ? 4 : 7, i => { const n = j.movel ? 4 : 7; const x = (i / (n - 1) * 2 - 1) * 62 + sorte(-6, 6) + o.x * .4; return { x, y: 0, z: -159 + i % 2 * 5, l: sorte(24, 36), h: sorte(58, 92) }; }), new T.ShaderMaterial({ ...pre, uniforms: { ...uni, uF, cf: { value: new T.Color(o.fumo) }, cl: { value: new T.Color(o.fogo[1]) } }, vertexShader: VQ, fragmentShader: `uniform float uT,uF;uniform vec3 cf,cl;varying vec2 v;varying float s;varying vec3 vW;${RUIDO}${LUZGL}${NOITEGL}
    void main(){float t=uT*(.13+.05*s)+s*13.;vec2 q=vec2(v.x*1.25+s*11.,v.y*1.75-t*1.5);vec2 w=vec2(fbm(q*1.5+t*.2),fbm(q*1.5+5.))-.47;float n=fbm(q*1.5+w*1.9),m=fbm(q*4.6+w*2.6);float ab=.34+.62*pow(v.y,.7);float sh=1.-abs(v.x+(vn(vec2(v.y*2.1-t,s*7.))-.5)*.5*v.y)/ab;float d=smoothstep(.02,.62,sh+(n-.47)*1.9)*smoothstep(1.,.42,v.y+(n-.47)*.7);
     float cr=clamp(uF*1.35-v.y,0.,.35)/.35;float a=d*(.62+.6*m)*cr*.94;float lz=smoothstep(.25,.75,n+w.x*.9+v.x*.12);vec3 c=cf*(.42+1.05*lz)*(.75+.5*m);c+=cl*exp(-v.y*8.5)*(.30+.7*vn(vec2(uT*5.,s*30.)))*.55*uF;gl_FragColor=vec4((ambiente(c,vW))*a,a);}` })); fum.frustumCulled = false; fum.renderOrder = 11; g.add(fum); j.cena.add(g);
  let vivo = true; const cor = j.fx.cor(o.fogo[1]);
  const ob = {
    uA, uF, u, g,
    solta() { // as pedras voam da casa e cada uma cai no seu lugar
      j.roda((function* () { let q = 0; while (vivo && q < l.length) { q = 0; for (const r of l) { if (r.ok) { q++; continue; } r.t += j.dt; const t = r.t - r.t0; if (t < 0) continue; const k = lim(t / r.T), gy = 26, vy = (r.b.y - r.a.y + .5 * gy * r.T * r.T) / r.T; r.e = r.s * Math.min(1, .35 + k * 1.6); r.p.set(mist(r.a.x, r.b.x, k), r.a.y + vy * t - .5 * gy * t * t, mist(r.a.z, r.b.z, k)); for (let i = 0; i < 3; i++) r.r[i] += r.w[i] * j.dt * (1 - k * .5); if (k >= 1) { r.ok = true; r.p.copy(r.b); if (r.s > 1.6 && Math.random() < .5) j.fx.poeira(r.b.x, .6, r.b.z + 2, 1, r.s * 1.5, o.po, { sobe: .8, vida: .8 }); if (r.s > 3.4) j.som.toca('queda', 1); } } poe(); yield 0; } })());
    },
    arde(v = 1, d = 1.2) { const a0 = uA.value, f0 = uF.value; anima(j, d, k => { uA.value = mist(a0, v, k); uF.value = mist(f0, v, curva.sai(k)); }); j.roda((function* () { while (vivo) { if (uA.value > .05) { for (let i = 0; i < 2; i++) j.fx.brilho.novo({ x: sorte(-75, 75), y: sorte(1, 8), z: sorte(-150, -134), vx: sorte(-2, 3), vy: sorte(5, 13), d: sorte(1.2, 2.6), t0: sorte(.12, .34), t1: .05, ...cor, k: 1, e: .03, a: uA.value }); if (Math.random() < .5) acende(V(sorte(-60, 60), 4, -136), o.fogo[1], .9 * uA.value, 30, .35); } yield .06; } })()); },
    fim(ja) { if (!vivo) return; vivo = false; if (j.limpaChao === ob.fim) j.limpaChao = null; if (ja) { j.cena.remove(g); return; } const a0 = uA.value, f0 = uF.value, s0 = l.map(r => r.e); anima(j, 1.1, k => { uA.value = a0 * (1 - k); uF.value = f0 * (1 - k); l.forEach((r, i) => { r.e = s0[i] * (1 - curva.dois(k)) + .0001; }); poe(); if (k >= 1) j.cena.remove(g); }); },
  };
  j.limpaChao = ob.fim; return ob;
}

// ================= MAX ENERGY =================
// redemoinho de luz entre as mãos: arcos em pincelada, fiapos girando e o miolo branco
function redemoinho(j) {
  const u = { uT: uni.uT, uA: { value: 0 }, uR: { value: .1 }, uN: { value: 0 } }, N = j.movel ? 13 : 24;
  const m = new T.Mesh(plano(), new T.ShaderMaterial({ ...pre, uniforms: u, vertexShader: VUV, fragmentShader: `uniform float uT,uA,uR,uN;varying vec2 v;${RUIDO}
    void main(){vec2 p=v*vec2(1.10,1.);float r=length(p),a=atan(p.y,p.x);float R=uR;float sw=a+2.3*log(r+.06)-uT*6.;vec2 ci=vec2(cos(sw),sin(sw));
     float n=fbm(ci*2.1+vec2(r*3.2-uT*.7,7.)),n2=vn(ci*6.+vec2(r*24.,3.)-uT*.5),n3=vn(ci*3.+vec2(r*52.,9.));
     float nev=smoothstep(R*1.05,R*.12,r+(n-.47)*.62*R);float fi=pow(n2,3.)*smoothstep(R*1.15,R*.2,r)+pow(n3,5.)*smoothstep(R,R*.3,r)*.8;
     float arc=0.,hot=0.;for(int i=0;i<${N};i++){float f=float(i);float s1=h21(vec2(f,1.3)),s2=h21(vec2(f,7.7)),s3=h21(vec2(f,4.1));float ci2=fract(s1+uT*(.16+.22*s2));float ri=R*(.20+.92*ci2);float a0=6.2832*s3-uT*(2.4+2.8*s2);float da=mod(a-a0+3.1416,6.2832)-3.1416;float L=.55+1.45*s2;float tp=1.-abs(da)/L;if(tp<=0.)continue;tp=tp*tp*(3.-2.*tp);
      float w=(.0045+.030*s1*s1*s1)*tp*(.35+ri)*(1.+.8*uN);float dd=abs(r-ri+da*.075*(.4+s1));float vi=smoothstep(0.,.18,ci2)*smoothstep(1.,.72,ci2);arc+=(smoothstep(w,w*.2,dd)+exp(-dd/(w*2.8+.004))*.34)*tp*vi;hot+=smoothstep(w*.55,0.,dd)*tp*vi;}
     float nu=exp(-pow(r/(R*.135),2.))*1.35+exp(-r/(R*.115))*.62;vec3 c=mix(vec3(.98,.42,.0),vec3(1.,.68,.03),smoothstep(.1,.7,nev*(.4+n)))*nev*(.16+1.10*n);c+=vec3(1.,.70,.08)*fi*1.2+vec3(1.,.68,.04)*arc+vec3(1.,.95,.55)*hot;
     c+=vec3(1.,.80,.22)*exp(-pow(r/(R*.30),2.))*.55;float mx=max(c.r,c.g);c=mix(c,c/max(mx,.001),smoothstep(.85,1.25,mx));c=mix(c,vec3(1.,.93,.55),smoothstep(1.35,2.6,mx)*.70);c=mix(c,vec3(1.,1.,.92)*1.1,clamp(nu,0.,1.));float al=clamp(nev*.84+arc*.95+fi*.6+nu,0.,1.);float bo=smoothstep(1.,.80,max(abs(v.x),abs(v.y)));gl_FragColor=vec4(c*uA*bo,al*uA*bo);}` }));
  m.frustumCulled = false; m.renderOrder = 2; j.vista.add(m);
  // brilho que vaza por cima dos dedos
  const ub = { uA: { value: 0 }, c: { value: new T.Color('#ff9410') } }, b = new T.Mesh(plano(), new T.ShaderMaterial({ ...pre, blendDst: T.OneFactor, depthTest: false, uniforms: ub, vertexShader: VUV, fragmentShader: 'uniform float uA;uniform vec3 c;varying vec2 v;void main(){float r=length(v);float a=exp(-r*r*7.)*.55+exp(-r*2.6)*.30*smoothstep(1.,.5,r);gl_FragColor=vec4(mix(c,vec3(1.,1.,.85),exp(-r*r*22.))*a*uA,0.);}' })); b.frustumCulled = false; b.renderOrder = 30; j.vista.add(b);
  return { m, b, u, ub, poe(c, e) { const k = .66 / -c.z; m.position.copy(c).multiplyScalar(k); m.scale.setScalar(e); b.position.copy(c).multiplyScalar(.30 / -c.z); b.scale.setScalar(e * .42); }, tira() { j.vista.remove(m, b); } };
}
// raio com volume: fios compridos correndo do punho até a casa
function raioOuro(j) {
  const u = { uT: uni.uT, uK: { value: 0 }, uF: { value: 0 }, uA: { value: 0 }, uR: { value: .02 }, uAsp: { value: 1 }, uTan: { value: .46 }, uO: { value: V() }, uAx: { value: V(0, 0, -1) }, uAp: { value: V() }, uM: { value: new T.Matrix3() } };
  const m = new T.Mesh(plano(), new T.ShaderMaterial({ ...pre, depthTest: false, uniforms: u, vertexShader: VTELA, fragmentShader: `uniform float uT,uK,uF,uA,uR,uAsp,uTan;uniform vec3 uO,uAx,uAp;uniform mat3 uM;varying vec2 v;${RUIDO}
    void main(){vec3 d=normalize(uM*vec3(v.x*uTan*uAsp,v.y*uTan,-1.));const int N=${j.movel ? 9 : 17};vec3 bx=normalize(cross(uAx,vec3(0.,1.,0.))),by=cross(bx,uAx);
     // onde o olhar entra e sai do cone do raio
     float r0=.33/uR;vec3 P=uO-uAp+uAx*r0;float a=dot(d,uAx),b=dot(P,uAx),e=dot(P,d),k=1.+3.6*uR*uR,A=1.-k*a*a,B=e-k*a*b,C=dot(P,P)-k*b*b;float D=B*B-A*C;if(D<0.)discard;float q0=sqrt(D),x1=(-B-q0)/A,x2=(-B+q0)/A;float t0=.16,t1=170.;if(A>0.){t0=max(t0,x1);t1=x2;}else if(C>0.)t0=max(t0,max(x1,x2));
     float os=dot(uO-uAp,uAx);if(a>1e-3){t0=max(t0,(uF-os)/a);t1=min(t1,(uK-os)/a);}else if(a<-1e-3)t1=min(t1,(uF-os)/a);if(t1<=t0*1.0005)discard;
     float ln=log(t1/t0),ja=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))+fract(uT*3.7)*7.)*.8+.1;vec3 col=vec3(0.);float Tr=1.;
     for(int i=0;i<N;i++){float tt=t0*exp(ln*(float(i)+ja)/float(N));vec3 p=uO+d*tt-uAp;float s=dot(p,uAx);float r=.33+uR*max(s,0.);vec3 q=p-uAx*s;float ro=length(q)/r;float we=tt*ln/float(N)/r;
      float ls=log(max(s,0.)+.7);vec2 e2=vec2(dot(q,bx),dot(q,by))/(r*max(ro,.05));float tw=ls*.55-uT*.8;e2=mat2(cos(tw),sin(tw),-sin(tw),cos(tw))*e2;
      float n=vn3(vec3(e2*2.0,ls*2.4-uT*8.)),n2=vn3(vec3(e2*6.0+ro*2.2,ls*3.8-uT*16.));float fio=pow(n2,3.2)*2.7;float bo=smoothstep(1.62,.70,ro+(n-.5)*1.0);float nu=exp(-ro*ro*3.1);
      vec3 c=mix(vec3(.98,.38,.0),vec3(1.,.70,.04),smoothstep(1.35,.45,ro+(n2-.5)*.7));c=mix(c,vec3(1.,.98,.74),clamp(nu*1.1+fio*.10,0.,1.));
      float de=(bo*(.18+.95*fio*(.35+n))+nu*1.9)*we;float al=1.-exp(-de*1.1);col+=Tr*al*c*(.60+.60*fio+.55*nu);Tr*=1.-al;if(Tr<.02)break;}
     float mx=max(col.r,col.g);col=mix(col,vec3(1.,.97,.70)*min(mx,1.12),smoothstep(.95,1.5,mx)*.8);gl_FragColor=vec4(col*uA,(1.-Tr)*uA);}` }));
  m.frustumCulled = false; m.renderOrder = 17; m.onBeforeRender = (r, s, c) => { u.uAsp.value = c.aspect; u.uTan.value = Math.tan(c.fov * G / 2); u.uO.value.copy(c.position); u.uM.value.setFromMatrix4(c.matrixWorld); }; j.cena.add(m); return { m, u };
}
const nucleo = j => meio(j.maos.palma('D', .06), j.maos.palma('E', .06));

function* maxenergy(j) {
  const m = j.mira(true), casa = j.casa, n0 = casa.caiu, alvo = V(lim(m.p.x, -34, 34) * .6, 10.5, -150), y0 = j.cam.rotation.y, p0 = j.cam.rotation.x; j.livre = true;
  const hf = Math.atan(Math.tan(j.cam.fov * G / 2) * j.cam.aspect), yaw = -Math.atan2(alvo.x, 150) - Math.atan(.50 * Math.tan(hf)); j.olha(yaw, .035, .75); j.maos.faz([[0, 'cargaD', 'cargaE', .42, 'volta']]); j.som.toca('carrega'); yield .16;
  const R = redemoinho(j), pu = { x: 0, y: 1.5, z: -.8, f: 40, r: .35, gira: .9 }, C = 1.95; const lado = lim(j.cam.aspect / 1.6, .62, 1);
  for (let t = 0; t < C; t += j.dt) {
    const k = t / C, e = curva.dois(k), pul = 1 + .07 * Math.sin(t * 31) + .04 * Math.sin(t * 57), c = nucleo(j), w = j.daVista(c); R.poe(c, .55 * lado); R.u.uA.value = lim(t / .3); R.u.uR.value = mist(.10, .98, e) * pul; R.ub.uA.value = .9 * e; j.maos.brilha('#ffc928', (.25 + 1.15 * e) * pul, c.z - .02, c.y, c.x);
    pu.x = w.x; pu.y = w.y; pu.z = w.z; pu.f = 26 + 60 * k; j.uni.uTinta.value.setRGB(mist(1, .80, k), mist(1, .74, k), mist(1, .93, k)); j.tremor(.10 + .75 * k * k); j.treme(.08 + .30 * k); acende(V(w.x + .8, .5, w.z - 3.0), '#ffb81e', 1.25 * e * pul, 6, .12); acende(V(w.x * 3, 1, w.z - 13), '#ffc61e', 1.0 * e, 16, .12); casa.uni.uTremor.value = .35 * k;
    for (let i = 0; i < 4; i++) { const a = -yaw + sorte(-1.0, 1.1), r = sorte(3, 34), ch = Math.random() < .5; j.fx.brilho.novo({ x: Math.sin(a) * r, y: ch ? .2 : sorte(2, 14), z: -Math.cos(a) * r, vy: ch ? sorte(1, 3) : 0, d: 1.3, t0: (ch ? .010 : .008) + r * .0014, t1: .003, ...j.fx.cor(escolhe(['#ffd83a', '#fff0a0', '#ffb81e'])), k: 1, e: .004, a: .85, puxa: pu, ar: .8 }); }
    yield 0;
  }
  // solta
  apaga(j, pu); casa.uni.uTremor.value = 0; j.som.toca('canhao'); j.som.toca('boom', 1.2); j.maos.faz([[0, 'raioD', 'raioE', .10, 'volta']]); j.maos.soco = 1.1; j.uni.uClarao.value = .40; j.treme(1.5); j.cenario.sopro(0, -4, 1.8); j.zoom(1.05, 2.2);
  const F = raioOuro(j), E = chao(j, { x: alvo.x, pedra: '#7d6452', brilho: '#ff7a1e', fogo: ['#e8430a', '#ff8a14', '#ffe08a'], fumo: '#2b2320', po: '#7a6552', solta: 1.5 }), vala = uni.uVala.value, fases = [[.10, 9, 22, 1], [.34, 16, 20], [.62, 24, 18], [.95, 32, 15], [1.35, 40, 13]]; uni.uBrasaC.value.set('#ff5a1a'); let fi = 0, solto = false, ex = 0; const D = 2.55;
  for (let t = 0; t < D; t += j.dt) {
    const ab = curva.sai(lim(t / .5)), fe = 1 - curva.entra(lim((t - 2.1) / .45)), pul = 1 + .06 * Math.sin(t * 43) + .04 * Math.sin(t * 79), c = nucleo(j), w = j.daVista(c), dir = alvo.clone().sub(w).normalize(); R.poe(c, .55 * lado); R.u.uR.value = mist(.98, .40, ab) * pul; R.u.uA.value = fe * mist(1, .72, ab); R.u.uN.value = .6; R.ub.uA.value = 1.0 * fe; j.maos.brilha('#ffc928', 1.7 * fe * pul, c.z - .02, c.y, c.x);
    F.u.uAp.value.copy(w); F.u.uAx.value.copy(dir); F.u.uK.value = Math.min(156, 4 + t * 1500); F.u.uF.value = mist(-.12, 60, curva.entra(lim((t - 2.2) / .35))); F.u.uR.value = mist(.02, .074, ab) * (.35 + .65 * fe) * pul; F.u.uA.value = (.95 + .10 * Math.sin(t * 61)) * Math.min(1, fe * 1.6);
    const cal = lim(t / .35); j.uni.uTinta.value.setRGB(mist(.80, 1.04, cal), mist(.74, .80, cal), mist(.93, .82, cal)); j.uni.uClarao.value = Math.max(j.uni.uClarao.value, .03); j.treme(.55 + .75 * fe); j.tremor(.9 * fe); acende(V(w.x + 1, .6, w.z - 4), '#ffb81e', 1.5 * fe, 8, .12); acende(V(mist(w.x, alvo.x, .22), 1.5, -34), '#ffbe1e', 2.0 * fe, 32, .12); acende(V(alvo.x, 9, -136), '#ffa21e', 2.6 * fe, 58, .12);
    vala.set(w.x * 1.2, alvo.x, mist(1.6, 12, ab), 1); uni.uBrasa.value = .34;
    if (t > .08) { j.fx.luz(V(alvo.x, alvo.y, -141), sorte(20, 25) * (.5 + .5 * ab) * pul, '#ffb02a', .10, .55 * fe, { t1: 26 }); j.fx.luz(V(alvo.x, alvo.y, -140.5), sorte(8, 11) * pul, '#fff2c0', .08, .9 * fe, { t1: 10 }); }
    if (!solto && t > .16) { solto = true; E.solta(); } while (fi < fases.length && t > fases[fi][0]) { const [, r, f, p] = fases[fi++]; const n = casa.explode(alvo, r, f, { dir: [0, 6, -10], fundo: .30 }); if (p) j.pontos(m, n); else j.pontos(m, n, true); if (fi === 5) for (const q of casa.pecas) if (!q.est && q.forte < 90) { if (Math.random() < .82) casa.some(q); else casa.solta(q, [(q.x - alvo.x) * sorte(.05, .22), sorte(2, 10), sorte(-2, 6)], 1.5); } else if (q.est === 1 && Math.random() < .62) casa.some(q); j.som.toca('boom', .7 + fi * .12); j.fx.explosao(V(alvo.x + sorte(-6, 6), sorte(6, 14), -143), 9 + fi * 1.6, { cor: '#ffd27a', luz: '#ffb43c', n: 3, anel: fi > 3 ? 1 : 0, escuro: .8, fumaca: '#5a4a40' }); }
    ex += j.dt; if (ex > .075 && t > .15 && t < 2.2) { ex = 0; const a = sorte(6.28), r = sorte(6, 36) * ab; j.fx.explosao(V(alvo.x + Math.cos(a) * r, Math.max(2, 10 + Math.sin(a) * r * .55), sorte(-148, -138)), sorte(4, 8.5), { cor: '#ffc25a', luz: '#ff9a2c', n: 1, anel: 0, escuro: .8, fumaca: escolhe(['#4a3c34', '#6a564a', '#332a26']) }); for (let q = 0; q < 6; q++) { const b = sorte(.7, 1.2); casa.lasca(alvo.x + sorte(-20, 20), sorte(3, 12), -144, [sorte(-14, 14), sorte(6, 24), sorte(-2, 16)], [.40 * b, .31 * b, .25 * b], sorte(.5, 2.2)); } }
    if (t > .5) E.uF.value = Math.max(E.uF.value, .5 * suave(.5, 2.2, t)); E.uA.value = Math.max(E.uA.value, suave(.9, 1.9, t)); yield 0;
  }
  j.cena.remove(F.m); R.tira(); j.tremor(0); casa.derruba(8); j.maos.faz([[.1, 'repouso', 'repouso', .6]]); j.olha(y0, p0, 1.15); E.arde(1, 1.0); j.uni.uTinta.value.setRGB(1.04, .82, .84); const v = j.cenario.furaSerra(V(alvo.x * 1.1, 17, -150), .5); uni.uFuC.value.set('#ff8038'); anima(j, .5, k => { v.z = 4.2 * curva.sai(k); v.w = 1.2; }); j.pontos(m, casa.caiu - n0, true); m.contou = true;
  yield 1.2; j.livre = false; yield 1.5; anima(j, 3.2, k => { j.uni.uTinta.value.setRGB(mist(1.04, 1, k), mist(.82, 1, k), mist(.84, 1, k)); E.uA.value = mist(1, .62, k); E.uF.value = mist(1, .72, k); v.w = 1.2 * (1 - k * .7); uni.uBrasa.value = mist(.34, .08, k); });
}

// ================= PURPLE =================
// esfera de plasma: nuvem funda, veias elétricas e a beirada acesa
function esfera(j) {
  const u = { uT: uni.uT, uA: { value: 0 }, uB: { value: 1 }, uE: { value: 1 } }, FB = j.movel ? 'vn3' : 'fbm3';
  const m = new T.Mesh(plano(), new T.ShaderMaterial({ ...pre, uniforms: u, vertexShader: VUV, fragmentShader: `uniform float uT,uA,uB,uE;varying vec2 v;${RUIDO}
    float veia(vec3 p){return clamp(1.-abs(fbm3(p)*2.-.94)*1.05,0.,1.);}
    void main(){vec2 p=v*2.1;float r=length(p);vec2 ci=p/max(r,1e-3);float bo=1.+.030*(vn(ci*4.+uT*4.)-.5)+.022*(vn(ci*13.-uT*7.)-.5);vec3 c=vec3(0.);float al=0.;
     if(r<bo+.02){float z=sqrt(max(0.,1.-min(r*r,1.)));vec3 q=vec3(p,z);float s=uT*.62;q.xz=mat2(cos(s),sin(s),-sin(s),cos(s))*q.xz;q.xy=mat2(.88,.47,-.47,.88)*q.xy;vec3 w=vec3(${FB}(q*1.7+uT*.22),${FB}(q*1.7+9.-uT*.17),${FB}(q*1.7+4.))-.47;vec3 f=q*1.75+w*1.9;
      float nu=fbm3(f*1.25+2.);c=mix(vec3(.060,.0,.150),vec3(.40,.055,.80),smoothstep(.26,.70,nu));c*=.72+.5*z;
      float pi=.62+.38*vn(vec2(uT*11.,f.x*2.+f.y));float a1=pow(veia(f*.92+uT*.07),15.),a2=pow(veia(f*2.2+3.-uT*.05),15.);c+=vec3(.92,.36,1.)*pow(veia(f*.92+uT*.07),5.)*.50*pi;c+=vec3(1.,.70,1.)*a1*1.35*pi+vec3(.90,.45,1.)*a2*.75;c+=vec3(1.)*pow(a1,2.5)*.8*pi;
      c+=vec3(.80,.22,1.)*pow(min(r,1.),7.)*.95;al=smoothstep(bo+.01,bo-.01,r);c*=al;}
     float d=max(r-bo,0.);float an=smoothstep(.055,.0,abs(r-bo+.012));float tr=.6+.4*vn(ci*9.+uT*9.);c+=vec3(1.,.80,1.)*an*1.35*tr;
     float ha=(exp(-d*8.)*.80+exp(-d*2.5)*.34)*step(bo,r);float rz=1.-abs(vn(ci*5.+vec2(d*3.2-uT*2.,uT*3.7))*2.-1.),r2=1.-abs(vn(ci*11.+vec2(uT*5.,d*5.))*2.-1.);float ra=(pow(rz,16.)*1.2+pow(r2,18.)*.8)*exp(-d*3.0)*step(bo-.02,r)*uE;
     c+=vec3(.62,.13,1.)*ha+vec3(1.,.66,1.)*ra;al=max(al,clamp(ha*.62+ra+an,0.,1.));float fd=smoothstep(1.,.80,length(v));gl_FragColor=vec4(c*uB*uA*fd,al*uA*fd);}` }));
  m.frustumCulled = false; m.renderOrder = 16; j.cena.add(m); return { m, u, poe(p, r) { const o = j.olho; m.position.copy(p); const d = o.clone().sub(p), L = d.length(); m.position.addScaledVector(d.normalize(), Math.min(r * .85, L * .5)); const k = m.position.distanceTo(o) / L; m.scale.setScalar(Math.max(1e-4, r * 2.1 * k)); m.lookAt(o); } };
}
// clarão na ponta dos dedos
function estrela(j) {
  const u = { uT: uni.uT, uA: { value: 0 } }, m = new T.Mesh(plano(), new T.ShaderMaterial({ ...pre, blendDst: T.OneFactor, depthTest: false, uniforms: u, vertexShader: VUV, fragmentShader: `uniform float uT,uA;varying vec2 v;${RUIDO}void main(){float r=length(v);vec2 c=v/max(r,1e-3);float ra=pow(vn(c*7.+floor(uT*24.)*3.1),4.)*2.2+pow(vn(c*17.+floor(uT*24.)*1.7),6.)*3.;float k=exp(-r*11.)*2.+exp(-r*3.8)*.30+ra*exp(-r*4.6);k*=smoothstep(1.,.6,r);gl_FragColor=vec4(mix(vec3(.66,.20,1.),vec3(1.,.95,1.),clamp(k*.75,0.,1.))*k*uA,0.);}` })); m.frustumCulled = false; m.renderOrder = 31; j.vista.add(m); return { m, u };
}
// riscos de velocidade saindo da esfera
function riscos(j) {
  const u = { uT: uni.uT, uA: { value: 0 }, uC: { value: new T.Vector2() }, uAsp: { value: 1 } }, m = new T.Mesh(plano(), new T.ShaderMaterial({ ...pre, depthTest: false, uniforms: u, vertexShader: VTELA, fragmentShader: `uniform float uT,uA,uAsp;uniform vec2 uC;varying vec2 v;${RUIDO}void main(){vec2 p=(v-uC)*vec2(uAsp,1.);float r=length(p);vec2 c=p/max(r,1e-3);float a=pow(vn(c*26.+vec2(r*.35-uT*5.,3.)),6.)*2.4+pow(vn(c*58.+vec2(r*.6-uT*9.,7.)),8.)*2.6;a*=smoothstep(.55,1.5,r)*uA;vec3 k=mix(vec3(.50,.14,.95),vec3(1.,.80,1.),clamp(a*.8,0.,1.));float vi=smoothstep(.6,2.2,r)*.42*uA;gl_FragColor=vec4(k*a*.8,clamp(a*.55+vi,0.,1.));}` })); m.frustumCulled = false; m.renderOrder = 21; m.onBeforeRender = (r, s, c) => { u.uAsp.value = c.aspect; }; j.cena.add(m); return { m, u };
}
const COR_MUNDO = ['#6fa23a', '#8fbf4a', '#4f7f26', '#6fb0ee', '#a6d2f6', '#c65a30', '#e07a3c', '#f2e6c6', '#e6b838', '#3f78c8'];

// uma fita de tinta sai do cenário e corre para o dedo
function tinta(j, a, cor, larg, alvo, vivas) { // anda em arco na tela: direção em linha, distância encolhendo
  const o = j.olho, f = j.fx.fita({ larg: () => .01, cor, a: 1.6, nuc: .001, br: 0 }), D = sorte(.55, .85), da = a.clone().sub(o), La = Math.log(da.length()), curva1 = sorte(-.34, .34), up = V(), dt1 = V(); da.normalize(); let t = 0; vivas.push(f);
  f.passo = dt => { t += dt; const k = t / D; if (k >= 1.35 || vivas.fim) { f.vivo = false; return; } const db = alvo().sub(o), Lb = Math.log(db.length()), h = lim(k) ** 1.35, c = lim((k - .34) / 1.0) ** 1.35; db.normalize(); up.crossVectors(da, db).cross(da).cross(da); f.pts = Array.from({ length: 15 }, (_, i) => { const u = mist(c, h, i / 14); return dt1.copy(da).lerp(db, u).addScaledVector(up, curva1 * Math.sin(Math.PI * u)).normalize().clone().multiplyScalar(Math.exp(mist(La, Lb, u))).add(o); }); f.larg = s => (f.pts[Math.min(14, Math.round(s * 14))].distanceTo(o) * larg + .003) * Math.sin(Math.PI * lim(s * .92 + .05)) ** .8; f.k = lim(k * 8) * lim((1.35 - k) * 5); };
}
const FONTES = [['#5f9a26', () => V(sorte(-34, 34), .2, -sorte(14, 70))], ['#86bf3c', () => V(sorte(-26, 26), .2, -sorte(8, 46))], ['#4f9cf0', () => V(sorte(-110, 110), sorte(48, 105), -190)], ['#8cc4ff', () => V(sorte(-120, 120), sorte(40, 90), -200)], ['#d9602c', () => V(sorte(-40, 40), sorte(17, 22), -146)], ['#3568d8', () => V(sorte(-40, 40), sorte(5, 14), -145)], ['#f0d9a0', () => V(sorte(-6, 6), .2, -sorte(16, 90))], ['#f2b52a', () => V(escolhe([-1, 1]) * sorte(48, 90), sorte(4, 12), -150)]];

function* purple(j) {
  const m = j.mira(true), casa = j.casa, n0 = casa.caiu, cam = j.cam, alvo = V(lim(m.p.x, -34, 34) * .7, 15, -150); const pose = n => { const p = [...POSES[n]]; if (cam.aspect < 1) p[0] *= 1.62; return p; }; j.maos.faz([[0, pose('dedo'), 'fora', .30, 'volta']]); j.som.toca('suga'); yield .20;
  const B = esfera(j), S = estrela(j), L = riscos(j), pu = { x: 0, y: 0, z: 0, f: 40, r: .16 }, C = 2.15, foco = uni.uFoco.value, cz = uni.uCz.value; cz.set(0, 0);
  const tn = () => Math.tan(cam.fov * G / 2), dirN = (x, y) => V(x * tn() * cam.aspect, y * tn(), -1).applyQuaternion(cam.quaternion), r1 = .60 * Math.min(1, cam.aspect * .92), D0 = 6; const ponta = () => meio(j.maos.ponta('D', 'index-finger'), j.maos.ponta('D', 'middle-finger')); let pos = V(), raio = 0, rz = 0, ft = 0, fn = 0; const fitas = [];
  // o dedo suga a cor do mundo e a esfera cresce com ela
  for (let t = 0; t < C; t += j.dt) {
    const k = t / C, e = curva.entra(lim((k - .10) / .82)) * .35 + curva.dois(lim((k - .10) / .90)) * .65, q = ponta(), w = j.daVista(q), n = w.clone().project(cam), rn = mist(.012, r1, e) * (1 + .02 * Math.sin(t * 40) * k), c = dirN(n.x - rn / cam.aspect * .985, n.y + rn * .10); pos = cam.position.clone().addScaledVector(c, D0); raio = rn * tn() * D0; B.poe(pos, raio); B.u.uA.value = lim(t / .25); B.u.uB.value = .9 + .25 * k + .10 * Math.sin(t * 33); L.u.uC.value.set(n.x - rn / cam.aspect, n.y); L.u.uA.value = .75 * suave(.55, 1, k);
    S.m.position.copy(q).multiplyScalar(.96); S.m.scale.setScalar(mist(.05, .17, e) * (.9 + .2 * Math.random())); S.u.uA.value = lim(t / .2) * (.8 + .5 * k); j.maos.brilha('#a63cff', (.5 + 1.5 * e) * (.9 + .2 * Math.random()), q.z - .03, q.y + .01, q.x - .02); foco.copy(c).normalize(); cz.x = 3.6 * curva.entra(lim(t / (C * .86))) + .5 * lim(t / .5);
    const es = suave(.25, 1, k); j.uni.uTinta.value.setRGB(mist(1, .62, es), mist(1, .56, es), mist(1, .82, es)); pu.x = w.x; pu.y = w.y; pu.z = w.z; pu.f = 34 + 90 * k; j.tremor(.10 + .60 * k * k); j.treme(.05 + .30 * k * k); acende(V(pos.x, .6, pos.z), '#8a2cff', 2.8 * e, 7, .12); acende(V(pos.x * 2.4, 3, -26), '#7a24ff', 1.6 * e, 30, .12); acende(V(alvo.x, 8, -128), '#7a2cff', .9 * es, 60, .12);
    if (k < .86) for (let i = 0; i < 6; i++) { const a = sorte(-.85, .85), ch = Math.random() < .6, r = ch ? 9 + 105 * Math.random() ** 1.3 : sorte(40, 130), cr = ch ? (r > 95 ? escolhe(COR_MUNDO.slice(5)) : escolhe(COR_MUNDO.slice(0, 3))) : escolhe(COR_MUNDO.slice(3, 5)); j.fx.brilho.novo({ x: Math.sin(a) * r, y: ch ? sorte(.1, r > 95 ? 18 : 1.2) : sorte(12, 50), z: -Math.cos(a) * r, vy: ch ? sorte(1, 4) : 0, d: 1.6, t0: .010 + r * .0036, t1: .004, ...j.fx.cor(cr), k: 4, a: 1, puxa: pu, ar: .9 }); }
    ft += j.dt; if (ft > (j.movel ? .034 : .022) && k < .80) { ft = 0; const [c1, on] = FONTES[fn++ % FONTES.length], a = on(); tinta(j, a, c1, sorte(.016, .034), () => j.daVista(ponta()), fitas); }
    rz += j.dt; if (rz > .09 && k > .35) { rz = 0; const a = sorte(6.28), o = pos.clone().add(V(Math.cos(a) * raio, Math.sin(a) * raio, 0)); j.fx.raio(o, o.clone().add(V(Math.cos(a) * raio * sorte(.5, 1.3), Math.sin(a) * raio * sorte(.5, 1.1), sorte(-.5, .5))), { n: 12, larg: .09, dur: .17, cor: '#d878ff', galhos: 1, amp: .16 }); if (Math.random() < .5) j.som.toca('estala', .5 + .5 * k); } yield 0;
  }
  apaga(j, pu); fitas.fim = true; yield .10;
  // solta: a esfera sai do dedo, abre uma vala e entra na casa
  j.som.toca('roxo'); j.maos.faz([[0, pose('dedoB'), null, .07, 'sai'], [.34, pose('dedo'), null, .30, 'dois']]); j.uni.uClarao.value = .32; j.treme(1.2); j.cenario.sopro(0, -4, 1.8); j.zoom(.90, 1.0); uni.uBrasaC.value.set('#9a2cff'); uni.uFuC.value.set('#b04aff'); const a0 = pos.clone(), v0 = raio, vala = uni.uVala.value, E = chao(j, { x: alvo.x, pedra: '#5c5066', brilho: '#a03cff', fogo: ['#5a10c8', '#a63cff', '#f0c0ff'], fumo: '#332a40', po: '#6a5f78', solta: .8 }), V1 = .62; S.u.uA.value = 2.2; S.m.scale.setScalar(.34);
  for (let t = 0; t < V1; t += j.dt) { const k = t / V1, e = k * k * (1.6 - .6 * k); pos = a0.clone().lerp(alvo, e); pos.y = mist(a0.y, alvo.y, e) + Math.sin(k * 3.14) * 1.5; raio = mist(v0, 15, e); B.poe(pos, raio); B.u.uB.value = 1.25; const n = pos.clone().project(cam); L.u.uC.value.set(n.x, n.y); L.u.uA.value = 1.0 * (1 - k * .5); S.u.uA.value = 2.2 * Math.max(0, 1 - k * 4); vala.set(a0.x, alvo.x, mist(1.2, 11, e), 1); uni.uBrasa.value = .8; acende(V(pos.x, 3, pos.z), '#9a3cff', 3.2, 10 + raio * 2.4, .14); j.treme(.7 + .5 * k); for (let i = 0; i < 3; i++) { j.fx.poeira(pos.x + sorte(-1, 1) * raio, .5, pos.z + sorte(0, 3), 1, .5 + raio * .20, '#8a7f98', { vel: 3, sobe: 2, vida: .7 }); casa.lasca(pos.x + sorte(-1, 1) * raio * .8, .4, pos.z, [sorte(-10, 10), sorte(5, 18), sorte(-4, 10)], [.36, .32, .40], (.03 - pos.z * .0065) * sorte(.5, 1.3)); } { const q = ponta(); S.m.position.copy(q).multiplyScalar(.96); } yield 0; }
  // dentro do raio dela não sobra nada; em volta tudo é puxado, rachado e atirado longe
  S.u.uA.value = 0; j.som.toca('boom', 1.5); j.som.toca('parte', 1.1); j.uni.uClarao.value = .42; j.treme(2); j.pontos(m, 0); const l = casa.pecas.filter(p => !p.est && p.forte < 90).map(p => ({ p, d: Math.hypot(p.x - alvo.x, (p.y - alvo.y) * .9, (p.z + 150) * .4) })).sort((a, b) => a.d - b.d); let i = 0, solto = false, r2 = 0; const fv = j.cenario.furaSerra(V(alvo.x * 1.02, 20, -150), .5), H = 3.0; j.maos.faz([[.55, 'repouso', 'repouso', .55]]);
  for (let t = 0; t < H; t += j.dt) {
    const ab = curva.sai(lim(t / 1.0)), pul = 1 + .025 * Math.sin(t * 17) + .015 * Math.sin(t * 41); raio = mist(15, 26, ab) * pul; pos.set(alvo.x, mist(alvo.y, 31, curva.dois(lim((t - .15) / 1.5))) + Math.sin(t * 2.1) * .5, alvo.z); B.poe(pos, raio); B.u.uB.value = 1.12 + .10 * Math.sin(t * 23); const n = pos.clone().project(cam); L.u.uC.value.set(n.x, n.y); L.u.uA.value = mist(.7, .30, lim(t / 1.6)); fv.z = mist(.5, 8.4, ab); fv.w = 1.3; vala.z = mist(11, 19, ab); uni.uBrasa.value = mist(.8, .55, ab); const corte = raio * .92, longe = mist(16, 62, curva.entra(lim(t / .85)));
    while (i < l.length && l[i].d < longe) { const { p, d } = l[i++]; if (p.est) continue; if (d < corte && Math.random() < .86) casa.some(p); else { const q = 1 / (d + .5); casa.solta(p, [(p.x - alvo.x) * q * sorte(8, 24), sorte(4, 20), sorte(-3, 18)], 2); } if (i % 5 === 0) casa.lasca(p.x, p.y, p.z + 2, [(p.x - alvo.x) * .5 + sorte(-5, 5), sorte(3, 18), sorte(0, 16)], [.26, .22, .30], sorte(.4, 1.5)); }
    if (!solto && t > .10) { solto = true; E.solta(); } j.treme(mist(1.3, .30, lim(t / 1.8))); acende(V(pos.x, 8, -128), '#9a3cff', 3.0, 66, .14); acende(V(pos.x * .6, 2, -60), '#7a2cff', 1.5, 46, .14); j.uni.uTinta.value.setRGB(mist(.62, .74, ab), mist(.56, .60, ab), mist(.82, .98, ab));
    r2 += j.dt; if (r2 > .07) { r2 = 0; const a = sorte(6.28), o = pos.clone().add(V(Math.cos(a) * raio * .98, Math.sin(a) * raio * .98, 6)), b = Math.random() < .5 ? V(o.x + sorte(-26, 26), .3, sorte(-146, -112)) : o.clone().add(V(Math.cos(a) * sorte(8, 26), Math.sin(a) * sorte(6, 20), sorte(-4, 8))); j.fx.raio(o, b, { n: 18, larg: sorte(.9, 2.0), dur: sorte(.14, .30), cor: escolhe(['#d070ff', '#a64cff', '#f0b8ff']), galhos: 2, amp: .13 }); if (b.y < 1) { j.fx.luz(b, 7, '#c86cff', .18, .9); j.fx.faisca(b, 8, { cor: '#d890ff', vel: 12, vida: .6, tam: .22 }); } if (Math.random() < .35) j.som.toca('estala', 1); }
    if (Math.random() < .8 && t < 2.6) j.fx.poeira(alvo.x + sorte(-46, 46), sorte(0, 5), sorte(-140, -124), 1, sorte(4, 8), escolhe(['#5a5068', '#3c3448', '#7a6e8c']), { sobe: 2.6, vida: 1.1, a: .75 }); if (Math.random() < .16 && t < 1.3) j.fx.explosao(V(alvo.x + sorte(-40, 40), sorte(3, 14), -141), sorte(4, 7), { cor: '#d9a0ff', luz: '#a850ff', n: 1, anel: 0, escuro: .85, fumaca: '#4a4158', fagulha: '#d890ff' }); E.uF.value = .75 * suave(.6, 2.4, t); E.uA.value = .8 * suave(.8, 2.0, t); yield 0;
  }
  // fecha num ponto e a cor volta para o mundo numa onda
  j.som.toca('suga', .6); for (let t = 0; t < .30; t += j.dt) { const k = t / .30; B.poe(pos, 26 * (1 - curva.entra(k)) + .05); L.u.uA.value = .3 * (1 - k); yield 0; } j.cena.remove(B.m, L.m); j.vista.remove(S.m); casa.derruba(8); casa.explode(alvo, 80, 16, { fundo: .3 }); j.uni.uClarao.value = .55; j.som.toca('boom', 1.1); j.som.toca('cristal', 1); j.treme(1.1); foco.copy(pos).sub(cam.position).normalize(); for (let i = 0; i < 3; i++) j.fx.anel(pos, FZ, 4, 190 - i * 50, 1.1 + i * .2, ['#e0a0ff', '#ffffff', '#a64cff'][i], { esp: .03, a: .8 - i * .2 });
  E.arde(.62, .8); j.pontos(m, casa.caiu - n0, true); m.contou = true; anima(j, 1.5, k => { cz.y = 4 * curva.dois(k); j.uni.uTinta.value.setRGB(mist(.74, 1, k), mist(.60, 1, k), mist(.98, 1, k)); if (k >= 1) cz.set(0, 0); }); anima(j, 4, k => { uni.uBrasa.value = mist(.55, .16, k); fv.w = mist(1.3, .5, k); }); yield 1.9;
}

// ---------- lista ----------
export const desenhados = Gp => ({
  purple: Gp('purple', 'maos', 'Purple', ['purple', 'purpou', 'parpou', 'perpou', 'purpol', 'parpol', 'porpou', 'perple', 'purpura', 'papou', 'golpe roxo', 'esfera roxa'], 88, 5, 'O dedo suga a cor do mundo e devolve tudo numa esfera roxa', purple),
  maxenergy: Gp('maxenergy', 'maos', 'Max Energy', ['max energy', 'max energi', 'max energia', 'maxi energy', 'maxi energia', 'mais energy', 'mais energia', 'mac energy', 'marcos energy', 'mexe energia', 'maximo energy', 'maxima energia', 'max', 'energia maxima'], 88, 5, 'A energia gira entre as mãos e vira um raio dourado que arrasa tudo', maxenergy),
});
