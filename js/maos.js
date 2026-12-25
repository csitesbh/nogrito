// Mãos em primeira pessoa: modelo articulado, pele, braços, mangas, armas e poses.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ESQ, DIR } from './modelo-mao.js';
import { V, lim, mist, curva, sorte, RUIDO, tela } from './util.js';

const DEDOS = ['thumb', 'index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'];
const buf = b => Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer;
const X = V(1, 0, 0), Y = V(0, 1, 0), ZZ = V(0, 0, 1);
const q1 = new T.Quaternion(), q2 = new T.Quaternion(), m1 = new T.Matrix4(), a1 = V(), a2 = V(), a3 = V(), a4 = V();

// pose: posição do pulso, direção dos dedos, direção do dorso, polegar [abre, opõe, dobra], dedos [ind, méd, anel, mín] e abertura
export const P = (p, f, d, pol, ded, ab = 0, cot = [0, 0, 0]) => [...p, ...f, ...d, ...pol, ...ded, ab, ...cot];
const solta = [.25, .1, .25], fecha = [-.15, .95, .75];
export const POSES = {
  repouso: P([.205, -.190, -.450], [-.24, .52, -.82], [.44, .74, .50], [.35, .15, .2], [.20, .25, .30, .36], .35),
  fora: P([.26, -.52, -.36], [-.1, .2, -.97], [.3, .92, .2], solta, [.4, .4, .4, .4], 0),
  megafone: P([.128, -.115, -.330], [-.30, .74, -.60], [.90, .30, .30], [.30, .35, .20], [.30, .30, .30, .32], .0),
  empurra: P([.125, -.120, -.560], [-.04, .985, -.16], [.10, .16, .98], [.55, .0, .05], [.02, .0, .02, .05], .85, [0, -.02, .06]),
  concha: P([.155, -.205, -.470], [-.30, .12, -.95], [.05, -.99, -.10], [.45, .35, .25], [.32, .34, .36, .38], .35),
  atras: P([.265, -.010, -.300], [.10, .92, .36], [.35, -.35, .86], [.4, .3, .3], [.40, .42, .44, .46], .2),
  lanca: P([.070, -.095, -.620], [-.10, .20, -.97], [.20, .96, .16], [.6, .0, .1], [.02, .02, .05, .08], .6, [0, 0, .1]),
  petA: P([.090, -.130, -.460], [-.12, .55, -.82], [.42, .74, .52], [.05, 1.0, .62], [.30, .92, .50, .55], .1),
  petB: P([.070, -.105, -.540], [-.10, .42, -.90], [.42, .80, .42], [.55, .2, .10], [.16, .0, .32, .42], .3),
  palmaA: P([.300, -.130, -.480], [-.05, .60, -.80], [.96, .05, .10], [.45, .1, .1], [.05, .04, .05, .08], .6),
  palmaB: P([.020, -.125, -.480], [.02, .62, -.78], [.99, .00, .05], [.20, .1, .1], [.04, .03, .04, .06], .15),
  alto: P([.200, .010, -.500], [.12, .96, -.24], [.30, .20, .93], [.55, .0, .1], [.06, .05, .08, .12], .8, [.02, -.10, .02]),
  puxaBaixo: P([.170, -.200, -.420], [-.10, .55, -.83], [.36, .80, .48], fecha, [.95, .98, .98, .98], 0),
  punhoA: P([.250, -.170, -.300], [-.10, .20, -.97], [.55, .82, .10], fecha, [.96, 1, 1, 1], 0),
  punhoB: P([.060, -.095, -.640], [-.12, .08, -.99], [.30, .95, .05], fecha, [.96, 1, 1, 1], 0, [0, 0, .12]),
  guarda: P([.190, -.200, -.380], [-.20, .72, -.66], [.64, .52, .56], fecha, [.94, .97, .98, .98], 0),
  rezaA: P([.026, -.165, -.430], [.02, .97, -.24], [.99, .02, .02], [.12, .1, .1], [.03, .02, .02, .04], .05),
  livro: P([.110, -.165, -.460], [.06, .93, -.36], [.62, .20, .75], [.5, .0, .1], [.04, .03, .04, .08], .4),
  aberto: P([.262, -.120, -.520], [.34, .80, -.50], [.30, .36, .88], [.6, .0, .05], [.02, .0, .02, .05], .9),
  amassa: P([.085, -.110, -.500], [-.10, .62, -.78], [.40, -.62, -.60], fecha, [.92, .95, .96, .96], 0),
  fiosA: P([.140, -.170, -.470], [-.42, .46, -.78], [.82, .52, .20], [.45, .2, .1], [.18, .22, .26, .30], .55),
  fiosB: P([.110, -.110, -.600], [-.10, .28, -.95], [.20, .94, .26], [.55, .0, .1], [.02, .02, .04, .06], .95),
  fiosC: P([.215, -.215, -.330], [-.30, .40, -.86], [.50, .82, .26], fecha, [.90, .94, .96, .96], 0),
  marion: P([.150, -.020, -.500], [-.02, -.10, -.99], [.05, .99, -.10], [.35, .3, .3], [.35, .42, .40, .45], .7),
  // armas na mão direita
  varinha: P([.180, -.205, -.430], [-.26, .30, -.92], [.66, .70, .26], [-.05, .80, .35], [.52, .72, .80, .84], 0),
  varA: P([.235, -.055, -.330], [-.05, .88, .10], [.80, -.10, .60], [-.05, .80, .35], [.52, .72, .80, .84], 0),
  varB: P([.030, -.135, -.590], [-.25, -.05, -.96], [.62, .76, -.12], [-.05, .80, .35], [.46, .70, .80, .84], 0),
  espada: P([.205, -.225, -.430], [-.30, .22, -.92], [.90, .30, -.22], fecha, [.90, .94, .96, .96], 0),
  espAlto: P([.170, .040, -.400], [-.10, .86, -.42], [.96, .06, -.10], fecha, [.90, .94, .96, .96], 0),
  espDir: P([.330, -.080, -.420], [.36, .40, -.84], [.70, .30, .62], fecha, [.90, .94, .96, .96], 0),
  espEsq: P([-.060, -.190, -.560], [-.72, -.10, -.68], [.30, .90, -.40], fecha, [.90, .94, .96, .96], 0),
  espBaixo: P([.050, -.260, -.560], [-.12, -.46, -.88], [.98, -.05, -.10], fecha, [.90, .94, .96, .96], 0),
  estocA: P([.275, -.130, -.270], [-.06, .02, -.99], [.20, .97, .02], fecha, [.90, .94, .96, .96], 0),
  estocB: P([.045, -.110, -.660], [-.06, .06, -.99], [.20, .97, .05], fecha, [.90, .94, .96, .96], 0, [0, 0, .14]),
  frente: P([.115, -.135, -.440], [-.86, .28, -.42], [.30, .92, .22], fecha, [.90, .94, .96, .96], 0),
  // gestos dos golpes gigantes
  grita: P([.215, -.235, -.400], [-.16, .62, -.77], [.50, .66, .56], fecha, [.95, .98, .98, .98], 0),
  varDir: P([.300, -.105, -.440], [.12, .46, -.88], [.86, .30, .40], [-.05, .80, .35], [.50, .72, .80, .84], 0),
  varEsq: P([-.040, -.115, -.540], [-.50, .34, -.80], [.52, .84, .10], [-.05, .80, .35], [.48, .70, .80, .84], 0),
  rezaBaixa: P([.026, -.335, -.430], [.02, .95, -.30], [.99, .02, .02], [.12, .1, .1], [.03, .02, .02, .04], .05),
  recebe: P([.245, -.150, -.470], [.16, .60, -.78], [-.22, -.72, -.62], [.55, .1, .1], [.12, .12, .14, .18], .7),
  // Max Energy e Purple
  cargaD: P([.232, .112, -.420], [-.86, -.20, -.46], [.05, .98, -.10], [.50, .35, .20], [.26, .24, .28, .34], .5, [.22, .36, .05]),
  cargaE: P([-.205, -.140, -.420], [.80, .22, -.55], [-.02, -.98, .10], [.45, .30, .20], [.22, .22, .26, .32], .45, [-.60, -.02, 0]),
  raioD: P([.236, .088, -.440], [-.72, .28, -.62], [.30, .90, .20], [.55, .20, .10], [.20, .18, .22, .28], .7, [.22, .30, .05]),
  raioE: P([-.212, -.128, -.440], [.74, -.10, -.66], [-.10, -.97, .20], [.50, .20, .10], [.14, .14, .18, .24], .6, [-.60, -.02, 0]),
  dedo: P([.215, -.110, -.470], [-.88, .14, -.45], [-.22, .06, -.97], [.95, 0, 0], [.02, .03, .98, 1], .05, [.10, .04, 0]),
  dedoB: P([.245, -.070, -.430], [-.78, .42, -.46], [-.30, .10, -.94], [.95, 0, 0], [.02, .03, .98, 1], .05, [.10, .04, 0]),
  // garras
  garra: P([.185, -.190, -.420], [-.18, .55, -.81], [.44, .70, .56], [.45, .25, .45], [.34, .38, .40, .44], .7),
  garA: P([.300, .030, -.340], [.12, .92, -.30], [.50, .24, .83], [.5, .2, .4], [.36, .40, .42, .46], .8),
  garB: P([-.080, -.220, -.560], [-.62, -.20, -.76], [-.10, .90, .30], [.5, .2, .4], [.30, .34, .36, .40], .8),
};
const espelha = a => { const b = [...a]; b[0] = -a[0]; b[3] = -a[3]; b[6] = -a[6]; b[17] = -a[17]; return b; };

export class Maos {
  constructor(renderer, q) {
    this.q = q; this.cena = new T.Scene(); this.cam = new T.PerspectiveCamera(46, 1, .02, 6);
    this.hemi = new T.HemisphereLight('#cfe2ff', '#7d8a4c', 1.55); this.sol = new T.DirectionalLight('#ffe2b8', 3.6); this.cena.add(this.hemi, this.sol, this.sol.target);
    this.sol.castShadow = true; this.sol.shadow.mapSize.set(q.movel ? 1024 : 2048, q.movel ? 1024 : 2048); Object.assign(this.sol.shadow.camera, { left: -.62, right: .62, top: .62, bottom: -.62, near: .1, far: 4 }); this.sol.shadow.bias = -.0006; this.sol.shadow.normalBias = .0025; this.sol.shadow.radius = 3; this.sol.target.position.set(0, -.12, -.5);
    this.luz = new T.PointLight('#ffb070', 0, 2.2, 1.6); this.luz.position.set(0, -.02, -.75); this.cena.add(this.luz);
    this.pele = { uPele: { value: new T.Color('#b97a52') }, uLuva: { value: 0 }, uPedra: { value: 0 } };
    this.at = 0; this.fila = []; this.bal = { x: 0, y: 0 }; this.soco = 0;
    this.maos = {}; this.ambiente(renderer);
  }

  ambiente(r) {
    const s = new T.Scene(), g = new T.SphereGeometry(5, 32, 20);
    s.add(new T.Mesh(g, new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 v;void main(){vec3 d=normalize(v);vec3 c=mix(vec3(.85,.74,.58),vec3(.16,.34,.72),pow(clamp(d.y,0.,1.),.5));c=mix(c,vec3(.44,.47,.30),smoothstep(.02,-.10,d.y));c+=vec3(1.0,.92,.78)*exp(-pow((d.y-.10)*9.,2.))*.9;c+=vec3(9.,7.,4.6)*pow(max(dot(d,normalize(vec3(.84,.40,.36))),0.),140.);gl_FragColor=vec4(c,1.);}' })));
    const p = new T.PMREMGenerator(r); this.cena.environment = p.fromScene(s, .02).texture; this.cena.environmentIntensity = .55; p.dispose();
  }

  async carrega() {
    const L = new GLTFLoader();
    for (const [k, b] of [['D', DIR], ['E', ESQ]]) this.maos[k] = this.prepara((await L.parseAsync(buf(b), '')).scene, k);
    this.linhas = this.fiosDeLuz(); this.armas(); this.poe('repouso', 'repouso', true); this.troca('maos', true);
  }

  matPele() {
    const m = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .56, metalness: 0 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.pele);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aU,aZ;varying vec4 vU,vZ;varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=aU;vZ=aZ;vO=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 uPele;uniform float uLuva;varying vec4 vU,vZ;varying vec3 vO;float gUnha,gCouro;${RUIDO}
      float vinco(float z,float w){return exp(-z*z/(w*w));}
      float roseta(vec2 p){vec2 i=floor(p),f=fract(p);float m=9.;vec2 mc;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 g=vec2(a,b);vec2 o=g+.2+.6*vec2(h21(i+g),h21(i+g+7.3))-f;float d=dot(o,o);if(d<m){m=d;mc=o;}}float r=sqrt(m),a=atan(mc.y,mc.x);float an=smoothstep(.115,.055,abs(r-.29-.03*sin(a*5.)))*smoothstep(-.85,-.45,sin(a*3.+mc.x*6.));return max(an,smoothstep(.07,.03,r)*.8);}`)
        .replace('#include <color_fragment>', `
      float dor=smoothstep(-.35,.45,vZ.w);vec3 c=uPele;float n1=fbm3(vO*62.),n2=fbm3(vO*210.+4.);
      c=mix(c*vec3(1.26,1.10,1.06)+vec3(.035,.012,.012),c,dor);c*=.90+.22*n1;c=mix(c,c*vec3(1.10,.82,.76),smoothstep(.42,.70,n1)*.45);c*=.95+.10*n2;
      float dedo=step(.5,vU.w);float no=(vinco(vZ.x,.0050)*.8+vinco(vZ.y,.0062)+vinco(vZ.z,.0085)*.8)*dor;
      c=mix(c,c*vec3(1.05,.72,.62),clamp(no,0.,1.)*.55);
      float risco=0.;for(int i=-1;i<=1;i++){float o=float(i);float on=.0009*sin(vU.x*420.+o*2.1)+.0006*(n2-.5);risco+=vinco(vZ.y-o*.0019-on,.00050)*.55+vinco(vZ.x-o*.0015-on,.00042)*.40;}risco*=dor*dedo*smoothstep(.30,.62,n2)*smoothstep(.0095,.002,abs(vU.x));c*=1.-.20*clamp(risco,0.,1.);
      float palR=(vinco(vZ.y,.0011)+vinco(vZ.x,.0010)+vinco(vZ.z+.012,.0012))*(1.-dor)*dedo;palR*=smoothstep(.25,.6,n2);c*=1.-.16*clamp(palR,0.,1.);
      // unha
      vec2 un=vec2(vU.x/.0058,(vU.z-.0048)/.0074);float ub=1.-smoothstep(.80,1.0,pow(pow(abs(un.x),3.4)+pow(abs(un.y),4.2),.29));gUnha=ub*dedo*smoothstep(.0012,.0032,vU.y);float borda=(smoothstep(.62,.92,pow(pow(abs(un.x),3.4)+pow(abs(un.y),4.2),.29))-smoothstep(1.0,1.25,pow(pow(abs(un.x),3.4)+pow(abs(un.y),4.2),.29)))*dedo*smoothstep(.001,.003,vU.y);
      c=mix(c,c*.62,borda*.55);vec3 cu=mix(uPele*vec3(1.22,1.0,.98)+vec3(.13,.05,.055),vec3(.93,.84,.78),smoothstep(-.60,-.86,un.y)*.85);cu=mix(cu,vec3(.95,.86,.83),smoothstep(.45,.85,un.y)*(1.-un.x*un.x)*.42);c=mix(c,cu,gUnha);
      // meia luva de couro da onça
      gCouro=uLuva*smoothstep(-.0035,.0015,mix(vZ.z+.004,1.,1.-dedo));vec3 co=mix(vec3(.34,.135,.035),vec3(.50,.22,.060),n1*1.3-.1);co=mix(co,vec3(.035,.016,.008),roseta(vO.zy*88.+vO.xx*30.)*.95);co*=.86+.24*n2;float bc=gCouro*(1.-smoothstep(.0015,.0045,mix(vZ.z+.004,1.,1.-dedo)));c=mix(c,co,gCouro);c=mix(c,vec3(.82,.62,.26),bc*.8);
      diffuseColor.rgb=c;`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(roughness+.10*n2-.10*(1.-dor),.24,gUnha);roughnessFactor=mix(roughnessFactor,.72,gCouro);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {float h=(n2-.5)*.00050+fbm3(vO*620.)*.00020;h-=clamp(risco,0.,1.)*.00026+clamp(palR,0.,1.)*.00022;h+=gUnha*.0006;h-=borda*.0005;h=mix(h,(fbm3(vO*420.))*.0006,gCouro);
      vec3 vp=-vViewPosition;vec3 dx=dFdx(vp),dy=dFdy(vp);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);det*=faceDirection;vec3 gr=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);normal=normalize(abs(det)*normal-gr);}`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.34,.07,.03)*(1.-gCouro)*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.2)*.55;`);
    };
    return m;
  }

  prepara(cena, lado) {
    let malha; const o = {}; cena.traverse(n => { if (n.isSkinnedMesh) malha = n; if (n.name) o[n.name] = n; }); cena.updateMatrixWorld(true);
    const geo = malha.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, N = pos.count;
    // coordenadas de cada vértice em relação à ponta do dedo: servem para pintar unhas e dobras
    const inv = {}, jz = {};
    for (const d of DEDOS) { const t = o[d + '-tip']; inv[d] = t.matrixWorld.clone().invert(); const z = n => (o[d + n] ? a1.setFromMatrixPosition(o[d + n].matrixWorld).applyMatrix4(inv[d]).z : 9); jz[d] = d === 'thumb' ? [z('-phalanx-distal'), z('-phalanx-proximal'), z('-phalanx-proximal') + .03] : [z('-phalanx-distal'), z('-phalanx-intermediate'), z('-phalanx-proximal')]; }
    const aU = new Float32Array(N * 4), aZ = new Float32Array(N * 4); const si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, bones = malha.skeleton.bones; const sinal = lado === 'D' ? 1 : -1;
    for (let i = 0; i < N; i++) {
      let mx = 0, mj = 0; for (let k = 0; k < 4; k++) if (sw.getComponent(i, k) > mx) { mx = sw.getComponent(i, k); mj = si.getComponent(i, k); }
      const nome = bones[mj].name; let d = DEDOS.find(x => nome.startsWith(x)) || 'middle-finger'; a1.fromBufferAttribute(pos, i); const l = a2.copy(a1).applyMatrix4(inv[d]); const de = DEDOS.some(x => nome.startsWith(x)) && !nome.includes('metacarpal') ? 1 : 0;
      a3.fromBufferAttribute(nor, i).transformDirection(inv[d]); aU.set([l.x, l.y, l.z, de], i * 4); aZ.set([l.z - jz[d][0], l.z - jz[d][1], l.z - jz[d][2], de ? a3.y : nor.getX(i) * sinal], i * 4);
    }
    geo.setAttribute('aU', new T.BufferAttribute(aU, 4)); geo.setAttribute('aZ', new T.BufferAttribute(aZ, 4));
    malha.material = this.mPele ||= this.matPele(); malha.frustumCulled = false; malha.castShadow = malha.receiveShadow = true;
    // esqueleto em cadeia
    const w = o.wrist, wp = a4.copy(w.position).clone();
    for (const d of DEDOS) { const c = d === 'thumb' ? ['-metacarpal', '-phalanx-proximal', '-phalanx-distal', '-tip'] : ['-metacarpal', '-phalanx-proximal', '-phalanx-intermediate', '-phalanx-distal', '-tip']; let p = w; for (const n of c) { p.attach(o[d + n]); p = o[d + n]; } }
    const g = new T.Group(); cena.position.copy(wp).negate(); g.add(cena); this.cena.add(g);
    const j = {}; for (const d of DEDOS) j[d] = ['-metacarpal', '-phalanx-proximal', '-phalanx-intermediate', '-phalanx-distal', '-tip'].map(n => o[d + n]).filter(Boolean).map(b => ({ b, q: b.quaternion.clone() }));
    const arm = new T.Group(); this.cena.add(arm);
    return { g, j, o, wp, lado, s: sinal, braco: this.braco(lado), arm, at: null, de: null, pa: null, t: 1, d: 1, c: curva.dois, sub: V() };
  }

  braco(lado) {
    const faz = (NR, NS, mat) => { const g = new T.BufferGeometry(), n = (NR + 1) * NS; g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); const s = new Float32Array(n * 3), ix = []; for (let i = 0; i <= NR; i++) for (let k = 0; k < NS; k++) { const a = k / NS * 6.28318; s.set([Math.cos(a), Math.sin(a), i / NR], (i * NS + k) * 3); if (i < NR) { const b = i * NS + k, c = i * NS + (k + 1) % NS; ix.push(b, b + NS, c, c, b + NS, c + NS); } } g.setAttribute('aS', new T.BufferAttribute(s, 3)); g.setIndex(ix); const m = new T.Mesh(g, mat); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.cena.add(m); return { m, g, NR, NS }; };
    const mp = new T.MeshStandardMaterial({ roughness: .58, side: T.DoubleSide }); mp.onBeforeCompile = s => { s.uniforms.uPele = this.pele.uPele; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aS;varying vec3 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=aS;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uPele;varying vec3 vS;${RUIDO}`).replace('#include <color_fragment>', `vec3 c=uPele;vec3 q=vec3(vS.xy*1.6,vS.z*9.);float n1=fbm3(q*1.5),n2=fbm3(q*7.);float dor=smoothstep(-.5,.5,vS.y);c=mix(c*vec3(1.22,1.08,1.05)+vec3(.03,.012,.012),c,dor);c*=.88+.24*n1;c=mix(c,c*vec3(1.08,.84,.78),smoothstep(.42,.7,n1)*.4);c*=.95+.1*n2;float pelo=smoothstep(.80,.97,vn(vec2(vS.x*60.+vS.y*20.,vS.z*70.+vS.x*30.)))*dor*smoothstep(.05,.3,vS.z);c*=1.-.28*pelo;diffuseColor.rgb=c;`); };
    const mm = new T.MeshStandardMaterial({ roughness: .96, side: T.DoubleSide }); mm.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aS;varying vec3 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=aS;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vS;${RUIDO}`).replace('#include <color_fragment>', `float an=atan(vS.y,vS.x);float can=step(vS.z,.14);float mal=.5+.5*sin(an*150.)*sin(vS.z*420.);float rib=.5+.5*sin(an*64.);vec3 c=vec3(.170,.022,.045);c*=.78+.44*fbm3(vec3(vS.xy*3.,vS.z*8.));c*=mix(.86+.22*mal,.62+.55*rib,can);diffuseColor.rgb=c;`); };
    const pele = faz(13, 22, mp), manga = faz(20, 34, mm), rug = []; for (let i = 0; i <= 20; i++) for (let k = 0; k < 34; k++) { const t = i / 20, a = k / 34 * 6.283; rug.push(i < 3 ? 0 : (Math.sin(a * 2 + t * 21) * Math.sin(t * 34 + Math.cos(a + 1) * 2.4) * .0042 + Math.sin(a * 5 + t * 40) * .0011) * Math.min(1, (t - .1) * 4)); }
    // fitinha amarela no pulso esquerdo, cordão de couro no direito
    const fita = new T.Mesh(new T.TorusGeometry(1, .10, 8, 40), new T.MeshStandardMaterial({ color: lado === 'E' ? '#f0b428' : '#3a2113', roughness: .8 })); fita.castShadow = fita.receiveShadow = true; this.cena.add(fita);
    const pont = []; if (lado === 'E') for (const s of [-1, 1]) { const g = new T.PlaneGeometry(.0085, .046, 1, 4); g.translate(0, -.023, 0); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: '#f0b428', roughness: .8, side: T.DoubleSide })); m.castShadow = true; m.userData.s = s; this.cena.add(m); pont.push(m); }
    return { pele, manga, rug, fita, pont, sw: V() };
  }

  desenhaBraco(h, W, F, D, S, cot, t) {
    const B = a1.copy(F).negate(), el = V(h.s * .30 + W.x * .30, -.47 + W.y * .22, .02 + W.z * .18).add(cot); const p0 = W.clone().addScaledVector(F, .002), L = Math.max(.24, el.distanceTo(W)); el.sub(W).setLength(Math.min(.44, L)).add(W); const p1 = W.clone().addScaledVector(B, .10);
    const pt = (s, o) => { const u = 1 - s; return o.set(0, 0, 0).addScaledVector(p0, u * u).addScaledVector(p1, 2 * u * s).addScaledVector(el, s * s); }, tg = (s, o) => o.set(0, 0, 0).addScaledVector(p0, -2 * (1 - s)).addScaledVector(p1, 2 - 4 * s).addScaledVector(el, 2 * s).normalize();
    const n = D.clone(), si = S.clone(), c = V(), tt = V(); const quad = [];
    for (let i = 0; i <= 24; i++) { const s = i / 24; pt(s, c); tg(s, tt); n.addScaledVector(tt, -n.dot(tt)).normalize(); si.crossVectors(tt, n).normalize(); quad.push([c.clone(), n.clone(), si.clone(), tt.clone()]); }
    const em = (s, k) => { const f = s * 24, i = Math.min(23, f | 0), u = f - i; return a2.copy(quad[i][k]).lerp(quad[i + 1][k], u); };
    const br = h.braco, tubo = (o, s0, s1, raio) => { const p = o.g.attributes.position, sA = o.g.attributes.aS; for (let i = 0; i <= o.NR; i++) { const f = i / o.NR, s = mist(s0, s1, f), ce = em(s, 0).clone(), nn = em(s, 1).clone(), ss = em(s, 2).clone(); for (let k = 0; k < o.NS; k++) { const id = i * o.NS + k, [ra, rb] = raio(f, s, id, i); const x = sA.getX(id), y = sA.getY(id); p.setXYZ(id, ce.x + ss.x * x * ra + nn.x * y * rb, ce.y + ss.y * x * ra + nn.y * y * rb, ce.z + ss.z * x * ra + nn.z * y * rb); } } p.needsUpdate = true; o.g.computeVertexNormals(); };
    tubo(br.pele, 0, .66, (f, s) => { const k = lim((s - .04) / .55); const e = Math.min(1, .74 + s * 5.2); return [mist(.0257, .0425, k ** 1.1) * e, mist(.0179, .0390, k ** 1.05) * e]; });
    tubo(br.manga, .40, 1, (f, s, id, i) => { const k = lim(s / .8), r = br.rug[id]; const punho = i < 3 ? .0035 : i === 3 ? .0020 : .0075 * Math.min(1, (f - .1) * 5); const ini = i === 0 ? -.004 : 0; return [mist(.0385, .0560, k) + .0055 + punho + r + ini, mist(.0355, .0530, k) + .0055 + punho + r + ini]; });
    const sf = .135, ce = em(sf, 0).clone(), nn = em(sf, 1).clone(), ss = em(sf, 2).clone(), t0 = em(sf, 3).clone(); br.fita.position.copy(ce); m1.makeBasis(ss, nn, a3.crossVectors(ss, nn)); br.fita.quaternion.setFromRotationMatrix(m1); br.fita.scale.set(.0284, .0212, .030);
    for (const m of br.pont) { m.position.copy(ce).addScaledVector(nn, .0222).addScaledVector(ss, m.userData.s * .004); br.sw.lerp(a3.set(0, -1, 0).addScaledVector(nn, .35).addScaledVector(ss, m.userData.s * .35 + Math.sin(t * 2.4 + m.userData.s) * .12).normalize(), .3); a3.copy(br.sw).addScaledVector(ss, m.userData.s * .3).normalize().negate(); m.quaternion.setFromUnitVectors(Y, a3); }
    // quadro do antebraço, para prender a manopla
    const sa = .30; h.arm.position.copy(em(sa, 0)); const n3 = em(sa, 1).clone(), s3 = em(sa, 2).clone(); m1.makeBasis(s3, n3, a3.crossVectors(s3, n3)); h.arm.quaternion.setFromRotationMatrix(m1);
  }

  // a mesma mão, em pedra e do tamanho de um morro
  async gigante(pele, braco) {
    const cena = (await new GLTFLoader().parseAsync(buf(DIR), '')).scene; let malha; const o = {}; cena.traverse(n => { if (n.isSkinnedMesh) malha = n; if (n.name) o[n.name] = n; }); cena.updateMatrixWorld(true); malha.material = pele; malha.frustumCulled = false;
    const w = o.wrist, wp = w.position.clone(); for (const d of DEDOS) { const c = d === 'thumb' ? ['-metacarpal', '-phalanx-proximal', '-phalanx-distal', '-tip'] : ['-metacarpal', '-phalanx-proximal', '-phalanx-intermediate', '-phalanx-distal', '-tip']; let p = w; for (const n of c) { p.attach(o[d + n]); p = o[d + n]; } }
    const g = new T.Group(); cena.position.copy(wp).negate(); g.add(cena); const j = {}; for (const d of DEDOS) j[d] = ['-metacarpal', '-phalanx-proximal', '-phalanx-intermediate', '-phalanx-distal', '-tip'].map(n => o[d + n]).filter(Boolean).map(b => ({ b, q: b.quaternion.clone() }));
    const cg = new T.CylinderGeometry(.034, .0262, .34, 22, 14).translate(0, .172, 0); const p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + .10 * Math.sin(y * 60 + p.getX(i) * 90) * Math.min(1, y * 14); p.setX(i, p.getX(i) * .74 * k); p.setZ(i, p.getZ(i) * k + .001); } cg.computeVertexNormals(); const b = new T.Mesh(cg, braco); b.frustumCulled = false; g.add(b); g.visible = false;
    const h = { g, j, o, s: 1, at: [...POSES.aberto] }; const eu = this;
    return { g, poe(n) { h.at = [...POSES[n]]; eu.dobra(h); }, mistura(a, c, k) { h.at = POSES[a].map((v, i) => mist(v, POSES[c][i], k)); eu.dobra(h); }, onde(pos, F, D, e) { D = D.clone().addScaledVector(F, -D.dot(F)).normalize(); const S = V().crossVectors(F, D); m1.makeBasis(D, F.clone().negate(), S); g.quaternion.setFromRotationMatrix(m1); g.position.copy(pos); g.scale.setScalar(e); } };
  }

  // ---------- poses ----------
  poe(d, e, ja) { this.vai('D', d, ja ? 0 : .25); this.vai('E', e, ja ? 0 : .25); }
  vai(l, pose, dur = .25, c = 'dois') { const h = this.maos[l]; let a = typeof pose === 'string' ? POSES[pose] : pose; if (l === 'E') a = espelha(a); h.de = h.at ? [...h.at] : [...a]; h.pa = a; h.t = dur > 0 ? 0 : 1; h.d = dur || 1; h.c = curva[c]; if (!h.at || dur <= 0) h.at = [...a]; }
  // sequência: [[espera, direita, esquerda, duração, curva], ...]
  faz(l) { let t = 0; this.fila = l.map(([e, d, s, du, c]) => { t += e; return { t, d, s, du, c }; }); this.ft = 0; }

  dobra(h) {
    const a = h.at, [ab, op, cu] = a.slice(9, 12), f = a.slice(12, 16), es = a[16]; const g = (o, x, y = 0, z = 0) => { o.b.quaternion.copy(o.q); if (y) o.b.quaternion.multiply(q1.setFromAxisAngle(Y, y)); if (z) o.b.quaternion.multiply(q1.setFromAxisAngle(ZZ, z)); o.b.quaternion.multiply(q1.setFromAxisAngle(X, -x)); };
    const s = h.s, t = h.j.thumb; g(t[0], op * .30, s * (ab * .55 - op * .30), -s * op * .55); g(t[1], cu * .62 + op * .28, 0); g(t[2], cu * 1.0 + op * .22, 0);
    ['index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'].forEach((d, i) => { const j = h.j[d], k = f[i], ab2 = es * [.17, .03, -.10, -.24][i] * s; g(j[0], k * [0, 0, .06, .12][i]); g(j[1], k * 1.32 - es * .04, ab2 * (1 - k)); g(j[2], k * 1.72); g(j[3], k * 1.02); });
  }

  atualiza(dt, t, cam, esc) {
    if (this.fila.length) { this.ft += dt; while (this.fila.length && this.ft >= this.fila[0].t) { const k = this.fila.shift(); if (k.d) this.vai('D', k.d, k.du, k.c || 'dois'); if (k.s) this.vai('E', k.s, k.du, k.c || 'dois'); } }
    this.soco = Math.max(0, this.soco - dt * 3.2);
    for (const l of ['D', 'E']) {
      const h = this.maos[l]; if (h.t < 1) { h.t = Math.min(1, h.t + dt / h.d); const k = h.c(h.t); for (let i = 0; i < h.at.length; i++) h.at[i] = h.de[i] + (h.pa[i] - h.de[i]) * k; }
      const a = h.at, tr = this.tremor || 0; const fa = l === 'D' ? 0 : 1.3; const W = V(a[0] * esc.x, a[1] + esc.y, a[2] * esc.z); W.x += Math.sin(t * .9 + fa) * .0022 - this.bal.x * .05 + sorte(-tr, tr) * .004; W.y += Math.sin(t * 1.55 + fa) * .0034 + this.bal.y * .05 + sorte(-tr, tr) * .004; W.z += this.soco * .05;
      const F = V(a[3], a[4], a[5]).normalize(), D = V(a[6], a[7], a[8]); D.addScaledVector(F, -D.dot(F)).normalize(); const S = V().crossVectors(F, D);
      if (h.s > 0) m1.makeBasis(D, a1.copy(F).negate(), S); else m1.makeBasis(a2.copy(D).negate(), a1.copy(F).negate(), a3.copy(S).negate()); h.g.quaternion.setFromRotationMatrix(m1); h.g.position.copy(W); this.dobra(h); h.g.updateMatrixWorld(true);
      this.desenhaBraco(h, W, F, D, S, V(a[17], a[18], a[19]), t); h.F = F; h.D = D; h.S = S;
    }
    this.sol.position.copy(this.sol.target.position).add(a1.set(.84, .40, .36).applyQuaternion(q2.copy(cam.quaternion).invert()).normalize().multiplyScalar(2));
    this.luz.intensity *= Math.exp(-dt * 5); this.at = t; if (this.arma?.anda) this.arma.anda(dt, t); this.linhas.passo(dt, t);
  }
  brilha(cor, f, z = -.75, y = -.02, x = 0) { this.luz.color.set(cor); this.luz.intensity = f; this.luz.position.set(x, y, z); }

  // ponto da mão no espaço da câmera
  ponta(l, d = 'middle-finger') { return this.maos[l].o[d + '-tip'].getWorldPosition(V()); }
  palma(l, k = .055) { const h = this.maos[l]; return h.g.position.clone().addScaledVector(h.F, .085).addScaledVector(h.D, -k); }

  // ---------- armas ----------
  fiosDeLuz() {
    const n = 60, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const A = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4), B = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4), C = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('iA', A); g.setAttribute('iB', B); g.setAttribute('iC', C); g.instanceCount = 0;
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, vertexShader: `attribute vec4 iA,iB,iC;varying vec2 v;varying vec4 c;void main(){vec3 a=(viewMatrix*vec4(iA.xyz,1.)).xyz,b=(viewMatrix*vec4(iB.xyz,1.)).xyz;vec3 p=mix(a,b,position.x);vec3 s=normalize(cross(b-a,-p));p+=s*position.y*mix(iA.w,iB.w,position.x);v=position.xy;c=iC;gl_Position=projectionMatrix*vec4(p,1.);}`, fragmentShader: `varying vec2 v;varying vec4 c;void main(){float y=abs(v.y);float a=pow(1.-y,2.4)*.45+smoothstep(.30,.08,y)*1.1;gl_FragColor=vec4(mix(c.rgb,vec3(1.),smoothstep(.26,.05,y)*.75)*a*c.a,1.);}` })); m.frustumCulled = false; m.renderOrder = 5; this.cena.add(m);
    const o = { l: [], passo: () => { let k = 0; for (const f of o.l) { const p = f(this.at); if (!p) continue; for (const s of p) { if (k >= n) break; A.setXYZW(k, s.a.x, s.a.y, s.a.z, s.w); B.setXYZW(k, s.b.x, s.b.y, s.b.z, s.w2 ?? s.w); const c = s.c; C.setXYZW(k, c.r, c.g, c.b, s.al ?? 1); k++; } } g.instanceCount = k; A.needsUpdate = B.needsUpdate = C.needsUpdate = true; } }; return o;
  }

  pega(obj, tomba = .38, x = -.0365, y = -.0800, z = .004) { // prende na palma direita: o cabo cruza a mão, a ponta sai pelo lado do polegar
    const g = new T.Group(); const yy = V(0, -Math.sin(tomba), -Math.cos(tomba)), xx = V(0, -Math.cos(tomba), Math.sin(tomba)), zz = V().crossVectors(xx, yy); m1.makeBasis(xx, yy, zz); g.quaternion.setFromRotationMatrix(m1); g.position.set(x, y, z); g.add(obj); obj.traverse(o => { if (o.isMesh && !o.userData.luz) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); this.maos.D.g.add(g); g.visible = false; return g;
  }

  armas() {
    const std = (c, r = .5, m = 0, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o }), M = (g, m) => new T.Mesh(g, m), torno = (pts, n = 24) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n);
    const A = this.A = {};
    // --- varinha de madeira vermelha com ponta de quartzo
    {
      const g = new T.Group(); const tm = tela(64, 256, (c, w, h) => { c.fillStyle = '#6b2114'; c.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { c.strokeStyle = ['#8c3319', '#4a140c', '#b9702c', '#7a2715'][i % 4]; c.globalAlpha = .5; c.lineWidth = sorte(.5, 2); c.beginPath(); const x = sorte(w); c.moveTo(x, 0); c.bezierCurveTo(x + sorte(-9, 9), h * .3, x + sorte(-9, 9), h * .6, x + sorte(-6, 6), h); c.stroke(); } });
      g.add(M(torno([[0, -.055], [.0085, -.054], [.0105, -.046], [.0070, -.040], [.0085, -.034], [.0088, .030], [.0110, .036], [.0112, .042], [.0074, .049], [.0068, .10], [.0082, .115], [.0062, .13], [.0052, .22], [.0040, .285], [.0050, .292], [.0036, .300], [0, .302]]), std('#ffffff', .38, 0, { map: tm })));
      const rl = []; for (let i = 0; i <= 44; i++) rl.push([.0092 + (i % 2) * .0013, -.030 + i * .00136]); g.add(M(torno(rl, 18), std('#d9cbb0', .95)));
      const qz = M(new T.OctahedronGeometry(.0085, 0), new T.MeshPhysicalMaterial({ color: '#e8f4ff', roughness: .08, transmission: 0, transparent: true, opacity: .86, emissive: '#ffd9a0', emissiveIntensity: .35 })); qz.scale.y = 2; qz.position.y = .312; g.add(qz);
      A.varinha = { nome: 'varinha', g: this.pega(g, .62), pose: ['varinha', 'fora'], ponta: V(0, .325, 0), obj: g, brilho: v => { qz.material.emissiveIntensity = v; }, anda: () => { qz.material.emissiveIntensity = Math.max(.35, qz.material.emissiveIntensity * .94); } };
    }
    // --- faca em forma de folha
    {
      const g = new T.Group(), s = new T.Shape(); s.moveTo(-.008, .035); s.bezierCurveTo(-.026, .075, -.021, .135, 0, .195); s.bezierCurveTo(.021, .135, .026, .075, .008, .035); const h = new T.Path(); h.absarc(0, .060, .0052, 0, 6.29); s.holes.push(h);
      const bl = new T.ExtrudeGeometry(s, { depth: .0016, bevelEnabled: true, bevelThickness: .0021, bevelSize: .0075, bevelOffset: -.0075, bevelSegments: 2, curveSegments: 26 }); bl.translate(0, 0, -.0008); g.add(M(bl, std('#cdd5dc', .24, 1))); const cb = M(torno([[0, -.062], [.011, -.060], [.013, -.050], [.0095, -.030], [.0105, 0], [.0092, .026], [.0125, .034], [.0115, .040], [0, .041]]), std('#e6dcc3', .45)); cb.scale.z = .72; g.add(cb);
      for (let i = 0; i < 9; i++) { const t = M(new T.TorusGeometry(.0104, .0016, 6, 20), std('#1d4fc0', .8)); t.rotation.x = Math.PI / 2 + .1; t.scale.y = .74; t.position.y = -.020 + i * .0036; g.add(t); }
      A.faca = { nome: 'faca', g: this.pega(g, .30), pose: ['espada', 'fora'], ponta: V(0, .195, 0), obj: g };
    }
    // --- Quebra-Serra: remo de basalto com lava
    {
      const g = new T.Group(); const pts = Array.from({ length: 46 }, () => [Math.random(), Math.random(), sorte(.7, 1.2)]); const W = 160, H = 320, a = new Uint8ClampedArray(W * H * 4), b = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let f1 = 9, f2 = 9; for (const p of pts) { let dx = Math.abs(x / W - p[0]); dx = Math.min(dx, 1 - dx); let dy = Math.abs(y / H - p[1]); dy = Math.min(dy, 1 - dy) * 2; const d = Math.hypot(dx, dy) * p[2]; if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; } const e = f2 - f1, l = Math.max(0, 1 - e * 34), n = 26 + Math.random() * 18 + e * 60, i = (y * W + x) * 4; a.set([n * 1.02, n * .98, n, 255], i); const q = l * l; b.set([255 * Math.min(1, q * 1.5), 150 * q * q * 1.1, 30 * q ** 4, 255], i); }
      const ct = d => tela(W, H, c => c.putImageData(new ImageData(d, W, H), 0, 0)); const ta = ct(a), tb = ct(b); for (const t of [ta, tb]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2.6, 1.3); }
      const mb = std('#ffffff', .82, .05, { map: ta, emissive: '#ffffff', emissiveMap: tb, emissiveIntensity: 1.5 }); const s = new T.Shape(); const lado = [[.030, .12], [.052, .19], [.060, .34], [.076, .52], [.112, .70], [.132, .86], [.126, .98], [.082, 1.06], [.0, 1.085]]; s.moveTo(-.030, .12); for (const [x, y] of lado.slice(1)) s.lineTo(-x + sorte(-.004, .004), y); for (const [x, y] of [...lado].reverse().slice(1)) s.lineTo(x + sorte(-.004, .004), y); const h = new T.Path(); h.absarc(0, .90, .040, 0, 6.29); s.holes.push(h);
      const ge = new T.ExtrudeGeometry(s, { depth: .020, bevelEnabled: true, bevelThickness: .016, bevelSize: .015, bevelOffset: -.015, bevelSegments: 2 }); ge.translate(0, 0, -.010); g.add(M(ge, mb)); g.add(M(torno([[0, -.20], [.020, -.198], [.024, -.186], [.018, -.172], [.0135, -.165], [.0135, .10], [.024, .108], [.030, .125], [.026, .15], [0, .15]]), std('#3a3634', .5, .8))); const rl = []; for (let i = 0; i <= 56; i++) rl.push([.0150 + (i % 4 < 2 ? .0012 : 0), -.155 + i * .0044]); g.add(M(torno(rl, 18), std('#b98d5c', .85)));
      const anel = M(new T.TorusGeometry(.041, .005, 8, 36), new T.MeshBasicMaterial({ color: '#ff8a2a' })); anel.position.set(0, .90, 0); anel.userData.luz = 1; g.add(anel); g.scale.setScalar(.80);
      A.serra = { nome: 'serra', g: this.pega(g, .30), pose: ['espada', 'fora'], ponta: V(0, .86, 0), obj: g, mat: mb, geo: ge, brilho: v => { mb.emissiveIntensity = v; }, anda: (dt, t) => { mb.emissiveIntensity = mist(mb.emissiveIntensity, 1.35 + Math.sin(t * 2.2) * .3, .06); } };
    }
    // --- Vidro-Trovão: lâmina de vidro com raio preso
    {
      const g = new T.Group(); const s = new T.Shape(); s.moveTo(-.021, .06); s.lineTo(-.026, .20); s.lineTo(-.021, .62); s.lineTo(0, .74); s.lineTo(.021, .62); s.lineTo(.026, .20); s.lineTo(.021, .06); const ge = new T.ExtrudeGeometry(s, { depth: .002, bevelEnabled: true, bevelThickness: .0062, bevelSize: .015, bevelOffset: -.015, bevelSegments: 1 }); ge.translate(0, 0, -.001);
      const mv = new T.MeshPhysicalMaterial({ color: '#9fd4ee', roughness: .10, metalness: 0, transparent: true, opacity: .62, emissive: '#2f7fb8', emissiveIntensity: .28, clearcoat: 1, clearcoatRoughness: .06, flatShading: true }); const bl = M(ge, mv); bl.renderOrder = 2; g.add(bl);
      const mr = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false, uniforms: { uT: { value: 0 }, uA: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float uT,uA;varying vec2 v;${RUIDO}void main(){float s=0.;for(int i=0;i<3;i++){float f=float(i),k=floor(uT*(11.+f*4.))+f*9.;float x=.5+(fbm(vec2(v.y*(6.+f*3.),k*3.7))-.47)*(.95-f*.1);float d=abs(v.x-x);s+=exp(-d*70.)*1.1+exp(-d*13.)*.16;}s*=smoothstep(0.,.05,v.y)*smoothstep(1.,.88,v.y);gl_FragColor=vec4(vec3(.62,.84,1.)*s*uA,1.);}` }); const rp = M(new T.PlaneGeometry(.046, .66), mr); rp.position.y = .39; rp.userData.luz = 1; rp.renderOrder = 3; g.add(rp); const rp2 = rp.clone(); rp2.position.z = .004; g.add(rp2);
      const lt = std('#c99a45', .28, 1); const lua = M(new T.TorusGeometry(.052, .0085, 12, 40, 3.5), lt); lua.rotation.z = Math.PI + (Math.PI - 3.5) / 2; lua.position.y = .098; lua.scale.z = .8; g.add(lua); g.add(M(new T.SphereGeometry(.0135, 18, 12), lt).translateY(.046)); g.add(M(torno([[0, -.088], [.012, -.084], [.0155, -.074], [.011, -.064], [.0105, -.058], [.0118, 0], [.0105, .040], [0, .041]]), std('#c9a273', .55))); for (const y of [-.060, .034]) g.add(M(new T.TorusGeometry(.0112, .0022, 8, 22).rotateX(Math.PI / 2), lt).translateY(y));
      A.vidro = { nome: 'vidro', g: this.pega(g, .34), pose: ['espada', 'fora'], ponta: V(0, .75, 0), obj: g, lamina: bl, brilho: v => { mr.uniforms.uA.value = v; }, anda: (dt, t) => { mr.uniforms.uT.value = t; mr.uniforms.uA.value = mist(mr.uniforms.uA.value, .85, .05); } };
    }
    // --- Eclipse: jian que se parte em lascas de noite
    {
      const g = new T.Group(), aco = std('#d5dbe2', .17, 1), pr = std('#c9ced6', .25, 1); const n = 26, p = [], ix = []; for (let i = 0; i <= n; i++) { const t = i / n, y = .045 + t * .70, w = (i === n ? .0005 : mist(.0165, .0125, t) * (t > .94 ? (1 - t) / .06 * .9 + .1 : 1)), e = mist(.0042, .0026, t) * (i === n ? .1 : 1); p.push(-w, y, 0, 0, y, e, w, y, 0, 0, y, -e); } const pf = []; for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; ix.push(a, b, a + 4, b, b + 4, a + 4); } for (const i of ix) pf.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); const gl = new T.BufferGeometry(); gl.setAttribute('position', new T.Float32BufferAttribute(pf, 3)); gl.computeVertexNormals(); const lam = M(gl, new T.MeshStandardMaterial({ color: '#d5dbe2', roughness: .17, metalness: 1, side: T.DoubleSide })); g.add(lam);
      const nu = new T.Shape(); nu.moveTo(-.046, .020); nu.bezierCurveTo(-.060, .034, -.036, .050, -.026, .036); nu.bezierCurveTo(-.016, .052, .016, .052, .026, .036); nu.bezierCurveTo(.036, .050, .060, .034, .046, .020); nu.bezierCurveTo(.030, .008, .014, .020, 0, .010); nu.bezierCurveTo(-.014, .020, -.030, .008, -.046, .020); const gu = M(new T.ExtrudeGeometry(nu, { depth: .010, bevelEnabled: true, bevelThickness: .003, bevelSize: .002, bevelSegments: 2, curveSegments: 16 }).translate(0, .006, -.005), pr); g.add(gu);
      g.add(M(torno([[0, -.112], [.010, -.110], [.0145, -.100], [.012, -.088], [.0098, -.082], [.0112, -.035], [.0098, .012], [0, .013]]), std('#17120f', .35))); for (const y of [-.080, -.036, .008]) g.add(M(new T.TorusGeometry(.0112, .0019, 8, 22).rotateX(Math.PI / 2), pr).translateY(y));
      const an = M(new T.TorusGeometry(.047, .0042, 10, 60), new T.MeshBasicMaterial({ color: '#ffffff' })); an.position.y = .040; an.userData.luz = 1; g.add(an); const halo = M(new T.PlaneGeometry(.24, .24), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;void main(){float r=length(v);float a=exp(-abs(r-.39)*13.)*.55*smoothstep(1.,.7,r);gl_FragColor=vec4(vec3(.72,.66,1.)*a,1.);}' })); halo.position.y = .040; halo.userData.luz = 1; g.add(halo);
      const mo = std('#07060d', .12, .35, { flatShading: true }); mo.onBeforeCompile = s => { s.uniforms.uT = this.tEsp ||= { value: 0 }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO;uniform float uT;${RUIDO}`).replace('#include <emissivemap_fragment>', `vec2 q=vO.xy*95.;float st=0.;for(int k=0;k<2;k++){vec2 i=floor(q),f=fract(q)-.5;float r=h21(i+float(k)*17.);st+=step(.80,r)*exp(-dot(f,f)*(60.+90.*r))*(.6+.6*sin(uT*3.+r*40.));q*=1.9;}float nb=fbm(vO.xy*22.+uT*.12);totalEmissiveRadiance+=vec3(.80,.72,1.)*st*1.9+vec3(.26,.07,.52)*pow(nb,2.)*1.5;`); };
      const ls = []; for (let i = 0; i < 7; i++) { const s = new T.Shape(), w = mist(.024, .013, i / 6), hh = mist(.098, .104, i / 6); const q = [[-w, sorte(-.006, .010)], [-w * .4, -.012], [w, sorte(.0, .016)], [w * 1.08, hh * .55], [w * .5, hh + sorte(0, .012)], [-w * .2, hh - .008], [-w * 1.1, hh * .7]]; if (i === 6) { q.length = 0; q.push([-w, 0], [w * .2, -.010], [w, .008], [w * .7, .06], [0, .150], [-w * .9, .07]); } q.forEach(([x, y], k) => k ? s.lineTo(x, y) : s.moveTo(x, y)); const m = M(new T.ExtrudeGeometry(s, { depth: .003, bevelEnabled: true, bevelThickness: .0030, bevelSize: .0045, bevelOffset: -.0045, bevelSegments: 1 }).translate(0, 0, -.0015), mo); m.userData.y = .070 + i * .108; g.add(m); ls.push(m); }
      const bor = []; for (let i = 0; i < 9; i++) { const m = M(new T.CylinderGeometry(mist(.0034, .0052, i / 8), mist(.0038, .0062, i / 8), .0225, 8), std(i < 2 ? '#d7b25a' : '#1b2550', .9)); m.castShadow = true; m.frustumCulled = false; this.cena.add(m); m.visible = false; bor.push({ m, p: V(), o: V() }); }
      const e = { k: 0, alvo: 0 }; const nev = [];
      A.eclipse = { nome: 'eclipse', g: this.pega(g, .34), pose: ['espada', 'fora'], ponta: V(0, .80, 0), obj: g, estado: e, desperta: v => { e.alvo = v ? 1 : 0; }, soltos: bor.map(b => b.m), anda: (dt, t) => {
        if (this.tEsp) this.tEsp.value = t; e.k = lim(e.k + Math.sign(e.alvo - e.k) * dt * 1.6); const k = e.k; lam.visible = k < .5; gu.visible = k < .5; an.visible = halo.visible = k >= .35; an.scale.setScalar(.2 + .8 * lim((k - .35) / .4)); an.rotation.z = t; ls.forEach((m, i) => { m.visible = k > .30; const s = curva.sai(lim((k - .30) / .7)); m.position.set(Math.sin(t * 1.7 + i * 1.3) * .0042 + (1 - s) * Math.sin(i * 9) * .16, m.userData.y + Math.sin(t * 2.2 + i) * .0035 + i * .006 * s, Math.cos(t * 1.3 + i * 2) * .004 + (1 - s) * Math.cos(i * 5) * .12); m.rotation.set((1 - s) * i, Math.sin(t * .9 + i) * .24 + (1 - s) * 6, Math.sin(t * 1.1 + i * 2) * .05); });
        // borla
        g.updateWorldMatrix(true, false); const base = V(0, -.113, 0).applyMatrix4(g.matrixWorld); bor.forEach((b, i) => { b.m.visible = this.arma === A.eclipse; const a = i ? bor[i - 1].p : base; if (b.p.distanceTo(base) > .5) b.p.copy(base).y -= .02 * i; const v = b.p.clone().sub(b.o).multiplyScalar(.90); b.o.copy(b.p); b.p.add(v); b.p.y -= 1.9 * dt * dt * 6; b.p.x += Math.sin(t * 1.6 + i * .5) * .00006; b.p.sub(a).setLength(.0225).add(a); b.m.position.copy(a).lerp(b.p, .5); b.m.quaternion.setFromUnitVectors(Y, a1.copy(a).sub(b.p).normalize()); }); if (k > .5 && this.nevoa) this.nevoa(dt, t, g); } };
    }
    // --- Manopla de plasma
    {
      const g = new T.Group(), ac = std('#8e979e', .34, .95), ac2 = std('#5f686f', .42, .95), cob = std('#c8743a', .26, 1, { emissive: '#ff7a2c', emissiveIntensity: 0 }), cer = std('#ece7da', .5), esc = std('#0c1614', .08, .3), bor = std('#1c1d1f', .85); const h = this.maos.D; const presos = [];
      const cx = (w, hh, d, r = .003) => { const s = new T.Shape(); s.moveTo(-w / 2 + r, -hh / 2); s.lineTo(w / 2 - r, -hh / 2); s.lineTo(w / 2, -hh / 2 + r); s.lineTo(w / 2, hh / 2 - r); s.lineTo(w / 2 - r, hh / 2); s.lineTo(-w / 2 + r, hh / 2); s.lineTo(-w / 2, hh / 2 - r); s.lineTo(-w / 2, -hh / 2 + r); s.closePath(); return new T.ExtrudeGeometry(s, { depth: d - .003, bevelEnabled: true, bevelThickness: .0015, bevelSize: .0015, bevelSegments: 1 }).translate(0, 0, -d / 2); };
      // dorso: x=dorso, y=-dedos, z=mínimo
      const dor = new T.Group(); const pl = M(cx(.074, .070, .010, .010), ac); pl.rotation.y = Math.PI / 2; pl.position.set(.0165, -.052, .006); dor.add(pl); const vi = M(new T.SphereGeometry(.0190, 28, 14, 0, 6.29, 0, 1.2), esc); vi.rotation.z = -Math.PI / 2; vi.scale.set(.6, 1, 1); vi.position.set(.0140, -.046, .006); dor.add(vi); const av = M(new T.TorusGeometry(.0185, .0030, 10, 32), cob); av.rotation.y = Math.PI / 2; av.position.set(.0225, -.046, .006); dor.add(av); for (const [y, z] of [[-.022, -.026], [-.022, .038], [-.082, -.026], [-.082, .038]]) { const pf = M(new T.CylinderGeometry(.0036, .0036, .004, 6), ac2); pf.rotation.z = Math.PI / 2; pf.position.set(.0225, y, z); dor.add(pf); }
      const nz = M(torno([[.0105, 0], [.0135, .003], [.0135, .020], [.0105, .026], [.0105, .034], [.0078, .036], [.0072, .010], [0, .008]], 20), cer); nz.rotation.x = Math.PI; nz.position.set(.0225, -.092, .006); dor.add(nz); const boca = M(new T.CircleGeometry(.0074, 20), new T.MeshBasicMaterial({ color: '#0a1a22' })); boca.rotation.x = Math.PI / 2; boca.position.set(.0225, -.110, .006); boca.userData.luz = 1; dor.add(boca); g.add(dor);
      ['index-finger', 'middle-finger', 'ring-finger', 'pinky-finger', 'thumb'].forEach((d, i) => { const j = h.j[d], r = [.0112, .0116, .0110, .0098, .0128][i]; for (let k = d === 'thumb' ? 0 : 1; k < j.length - 1; k++) { const L = j[k + 1].b.position.length(); const m = M(new T.CapsuleGeometry(r * (1 - k * .045), Math.max(.004, L - r * .9), 4, 12), k % 2 ? ac : ac2); m.rotation.x = Math.PI / 2; m.position.z = -L / 2 - (k === j.length - 2 ? .003 : 0); m.scale.set(1, 1, .94); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; j[k].b.add(m); presos.push(m); } });
      const bg = new T.Group(); h.arm.add(bg); const tb = (r0, r1, L, mt, z) => { const m = M(new T.CylinderGeometry(r0, r1, L, 28, 1, false).rotateX(Math.PI / 2), mt); m.scale.y = .90; m.position.z = z; bg.add(m); return m; }; tb(.0440, .0400, .030, ac, -.046); tb(.0430, .0430, .060, bor, 0); tb(.0520, .0500, .034, ac, .056); const fx = tela(128, 16, (c, w, hh) => { c.fillStyle = '#e8b51e'; c.fillRect(0, 0, w, hh); c.fillStyle = '#17181a'; for (let x = -16; x < w + 16; x += 16) { c.beginPath(); c.moveTo(x, hh); c.lineTo(x + 8, hh); c.lineTo(x + 16, 0); c.lineTo(x + 8, 0); c.fill(); } }); fx.wrapS = T.RepeatWrapping; fx.repeat.x = 3; tb(.0526, .0524, .010, std('#ffffff', .6, .1, { map: fx }), .050); const bob = []; for (let i = 0; i < 6; i++) { const t = M(new T.TorusGeometry(.0455, .0038, 10, 40), cob); t.scale.y = .90; t.position.z = -.024 + i * .0098; bg.add(t); bob.push(t); }
      for (const s of [-1, 1]) { const c = new T.CatmullRomCurve3([V(s * .020, .034, .050), V(s * .030, .054, .022), V(s * .026, .052, -.030), V(s * .018, .040, -.060)]); bg.add(M(new T.TubeGeometry(c, 20, .0042, 8), bor)); }
      bg.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); h.g.add(g); g.visible = false;
      A.manopla = { nome: 'manopla', g, extra: [bg, ...presos], pose: ['guarda', 'fora'], ponta: V(.0225, -.115, .006), obj: g, calor: 0, brilho: v => { A.manopla.calor = v; }, anda: (dt, t) => { const m = A.manopla; m.calor = Math.max(0, m.calor - dt * .9); cob.emissiveIntensity = m.calor * 2.2; boca.material.color.setRGB(.04 + m.calor * 1.2, .1 + m.calor * 1.6, .14 + m.calor * 2); bob.forEach((b, i) => { b.scale.x = 1 + .05 * m.calor * Math.sin(t * 40 + i); }); } };
    }
    // --- Fios de luz: cama de gato entre os dedos
    {
      const cor = new T.Color('#ffd98a'); const l = t => { if (this.arma !== A.fios || !A.fios.liga) return null; const d = DEDOS.map(n => this.ponta('D', n)), e = DEDOS.map(n => this.ponta('E', n)), s = []; const li = (a, b, al) => { const N = 4; let u = a; for (let i = 1; i <= N; i++) { const k = i / N, p = a.clone().lerp(b, k); p.y -= Math.sin(k * Math.PI) * .010 * (1 + .5 * Math.sin(t * 2 + al * 9)); s.push({ a: u, b: p, w: .0024, c: cor, al: (.55 + .35 * Math.sin(t * 5 + al * 20 + i)) * A.fios.liga }); u = p; } }; for (let i = 0; i < 5; i++) li(d[i], e[i], i * .13); li(d[1], e[3], .7); li(d[3], e[1], .8); return s; }; this.linhas.l.push(l);
      A.fios = { nome: 'fios', g: new T.Group(), pose: ['fiosA', 'fiosA'], liga: 1, obj: null, ponta: V() };
    }
    // --- Garras da Onça
    {
      const am = new T.MeshPhysicalMaterial({ color: '#e08a1e', roughness: .14, clearcoat: 1, emissive: '#c8560a', emissiveIntensity: .42, transparent: true, opacity: .95 }), pa = std('#d9b25a', .7), ex = []; const pg = []; const N = 14, S = 9, ps = [], ix = []; for (let i = 0; i <= N; i++) { const t = i / N, a = t * 1.25, r = .0062 * Math.pow(1 - t, .75) + .0002, R = .062; const c = V(0, Math.cos(a) * R - R + .010, -Math.sin(a) * R), tn = V(0, -Math.sin(a), -Math.cos(a)), up = V(0, Math.cos(a), -Math.sin(a)); for (let k = 0; k < S; k++) { const an = k / S * 6.283; const q = c.clone().addScaledVector(X, Math.cos(an) * r * .72).addScaledVector(up, Math.sin(an) * r * 1.15); ps.push(q.x, q.y, q.z); } } for (let i = 0; i < N; i++) for (let k = 0; k < S; k++) { const a = i * S + k, b = i * S + (k + 1) % S; ix.push(a, b, a + S, b, b + S, a + S); } const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); gg.setIndex(ix); gg.computeVertexNormals(); am.side = T.DoubleSide;
      for (const l of ['D', 'E']) for (const d of ['index-finger', 'middle-finger', 'ring-finger', 'pinky-finger']) { const b = this.maos[l].j[d][1].b, m = M(gg, am); m.position.set(0, .0065, -.012); m.scale.setScalar(d === 'pinky-finger' ? .84 : 1); b.add(m); ex.push(m); for (let i = 0; i < 3; i++) { const t = M(new T.TorusGeometry(.0112, .0014, 6, 20), pa); t.position.z = -.012 - i * .0030; b.add(t); ex.push(t); } }
      ex.forEach(m => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; });
      A.garras = { nome: 'garras', g: new T.Group(), extra: ex, pose: ['garra', 'garra'], ponta: V(), luva: 1, brilho: v => { am.emissiveIntensity = v; }, anda: () => { am.emissiveIntensity = mist(am.emissiveIntensity, .42, .05); } };
    }
    A.maos = { nome: 'maos', g: new T.Group(), pose: ['repouso', 'repouso'], ponta: V() };
    for (const k in A) { A[k].g.visible = false; (A[k].extra || []).forEach(m => { m.visible = false; }); }
  }

  troca(nome, ja) {
    const n = this.A[nome]; if (this.arma === n) return; const v = this.arma; const poe = () => { if (v) { v.g.visible = false; (v.extra || []).forEach(m => { m.visible = false; }); (v.soltos || []).forEach(m => { m.visible = false; }); } this.arma = n; n.g.visible = true; (n.extra || []).forEach(m => { m.visible = true; }); this.pele.uLuva.value = n.luva || 0; };
    this.fila = []; if (ja) { poe(); this.poe(...n.pose, true); return; }
    this.vai('D', 'fora', .14, 'entra'); this.vai('E', 'fora', .14, 'entra'); this.fila = []; this.trocando = .15; this.depois = () => { poe(); this.vai('D', n.pose[0], .30, 'volta'); this.vai('E', n.pose[1], .30, 'volta'); };
  }
  passoTroca(dt) { if (this.trocando > 0) { this.trocando -= dt; if (this.trocando <= 0) this.depois(); } }
  volta(d = .35) { const n = this.arma; this.vai('D', n.pose[0], d); this.vai('E', n.pose[1], d); }
  // ponta da arma no espaço da câmera
  pontaArma() { const a = this.arma; if (a.nome === 'maos' || a.nome === 'garras' || a.nome === 'fios') return this.palma('D'); return a.ponta.clone().applyMatrix4((a.obj || a.g).matrixWorld); }
}
