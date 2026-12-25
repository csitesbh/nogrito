// No Grito: laço principal, controles, placar e modos de jogo.
import * as T from 'three';
import { V, lim, mist, sorte, curva, suave, Roteiros, atualizaLuzes, acende, RUIDO, LUZGL } from './util.js';
import { Cenario, uni, NOITEGL } from './cenario.js';
import { Casarao, RELOGIO } from './casarao.js';
import { Efeitos } from './efeitos.js';
import { Maos } from './maos.js';
import { GOLPES, ARMAS, fogos } from './golpes.js';
import { Som } from './som.js';
import { Voz } from './voz.js';
import { Telao } from './telao.js';
import { figuraTex } from './gigantes.js';

const $ = i => document.getElementById(i);
const movel = matchMedia('(pointer:coarse)').matches; const teste = location.hash === '#teste';
const guarda = { le(k, p) { try { return JSON.parse(localStorage.getItem('nogrito.' + k)) ?? p; } catch { return p; } }, poe(k, v) { try { localStorage.setItem('nogrito.' + k, JSON.stringify(v)); } catch { /* sem armazenamento */ } } };
const op = Object.assign({ som: true, tremor: true, dicas: true }, guarda.le('op', {}));

const r = new T.WebGLRenderer({ canvas: $('tela'), antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: teste });
r.autoClear = false; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.02;
const q = { movel, capim: movel ? 2600 : 6500 };
const cena = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .05, 3200); cam.position.set(0, 1.7, 0); cam.rotation.order = 'YXZ';
const cenario = new Cenario(cena, q), fx = new Efeitos(cena, q), som = new Som(), casa = new Casarao(cena, fx, som), maos = new Maos(r, q), rot = new Roteiros(), telao = new Telao(r, q);
const palco = new T.Group(), palcoV = new T.Group(); cena.add(palco); maos.cena.add(palcoV); // tudo que um golpe põe no mundo mora aqui, para limpar de uma vez
const porId = Object.fromEntries(GOLPES.map(g => [g.id, g]));

// ---------- estado ----------
const S = { modo: null, jogando: false, pausa: false, arma: 'maos', golpe: {}, pontos: 0, combo: 1, comboT: 0, ultimos: [], folego: 100, tempo: 0, tiros: 0, certos: 0, somaP: 0, usados: {}, ocupado: null, fila: null, caida: 0, vez: 0, placar: [] };
const look = { y: 0, p: .06, vy: 0, vp: 0, ay: 0, ap: .06, auto: null }; let ks = 1, escala = 1, escT = 0, tremeA = 0, zoomA = 0, zoomT = 0, zoomD = 1, zoomF = 1, t = 0, dtJ = 0;

const j = {
  cena: palco, vista: palcoV, telao, cam, casa, fx, maos, som, cenario, uni, olho: cam.position, dt: 0, noite: 0, dobro: false, livre: false,
  roda: g => rot.roda(g),
  dir: () => V(0, 0, -1).applyQuaternion(cam.quaternion),
  daVista: p => V(p.x * ks, p.y * ks, p.z).applyQuaternion(cam.quaternion).add(cam.position),
  boca: (z = .8) => V(0, -.17 * z, -z).applyQuaternion(cam.quaternion).add(cam.position),
  ponta: () => j.daVista(maos.pontaArma()),
  mira(zona) {
    const o = cam.position, d = V(0, 0, -1).applyQuaternion(cam.quaternion); let p, fora = true, prec = 0;
    if (d.z < -.05) { const k = (-148.6 - o.z) / d.z; p = o.clone().addScaledVector(d, k); const ax = Math.abs(p.x), topo = ax < 6.4 ? 42 : ax < 10.6 ? 20.4 : ax < 41.4 ? mist(22.4, 15.4, lim((ax - 31) / 10.4)) : -1; if (p.y > -.5 && p.y < topo + .6) { fora = false; prec = lim(1 - (p.distanceTo(RELOGIO) - 2.4) / 46); p.y = Math.max(.6, p.y); } }
    if (fora) { if (d.y < -.012) { const k = -o.y / d.y; p = o.clone().addScaledVector(d, Math.min(k, 420)); if (p.z < -170) p = o.clone().addScaledVector(d, 175 / -d.z); } else p = o.clone().addScaledVector(d, 420); }
    if (zona) { const x = -d.x / d.z * 150; fora = Math.abs(x) > 47; const y = lim(p.z < -140 && p.z > -156 ? p.y : 12, 2, 40); prec = lim(1 - Math.abs(x) / 47); p = V(lim(x, -46, 46), y, -148.6); }
    return { p, fora, prec, dir: d, zona, contou: false };
  },
  acerta(m, p, R, F, o = {}) {
    const vidro = casa.uni.uVidro.value > .5; let n = o.extra || 0; const perto = !m.fora;
    if (perto) n += casa.explode(p, vidro && o.primeiro ? R * 1.35 : R, F, o);
    if (o.tam) { const e = p.clone(); e.z += 2.5; if (!perto && p.y > 40) { fx.luz(p, o.tam * 2, o.cor || '#fff', .3, .6); } else fx.explosao(e, o.tam, { cor: o.cor, luz: o.luz || o.cor, fumaca: o.fumaca, n: o.tam > 4 ? 3 : 1, anel: o.tam > 3 ? 1 : 0 }); if (perto) for (let i = 0; i < Math.min(9, R * .6); i++) fx.poeira(p.x + sorte(-R, R) * .7, Math.max(.6, p.y + sorte(-R, R) * .5), -146.5, 1, 1.4 + R * .22); }
    if (o.som !== 0) som.toca('boom', (o.som ?? 1) * lim(R / 12, .3, 1.25)); if (o.tam) j.treme(lim(R / 16, .1, 1.2) * (o.som ?? 1));
    if (vidro && o.primeiro && perto) { som.toca('vidro', 1.2); casa.uni.uVidro.value = 0; j.dobro = false; for (let i = 0; i < 90; i++) { const x = p.x + sorte(-R, R) * 1.4, y = Math.max(1, p.y + sorte(-R, R)); casa.lasca(x, y, -147, [sorte(-12, 12), sorte(0, 14), sorte(4, 22)], [.72, .90, 1], sorte(.2, .6)); if (i < 40) fx.faisca(V(x, y, -146), 1, { cor: '#dff6ff', vel: 9, k: 2, tam: .6, tam1: .1, vida: 1.2, estica: 0 }); } n = Math.round(n * 2); }
    if (o.primeiro) j.pontos(m, n, false, o.triplo ? 3 : vidro ? 2 : 1); else if (n) S.pontos += n * 2 * S.combo; if (o.primeiro && perto && zoomT <= 0) j.zoom(1.18, 1.0); return n;
  },
  pontos(m, n, forca, vezes = 1) {
    if (m.contou && !forca) { S.pontos += n * 2 * S.combo; return; } const novo = !m.contou; m.contou = true; if (!S.modo) return;
    if (novo) S.tiros++;
    if (m.fora) { S.pontos = Math.max(0, S.pontos - 50); S.combo = 1; som.toca('erro'); aviso('Errou! −50', 'ruim'); if (navigator.vibrate) navigator.vibrate(60); hud(); return; }
    if (novo) { S.certos++; S.somaP += m.prec; } const base = Math.round((10 + 90 * m.prec ** 1.4) * vezes) + n * 2, g = base * S.combo; S.pontos += g; const txt = vezes === 3 ? 'No relógio! ×3' : m.prec > .97 && !m.zona ? 'Na mosca!' : m.prec > .72 ? 'Certeiro' : m.prec > .35 ? 'Pegou' : 'De raspão'; aviso(`${txt} +${g.toLocaleString('pt-BR')}`, m.prec > .72 ? 'otimo' : 'bom'); som.toca(m.prec > .9 ? 'mosca' : 'acerto'); if (navigator.vibrate) navigator.vibrate(35); hud();
  },
  treme(a) { if (op.tremor) tremeA = Math.min(2.2, Math.max(tremeA, a)); }, tremor(a) { maos.tremor = a; },
  lento(e, d) { escala = e; escT = d; }, zoom(f, d) { zoomF = f; zoomD = zoomT = d; },
  titulo2(s, b) { const e = $('sub'); e.textContent = s; e.classList.remove('vai'); e.classList.toggle('chao', !!b); void e.offsetWidth; e.classList.add('vai'); },
  olha(y, p, d) { look.auto = { y0: look.y, p0: look.p, y, p, d, t: 0 }; },
  bolha(p) { fx.brilho.novo({ x: p.x + sorte(-2, 2), y: p.y, z: p.z + sorte(0, 3), vy: sorte(4, 10), vx: sorte(-.6, .6), d: sorte(1.4, 3), t0: sorte(.15, .5), t1: sorte(.4, .8), cr: .45, cg: .85, cb: .9, k: 3, a: .5 }); },
  bolhas(n) { for (let i = 0; i < n; i++) { const p = j.daVista(V(sorte(-.5, .5), -.35, sorte(-1.8, -.8))); fx.brilho.novo({ x: p.x, y: p.y, z: p.z, vy: sorte(.3, .8), d: sorte(1, 2), t0: sorte(.006, .02), t1: .024, cr: .5, cg: .85, cb: .9, k: 3, a: .5 }); } },
  pedras(p, n, s = 1) { for (let i = 0; i < n; i++) { const b = sorte(.75, 1.15); casa.lasca(p.x + sorte(-4, 4), p.y + sorte(-2, 4), p.z + sorte(0, 4), [sorte(-9, 9), sorte(2, 18), sorte(2, 14)], [.66 * b, .60 * b, .52 * b], sorte(.4, 1.5) * s); } },
  fogo(p, n) { for (let i = 0; i < n; i++) chamas.push({ x: p.x + sorte(-9, 9), y: Math.max(1, p.y + sorte(-6, 5)), z: -147, v: sorte(5, 11), s: sorte(1.4, 3) }); if (chamas.length > 16) chamas.splice(0, chamas.length - 16); },
  nevoaPreta(p, n, tam = .22) { for (let i = 0; i < n; i++) fx.fumo.novo({ x: p.x + sorte(-.4, .4) * tam, y: p.y + sorte(-.4, .4) * tam, z: p.z + sorte(-.3, .3) * tam, vx: sorte(-1, 1) * tam, vy: sorte(.1, 1.2) * tam, vz: sorte(-1, .6) * tam, d: sorte(1, 2.2), t0: tam * .6, t1: tam * sorte(1.6, 3), cr: .055, cg: .03, cb: .11, a: .7, ar: .8, vr: sorte(-.8, .8), k: (Math.random() * 8) | 0, ent: .1 }); },
  escuro(a, d) { const e = $('veu'); e.style.transition = 'none'; e.style.background = '#05030d'; e.style.opacity = a; void e.offsetWidth; e.style.transition = `opacity .25s ${d}s`; e.style.opacity = 0; },
  branco(a, d) { const e = $('veu'); e.style.transition = 'none'; e.style.background = '#fffaf0'; e.style.opacity = a; void e.offsetWidth; e.style.transition = `opacity ${d}s .3s ease-in`; e.style.opacity = 0; },
  flores(k) { flor.alvo = k; }, volta() { maos.volta(.4); }, fim(f) { S.final = f; acaba(); }, movel, luzMao(v) { S.luzMao = v; },
  titulo3(s, r) { const e = $('verso'); e.innerHTML = ''; e.append(s, Object.assign(document.createElement('small'), { textContent: r })); e.classList.remove('vai'); void e.offsetWidth; e.classList.add('vai'); }, hudSome(v) { $('hud').classList.toggle('some', !!v); },
};
const chamas = [];

// flores do mundo novo
const flor = { v: 0, alvo: 0 };
{
  const n = movel ? 900 : 2200, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 2, 0, -1, 2, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const R = 3 + 90 * Math.random() ** 1.6, an = sorte(-1.4, 1.4); a.set([Math.sin(an) * R, -Math.cos(an) * R, sorte(.06, .12) * (1 + R * .03), Math.random()], i * 4); } g.setAttribute('i4', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { ...uni, uK: { value: 0 } }, toneMapped: false, transparent: true, depthWrite: false, vertexShader: `attribute vec4 i4;uniform float uT,uK;varying vec2 v;varying float vS;varying vec3 vW;void main(){v=vec2(position.x,position.y-1.);vS=i4.w;float k=clamp(uK*2.-i4.w,0.,1.);vec4 c=viewMatrix*vec4(i4.x,0.,i4.y,1.);c.xy+=vec2(position.x+sin(uT*1.6+i4.w*20.)*.2*position.y,position.y)*i4.z*k;vW=vec3(i4.x,0.,i4.y);gl_Position=projectionMatrix*c;}`, fragmentShader: `varying vec2 v;varying float vS;varying vec3 vW;${LUZGL}${NOITEGL}void main(){vec2 p=v-vec2(0.,.35);float r=length(p),a=atan(p.y,p.x);float f=.42+.20*cos(a*5.+vS*6.);vec3 c=vS<.25?vec3(1.,.95,.92):vS<.5?vec3(.98,.80,.22):vS<.75?vec3(.93,.42,.62):vec3(.55,.52,.95);float al=smoothstep(f,f-.06,r);c=mix(c,vec3(.98,.72,.15),smoothstep(.15,.10,r));float h=smoothstep(.05,.03,abs(v.x))*step(v.y,.3);c=mix(vec3(.25,.45,.12),c,al);al=max(al,h);if(al<.05)discard;gl_FragColor=vec4(ambiente(c,vW),al);}` })); m.frustumCulled = false; m.renderOrder = 8; m.visible = false; cena.add(m); flor.m = m;
}

// ---------- interface ----------
const ICO = {
  maos: '<path d="M14 25V13a2.6 2.6 0 0 1 5.2 0v9-13a2.6 2.6 0 0 1 5.2 0v13-11a2.6 2.6 0 0 1 5.2 0v12-7a2.5 2.5 0 0 1 5 0v15c0 8-5 12-11 12-6 0-8-3-11-8l-5-8c-1-3 2-4.600 4-2.500z"/>',
  varinha: '<path d="M9 40l3 3 22-24-2-2z"/><path class="o" d="M36 5l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
  faca: '<path d="M38 7c1 12-6 21-15 25l-5-5C22 18 28 9 38 7z"/><path class="o" d="M17 28l5 5-9 9c-3 2-7-2-5-5z"/>',
  serra: '<path fill-rule="evenodd" d="M31 5c7 0 12 5 11 11-2 7-10 11-16 14l-4-4c3-7 4-13 9-21zm3 6a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z"/><path class="o" d="M19 27l5 5-12 12-5-5z"/>',
  vidro: '<path d="M40 6l-3 11-16 16-6-6L31 11z"/><path class="l" d="M34 13l-6 5 1 3-6 6"/><path class="o" d="M10 24c2 8 6 12 14 14l-3 3C14 39 9 34 7 27zM12 34l3 3-6 6-3-3z"/>',
  eclipse: '<path fill-rule="evenodd" d="M24 26a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3.500a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13z" class="o"/><path d="M21 24l5 1 1-6-5-1zM22 16l5 1 1-6-4-1zM24 8l4 1-1-6z"/>',
  manopla: '<path d="M13 9h22l4 5v10l-4 5H13l-4-5V14z"/><path class="l" d="M16 9v9M22 9v9M28 9v9"/><path class="o" d="M14 32h20v4H14zM14 38h20v5H14z"/>',
  fios: '<path class="f" d="M7 9l34 28M7 19l34 8M7 29l34-10M7 39L41 9"/><g class="o"><circle cx="7" cy="9" r="3"/><circle cx="7" cy="19" r="3"/><circle cx="7" cy="29" r="3"/><circle cx="7" cy="39" r="3"/><circle cx="41" cy="9" r="3"/><circle cx="41" cy="19" r="3"/><circle cx="41" cy="27" r="3"/><circle cx="41" cy="37" r="3"/></g>',
  garras: '<path d="M24 23c7 0 13 6 13 12 0 5-4 7-7 6-4-1-8-1-12 0-3 1-7-1-7-6 0-6 6-12 13-12z"/><ellipse cx="10" cy="21" rx="4" ry="5"/><ellipse cx="19" cy="15" rx="4" ry="5.500"/><ellipse cx="29" cy="15" rx="4" ry="5.500"/><ellipse cx="38" cy="21" rx="4" ry="5"/><path class="o" d="M8 15l1-8 3 7zM17 9l2-7 2 7zM27 9l2-7 2 7zM36 14l3-7 1 8z"/>',
  especial: '<path d="M24 3l5 14 15-1-12 9 5 15-13-9-13 9 5-15L4 16l15 1z"/><circle class="o" cx="24" cy="23" r="4.500"/>',
};
const doArma = a => GOLPES.filter(g => g.arma === a);
function montaBarra() {
  $('armas').innerHTML = ARMAS.map(([k, n], i) => `<button data-arma="${k}" aria-label="${n}" title="${n}"><svg viewBox="0 0 48 48" aria-hidden="true">${ICO[k]}</svg>${movel ? '' : `<kbd>${(i + 1) % 10}</kbd>`}</button>`).join('');
  $('lista').innerHTML = ARMAS.map(([k, n]) => `<section><h3>${n}</h3><dl>${doArma(k).map(g => `<div><dt>“${g.nome}!”</dt><dd>${g.dica}</dd></div>`).join('')}</dl></section>`).join('');
}
function pinta() {
  document.querySelectorAll('[data-arma]').forEach(b => b.setAttribute('aria-pressed', b.dataset.arma === S.arma)); const l = doArma(S.arma), sel = S.golpe[S.arma] ||= l[0].id;
  $('golpes').innerHTML = l.map(g => `<button data-golpe="${g.id}" class="${g.id === sel ? 'sel' : ''}"><b>${g.nome}!</b><i style="--c:${g.custo}%"></i></button>`).join(''); hud(); const e = $('golpes').querySelector('.sel'); e?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function hud() {
  $('pontos').textContent = S.pontos.toLocaleString('pt-BR'); $('combo').textContent = S.combo > 1 ? `×${S.combo}` : ''; const e = Math.round(casa.estrago * 100); $('est').style.width = e + '%'; $('estn').textContent = e + '%'; $('fol').style.width = S.folego + '%';
  document.querySelectorAll('[data-golpe]').forEach(b => { const g = porId[b.dataset.golpe]; b.classList.toggle('sem', !!(g.custo > S.folego || (g.unico && S.usados[g.id]) || (g.noite && j.noite <= 0))); });
}
let avT = 0; function aviso(s, c = '') { const e = $('aviso'); e.textContent = s; e.className = 'vai ' + c; void e.offsetWidth; clearTimeout(avT); avT = setTimeout(() => { e.className = ''; }, 1500); }
function titulo(s) { const e = $('nome'); e.textContent = s + '!'; e.classList.remove('vai'); void e.offsetWidth; e.classList.add('vai'); }

// ---------- soltar golpe ----------
function solta(id, fonte) {
  const g = porId[id]; if (!g || !S.jogando || S.pausa || S.mestre) return false; if (g.mestre) { const cs = casa.quando; zera(true); casa.quando = cs; S.mestre = true; S.folego = 100; } if (S.ocupado) { S.fila = { id, t: 2.2, fonte }; return false; } if (casa.volta) return false;
  if (g.unico && S.usados[id]) { aviso('Esse só vale uma vez por casarão', 'ruim'); return false; } if (g.noite && j.noite <= 0) { aviso('Primeiro grite “Anoitece!”', 'ruim'); return false; } if (g.custo > S.folego) { aviso('Sem fôlego! Respira um pouco', 'ruim'); som.toca('clique'); return false; }
  if (g.arma !== 'especial' && g.arma !== S.arma) { S.arma = g.arma; maos.troca(g.arma); pinta(); } else if (g.arma === 'especial' && maos.arma.nome !== 'maos') maos.troca('maos');
  S.golpe[S.arma === 'especial' || g.arma === 'especial' ? 'especial' : S.arma] = id; S.folego -= g.custo; if (g.unico) S.usados[id] = 1; const rep = S.ultimos.slice(-2).includes(id); S.combo = rep ? Math.max(1, S.combo - 1) : Math.min(5, S.combo + (S.ultimos.length ? 1 : 0)); S.comboT = 9; S.ultimos.push(id); titulo(g.nome); if (!g.noite && id !== 'anoitece' && g.arma !== 'eclipse' && j.noite > 0 && id === 'maranata') j.noite = .01;
  document.querySelectorAll('[data-golpe]').forEach(b => b.classList.toggle('sel', b.dataset.golpe === id)); hud();
  S.ocupado = rot.roda((function* () { while (maos.trocando > 0) yield 0; yield* g.roda(j); maos.tremor = 0; if (!j.livre) maos.volta(.4); S.ocupado = null; hud(); if (casa.estrago > .90 && S.modo) fimDaCasa(); })()); return true;
}
function arma(k) { if (S.ocupado || !S.jogando) return; if (S.arma === k) return; S.arma = k; som.toca('clique'); maos.troca(k === 'especial' ? 'maos' : k); pinta(); }

function fimDaCasa() {
  if (S.caida) return; S.caida = 1; casa.derruba(6); S.pontos += 500 * S.combo; aviso(`Casarão no chão! +${500 * S.combo}`, 'otimo'); som.toca('mosca'); if (S.modo === 'livre') { setTimeout(() => S.caida && $('refaz').classList.add('on'), 1500); } else rot.roda((function* () { yield 1.6; refaz(); })()); hud();
}
function refaz() { if (casa.volta) return; $('refaz').classList.remove('on'); S.caida = 0; S.usados = {}; chamas.length = 0; j.limpaChao?.(); som.toca('remonta'); casa.remonta(2.6); cenario.cura(2.4); }

// ---------- modos ----------
function zera(fica) { // interrompe golpe em andamento e devolve o mundo ao normal
  rot.limpa(); telao.fecha(); if (!fica) cenario.inteira(); S.mestre = false; S.luzMao = 1; cam.position.set(0, 1.7, 0); $('hud').classList.remove('some'); S.final = null; j.limpaChao = null; palco.clear(); palcoV.clear(); fx.limpa(); uni.uCz.value.set(0, 0); S.ocupado = null; S.fila = null; j.livre = false; j.dobro = false; j.noite = 0; escala = 1; escT = 0; zoomT = 0; tremeA = 0; look.auto = null; som.calados = false; chamas.length = 0; flor.alvo = 0;
  for (const u of ['uMar', 'uNoite', 'uLuz', 'uClarao']) uni[u].value = 0; uni.uTinta.value.setRGB(1, 1, 1); cenario.matCeu.uniforms.uAbre.value = 0; casa.g.set(0, -12, 0); casa.poco = null; casa.fatia = null; casa.quando = []; for (const u in casa.uni) if (u !== 'uCentro') casa.uni[u].value = 0; if (j.maoGigante) j.maoGigante.g.visible = false;
  for (const i of ['nome', 'sub', 'aviso', 'verso']) $(i).classList.remove('vai'); $('veu').style.opacity = 0; maos.tremor = 0; maos.fila = []; if (maos.A) { maos.A.eclipse.desperta(false); maos.A.fios.liga = 1; maos.arma.g.visible = true; }
}
function comeca(modo, vez = 0) {
  zera(); if (maos.A) maos.volta(.4); som.liga(); som.muda(!op.som); Object.assign(S, { modo, vez, jogando: true, pausa: false, pontos: 0, combo: 1, ultimos: [], folego: 100, tiros: 0, certos: 0, somaP: 0, usados: {}, caida: 0, fila: null, tempo: modo === 'livre' ? 0 : 60 }); if (!vez) S.placar = [];
  if (casa.caiu || casa.vivas.length) { casa.remonta(1.4); som.toca('remonta'); } look.y = look.p = 0; look.p = .06; document.body.className = 'jogo'; $('vez').textContent = modo === 'duelo' ? `Jogador ${vez + 1}` : ''; $('rel').hidden = modo === 'livre'; $('refaz').classList.remove('on'); pinta(); if (modo !== 'livre') { S.jogando = false; rot.roda((function* () { for (const n of ['3', '2', '1']) { titulo(n); $('nome').textContent = n; som.toca('tique'); yield .75; } titulo('Grita'); som.toca('mosca'); S.jogando = true; })()); } else { titulo('Grita'); }
}
function acaba() {
  S.jogando = false; S.placar.push({ p: S.pontos, a: S.tiros ? Math.round(S.certos / S.tiros * 100) : 0, m: S.certos ? Math.round(S.somaP / S.certos * 100) : 0 }); const rec = guarda.le('recorde', 0), u = S.placar.at(-1); const novo = u.p > rec; if (novo) guarda.poe('recorde', u.p); const F = S.final; S.final = null; if (!F) som.toca('sinos');
  const duelo = S.modo === 'duelo' && !F, falta = duelo && S.vez === 0; $('fim').classList.toggle('luz', !!F); let h = F ? `<h2>${F.t}</h2><p class="vs">${F.v}<small>${F.r}</small></p><div class="res"><p><b>${u.p.toLocaleString('pt-BR')}</b><small>pontos até aqui</small></p></div>` : `<h2>${falta ? 'Agora é a vez do Jogador 2' : duelo ? (S.placar[0].p === S.placar[1].p ? 'Empate!' : `Jogador ${S.placar[0].p > S.placar[1].p ? 1 : 2} venceu!`) : novo && u.p ? 'Recorde novo!' : 'Acabou o tempo'}</h2><div class="res">${S.placar.map((x, i) => `<p>${duelo ? `<span>Jogador ${i + 1}</span>` : ''}<b>${x.p.toLocaleString('pt-BR')}</b><small>${x.a}% dos golpes pegaram, mira média ${x.m}%</small></p>`).join('')}</div>`;
  h += `<div class="bts">${falta ? '<button class="g" data-fim="vez">Começar Jogador 2</button>' : `<button class="g" data-fim="${S.modo}">Jogar de novo</button>`}<button data-fim="menu">Menu</button></div>`; $('fim').innerHTML = h; setTimeout(() => { document.body.className = 'fim'; document.exitPointerLock?.(); }, F ? 200 : 900);
}
function menu() { zera(); if (casa.caiu) casa.remonta(1.6); if (maos.A) { S.arma = 'maos'; maos.troca('maos', true); } S.jogando = false; S.modo = null; document.body.className = 'menu'; document.exitPointerLock?.(); const x = guarda.le('recorde', 0); $('recorde').textContent = x ? `Recorde do desafio: ${x.toLocaleString('pt-BR')}` : ''; }

// ---------- voz ----------
// toda vez que o jogo abre, pede o microfone antes do menu
let esperaMic = null;
function pedeMic() { document.body.classList.add('micro'); if (!voz.tem) { $('micro-t').textContent = 'Este navegador não reconhece voz. Para jogar gritando, abra no Chrome.'; $('libera').hidden = true; } }
function fechaMic(v) { esperaMic = null; if (voz.ativa) voz.desliga(); document.body.classList.remove('micro'); if (voz.tem) $('querovoz').setAttribute('aria-pressed', v); }
function liberaMic() {
  const t = $('micro-t'), b = $('libera'); t.textContent = 'Toque em Permitir quando o navegador perguntar.';
  esperaMic = e => { if (e === 'ouvindo') fechaMic(true); else if (e === 'negado' || e === 'rede') { esperaMic = null; b.textContent = 'Tentar de novo'; t.textContent = e === 'rede' ? 'O reconhecimento de voz precisa de internet. Confira a conexão e tente de novo.' : 'O microfone está bloqueado aqui. No Chrome, toque no cadeado ao lado do endereço, libere o microfone e tente de novo. No app do Claude ele não funciona: jogue pelos botões.'; } }; voz.liga();
}
const voz = new Voz(GOLPES, o => { $('ouvi').textContent = o.id ? '' : `ouvi: “${o.texto.trim().slice(0, 40)}”`; if (o.id) { solta(o.id, 'voz'); } }, e => { if (esperaMic) { esperaMic(e); if (e === 'ouvindo') return; } const b = $('mic'); b.dataset.e = e; b.setAttribute('aria-label', e === 'ouvindo' ? 'Voz ligada' : 'Ligar a voz'); $('voz-t').textContent = ({ ouvindo: 'Pode gritar o nome do golpe', off: 'Voz desligada', negado: 'O microfone foi bloqueado aqui. Toque nos botões dos golpes', sem: 'Este navegador não reconhece voz. Use o Chrome', rede: 'O reconhecimento de voz precisa de internet' })[e] || ''; if (e !== 'ouvindo') $('ouvi').textContent = ''; });
const ligaVoz = () => { if (voz.ativa) voz.desliga(); else voz.liga(); };

// ---------- controles ----------
const L = { y: 45 * Math.PI / 180, p0: -.30, p1: .46 }; const gira = (dx, dy, k) => { if (look.auto) return; look.y = lim(look.y - dx * k, -L.y, L.y); look.p = lim(look.p - dy * k, L.p0, L.p1); };
let arrasta = null; const T_ = $('tela'); const sens = () => (cam.fov / 50) * (movel ? .0030 : .0021);
T_.addEventListener('pointerdown', e => { if (!S.modo) return; if (e.pointerType === 'mouse' && !movel) { if (document.pointerLockElement === T_) { if (e.button === 0) solta(S.golpe[S.arma], 'clique'); else if (e.button === 2) proximo(1); return; } if (S.jogando) { try { const p = T_.requestPointerLock?.(); p?.catch?.(() => {}); } catch { /* sem captura */ } } } arrasta = { x: e.clientX, y: e.clientY, id: e.pointerId }; T_.setPointerCapture?.(e.pointerId); });
T_.addEventListener('pointermove', e => { if (document.pointerLockElement === T_) { gira(e.movementX, e.movementY, sens()); return; } if (!arrasta || arrasta.id !== e.pointerId) return; const dx = e.clientX - arrasta.x, dy = e.clientY - arrasta.y; arrasta.x = e.clientX; arrasta.y = e.clientY; gira(-dx * -1, dy, sens()); look.vy = dx; look.vp = dy; });
for (const n of ['pointerup', 'pointercancel']) T_.addEventListener(n, () => { arrasta = null; }); T_.addEventListener('contextmenu', e => e.preventDefault());
T_.addEventListener('wheel', e => { e.preventDefault(); const i = ARMAS.findIndex(a => a[0] === S.arma); arma(ARMAS[(i + Math.sign(e.deltaY) + ARMAS.length) % ARMAS.length][0]); }, { passive: false });
function proximo(k) { const l = doArma(S.arma), i = l.findIndex(g => g.id === S.golpe[S.arma]); S.golpe[S.arma] = l[(i + k + l.length) % l.length].id; som.toca('clique'); pinta(); }
addEventListener('keydown', e => { if (e.repeat || !S.modo) return; const n = '1234567890'.indexOf(e.key); if (n >= 0) arma(ARMAS[n][0]); else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); solta(S.golpe[S.arma], 'tecla'); } else if (e.key === 'e' || e.key === 'ArrowRight') proximo(1); else if (e.key === 'q' || e.key === 'ArrowLeft') proximo(-1); else if (e.key === 'v') ligaVoz(); else if (e.key === 'r' && S.caida) refaz(); else if (e.key === 'p' || e.key === 'Escape') pausa(!S.pausa); });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; som.liga(); b.blur(); const d = b.dataset;
  if (d.arma) arma(d.arma); else if (d.golpe) { S.golpe[S.arma] = d.golpe; if (!solta(d.golpe, 'toque')) pinta(); } else if (d.modo) { som.toca('clique'); if ($('querovoz').getAttribute('aria-pressed') === 'true' && !voz.ativa) voz.liga(); comeca(d.modo); } else if (d.fim) { if (d.fim === 'menu') menu(); else if (d.fim === 'vez') comeca('duelo', 1); else comeca(d.fim); }
  else if (b.id === 'libera') liberaMic(); else if (b.id === 'semvoz') fechaMic(false); else if (b.id === 'mic') ligaVoz(); else if (b.id === 'refaz') refaz(); else if (b.id === 'querovoz') b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); else if (b.id === 'bmenu') pausa(true); else if (b.id === 'segue') pausa(false); else if (b.id === 'sai') { pausa(false); menu(); } else if (b.id === 'bsom') { op.som = !op.som; som.muda(!op.som); b.setAttribute('aria-pressed', op.som); guarda.poe('op', op); } else if (b.id === 'btremor') { op.tremor = !op.tremor; b.setAttribute('aria-pressed', op.tremor); guarda.poe('op', op); }
});
function pausa(v) { S.pausa = v; document.body.classList.toggle('pausa', v); if (v) document.exitPointerLock?.(); }
document.addEventListener('visibilitychange', () => { if (document.hidden && S.jogando) pausa(true); });

// ---------- tamanho e laço ----------
let dpr = Math.min(devicePixelRatio || 1, movel ? 1.6 : 1.75), fovB = 50, W = 0, H = 0; const esc = { x: 1, y: .02, z: 1 };
function tamanho() { W = innerWidth; H = innerHeight; r.setPixelRatio(dpr); r.setSize(W, H, false); const a = W / H; cam.aspect = maos.cam.aspect = a; const hf = 38 * Math.PI / 180; fovB = a > 1.05 ? 50 : lim(2 * Math.atan(Math.tan(hf / 2) / a) * 180 / Math.PI, 50, 76); maos.cam.fov = a > 1.05 ? 46 : lim(46 + (1.05 - a) * 34, 46, 66); esc.x = lim(a / 1.45, .50, 1.12); esc.y = a > 1.05 ? .028 : .085; esc.z = a > 1.05 ? 1 : 1.12; maos.cam.updateProjectionMatrix(); cenario.lampioes.material.uniforms.uPx.value = H * dpr * .9; }
addEventListener('resize', tamanho);

function passo(dt) {
  t += dt; if (escT > 0) { escT -= dt; if (escT <= 0) escala = 1; } const d = S.pausa ? 0 : dt * escala; j.dt = d; dtJ = d;
  if (S.pausa) return desenha();
  if (S.jogando) { S.folego = Math.min(100, S.folego + dt * 13); $('fol').style.width = S.folego + '%'; if (S.comboT > 0 && !S.ocupado) { S.comboT -= dt; if (S.comboT <= 0 && S.combo > 1) { S.combo = 1; S.ultimos = []; hud(); } } if (S.modo !== 'livre' && !S.mestre) { const a = Math.ceil(S.tempo); S.tempo -= dt; const b = Math.max(0, Math.ceil(S.tempo)); if (b !== a) { $('rel').textContent = b; $('rel').classList.toggle('fim', b <= 10); if (b <= 5 && b > 0) som.toca('tique'); } if (S.tempo <= 0) acaba(); } if (S.fila) { S.fila.t -= dt; if (S.fila.t <= 0) S.fila = null; else if (!S.ocupado && !casa.volta) { const f = S.fila; S.fila = null; solta(f.id, f.fonte); } } }
  if (j.noite > 0) { j.noite -= dt; if (j.noite <= 0 && !S.ocupado) { rot.roda((function* () { maos.A.eclipse.desperta(false); hud(); for (let a = 0; a < 2.4; a += j.dt) { uni.uNoite.value = 1 - curva.dois(a / 2.4); yield 0; } uni.uNoite.value = 0; })()); } else if (j.noite <= 0) j.noite = .05; }
  rot.passo(d); telao.passo(d); casa.passo(d); maos.passoTroca(dt); fx.passo(d); atualizaLuzes(d); cenario.atualiza(d, t);
  for (let i = chamas.length - 1; i >= 0; i--) { const c = chamas[i]; c.v -= d; if (c.v <= 0) { chamas.splice(i, 1); continue; } if (Math.random() < d * 16) { fx.brilho.novo({ x: c.x + sorte(-1, 1) * c.s, y: c.y, z: c.z, vy: sorte(3, 7), d: sorte(.4, .9), t0: c.s * sorte(.8, 1.4), t1: c.s * .3, ...fx.cor(Math.random() < .5 ? '#ff7a24' : '#ffb23e'), a: .55, k: 0 }); } if (Math.random() < d * 5) fx.poeira(c.x, c.y + 3, c.z, 1, c.s * 1.3, '#4a4440', { sobe: 5, vida: 1.5, a: .5 }); if (Math.random() < d * 6) acende(V(c.x, c.y + 2, c.z + 3), '#ff8a3a', .5, 12, .3); }
  if (flor.v !== flor.alvo) { flor.v += lim(flor.alvo - flor.v, -d * .5, d * .5); flor.m.material.uniforms.uK.value = flor.v; flor.m.visible = flor.v > .01; }
  // câmera
  if (look.auto) { const a = look.auto; a.t += dt; const k = curva.dois(lim(a.t / a.d)); look.y = mist(a.y0, a.y, k); look.p = mist(a.p0, a.p, k); if (k >= 1 && !j.livre) look.auto = null; }
  if (!S.modo) { look.y = Math.sin(t * .13) * .10; look.p = .075 + Math.sin(t * .19) * .012; }
  const oy = look.ay, op_ = look.ap, su = 1 - Math.exp(-dt * 22); look.ay += (look.y - look.ay) * su; look.ap += (look.p - look.ap) * su; maos.bal.x += ((look.ay - oy) / Math.max(dt, .004) * -.12 - maos.bal.x) * .15; maos.bal.y += ((look.ap - op_) / Math.max(dt, .004) * -.10 - maos.bal.y) * .15; maos.bal.x = lim(maos.bal.x, -.5, .5); maos.bal.y = lim(maos.bal.y, -.5, .5);
  tremeA = Math.max(0, tremeA - dt * (1.1 + tremeA)); const s = tremeA * tremeA * .012 + tremeA * .003; if (zoomT > 0) zoomT -= dt; const zk = zoomT > 0 ? Math.sin(lim(1 - zoomT / zoomD) * Math.PI) ** .6 : 0; cam.fov = fovB / mist(1, zoomF, zk); cam.rotation.set(look.ap + sorte(-s, s) + Math.sin(t * 1.3) * .0012, look.ay + sorte(-s, s) + Math.sin(t * .8) * .0012, sorte(-s, s) * .6); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); ks = Math.tan(cam.fov * Math.PI / 360) / Math.tan(maos.cam.fov * Math.PI / 360);
  maos.atualiza(dt, t, cam, esc); if (S.jogando) { const e = Math.round(casa.estrago * 100); if (e !== S.ue) { S.ue = e; $('est').style.width = e + '%'; $('estn').textContent = e + '%'; } } desenha();
}
const cEnv = [new T.Color('#cfe2ff'), new T.Color('#5a5fae'), new T.Color('#6fd8e0')];
function desenha() {
  if (S.pula) return;
  const n = uni.uNoite.value, m = uni.uMar.value; maos.hemi.color.copy(cEnv[0]).lerp(cEnv[1], n).lerp(cEnv[2], m); maos.hemi.intensity = mist(1.55, 1.15, n); maos.sol.intensity = 3.6 * (1 - n * .86) * (1 - m * .6); maos.cena.environmentIntensity = .55 * (1 - n * .6); const lm = S.luzMao ?? 1; if (lm < 1) { maos.hemi.intensity *= lm; maos.sol.intensity *= lm; maos.cena.environmentIntensity *= lm; }
  r.clear(); if (!telao.mostra(cena, cam)) r.render(cena, cam); r.clearDepth(); r.render(maos.cena, maos.cam);
}
let ant = 0, med = 16, aj = 0;
function laco(a) { requestAnimationFrame(laco); const dt = Math.min(.05, (a - ant) / 1000 || .016); ant = a; passo(dt); med += (dt * 1000 - med) * .04; aj += dt; if (aj > 2.5 && !document.hidden) { aj = 0; if (med > 24 && dpr > .75) { dpr = Math.max(.75, dpr * .86); tamanho(); } else if (med < 14 && dpr < Math.min(devicePixelRatio || 1, movel ? 1.6 : 1.75)) { dpr = Math.min(dpr * 1.08, Math.min(devicePixelRatio || 1, movel ? 1.6 : 1.75)); tamanho(); } } }

// ---------- carga ----------
(async () => {
  montaBarra(); $('bsom').setAttribute('aria-pressed', op.som); $('btremor').setAttribute('aria-pressed', op.tremor); if (!voz.tem) { $('querovoz').setAttribute('aria-pressed', false); $('querovoz').disabled = true; $('querovoz').lastElementChild.textContent = 'Voz: só no Chrome'; }
  figuraTex(); await maos.carrega();
  const pedra = `float g=fbm3(vO*34.),h=fbm3(vO*120.);vec3 c=mix(vec3(.54,.49,.43),vec3(.96,.89,.78),g);c*=.60+.80*h;c*=1.-.55*smoothstep(.10,.0,abs(fbm3(vO*22.+3.)-.47));c=mix(c,vec3(.27,.40,.11)*(.6+.8*h),smoothstep(.25,.75,n.y+(g-.5)*1.4));`; const luzP = `float l=.34+.98*max(dot(n,normalize(vec3(.84,.40,.36))),0.)+.16*n.y;c*=l;gl_FragColor=vec4(ambiente(c,vW)+c*luzFx(vW),1.);`; const frag = `uniform float uT;varying vec3 vN,vW,vO;${RUIDO}${LUZGL}${NOITEGL}void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;{float a=fbm3(vO*70.),b=fbm3(vO*70.+vec3(.03,0.,0.)),d=fbm3(vO*70.+vec3(0.,.03,0.));n=normalize(n+vec3(a-b,a-d,0.)*2.4);}${pedra}${luzP}}`;
  const mp = new T.ShaderMaterial({ uniforms: { ...uni }, toneMapped: false, side: T.DoubleSide, vertexShader: `#include <common>\n#include <skinning_pars_vertex>\nvarying vec3 vN,vW,vO;void main(){\n#include <beginnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\nvO=position;vN=normalize(mat3(modelMatrix)*objectNormal);vec4 w=modelMatrix*vec4(transformed,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: frag }); const mb = new T.ShaderMaterial({ uniforms: { ...uni }, toneMapped: false, side: T.DoubleSide, vertexShader: `varying vec3 vN,vW,vO;void main(){vO=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: frag });
  j.maoGigante = await maos.gigante(mp, mb); cena.add(j.maoGigante.g); maos.nevoa = (dt, t, g) => { if (Math.random() < dt * 10) { const p = V(0, sorte(.08, .8), 0).applyMatrix4(g.matrixWorld); j.nevoaPreta(j.daVista(p), 1, .06); } };
  tamanho(); passo(.016); menu(); document.documentElement.classList.add('pronto'); if (teste) { window.J = { so: () => { r.clear(); r.render(cena, cam); }, zera, menu, pausa, acaba, j, S, passo, solta, comeca, casa, look, maos, fx, uni, GOLPES, voz, tamanho, cenario, aviso }; document.title = 'ok'; } else { pedeMic(); requestAnimationFrame(laco); }
})().catch(e => { console.error(e); $('carga').textContent = 'Não consegui abrir o jogo neste aparelho: ' + e.message; });
