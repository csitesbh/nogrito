// Golpes que mexem na imagem do mundo inteiro: cortar a paisagem em pedaços, virar gravura e apagar com borracha.
// O cenário é desenhado numa folha invisível; aqui a folha vai para a tela já cortada, gravada ou apagada.
import * as T from 'three';
import { RUIDO, sorte } from './util.js';
import { uni } from './cenario.js';

const MAXV = 6000;

// gravura de cordel: tinta preta talhada sobre poucas cores chapadas, no papel
const GRAVURA = `
vec3 papel(vec2 p){return vec3(.955,.900,.775)*(.95+.07*fbm(p*7.))*(.985+.03*vn(p*260.));}
float lum(vec2 u){vec3 c=texture2D(t,u).rgb;return dot(c,vec3(.3,.59,.11));}
vec3 gravura(vec2 u){
 vec2 px=vec2(1./(uAsp*uAlt),1./uAlt)*uFino;vec2 q=(u-.5)*vec2(uAsp,1.);
 vec3 c=vec3(0.);c+=texture2D(t,u).rgb*2.;c+=texture2D(t,u+px*vec2(2.2,0.)).rgb;c+=texture2D(t,u-px*vec2(2.2,0.)).rgb;c+=texture2D(t,u+px*vec2(0.,2.2)).rgb;c+=texture2D(t,u-px*vec2(0.,2.2)).rgb;c/=6.;
 float l=dot(c,vec3(.3,.59,.11));float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),sa=(mx-mn)/(mx+.02);
 // contorno
 vec2 e=px*1.5;float a=lum(u+vec2(-e.x,e.y)),b=lum(u+vec2(e.x,e.y)),d=lum(u-e),f=lum(u+vec2(e.x,-e.y));float bo=abs(a-f)+abs(b-d);
 // cores do cordel
 vec3 cor=vec3(.955,.900,.775);
 if(c.b>c.r*1.10&&c.b>.42)cor=mix(vec3(.93,.70,.26),vec3(.90,.42,.17),smoothstep(-.10,.42,q.y-uHor*.5+(fbm(q*3.)-.5)*.2));
 if(c.g>=c.r*.98&&c.g>c.b*1.18)cor=vec3(.24,.47,.27);
 if(c.r>c.g*1.30&&c.r>c.b*1.35)cor=vec3(.80,.24,.13);
 if(c.b>c.r*1.35&&c.b<.60)cor=vec3(.13,.30,.55);
 if(sa<.22&&l>.42)cor=vec3(.955,.900,.775);
 // talhos: raios que saem de trás do casarão no céu, fileiras deitadas no chão
 vec2 z=q-vec2(uCen,uHor);float r=length(z),an=atan(z.y,z.x);float chao=smoothstep(.006,-.006,z.y);
 float on=(fbm(q*5.)-.5);float ra=abs(fract(an*17.5+on*.55)-.5)*2.;
 float pf=max(.004,-z.y+.012);float li=abs(fract(log(pf)*9.5+on*.7+z.x*.25)-.5)*2.;
 float v=mix(ra,li,chao);v=v*.86+.14*vn(q*70.);
 float k=smoothstep(.10,.86,l);float w=fwidth(v)*1.3+.03;
 float claro=smoothstep(v-w,v+w,k*1.18-.06);          // onde a goiva tirou madeira não pega tinta
 claro*=1.-smoothstep(.13,.30,bo);
 vec3 pap=papel(q);vec3 base=min(cor*1.04,vec3(1.))*pap/vec3(.955,.900,.775);
 float tinta=.90+.10*smoothstep(.3,.6,fbm(q*24.));vec3 ink=mix(base,vec3(.085,.062,.058),tinta);
 return mix(ink,base,claro);}
`;

export class Telao {
  constructor(r, q) {
    this.r = r; this.q = q; this.modo = null; this.pecas = []; this.W = 1; this.H = 1;
    this.cena = new T.Scene(); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, -10, 10);
    this.u = {
      uT: uni.uT, t: { value: null }, uAsp: { value: 1.6 }, uAlt: { value: 720 }, uFino: { value: 1 }, uHor: { value: 0 }, uCen: { value: 0 },
      uGr: { value: 0 }, uEsc: { value: 0 }, uAnda: { value: 1 }, uCai: { value: 0 }, uLinha: { value: new T.Color('#fff2d0') }, uFundo: { value: new T.Color('#0b0705') },
    };
    // pedaços da folha
    const g = this.g = new T.BufferGeometry(); this.a = {};
    for (const [n, k] of [['p0', 2], ['p1', 2], ['uvs', 2], ['cc', 2], ['al', 4]]) { const t = new T.BufferAttribute(new Float32Array(MAXV * k), k); t.setUsage(T.DynamicDrawUsage); g.setAttribute(n, t); this.a[n] = t; }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(MAXV * 3), 3)); g.setDrawRange(0, 0);
    const vs = (som) => `attribute vec2 p0,p1,uvs,cc;attribute vec4 al;uniform float uAsp,uAnda,uCai;varying vec2 vU;varying vec4 vA;varying float vL,vK;
      void main(){vU=uvs;vA=al;vec2 p=mix(p0,p1,uAnda);float t=max(0.,uCai-al.x*.55);vec2 c=mix(cc,cc,1.);vec2 d=p-c;
       float gx=t*(1.4+al.y*2.6)*(al.z>.5?1.:-1.),gz=t*(al.w-.5)*2.4;float cg=cos(gx);vL=t>0.?.72+.28*cg:1.;vK=step(cg,0.);
       d.y*=cg;d=mat2(cos(gz),sin(gz),-sin(gz),cos(gz))*d;float pe=1.+t*(al.y-.35)*.5;c+=vec2((al.w-.5)*.9*t+sin(t*5.+al.x*9.)*.05*min(t,1.),.28*t*al.y-1.25*t*t);
       p=c+d*pe;${som ? 'p+=vec2(.010,-.014)*(1.+t*3.);' : ''}gl_Position=vec4(p.x/uAsp*2.,p.y*2.,0.,1.);}`;
    const base = { transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: T.DoubleSide };
    this.sombra = new T.Mesh(g, new T.ShaderMaterial({ ...base, uniforms: this.u, vertexShader: vs(true), fragmentShader: 'uniform float uAnda,uCai;varying vec2 vU;varying vec4 vA;varying float vL,vK;void main(){gl_FragColor=vec4(0.,0.,0.,.42*min(1.,uCai*4.));}' }));
    this.folha = new T.Mesh(g, new T.ShaderMaterial({ ...base, uniforms: this.u, vertexShader: vs(false), fragmentShader: `uniform sampler2D t;uniform float uT,uAsp,uAlt,uFino,uHor,uCen,uGr,uEsc,uCai;varying vec2 vU;varying vec4 vA;varying float vL,vK;${RUIDO}${GRAVURA}
      void main(){vec2 u=vU;vec3 c=texture2D(t,u).rgb;
       if(uGr>.001){vec2 q=(u-.5)*vec2(uAsp,1.);float r=length((q-vec2(uCen,uHor+.06))*vec2(.8,1.));float bo=r+(fbm(q*6.)-.5)*.22+(vn(vec2(atan(q.y,q.x)*26.,r*9.))-.5)*.09;float k=smoothstep(bo-.008,bo+.008,uGr*1.65-.12);float fe=smoothstep(.05,.0,abs(bo-(uGr*1.65-.12)))*step(uGr,.995);vec3 g=k>.001?gravura(u):c;c=mix(c,g,k);c=mix(c,vec3(.07,.05,.045),fe*.92);}
       if(vK>.5)c=papel((u-.5)*vec2(uAsp,1.)*1.3)*.93;
       c*=vL*(1.-uEsc);gl_FragColor=vec4(c,1.);}` }));
    // riscos dos cortes
    const gl = this.gl = new T.BufferGeometry(); this.lp = new T.BufferAttribute(new Float32Array(40 * 6 * 3), 3); this.ll = new T.BufferAttribute(new Float32Array(40 * 6 * 4), 4); gl.setAttribute('position', this.lp); gl.setAttribute('l4', this.ll); gl.setDrawRange(0, 0); this.riscos = [];
    this.linhas = new T.Mesh(gl, new T.ShaderMaterial({ ...base, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: this.u, vertexShader: 'attribute vec4 l4;uniform float uAsp;varying vec4 vL;void main(){vL=l4;gl_Position=vec4(position.x/uAsp*2.,position.y*2.,0.,1.);}', fragmentShader: 'uniform vec3 uLinha;varying vec4 vL;void main(){float v=abs(vL.y);float cab=smoothstep(vL.z,vL.z-.05,vL.x)*smoothstep(vL.w-.02,vL.w+.25,vL.x);float a=(pow(max(0.,1.-v),3.)*.55+smoothstep(.34,.12,v))*cab;gl_FragColor=vec4(mix(uLinha,vec3(1.),smoothstep(.34,.08,v))*a,clamp(a,0.,1.));}' }));
    for (const [m, o] of [[this.sombra, 1], [this.folha, 2], [this.linhas, 3]]) { m.frustumCulled = false; m.renderOrder = o; this.cena.add(m); }
    // borracha: a tela mostra o desenho a lápis e depois o papel em branco por onde ela passou
    this.b = { uT: uni.uT, t: this.u.t, uAsp: this.u.uAsp, uAlt: this.u.uAlt, uFino: this.u.uFino, uTan: { value: .46 }, uM: { value: new T.Matrix3() }, uN: { value: 0 }, uP: { value: Array.from({ length: 16 }, () => new T.Vector3()) }, uQuando: { value: 0 }, uLarg: { value: 13 }, uVolta: { value: 0 } };
    const gq = new T.PlaneGeometry(2, 2);
    this.quadro = new T.Mesh(gq, new T.ShaderMaterial({ ...base, transparent: false, uniforms: this.b, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform sampler2D t;uniform float uT,uAsp,uAlt,uFino,uTan,uN,uQuando,uLarg,uVolta;uniform mat3 uM;uniform vec3 uP[16];varying vec2 vU;${RUIDO}
      float lum(vec2 u){vec3 c=texture2D(t,u).rgb;return dot(c,vec3(.3,.59,.11));}
      void main(){vec3 c=texture2D(t,vU).rgb;vec3 d=uM*vec3((vU.x*2.-1.)*uTan*uAsp,(vU.y*2.-1.)*uTan,-1.);vec2 p=d.xy/max(-d.z,.05)*150.+vec2(0.,1.7);
       // distância até o caminho da borracha: xy no plano da casa, z = hora em que passou
       float um=0.,dois=0.;vec2 rui=vec2(fbm(p*.16),fbm(p*.16+7.))-.5;vec2 pr=p+rui*5.;
       for(int i=0;i<15;i++){if(float(i)+1.>=uN)break;vec3 a=uP[i],b=uP[i+1];vec2 ab=b.xy-a.xy;float k=clamp(dot(pr-a.xy,ab)/dot(ab,ab),0.,1.);float h=mix(a.z,b.z,k);if(h>uQuando)continue;float r=length(pr-a.xy-ab*k);float g=smoothstep(uLarg*1.04,uLarg*.86,r+(vn(p*.9)-.5)*2.6);float idade=uQuando-h;um=max(um,g*smoothstep(0.,.05,idade));dois=max(dois,smoothstep(uLarg*.98,uLarg*.62,r+(vn(p*.7+3.)-.5)*5.)*smoothstep(.55,.95,idade));}
       float rst=smoothstep(.0,1.,um);
       if(rst>.002){vec2 px=vec2(1./(uAsp*uAlt),1./uAlt)*uFino*1.2;float a=lum(vU+vec2(-px.x,px.y)),b=lum(vU+px),e=lum(vU-px),f=lum(vU+vec2(px.x,-px.y));float bo=abs(a-f)+abs(b-e);vec2 q=(vU-.5)*vec2(uAsp,1.);
        float gr=vn(q*vec2(420.,420.)),gr2=vn(q*900.);vec3 pap=vec3(.972,.962,.935)*(.965+.05*gr);float l=lum(vU);
        float lap=smoothstep(.045,.24,bo)*(.55+.45*gr2);float h=abs(fract((q.x+q.y*.8)*46.+(vn(q*9.)-.5)*1.4)-.5)*2.;lap=max(lap,smoothstep(.62,.95,h)*smoothstep(.52,.16,l)*.55*(.5+.5*gr));
        lap*=1.-dois*.965;float bor=smoothstep(.55,.0,abs(um-.5))*step(.01,um)*step(um,.99);
        float manch=dois*(.5-abs(fbm(p*vec2(.10,.34))-.5))*.13;vec3 dn=mix(pap,vec3(.24,.24,.27),lap*.80);dn-=manch*.5;dn=mix(dn,vec3(.62,.60,.60),bor*.25);c=mix(c,dn,rst*(1.-uVolta));}
       gl_FragColor=vec4(c,1.);}` })); this.quadro.frustumCulled = false; this.cenaB = new T.Scene(); this.cenaB.add(this.quadro); this.frente = new T.Scene(); // o que fica na frente da folha
  }

  folhas() { // cria ou ajusta as folhas invisíveis no tamanho da tela
    const v = this.r.getDrawingBufferSize(new T.Vector2()); if (this.alvo && this.alvo.width === v.x && this.alvo.height === v.y) return; this.alvo?.dispose();
    this.alvo = new T.WebGLRenderTarget(v.x, v.y, { samples: this.q.movel ? 2 : 4, colorSpace: T.NoColorSpace, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, wrapS: T.MirroredRepeatWrapping, wrapT: T.MirroredRepeatWrapping }); this.u.t.value = this.alvo.texture; this.u.uAlt.value = v.y; this.u.uAsp.value = v.x / v.y; this.u.uFino.value = Math.max(1, v.y / 760);
  }

  // ---------- cortes ----------
  abre(modo) { // 'corte' ou 'borracha'
    this.modo = modo; this.folhas(); this.congela = false; this.u.uGr.value = 0; this.u.uEsc.value = 0; this.u.uCai.value = 0; this.u.uAnda.value = 1; this.riscos = [];
    const a = this.u.uAsp.value * .5 + .20, b = .70; this.pecas = [{ p: [[-a, -b], [a, -b], [a, b], [-a, b]], u: [[-a, -b], [a, -b], [a, b], [-a, b]], al: [0, .5, 1, .5] }]; this.monta(this.pecas.map(x => x.p)); this.b.uN.value = 0; this.b.uVolta.value = 0;
  }
  fecha() { this.modo = null; this.congela = false; this.frente.clear(); }

  // corta tudo o que está na tela por uma reta (ângulo em graus, distância do centro) e desliza as metades
  corta(ang, dist, desliza = .02, abre = .003, o = {}) {
    const a = ang * Math.PI / 180, tx = Math.cos(a), ty = Math.sin(a), nx = -ty, ny = tx, novo = [], de = [];
    for (const f of this.pecas) {
      const s = f.p.map(p => p[0] * nx + p[1] * ny - dist); const lado = [[], []];
      for (let i = 0; i < f.p.length; i++) { const k = (i + 1) % f.p.length, A = s[i] >= 0 ? 0 : 1; lado[A].push([f.p[i], f.u[i]]); if ((s[i] >= 0) !== (s[k] >= 0)) { const t = s[i] / (s[i] - s[k]), P = [f.p[i][0] + (f.p[k][0] - f.p[i][0]) * t, f.p[i][1] + (f.p[k][1] - f.p[i][1]) * t], U = [f.u[i][0] + (f.u[k][0] - f.u[i][0]) * t, f.u[i][1] + (f.u[k][1] - f.u[i][1]) * t]; lado[0].push([P, U]); lado[1].push([P, U]); } }
      lado.forEach((l, i) => { if (l.length < 3) return; const c = i ? -1 : 1, m = o.so ? (i ? 0 : 1) : c; de.push(l.map(x => [...x[0]])); novo.push({ p: l.map(x => [x[0][0] + tx * desliza * m + nx * abre * c, x[0][1] + ty * desliza * m + ny * abre * c]), u: l.map(x => x[1]), al: [Math.random(), Math.random(), Math.random(), Math.random()] }); });
    }
    if (novo.length > 420) return; this.pecas = novo; this.monta(de); this.u.uAnda.value = 0; this.anda = o.dur ?? .10; this.risca(ang, dist, o.grosso ?? .012, o.risco ?? .22);
  }
  monta(de) {
    const { p0, p1, uvs, cc, al } = this.a, As = this.u.uAsp.value; let k = 0;
    this.pecas.forEach((f, n) => {
      let cx = 0, cy = 0; for (const p of f.p) { cx += p[0]; cy += p[1]; } cx /= f.p.length; cy /= f.p.length;
      for (let i = 1; i + 1 < f.p.length; i++) for (const j of [0, i, i + 1]) { if (k >= MAXV) return; const d = de ? de[n][j] : f.p[j]; p0.setXY(k, d[0], d[1]); p1.setXY(k, f.p[j][0], f.p[j][1]); uvs.setXY(k, f.u[j][0] / As + .5, f.u[j][1] + .5); cc.setXY(k, cx, cy); al.setXYZW(k, ...f.al); k++; }
    });
    this.g.setDrawRange(0, k); for (const n of ['p0', 'p1', 'uvs', 'cc', 'al']) this.a[n].needsUpdate = true;
  }
  risca(ang, dist, larg = .012, dur = .22) { this.riscos.push({ a: ang * Math.PI / 180 + (Math.random() < .5 && dur < .4 ? Math.PI : 0), d: dist, larg, t: 0, dur }); if (this.riscos.at(-1).a !== ang * Math.PI / 180) this.riscos.at(-1).d = -dist; if (this.riscos.length > 40) this.riscos.shift(); }

  passo(dt) {
    if (!this.modo) return; if (this.u.uAnda.value < 1) { const x = Math.min(1, (this.u.uAnda.value0 ?? 0) + dt / this.anda); this.u.uAnda.value0 = x; this.u.uAnda.value = 1 - (1 - x) ** 3; if (x >= 1) this.u.uAnda.value0 = 0; }
    let k = 0; this.riscos = this.riscos.filter(r => (r.t += dt) < r.dur);
    for (const r of this.riscos) {
      const x = r.t / r.dur, L = this.u.uAsp.value * .5 + .75, tx = Math.cos(r.a), ty = Math.sin(r.a), nx = -ty, ny = tx, w = r.larg * (1 - x) ** .6 * 2.2, cab = Math.min(1.3, x * 4.2), rab = Math.max(-.3, x * 2.4 - 1.2);
      const v = (s, l) => { this.lp.setXYZ(k, tx * L * s + nx * (r.d + w * l), ty * L * s + ny * (r.d + w * l), 0); this.ll.setXYZW(k, s * .5 + .5, l, cab, rab); k++; }; v(-1, -1); v(1, -1); v(1, 1); v(-1, -1); v(1, 1); v(-1, 1);
    }
    this.gl.setDrawRange(0, k); this.lp.needsUpdate = this.ll.needsUpdate = true;
  }

  // desenha o mundo. Devolve true quando ela mesma cuidou da tela
  mostra(cena, cam) {
    if (!this.modo) return false; const r = this.r; this.folhas(); const caindo = this.modo === 'corte' && this.u.uCai.value > 0;
    if (caindo && !this.congela) { this.congela = true; }
    if (!caindo) { r.setRenderTarget(this.alvo); r.clear(); r.render(cena, cam); r.setRenderTarget(null); r.clear(); } else r.render(cena, cam);
    if (this.modo === 'borracha') { this.b.uTan.value = Math.tan(cam.fov * Math.PI / 360); this.b.uM.value.setFromMatrix4(cam.matrixWorld); r.render(this.cenaB, this.cam); if (this.frente.children.length) { r.clearDepth(); r.render(this.frente, cam); } } else {
      // onde ficam o horizonte e o casarão na tela agora
      const v = new T.Vector3(0, 1.7, -400).project(cam); this.u.uHor.value = v.y * .5; this.u.uCen.value = v.x * .5 * this.u.uAsp.value; this.sombra.visible = caindo; if (!caindo) { const c = this.u.uFundo.value; r.setClearColor(c, 1); r.clearColor(); r.setClearColor(0, 0); } r.render(this.cena, this.cam);
    }
    return true;
  }
}
export const angulos = () => { const l = [0, 90, 45, 135, 22, 158, 68, 112]; for (let i = l.length - 1; i > 0; i--) { const k = (Math.random() * (i + 1)) | 0;[l[i], l[k]] = [l[k], l[i]]; } return l.map(a => a + sorte(-7, 7)); };
