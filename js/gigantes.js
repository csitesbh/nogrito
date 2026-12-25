// Os cinco golpes gigantes: feixe da voz, reino do cordel, corte do mundo, borracha e a volta de Jesus.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { V, lim, mist, suave, sorte, curva, escolhe, acende, RUIDO, LUZGL, tela } from './util.js';
import { uni, NOITEGL, carregaTex } from './cenario.js';
import { angulos } from './telao.js';

const FZ = V(0, 0, 1), G = Math.PI / 180;
const pre = { transparent: true, depthWrite: false, toneMapped: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
const plano = (w, h) => new T.PlaneGeometry(w, h);
const VUV = 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
// põe um valor em um uniforme aos poucos, em paralelo com o golpe
const anima = (j, dur, f) => j.roda((function* () { for (let t = 0; t < dur; t += j.dt) { f(t / dur); yield 0; } f(1); })());

// ================= FEIXÃO DE LUZ =================
// feixe com volume: cada ponto da tela atravessa o cone de som e soma o que encontra
function feixeVolume(j, movel) {
  const u = { uT: uni.uT, uK: { value: 0 }, uA: { value: 0 }, uR: { value: .01 }, uAsp: { value: 1 }, uTan: { value: .46 }, uO: { value: V() }, uAx: { value: V(0, 0, -1) }, uAp: { value: V() }, uM: { value: new T.Matrix3() } };
  const m = new T.Mesh(plano(2, 2), new T.ShaderMaterial({ ...pre, depthTest: false, uniforms: u, vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform float uT,uK,uA,uR,uAsp,uTan;uniform vec3 uO,uAx,uAp;uniform mat3 uM;varying vec2 v;${RUIDO}
    void main(){vec3 d=normalize(uM*vec3(v.x*uTan*uAsp,v.y*uTan,-1.));vec3 col=vec3(0.);float al=0.;float ja=h21(gl_FragCoord.xy+fract(uT)*61.);const int N=${movel ? 13 : 22};
     vec3 bx=normalize(cross(uAx,vec3(0.,1.,0.))),by=cross(bx,uAx);
     for(int i=0;i<N;i++){float f=(float(i)+ja)/float(N);float tt=.55*pow(275.,f);vec3 p=uO+d*tt-uAp;float s=dot(p,uAx);if(s<0.||s>uK)continue;float r=.09+uR*s;vec3 q=p-uAx*s;float ro=length(q)/r;if(ro>1.75)continue;
      float ls=log(s+1.2);float an=atan(dot(q,by),dot(q,bx));float n=vn(vec2(an*2.5+ls*1.2,ls*5.-uT*21.)),n2=vn(vec2(an*8.+3.,ls*15.-uT*39.));
      float den=smoothstep(1.30,.60,ro+(n-.5)*.75),nu=exp(-ro*ro*4.2);float on=pow(.5+.5*sin(ls*15.-uT*44.),9.);
      vec3 c=mix(vec3(.95,.25,.05),vec3(1.,.70,.22),smoothstep(1.10,.40,ro+(n2-.5)*.6));c=mix(c,vec3(1.,.96,.84),nu);
      float e=den*(.20+1.15*n2*(.35+n))+nu*1.05+on*.55*smoothstep(1.45,1.,ro)*smoothstep(.45,.95,ro);col+=c*e;al+=den*.6+nu*.5;}
     float w=3.1/float(N);col*=w*uA;al=clamp(al*w*.42*uA,0.,.80);gl_FragColor=vec4(col,al);}` }));
  m.frustumCulled = false; m.renderOrder = 17; m.onBeforeRender = (r, s, c) => { u.uAsp.value = c.aspect; u.uTan.value = Math.tan(c.fov * G / 2); u.uO.value.copy(c.position); u.uM.value.setFromMatrix4(c.matrixWorld); };
  j.cena.add(m); return { m, u };
}
// clarão atrás da casa: as peças viram silhueta na frente dele
function clarao(j) {
  const u = { uT: uni.uT, uA: { value: 0 }, uR: { value: .1 } }; const m = new T.Mesh(plano(2, 2), new T.ShaderMaterial({ ...pre, uniforms: u, vertexShader: VUV, fragmentShader: `uniform float uT,uA,uR;varying vec2 v;${RUIDO}void main(){float r=length(v)/uR,a=atan(v.y,v.x);float n=fbm(vec2(a*3.,r*2.6-uT*5.)),ra=pow(vn(vec2(a*21.,uT*3.-r*1.5)),2.);float b=smoothstep(1.06,.55,r+(n-.5)*.55);vec3 c=mix(vec3(.96,.32,.07),vec3(1.,.76,.30),smoothstep(1.,.5,r));c=mix(c,vec3(1.,.97,.87),smoothstep(.75,.15,r));c=c*b*(.92+.5*ra*smoothstep(.2,.8,r))+vec3(1.,.45,.12)*exp(-max(r-.7,0.)*3.6)*(.22+.5*ra);float al=clamp(b+exp(-max(r-.7,0.)*4.)*.25,0.,1.);float bo=smoothstep(1.,.86,length(v));gl_FragColor=vec4(c*uA*bo,al*uA*bo);}` }));
  m.scale.setScalar(170); m.renderOrder = -2; m.frustumCulled = false; j.cena.add(m); return { m, u };
}
function* feixao(j) {
  const m = j.mira(), alvo = m.fora ? m.p.clone() : V(m.p.x * .55, mist(m.p.y, 13, .6), -150), casa = j.casa; let ac = 0;
  // puxa o ar: folha, poeira e luz correm para a boca
  j.maos.faz([[0, 'megafone', 'megafone', .30, 'sai']]); j.som.toca('puxa'); j.zoom(.84, 1.9); const pu = { x: 0, y: 1.5, z: -.8, f: 46, r: 1.1 };
  for (let t = 0; t < 1.62; t += j.dt) {
    const k = t / 1.62, b = j.boca(.8); pu.x = b.x; pu.y = b.y; pu.z = b.z; pu.f = 30 + 70 * k; j.uni.uTinta.value.setRGB(mist(1, .56, k), mist(1, .52, k), mist(1, .62, k)); j.tremor(.9 * k * k); j.treme(.12 + .34 * k); casa.uni.uTremor.value = .7 * k; j.maos.brilha('#ffb35c', 4.6 * k * k, -.55, -.10);
    for (let i = 0; i < 4; i++) { const a = sorte(-1.1, 1.1), r = sorte(7, 60), ch = Math.random() < .6; const y = ch ? sorte(.1, 1.2) : sorte(6, 32); j.fx.brilho.novo({ x: Math.sin(a) * r, y, z: -Math.cos(a) * r, vy: ch ? sorte(1, 4) : 0, d: 1.5, t0: ch ? sorte(.010, .022) + r * .0014 : .012 + r * .0018, t1: .003, ...j.fx.cor(ch ? escolhe(['#7f9a34', '#a9b84e', '#c8b36a', '#5f7d24']) : '#ffe2b0'), k: ch ? 4 : 1, e: ch ? .006 : .016, a: ch ? .95 : .5, puxa: pu, ar: .9 }); }
    ac += j.dt; if (ac > .09) { ac = 0; j.fx.anel(b, j.dir(), .10 + .9 * (1 - k), .02, .30, '#ffc27a', { esp: .10, a: .55 * k }); } j.fx.luz(b, .05 + .20 * k, '#ffcf8a', .06, .7 * k); yield 0;
  }
  casa.uni.uTremor.value = 0; j.tremor(0); j.treme(0); yield .20; // um instante de silêncio
  const o = j.boca(.62), F = feixeVolume(j, j.movel), B = clarao(j), dir = alvo.clone().sub(o).normalize(), D = o.distanceTo(alvo); F.u.uAp.value.copy(o); F.u.uAx.value.copy(dir); B.m.position.copy(o).addScaledVector(dir, D * 1.16); B.m.lookAt(j.olho);
  j.maos.faz([[0, 'grita', 'grita', .10, 'volta']]); j.maos.soco = 1.2; j.som.toca('feixao'); j.som.toca('boom', .9); j.uni.uClarao.value = .45; j.cenario.sopro(0, -4, 1.6); const vala = uni.uVala.value; uni.uBrasaC.value.set('#ff5a1a'); uni.uFuC.value.set('#ff8038'); if (!m.fora) vala.set(o.x, alvo.x, 1, 1);
  const fases = [[.10, 8, 30, 1], [.45, 17, 26], [.80, 27, 26], [1.15, 38, 24], [1.60, 60, 22]]; let fi = 0, cresce = false, an = 0;
  for (let t = 0; t < 3.0; t += j.dt) {
    const ab = curva.sai(lim((t - .16) / 1.25)), fe = 1 - curva.entra(lim((t - 2.55) / .45)), pul = 1 + .05 * Math.sin(t * 47) + .03 * Math.sin(t * 83); F.u.uK.value = Math.min(400, 6 + t * 1500); F.u.uR.value = mist(.016, .285, ab) * fe * pul; F.u.uA.value = (.95 + .12 * Math.sin(t * 60)) * Math.min(1, fe * 1.5); B.u.uA.value = lim((t - .1) / .25) * fe; B.u.uR.value = mist(.05, .60, ab) * (.4 + .6 * fe) * pul;
    const cal = lim(t / .4) * fe; j.uni.uTinta.value.setRGB(mist(1, 1.22, cal), mist(1, .95, cal), mist(1, .70, cal)); casa.uni.uSil.value = suave(.25, .8, t) * fe; j.treme(.55 + 1.1 * ab * fe); j.tremor(1.1 * fe); j.maos.brilha('#ffa24a', 7 * fe * pul, -.62, -.14); acende(V(o.x, 3, -14), '#ff9a48', 1.5 * fe, 34, .12); acende(V(alvo.x * .5, 8, -80), '#ff8a3c', 1.9 * ab * fe, 80, .12);
    if (!m.fora) { vala.z = Math.max(vala.z, mist(3, 45, ab)); uni.uBrasa.value = 1; } j.cam.position.set(0, 1.7 + .30 * ab * fe, .55 * ab * fe);
    an += j.dt; if (an > .085 && t < 2.5) { an = 0; j.fx.anel(o.clone().addScaledVector(dir, 2), dir, .8, 62, .62, '#ffd79a', { vel: dir.clone().multiplyScalar(230), esp: .05, a: .75, cur: 1 }); }
    while (fi < fases.length && t > fases[fi][0]) { const [, R, F0, p] = fases[fi++]; if (m.fora) { if (p) j.pontos(m, 0); continue; } const n = casa.explode(alvo, R, F0, { dir: [0, 5, -46], fundo: .30 }); if (p) j.pontos(m, n); else j.pontos(m, n, true); j.som.toca('boom', .7 + fi * .12); }
    if (!cresce && t > 1.05 && !m.fora) { cresce = true; const v = j.cenario.furaSerra(V(alvo.x, 19, -150), .5); anima(j, .75, k => { v.z = mist(.5, 9.2, curva.sai(k)); v.w = 1; }); }
    for (let i = 0; i < 3; i++) { const a = sorte(6.28), r = sorte(4, 46) * ab; j.fx.brilho.novo({ x: alvo.x + Math.cos(a) * r, y: Math.max(1, alvo.y + Math.sin(a) * r * .7), z: -146, vx: Math.cos(a) * 16, vy: Math.abs(Math.sin(a)) * 16 + 4, vz: -30, d: sorte(.4, .9), t0: sorte(.3, 1), t1: .1, ...j.fx.cor(escolhe(['#ffb14a', '#ff7a2c', '#fff0c8'])), e: .05, k: 1 }); } yield 0;
  }
  j.cena.remove(F.m, B.m); casa.uni.uSil.value = 0; j.cam.position.set(0, 1.7, 0); j.tremor(0); anima(j, .8, k => j.uni.uTinta.value.setRGB(mist(1.12, 1, k), mist(.92, 1, k), mist(.78, 1, k)));
  if (!m.fora) { casa.derruba(6); j.fogo(V(alvo.x - 18, 3, -148), 4); j.fogo(V(alvo.x + 18, 3, -148), 4); for (let i = 0; i < 20; i++) j.fx.poeira(alvo.x + sorte(-42, 42), sorte(1, 10), -147 + sorte(-6, 10), 1, sorte(5, 10), '#6a5f56', { sobe: 3.4, vida: 2.0, a: .7 }); for (let i = 0; i < 60; i++) { const d = sorte(.06, 1), z = -8 - d * 138; j.fx.brilho.novo({ x: mist(o.x, alvo.x, d) + sorte(-1, 1) * 42 * d, y: .1, z, vy: sorte(1, 4), vx: sorte(-1, 1), d: sorte(1.4, 3.4), t0: .05 + .22 * d, t1: .02, ...j.fx.cor('#ff9a3c'), k: 0, a: .9 }); } }
  yield .75; j.som.toca('eco'); for (let i = 0; i < 3; i++) { j.fx.anel(V(alvo.x * 2, 70, -620), FZ, 10, 330 - i * 60, 1.5, '#fff2d8', { esp: .035, a: .42 - i * .12 }); yield .72; }
}

// ================= MIL CORTES =================
function* milcortes(j) {
  const m = j.mira(true), tl = j.telao, casa = j.casa, n0 = casa.caiu; j.maos.faz([[0, 'espAlto', 'alto', .34, 'sai'], [.50, 'espBaixo', 'puxaBaixo', .09, 'entra']]); j.som.toca('carga', .8); for (let t = 0; t < .56; t += j.dt) { j.tremor(.5 * t / .56); j.maos.brilha('#ffce7a', 2.4 * t, -.6, .1); yield 0; }
  j.tremor(0); j.som.toca('madeira', 1.2); j.treme(1.0); j.som.calados = true; tl.u.uLinha.value.set('#fff3d6'); tl.u.uFundo.value.set('#0d0806'); tl.abre('corte');
  for (let t = 0; t < .62; t += j.dt) { tl.u.uGr.value = curva.sai(t / .62); yield 0; } tl.u.uGr.value = 1; j.titulo2('Reino do Cordel'); yield .85; j.hudSome(1); j.maos.faz([[0, 'espDir', 'fora', .22, 'sai']]); yield .25;
  let l = angulos(), i = 0; const N = 17; const H = .5;
  for (let k = 0; k < N; k++) {
    if (!l.length) l = angulos(); const a = l.pop(), d = k < 3 ? sorte(-.06, .06) + tl.u.uHor.value * .5 : sorte(-.34, .34) * (Math.abs(a % 180 - 90) < 40 ? tl.u.uAsp.value : 1) * H * 2; const f = 1 - k / N; tl.corta(a, d, (i & 1 ? 1 : -1) * mist(.012, .034, Math.random()), .0022, { dur: .07, grosso: .010 + .006 * f, risco: .20 }); j.som.toca('corte', mist(.5, 1, f)); j.treme(.28 + .1 * f); j.maos.vai('D', i++ % 2 ? 'espDir' : 'espEsq', .055, 'linear'); j.maos.brilha('#fff0d0', 2.5, -.6, 0); yield mist(.055, .21, f * f);
  }
  j.maos.faz([[.05, 'espBaixo', 'fora', .10, 'sai']]); j.som.toca('risco', .8); yield .46; // tudo parado, já cortado
  // a folha despenca. Atrás dela, a casa e a serra de verdade estão fatiadas do mesmo jeito
  j.som.toca('papel', 1.3); j.som.toca('parte', 1); j.treme(1.5); const cs = [[.35, 8], [-.45, 24], [1.3, 6], [-1.6, 20], [.05, 14]];
  const bloco = new Map(); for (const p of casa.pecas) { if (p.est || p.forte > 90) continue; let id = Math.floor((p.x + 60) / 17) * 64; cs.forEach(([q, c], n) => { if (p.y > c + p.x * q) id += 1 << n; }); if (!bloco.has(id)) bloco.set(id, { v: [sorte(-7, 7), sorte(-1, 5), sorte(-1, 6)], g: sorte(.05, .35), t: sorte(0, .35) }); const b = bloco.get(id); if (Math.random() < .07) casa.some(p); else { p.b = b; } }
  const todas = casa.pecas.filter(p => p.b && !p.est); j.roda((function* () { for (let t = 0; t < .5; t += j.dt) { for (const p of todas) if (!p.est && p.b && t >= p.b.t) { casa.solta(p, [p.b.v[0] + sorte(-.3, .3), p.b.v[1] + sorte(-.3, .3), p.b.v[2] + sorte(-.3, .3)], p.b.g); p.b = null; } yield 0; } for (const p of todas) if (!p.est) casa.solta(p, [0, 0, 1], .3); for (const p of todas) p.b = null; })());
  j.cenario.fatiaSerra(); anima(j, 1.9, k => { j.cenario.uS.uCS.value.w = 9.5 * curva.sai(k); }); uni.uClarao.value = .25;
  for (let i = 0; i < 16; i++) j.fx.poeira(sorte(-42, 42), sorte(2, 26), -146, 1, sorte(4, 8), '#d8cbb2', { sobe: 2, vida: 1.5 }); for (let t = 0; t < 2.0; t += j.dt) { tl.u.uCai.value = .02 + t; yield 0; }
  tl.fecha(); j.hudSome(0); casa.derruba(6); j.som.calados = false; j.pontos(m, casa.caiu - n0, true); m.contou = true; yield .3;
}

// ================= MUNDO AO MEIO =================
function* aomeio(j) {
  const m = j.mira(true), tl = j.telao, casa = j.casa, inc = -.105, alt = 3.7; j.maos.faz([[0, 'espAlto', 'alto', .55, 'dois']]); j.som.toca('vazio', 1.1); j.som.calados = true; const pu = { x: 0, y: 0, z: 0, f: 60, r: .4 };
  for (let t = 0; t < 1.75; t += j.dt) { const k = lim(t / 1.6), p = j.ponta(); pu.x = p.x; pu.y = p.y; pu.z = p.z; pu.f = 40 + 60 * k; const q = 1 - .86 * curva.dois(k); j.uni.uTinta.value.setRGB(q, q, Math.min(1, q * 1.15)); j.tremor(.55 * k); j.maos.brilha('#c3b2ff', 3.2 * k, -.5, .12); for (let i = 0; i < 4; i++) { const a = sorte(-1, 1), r = sorte(12, 70), y = sorte(3, 46); j.fx.brilho.novo({ x: Math.sin(a) * r, y, z: -Math.cos(a) * r, d: 2, t0: .06 + r * .004, t1: .01, ...j.fx.cor(escolhe(['#d9ccff', '#ffffff', '#9f86ff'])), k: 1, e: .018, puxa: pu, a: .8, ar: .8 }); } yield 0; }
  j.hudSome(1); j.tremor(0); j.maos.faz([[0, 'espBaixo', 'puxaBaixo', .10, 'entra']]); j.som.toca('sopro', 1.4); yield .09;
  // tudo preto: só as mãos e um risco de luz
  tl.u.uFundo.value.set('#000000'); tl.u.uLinha.value.set('#e9e0ff'); tl.abre('corte'); tl.u.uEsc.value = 1; j.fx.limpa(); j.uni.uTinta.value.setRGB(1, 1, 1); j.luzMao(.10); const la = Math.atan(inc) / G; yield .55;
  const h = V(0, 1.7 + Math.tan(alt * G) * 150, -150).project(j.cam).y * .5 * Math.cos(la * G); j.som.toca('risco'); tl.risca(la, h, .0055, 1.25); if (tl.riscos.at(-1)) { tl.riscos.at(-1).a = la * G; tl.riscos.at(-1).d = h; } yield 1.05;
  // o mundo volta, já partido
  j.som.toca('parte', 1.3); j.luzMao(1); tl.u.uEsc.value = 0; j.treme(.9); tl.corta(la, h, .10, .0035, { so: 1, dur: .95, grosso: .016, risco: .9 }); if (tl.riscos.at(-1)) { tl.riscos.at(-1).a = la * G; tl.riscos.at(-1).d = h; } j.lento(.55, .8); yield .62;
  // agora é de verdade: serra, árvores e casarão deslizam no mesmo corte
  uni.uClarao.value = .5; j.som.toca('boom', 1.4); j.treme(2); tl.fecha(); j.cenario.cortaSerra(alt, inc * 100); const n0 = casa.caiu; casa.corta(1.7 + Math.tan(alt * G) * 150, inc); anima(j, 2.6, k => { const s = j.cenario.uS.uCS.value, q = curva.dois(k); s.z = 1.6 + 8.5 * q; s.w = -.17 - 1.7 * q; });
  for (let i = 0; i < 34; i++) { const x = sorte(-95, 95), y = 11.4 + x * inc; j.fx.poeira(x, Math.max(1, y), -146, 1, sorte(4, 8), '#b9b0c8', { vel: 3, sobe: 1.4, vida: 1.6 }); j.fx.faisca(V(x * .45, 11.4 + x * .45 * inc, -147), 2, { cor: '#dccfff', vel: 14, vida: 1, tam: .2 }); }
  const f = j.fx.fita({ larg: () => 1.6, cor: '#e6dcff', a: 1.2, nuc: .45 }); f.pts = Array.from({ length: 24 }, (_, i) => { const x = mist(-130, 130, i / 23); return V(x, 11.4 + x * inc, -146.6); }); f.some = 1.6; j.pontos(m, 400); j.hudSome(0); yield 1.9;
  // a metade de baixo aguenta um instante e cede
  j.casa.derruba(3); j.som.toca('queda', 1); yield .5; j.acerta(m, V(0, 6, -153), 44, 9, { achata: 1.5, dir: [0, 2, 1], som: 1.1 }); for (let i = 0; i < 9; i++) j.fx.explosao(V(sorte(-38, 38), sorte(2, 10), -147), sorte(4, 7), { cor: '#cdb8ff', luz: '#b8a0ff', n: 1, anel: 0, fumaca: '#6d6680' }); j.pontos(m, Math.max(0, casa.caiu - n0 - 400), true); j.cenario.sopro(0, -150, 2.2); yield 1.2; j.som.calados = false;
}

// ================= APAGA TUDO =================
let capa = null;
function borracha() {
  capa ||= tela(1024, 512, (c, w, h) => { c.fillStyle = '#1b4cc4'; c.fillRect(0, 0, w, h); c.fillStyle = '#fbfaf6'; c.fillRect(0, h * .74, w, h * .06); c.fillStyle = '#c9411a'; c.fillRect(0, h * .80, w, h * .20); c.fillStyle = '#ffc83d'; c.fillRect(0, 0, w, h * .07); c.fillStyle = '#fbfaf6'; c.font = '400 190px "Permanent Marker","Arial Black",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('NO GRITO', w / 2, h * .43, w * .92); });
  const g = new T.Group(), luz = 'float l2=.52+.62*max(dot(n,normalize(vec3(.55,.62,.56))),0.)+.12*n.y;'; const mt = (frag, tx) => new T.ShaderMaterial({ uniforms: { t: { value: tx || null }, uT: uni.uT }, toneMapped: false, vertexShader: 'varying vec3 vN,vO;varying vec2 vU;void main(){vN=normalize(mat3(modelMatrix)*normal);vO=position;vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D t;uniform float uT;varying vec3 vN,vO;varying vec2 vU;${RUIDO}void main(){vec3 n=normalize(vN);${luz}vec3 c;${frag}gl_FragColor=vec4(pow(c*l2,vec3(1.)),1.);}` });
  const corpo = new T.Mesh(new RoundedBoxGeometry(26, 12, 9, 6, 1.7), mt('float s=smoothstep(-6.4,-13.2,vO.x+vO.y*.45+(fbm(vO.xy*.5)-.5)*3.);c=mix(vec3(.97,.965,.94),vec3(.42,.43,.47),s*.62);c*=.95+.08*fbm(vO.xy*.8+vO.z);c-=.10*s*vn(vO.xy*vec2(3.,9.));')); g.add(corpo);
  const luva = new T.Mesh(new RoundedBoxGeometry(17.5, 12.5, 9.5, 5, 1.2), mt('vec2 u=vec2((vO.x+8.75)/17.5,(vO.y+6.25)/12.5);c=abs(n.z)>.45?pow(texture2D(t,n.z<0.?vec2(1.-u.x,u.y):u).rgb,vec3(1./2.2)):vO.y<-3.8?vec3(.79,.255,.10):vec3(.106,.30,.77);c*=.95+.08*vn(vO.xy*2.);c*=1.-.35*smoothstep(-8.0,-8.7,vO.x);', capa)); luva.position.x = 5.2; g.add(luva); return g;
}
function* apagatudo(j) {
  const m = j.mira(true), tl = j.telao, casa = j.casa, n0 = casa.caiu; j.maos.faz([[0, 'varA', null, .25, 'sai']]); j.som.toca('cristal'); tl.abre('borracha'); j.som.calados = true;
  const R = 13, l = [[-64, 44], [66, 40], [66, 24], [-66, 22], [-66, 6], [66, 5]], P = tl.b.uP.value; let c = 0, T0 = .55; const VEL = 172; const cam = [[T0, V(l[0][0], l[0][1], 0)]]; l.forEach(([x, y], i) => { if (i) { c += Math.hypot(x - l[i - 1][0], y - l[i - 1][1]) / VEL; cam.push([T0 + c, V(x, y, 0)]); } P[i].set(x, y, T0 + c); }); for (let i = l.length; i < 16; i++) P[i].set(0, -400, 1e6); tl.b.uN.value = l.length; tl.b.uLarg.value = R; tl.b.uQuando.value = 0; tl.b.uVolta.value = 0; const FIM = T0 + c;
  const g = borracha(); tl.frente.add(g); const onde = t => { for (let i = 1; i < cam.length; i++) if (t <= cam[i][0]) { const k = lim((t - cam[i - 1][0]) / (cam[i][0] - cam[i - 1][0])); return cam[i - 1][1].clone().lerp(cam[i][1], k); } return cam.at(-1)[1].clone(); };
  // farelo de borracha
  const nF = 220, far = new T.InstancedMesh(new T.CapsuleGeometry(.20, .9, 3, 6), new T.MeshBasicMaterial({ toneMapped: false }), nF), fl = Array.from({ length: nF }, () => ({ v: 0, p: V(0, -99, 0), w: V(), r: new T.Euler(), s: 1 })), mx = new T.Matrix4(), qt = new T.Quaternion(), ce = V(); for (let i = 0; i < nF; i++) far.setColorAt(i, new T.Color(escolhe(['#8f919b', '#b9bac2', '#d9d9dc', '#6f7280', '#c9411a', '#1b4cc4']))); far.frustumCulled = false; tl.frente.add(far); let fi = 0;
  const alvo = casa.pecas.filter(p => !p.est && p.forte < 90).map(p => { let h = 1e6; for (let i = 0; i + 1 < l.length; i++) { const a = P[i], b = P[i + 1], X = p.x / -p.z * 150, Y = (p.y - 1.7) / -p.z * 150 + 1.7, dx = b.x - a.x, dy = b.y - a.y, k = lim(((X - a.x) * dx + (Y - a.y) * dy) / (dx * dx + dy * dy)); if (Math.hypot(X - a.x - dx * k, Y - a.y - dy * k) < R) h = Math.min(h, mist(a.z, b.z, k)); } return { p, h: h + 1.0 }; }).sort((a, b) => a.h - b.h); let ai = 0, vira = -1, seg = -1, furou = false; const ant = V(-110, 80, 0);
  for (let t = 0; t < FIM + 1.45; t += j.dt) {
    tl.b.uQuando.value = t; const ent = curva.sai(lim(t / T0)), p = t < T0 ? V(-150, 104, 0).lerp(cam[0][1], ent) : onde(t); const sai = curva.entra(lim((t - FIM) / .5)); p.x += sai * 90; p.y += sai * 40; const s = cam.findIndex(c => t < c[0]); const an = t > T0 && t < FIM; const tr = an ? Math.sin(t * 58) * 1.3 : 0; const e = 126 / 150; g.position.set(p.x * e, 1.7 + (p.y - 1.7 + 4 + tr) * e, -126); const vx = lim((p.x - ant.x) / Math.max(j.dt, .004) / 172, -1, 1); ant.lerp(p, .5); g.rotation.set(.18 + tr * .02, -.34 - vx * .16, -.62 + vx * .30 + tr * .014);
    if (an && s !== seg) { seg = s; j.maos.vai('D', s % 2 ? 'varDir' : 'varEsq', .55, 'dois'); } if (an && Math.floor(t * 9) !== vira) { vira = Math.floor(t * 9); j.som.toca('esfrega', .9); j.treme(.16); }
    j.maos.A.varinha.brilho(2 + Math.sin(t * 30)); if (an) for (let i = 0; i < 5; i++) { const f = fl[fi = (fi + 1) % nF]; f.v = 1; f.p.copy(g.position).add(V(sorte(-11, 2), sorte(-9, -2), sorte(2, 6))); f.w.set(-vx * sorte(8, 34) + sorte(-6, 6), sorte(2, 18), sorte(2, 16)); f.r.set(sorte(6), sorte(6), sorte(6)); f.s = sorte(.5, 1.5); }
    fl.forEach((f, i) => { if (f.v) { f.w.y -= 34 * j.dt; f.p.addScaledVector(f.w, j.dt); f.r.x += j.dt * 6; f.r.z += j.dt * 4; if (f.p.y < .3) { f.p.y = .3; f.w.multiplyScalar(.3); f.w.y = 0; } } mx.compose(f.p, qt.setFromEuler(f.r), ce.setScalar(f.s)); far.setMatrixAt(i, mx); }); far.instanceMatrix.needsUpdate = true;
    while (ai < alvo.length && alvo[ai].h < t) casa.some(alvo[ai++].p); if (!furou && t > FIM + .5) { furou = true; j.cenario.jardim.visible = false; for (const az of [-16, 0, 16]) { const v = j.cenario.furaSerra(V(Math.tan(az * G) * 150, 13, -150), 11.5); v.w = 0; } } yield 0;
  }
  while (ai < alvo.length) casa.some(alvo[ai++].p); j.som.toca('papel', .6); for (let t = 0; t < .9; t += j.dt) { tl.b.uVolta.value = curva.dois(t / .9); yield 0; } tl.fecha(); far.dispose(); casa.derruba(6); j.som.calados = false; j.pontos(m, casa.caiu - n0, true); yield .2;
}

// ================= JESUS =================
let figT = null; export const figuraTex = () => (figT ||= carregaTex('img/jesus.webp'));
// luz viva em volta: raios que giram devagar, auréola e a figura dentro
export function descida(j) {
  const g = new T.Group(), u = { uT: uni.uT, uA: { value: 0 }, uB: { value: 1 }, t: { value: figuraTex() }, f: { value: carregaTex('img/fumaca.webp') } };
  const raios = new T.Mesh(plano(330, 330), new T.ShaderMaterial({ ...pre, uniforms: u, vertexShader: VUV, fragmentShader: `uniform float uT,uA,uB;varying vec2 v;${RUIDO}void main(){vec2 p=v-vec2(0.,.045);float r=length(p*vec2(1.12,1.)),a=atan(p.y,p.x);vec2 w=vec2(cos(a),sin(a));float ra=pow(vn(w*5.5+uT*.05),1.7)*.9+pow(vn(w*15.-uT*.07),2.)*.8;float q=length(p*vec2(1.40,1.));float man=smoothstep(.40,.10,q);vec3 fu=mix(vec3(.93,.60,.20),vec3(.86,.47,.13),smoothstep(.0,.26,q));vec3 c=fu*man*.96+vec3(1.,.80,.42)*ra*exp(-r*2.7)*smoothstep(.10,.27,r)*1.05;float an=exp(-pow((q-.262)*75.,2.))*.75+exp(-pow((q-.285)*150.,2.))*.4;c+=vec3(1.,.88,.56)*an;c+=vec3(1.,.90,.62)*ra*man*.34;float bo=smoothstep(1.,.6,r);c=mix(c,vec3(1.,.98,.90),clamp(uB-1.,0.,1.)*exp(-r*2.));gl_FragColor=vec4(c*uA*bo,clamp(man*.96+exp(-r*4.)*.3,0.,.97)*uA*bo);}` })); raios.position.z = -3; g.add(raios);
  const fig = new T.Mesh(plano(58, 58 * 742 / 640), new T.ShaderMaterial({ ...pre, uniforms: u, vertexShader: 'varying vec2 v;uniform float uT;void main(){v=uv;vec3 p=position;float k=smoothstep(.55,0.,uv.y);p.x+=sin(uT*1.1+uv.y*6.)*.55*k;p.z+=cos(uT*.9)*.2;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: `uniform sampler2D t;uniform float uT,uA,uB;varying vec2 v;void main(){vec4 c=texture2D(t,v);vec3 k=c.rgb*vec3(1.08,1.01,.90)*1.05;vec2 q=(v-vec2(.5,.832))*vec2(1.,1.16);float ro=exp(-dot(q,q)*420.);k=mix(k,vec3(1.,.975,.89),clamp(ro*1.30,0.,1.));k*=.90+.12*v.y;k=mix(k,vec3(1.,.97,.88),clamp(uB-1.,0.,1.));float a=c.a*uA;float br=exp(-dot(q,q)*150.)*.62*uA;gl_FragColor=vec4(k*a+vec3(1.,.94,.76)*br*(1.-a*.4),clamp(a+br*.6,0.,1.));}` })); g.add(fig);
  // nuvens debaixo dos pés e abrindo para os lados
  const N = 46, a = new Float32Array(N * 4), b = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const l = i / (N - 1) * 2 - 1, x = Math.sign(l) * Math.abs(l) ** 1.25 * 92; const h = -31 + Math.abs(x) * .13 + sorte(-5, 5) - (Math.abs(x) < 26 ? 5 : 0); a.set([x + sorte(-5, 5), h, i % 3 ? 3 + sorte(0, 5) : -6, sorte(13, 25) * (1.15 - Math.abs(l) * .3)], i * 4); b.set([i % 8, sorte(6.28), sorte(.6, 1.1), Math.random()], i * 4); }
  const ng = new T.InstancedBufferGeometry(); ng.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); ng.setIndex([0, 1, 2, 0, 2, 3]); ng.setAttribute('a', new T.InstancedBufferAttribute(a, 4)); ng.setAttribute('b', new T.InstancedBufferAttribute(b, 4)); ng.instanceCount = N;
  const nuv = new T.Mesh(ng, new T.ShaderMaterial({ ...pre, uniforms: u, vertexShader: 'attribute vec4 a,b;uniform float uT;varying vec2 v,vP;varying vec4 vB;void main(){float r=b.y+uT*(b.w-.5)*.16;v=position.xy;vB=b;vec2 q=mat2(cos(r),sin(r),-sin(r),cos(r))*position.xy*a.w;vec3 p=vec3(a.xy+q+vec2(sin(uT*.35+b.w*9.)*2.,sin(uT*.5+b.w*5.)*1.2),a.z);vP=p.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'uniform sampler2D f;uniform float uA,uB;varying vec2 v,vP;varying vec4 vB;void main(){float k=vB.x;vec2 c=vec2(mod(k,4.),floor(k/4.)),u=v*.5+.5;vec4 s=texture2D(f,vec2((c.x+u.x)/4.,1.-(c.y+1.-u.y)/2.));float l=dot(s.rgb,vec3(.333));float lu=exp(-length((vP-vec2(0.,-8.))*vec2(.016,.030)));vec3 co=mix(vec3(.80,.62,.58),vec3(1.,.965,.90),smoothstep(.25,.80,l+lu*.35));co=mix(co,vec3(1.,.90,.66),lu*.55);float al=s.a*uA*.92;gl_FragColor=vec4(co*al,al);}' })); nuv.frustumCulled = false; nuv.renderOrder = 1; g.add(nuv);
  // milhares e milhares: luzes com asas em dois coros
  const M = 120, c = new Float32Array(M * 4); for (let i = 0; i < M; i++) { const s = i & 1 ? 1 : -1, f = (i >> 1) / (M / 2), fi = (i >> 1) % 5; c.set([s * (48 + fi * 15 + f * 62), 4 + fi * 15 + Math.sin(f * 9) * 5 + f * 20 - fi * 3, -20 - fi * 9, sorte(5.0, 8.2)], i * 4); } const mg = new T.InstancedBufferGeometry(); mg.setAttribute('position', ng.attributes.position); mg.setIndex([0, 1, 2, 0, 2, 3]); mg.setAttribute('c', new T.InstancedBufferAttribute(c, 4)); mg.instanceCount = M;
  const uC = { value: 0 }; const coro = new T.Mesh(mg, new T.ShaderMaterial({ ...pre, uniforms: { ...u, uC }, vertexShader: 'attribute vec4 c;uniform float uT,uC;varying vec2 v;varying float vS,vK;void main(){v=position.xy;vS=fract(c.x*.37+c.y*.71);vK=smoothstep(vS*.7,vS*.7+.3,uC);vec3 p=c.xyz+vec3(0.,sin(uT*1.3+vS*20.)*1.2+(1.-vK)*26.,0.);p.xy+=position.xy*c.w;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float uT,uA;varying vec2 v;varying float vS,vK;void main(){vec2 p=v;p.x=abs(p.x);float co=exp(-(p.x*p.x*90.+pow(p.y+.18,2.)*7.5)),ca=exp(-dot(v-vec2(0.,.36),v-vec2(0.,.36))*160.);float ba=sin(uT*2.2+vS*20.)*.08;vec2 w=p-vec2(.10,.10);w=mat2(cos(.75+ba),-sin(.75+ba),sin(.75+ba),cos(.75+ba))*w;float as=exp(-(pow(w.y*5.2-w.x*w.x*1.6,2.)*1.7+pow(max(w.x-.40,0.)*5.,2.)))*smoothstep(-.05,.12,w.x)*smoothstep(.88,.3,w.x);float e=co*.95+ca*1.2+as*.62;e*=smoothstep(1.,.7,length(v))*vK*uA*(.8+.2*sin(uT*3.+vS*30.));gl_FragColor=vec4(vec3(1.,.93,.74)*e,clamp(e*.55,0.,.9));}' })); coro.frustumCulled = false; coro.renderOrder = -1; g.add(coro);
  raios.renderOrder = -3; fig.renderOrder = 0; for (const o of [raios, fig, nuv, coro]) { o.renderOrder -= 2; o.frustumCulled = false; } raios.renderOrder = -3.5; coro.renderOrder = -3.2; fig.renderOrder = -2.6; nuv.renderOrder = -2.4; j.cena.add(g); return { g, u, uC };
}
// o livro que se abre
function livro(j) {
  const g = new T.Group(), u = { uT: uni.uT, uA: { value: 0 } }, folhas = []; const pg = () => { const p = plano(17, 23), q = p.attributes.position; p.dispose(); const n = new T.PlaneGeometry(17, 23, 16, 1); n.translate(8.5, 0, 0); return n; };
  for (let i = 0; i < 8; i++) { const w = { value: 0 }; const mt = new T.ShaderMaterial({ ...pre, side: T.DoubleSide, uniforms: { ...u, uG: w }, vertexShader: 'uniform float uG;varying vec2 v;varying float vL;void main(){v=uv;float x=position.x/17.;float a=uG*3.14159;float cu=sin(a)*.9;float th=a+cu*x*.9*(uG<.5?1.:-1.);vec3 p=vec3(cos(th)*position.x,position.y,sin(th)*position.x+sin(x*3.14159)*1.1);vL=.93+.12*cos(th);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: `uniform float uA;varying vec2 v;varying float vL;${RUIDO}void main(){vec3 c=mix(vec3(1.,.95,.80),vec3(.98,.84,.55),pow(abs(v.x-.5)*2.,3.)*.6);float l=step(.10,v.x)*step(v.x,.90)*step(.08,v.y)*step(v.y,.92)*smoothstep(.40,.5,abs(fract(v.y*15.)-.5)*1.6)*step(.24,vn(vec2(v.x*34.,floor(v.y*15.)*7.)));c=mix(c,vec3(.80,.50,.14),l*.60);c*=.35+.65*abs(vL)*1.08;float a=uA*.96;gl_FragColor=vec4(c*a,a);}` }); const f = new T.Mesh(pg(), mt); f.renderOrder = -2 + i * .01; f.frustumCulled = false; g.add(f); folhas.push(w); }
  const br = new T.Mesh(plano(120, 90), new T.ShaderMaterial({ ...pre, uniforms: u, vertexShader: VUV, fragmentShader: 'uniform float uA;varying vec2 v;void main(){float r=length(v*vec2(1.,1.2));gl_FragColor=vec4(vec3(1.,.82,.44)*exp(-r*4.2)*uA*.85*smoothstep(1.,.6,r),0.);}' })); br.position.z = -2; br.renderOrder = -2.2; g.add(br); j.cena.add(g); return { g, u, folhas };
}
function* jesus(j) {
  const casa = j.casa, m = j.mira(true), S = j.cenario.uS; m.contou = true; j.livre = true; j.som.calados = true; j.maos.faz([[.3, 'repouso', 'repouso', .6, 'dois'], [1.6, 'recebe', 'recebe', 1.6, 'dois'], [5.0, 'rezaBaixa', 'rezaBaixa', 1.4, 'dois']]);
  // o sol escurece e o vento para
  const n0 = uni.uNoite.value; for (let t = 0; t < 1.5; t += j.dt) { const k = curva.dois(t / 1.5); uni.uNoite.value = n0 * (1 - k); j.uni.uTinta.value.setRGB(mist(1, .50, k), mist(1, .46, k), mist(1, .58, k)); yield 0; } j.hudSome(1); j.som.toca('trombeta'); j.treme(.4); j.olha(0, .285, 3.2);
  const D = descida(j), y1 = 108; D.g.position.set(0, 260, -230); const est = 26; let ei = 0, lv = null, i = 0, cai = null, disse = 0; const cor = () => escolhe(['#fff4d8', '#ffe2a0', '#ffffff']);
  for (let t = 0; t < 14.2; t += j.dt) {
    const ab = curva.dois(lim(t / 4.6)), de = curva.dois(lim((t - .8) / 5.4)); S.uAbre.value = ab; const cl = suave(.4, 5, t); j.uni.uTinta.value.setRGB(mist(.50, 1.06, cl), mist(.46, 1.0, cl), mist(.58, .92, cl)); uni.uLuz.value = .62 * cl + 1.1 * suave(10.6, 13.4, t);
    D.u.uA.value = suave(.8, 2.6, t) * (1 - suave(13.0, 14.1, t)); D.g.position.y = mist(262, y1, de) + Math.sin(t * .7) * .8; D.g.scale.setScalar(mist(1.0, 1.30, de)); D.uC.value = suave(3.2, 7.0, t); D.u.uB.value = 1 + 1.0 * suave(11.4, 13.4, t); D.g.lookAt(j.olho.x, D.g.position.y - (D.g.position.y - 1.7) * .30, j.olho.z); j.maos.brilha('#ffe3a8', 2.9 * cl, -.7, .22);
    // as estrelas caem
    if (ei < est && t > ei * .085) { ei++; const a = sorte(-1, 1), R = 520; j.fx.brilho.novo({ x: Math.sin(a) * R, y: sorte(210, 360), z: -Math.cos(a) * R, vx: sorte(-50, 50), vy: -sorte(150, 230), vz: 0, d: sorte(1.0, 1.7), t0: sorte(1.6, 3.2), t1: .5, ...j.fx.cor(cor()), k: 1, e: .10, a: 1 }); }
    if (Math.random() < .9) { const a = sorte(6.28), r = sorte(16, 105); j.fx.brilho.novo({ x: Math.cos(a) * r, y: D.g.position.y + Math.sin(a) * r * .55, z: -215, vy: -.8, d: sorte(1.4, 3), t0: sorte(.3, 1), t1: .2, ...j.fx.cor(cor()), a: .75 * D.u.uA.value, ent: .3 }); }
    if (t > 1.9 && disse < 1) { disse = 1; j.som.toca('coro'); } if (t > 5.7 && disse < 2) { disse = 2; j.titulo3('Eis que vem com as nuvens, e todo o olho o verá', 'Apocalipse 1.7'); j.cenario.sopro(0, -150, 2.4); j.som.toca('sinos'); }
    // o livro se abre
    if (t > 7.6 && !lv) { lv = livro(j); lv.g.position.set(0, 27, -138); lv.g.scale.setScalar(1.05); lv.g.rotation.x = -.42; j.som.toca('metais'); } if (lv) { const q = t - 7.6; lv.u.uA.value = suave(0, .9, q) * (1 - suave(3.9, 4.9, q)); lv.g.position.y = 27 + 7 * suave(0, 1.8, q); lv.folhas.forEach((w, n) => { w.value = n === 0 ? 0 : n === 7 ? 1 : curva.dois(lim((q - .35 - n * .30) / .85)); }); if (n1(q, 1.2) && !lv.d) { lv.d = 1; j.titulo3('E abriram-se os livros', 'Apocalipse 20.12'); } }
    // montes afundam, casarão vira luz
    if (t > 8.4) { const q = t - 8.4; S.uSerra.value.x = curva.entra(lim(q / 4.2)); S.uSerra.value.y = lim(q / .6) * (1 - lim((q - 3.6) / .8)); j.treme(.30 * lim(q / .8)); if (!cai) { cai = casa.pecas.filter(p => !p.est && p.forte < 90).sort((a, b) => b.y - a.y); casa.g.set(0, 3.0, 0); j.som.toca('raiz', 1); } const n = Math.floor(cai.length * curva.dois(lim(q / 3.6))); for (; i < n; i++) { const p = cai[i]; if (Math.random() < .4) casa.solta(p, [p.x * .05, sorte(1, 5), sorte(0, 4)], .6); else casa.some(p); if (i % 6 === 0) j.fx.brilho.novo({ x: p.x, y: p.y, z: p.z + 1, vx: sorte(-1, 1), vy: sorte(3, 9), d: sorte(1.2, 2.4), t0: .55, t1: .1, ...j.fx.cor('#ffe6ac'), a: 1 }); } if (Math.random() < .10) j.som.toca('queda', .7); }
    uni.uClarao.value = Math.max(0, suave(11.9, 14.0, t) * 1.05); yield 0;
  }
  j.fim({ t: 'Jesus voltou', v: 'Eis que vem com as nuvens, e todo o olho o verá.', r: 'Apocalipse 1.7', c: 'luz' }); while (true) { uni.uClarao.value = 1.05; yield 0; }
}
const n1 = (q, a) => q > a;

// ---------- lista ----------
export const gigantes = Gp => ({
  feixao: Gp('feixao', 'maos', 'Feixão de Luz', ['feixao de luz', 'feixe de luz', 'feijao de luz', 'feixao', 'feixe', 'feijao', 'fecha o de luz', 'golpe de luz', 'bafao'], 88, 5, 'O grito engole o casarão, queima o gramado e fura a montanha', feixao),
  apagatudo: Gp('apagatudo', 'varinha', 'Apaga Tudo', ['apaga tudo', 'apague tudo', 'paga tudo', 'apagar tudo', 'apagao'], 78, 5, 'Uma borracha do tamanho de um prédio apaga casa, mato e montanha', apagatudo),
  milcortes: Gp('milcortes', 'faca', 'Mil Cortes', ['mil cortes', 'mil corte', 'mio cortes', 'mil cartas', 'mil cores', 'picotao'], 82, 5, 'O mundo vira gravura de cordel e é cortado em todas as direções', milcortes),
  aomeio: Gp('ultima', 'eclipse', 'Mundo ao Meio', ['mundo ao meio', 'o mundo ao meio', 'mundo no meio', 'mundo meio', 'ultima noite', 'a ultima noite', 'ultimo noite', 'escuridao'], 80, 5, 'Tudo apaga, um risco de luz passa e o mundo volta partido', aomeio, { noite: 1 }),
  jesus: Gp('jesus', 'especial', 'Jesus', ['jesus', 'jesus cristo', 'gesus', 'jezus', 'meu jesus', 'senhor jesus', 'volta jesus'], 0, 5, 'Código mestre: ele desce do céu, vem o juízo final e o jogo acaba', jesus, { mestre: 1 }),
});
