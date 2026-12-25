// Céu, montanhas, bosque, jardim e gramado. O fundo é pintado uma vez e só muda de luz.
import * as T from 'three';
import { luzes, LUZGL, RUIDO, V, sorte, mist, lim } from './util.js';

const G = Math.PI / 180;
export const uni = {
  uT: { value: 0 }, uNoite: { value: 0 }, uTinta: { value: new T.Color(1, 1, 1) }, uClarao: { value: 0 },
  uSopro: { value: new T.Vector4(0, 0, -150, 0) }, // x,z origem da onda de vento, w força
  uSoproR: { value: 0 }, uMar: { value: 0 }, uLuz: { value: 0 }, ...luzes,
  uVala: { value: new T.Vector4(0, 0, 10, 0) }, uBrasa: { value: 0 }, uBrasaC: { value: new T.Color('#ff5a1a') }, uFuC: { value: new T.Color('#ff8038') }, uFoco: { value: new T.Vector3(0, 0, -1) }, uCz: { value: new T.Vector2(0, 0) }, // Purple: até onde o mundo perdeu a cor e até onde ela já voltou
  // rastro queimado no gramado: x perto, x longe, largura, força
};
// tinta de luz do dia/noite aplicada em tudo o que foi pintado de dia
export const NOITEGL = `
uniform float uNoite,uMar,uLuz,uClarao;uniform vec3 uTinta,uFoco;uniform vec2 uCz;
vec3 cinza(vec3 c,vec3 d){if(uCz.x<.001)return c;float a=acos(clamp(dot(d,uFoco),-1.,1.));a+=.05*sin(d.x*23.+d.y*17.)+.04*sin(d.y*41.-d.x*13.);float k=smoothstep(uCz.x,uCz.x-.20,a)*(1.-smoothstep(uCz.y,uCz.y-.20,a));float l=dot(c,vec3(.3,.59,.11));float f=exp(-pow((a-uCz.x+.08)/.055,2.))+exp(-pow((a-uCz.y+.08)/.07,2.))*step(.01,uCz.y);return mix(c,vec3(pow(l,1.12))*vec3(.96,.92,1.06),k)+vec3(.50,.16,.95)*f*.55;}
vec3 ambiente(vec3 c,vec3 p){float l=dot(c,vec3(.3,.59,.11));
 vec3 n=mix(vec3(l),c,.55)*vec3(.20,.23,.46)*1.15;n+=vec3(.10,.07,.20)*pow(l,2.);
 vec3 m=mix(vec3(l),c,.35)*vec3(.16,.62,.70);float d=clamp(-p.z/420.,0.,1.);m=mix(m*1.25,vec3(.02,.34,.46),d*.62);
 c=mix(c,n,uNoite);c=mix(c,m,uMar);c=mix(c,c*vec3(1.25,1.12,.86)+vec3(.55,.44,.22),uLuz*.85);c=cinza(c,normalize(p-vec3(0.,1.7,0.)));return c*uTinta+uClarao;}
`;
const VPOS = `varying vec3 vW;varying vec2 vU;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;

export function carregaTex(url) {
  const t = new T.TextureLoader().load(url);
  t.colorSpace = T.NoColorSpace; t.anisotropy = 4; return t;
}

export class Cenario {
  constructor(cena, q) {
    this.cena = cena; this.q = q;
    this.ceu(); this.gramado(); this.plantas(); this.capim(); this.postes(); this.mar();
  }

  ceu() {
    const NA = 96, NE = 34, p = [], u = [], ix = [];
    for (let j = 0; j <= NE; j++) for (let i = 0; i <= NA; i++) {
      const a = mist(-100, 100, i / NA) * G, e = mist(-4.75, 64, j / NE) * G;
      p.push(Math.sin(a) * Math.cos(e) * 1400, Math.sin(e) * 1400 + 1.7, -Math.cos(a) * Math.cos(e) * 1400); u.push(i / NA, j / NE);
    }
    for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) { const k = j * (NA + 1) + i; ix.push(k, k + 1, k + NA + 2, k, k + NA + 2, k + NA + 1); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix);
    this.matCeu = new T.ShaderMaterial({
      uniforms: {
        ...uni, dia: { value: carregaTex('img/ceu-dia.webp') }, noite: { value: carregaTex('img/ceu-noite.webp') }, sd: { value: carregaTex('img/serra-dia.webp') }, sn: { value: carregaTex('img/serra-noite.webp') }, uAbre: { value: 0 },
        uSerra: { value: new T.Vector4(0, 0, 0, 0) }, // afunda, treme, corte ligado, calor da borda
        uCS: { value: new T.Vector4(6, 0, 0, 0) }, // altura do corte em graus, inclinação, quanto deslizou, quanto caiu
        uFu: { value: [0, 1, 2].map(() => new T.Vector4(0, 0, 0, 0)) }, // furos: azimute e altura em graus, raio, calor
      },
      vertexShader: VPOS, side: T.DoubleSide, depthWrite: false, toneMapped: false,
      fragmentShader: `uniform sampler2D dia,noite,sd,sn;uniform float uT,uAbre;uniform vec3 uFuC;uniform vec4 uSerra,uCS,uFu[3];varying vec3 vW;varying vec2 vU;${RUIDO}${NOITEGL}
      vec4 serra(vec2 p,float k){vec2 u=vec2(p.x/200.+.5,(p.y+4.75)/23.242);if(u.y>.997||u.y<.0)return vec4(0.);vec4 a=texture2D(sd,u),b=texture2D(sn,u);return vec4(mix(a.rgb,b.rgb,k),a.a);}
      float linha(float x){return uCS.x+uCS.y*x*.01+(vn(vec2(x*1.7,3.))-.5)*.10;}
      void main(){vec3 d=texture2D(dia,vU).rgb,n=texture2D(noite,vU).rgb;
       // a noite entra como mancha que se espalha a partir da lua
       vec2 c=(vU-vec2(.5,.35))*vec2(2.9,1.);float r=length(c)+.16*fbm(vU*vec2(14.,5.)+uT*.25);float k=smoothstep(r-.16,r+.02,uNoite*1.95-.02)*smoothstep(0.,.04,uNoite);
       vec3 col=mix(d,n,k);
       // a serra fica na frente do céu e pode quebrar
       vec2 p=vec2((vU.x-.5)*200.,vU.y*68.75-4.75);p.x+=uSerra.y*(sin(uT*47.)*.10+sin(uT*31.+p.y)*.06);p.y+=uSerra.x*25.+uSerra.y*sin(uT*53.)*.05;
       vec4 m;if(uSerra.z<.5)m=serra(p,k);else if(uSerra.z>1.5){float s=(p.x+p.y*.75)/8.5+.37,f=min(fract(s),1.-fract(s))*8.5;float o=(h21(vec2(floor(s),5.))-.42)*uCS.w;vec2 q=p-vec2(-.6,.8)*o;m=serra(q,k);m.rgb=mix(m.rgb,mix(vec3(.50,.43,.36),vec3(.16,.15,.26),k)*(.7+.6*vn(p*vec2(20.,3.))),smoothstep(.42,.0,f)*min(1.,abs(uCS.w)*.5));m.rgb+=vec3(1.,.6,.3)*smoothstep(.16,.0,f)*uSerra.w*.7;}else{float yl=linha(p.x);vec4 lo=p.y<yl?serra(p,k):vec4(0.);float bo=smoothstep(.55,.0,yl-p.y);lo.rgb=mix(lo.rgb,mix(vec3(.52,.46,.40),vec3(.20,.19,.30),k)*(.75+.5*vn(p*vec2(3.,22.))),bo*.85);lo.rgb+=vec3(1.,.55,.25)*bo*uSerra.w*.8;
        vec2 q=p-vec2(uCS.z,uCS.w);vec4 hi=q.y>linha(q.x)?serra(q,k):vec4(0.);float bh=smoothstep(.40,.0,q.y-linha(q.x));hi.rgb*=1.-.45*bh;m=vec4(mix(lo.rgb,hi.rgb,hi.a),max(lo.a,hi.a));}
       for(int i=0;i<3;i++){if(uFu[i].z>.01){vec2 e=p-uFu[i].xy;float an=atan(e.y,e.x),r=uFu[i].z*(1.+.10*(vn(vec2(an*3.+float(i)*7.,2.))-.5)+.05*(vn(vec2(an*11.,5.))-.5)),q=length(e);float bo=smoothstep(r+1.1,r,q);m.rgb=mix(m.rgb,mix(vec3(.30,.25,.21),vec3(.10,.09,.16),k)*(.7+.6*vn(vec2(an*24.,q*3.))),bo*.8);m.rgb+=uFuC*smoothstep(r+.55,r,q)*uFu[i].w;m.a*=smoothstep(r-.06,r+.06,q);}}
       col=mix(col,m.rgb,m.a);
       // mar: água de cima para baixo, com a luz ondulando
       vec3 dir=normalize(vW);vec3 a1=mix(vec3(.01,.16,.27),vec3(.10,.62,.70),smoothstep(-.05,.75,dir.y));
       float cx=fbm(dir.xz/(dir.y+.22)*2.6+vec2(uT*.12,uT*.07)),cy=fbm(dir.xz/(dir.y+.22)*5.3-vec2(uT*.10,-uT*.09));
       float luzA=smoothstep(.12,.62,dir.y)*pow(1.-abs(cx-cy)*2.6>0.?1.-abs(cx-cy)*2.6:0.,3.);a1+=vec3(.55,.85,.80)*luzA*.75;
       float ang=atan(dir.x,-dir.z);float rai=fbm(vec2(ang*7.+uT*.05,uT*.11));a1+=vec3(.25,.55,.55)*pow(rai,3.)*1.6*smoothstep(-.1,.5,dir.y);
       col=mix(col,a1,smoothstep(0.,1.,uMar));
       // luz: céu abrindo em ouro e branco
       vec2 e=(vU-vec2(.5,.425))*vec2(2.9,1.);float rr=length(e),aa=atan(e.y,e.x);vec2 ci=vec2(cos(aa),sin(aa));float nuv=fbm(ci*1.7+ci*(rr*3.2-uT*.22)+vec2(13.,5.));
       float feixe=pow(.5+.5*sin(aa*18.+fbm(ci*3.1+uT*.2)*7.),3.);
       vec3 ouro=mix(vec3(1.,.97,.88),vec3(.98,.72,.36),smoothstep(.02,.85,rr+nuv*.30));ouro+=feixe*.22*smoothstep(1.1,.1,rr);ouro=mix(ouro,vec3(.56,.42,.42),smoothstep(.55,.85,nuv)*smoothstep(.25,.7,rr)*.55);
       float ab=smoothstep(rr-.25,rr+.05,uAbre*1.7)*smoothstep(0.,.06,uAbre);col=mix(col,ouro,ab);
       gl_FragColor=vec4(cinza(col,dir)*uTinta+uClarao,1.);}`,
    });
    this.uS = this.matCeu.uniforms; this.nFuro = 0;
    const m = new T.Mesh(g, this.matCeu); m.renderOrder = -10; m.frustumCulled = false; this.cena.add(m);
  }

  gramado() {
    const g = new T.CircleGeometry(460, 72, 0, Math.PI); g.rotateX(-Math.PI / 2); g.translate(0, 0, 8);
    this.matGrama = new T.ShaderMaterial({
      uniforms: { ...uni }, vertexShader: VPOS, toneMapped: false,
      fragmentShader: `uniform float uT,uSoproR,uBrasa;uniform vec3 uBrasaC;uniform vec4 uSopro,uVala;varying vec3 vW;varying vec2 vU;${RUIDO}${LUZGL}${NOITEGL}
      void main(){vec2 p=vW.xz;vec3 quente=vec3(0.);float d=length(p);
       float a=fbm(p*.045),b=fbm(p*.9),c=fbm(p*vec2(9.,5.));
       float fx=smoothstep(-.12,.12,sin((p.x+2.2)*.70)*1.);// faixas do corte
       vec3 g1=vec3(.255,.395,.105),g2=vec3(.415,.545,.180);
       vec3 col=mix(g1,g2,.18+.42*fx+.42*a);col*=mix(.80+.40*b,1.,smoothstep(30.,140.,d));col*=mix(.66+.68*c,1.,smoothstep(6.,45.,d));
       col=mix(col,vec3(.60,.62,.30),smoothstep(.56,.78,fbm(p*.11+4.))*.28);
       // caminho de cascalho
       float bd=(fbm(p*1.6)-.5)*.9;float rua=max(max(abs(p.x)-3.1-(fbm(p*.5)-.5)*.8,p.y+11.+(fbm(p*1.1)-.5)*7.),-p.y-108.);
       float anel=abs(length(p-vec2(0.,-118.))-9.2)-3.1;float patio=max(abs(p.x)-44.,abs(p.y+142.6)-4.2);
       float k=min(min(rua,anel),patio)+bd*.5;float cam=smoothstep(.35,-.25,k);
       vec3 cas=mix(vec3(.70,.62,.48),vec3(.84,.76,.61),fbm(p*.7))*(.80+.32*vn(p*mix(26.,3.,smoothstep(8.,70.,d))));
       col=mix(col,cas,cam);col*=1.-.22*smoothstep(.9,.0,abs(k-.25));
       // sombra suave da casa e do bosque
       col*=1.-.38*smoothstep(-139.,-149.,p.y)*smoothstep(46.,38.,abs(p.x));col*=mix(1.,.70,smoothstep(168.,215.,d));
       // onda de vento passando na grama
       float w=length(p-uSopro.xz);float on=exp(-pow((w-uSoproR)/9.,2.))*uSopro.w;col+=vec3(.22,.24,.12)*on*(1.-cam)*(.5+.5*c);
       col=mix(col,vec3(.60,.68,.60),smoothstep(170.,460.,d)*.55);
       // rastro queimado deixado pelo feixe
       if(uVala.w>.001){float t=clamp((-p.y-5.)/143.,0.,1.);float w=mix(1.1,uVala.z,t);float q=abs(p.x-mix(uVala.x,uVala.y,t))/w+(fbm(p*.55)-.5)*.75;float v=smoothstep(1.,.72,q)*smoothstep(-2.6,-6.4,p.y+(fbm(p*1.3)-.5)*3.)*uVala.w;vec3 te=mix(vec3(.105,.080,.062),vec3(.235,.180,.135),fbm(p*2.3));float ra=smoothstep(.09,.0,abs(fbm(p*1.1+7.)-.48));col=mix(col,te,v);col*=1.+.25*smoothstep(.25,.0,abs(q-.92))*v;quente=(uBrasaC*ra*1.3+(uBrasaC+.06)*smoothstep(.20,.0,abs(q-.86))*.9)*v*uBrasa;}
       vec3 l=luzFx(vW);col=ambiente(col,vW)+col*l+quente;
       // luz ondulada no fundo do mar
       float q=pow(1.-abs(fbm(p*.22+uT*.25)-fbm(p*.22-uT*.21+9.))*2.3,6.);col+=uMar*vec3(.25,.55,.50)*max(q,0.)*.5*smoothstep(160.,20.,d);
       gl_FragColor=vec4(col,1.);}`,
    });
    const m = new T.Mesh(g, this.matGrama); m.renderOrder = -5; m.frustumCulled = false; this.cena.add(m);
  }

  matPlaca(tex, balanco, extra = {}, decl = '') {
    return new T.ShaderMaterial({
      uniforms: { ...uni, t: { value: tex }, uCor: { value: 1 }, ...extra }, transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide, vertexShader: VPOS,
      fragmentShader: `uniform sampler2D t;uniform float uT,uCor;${decl}varying vec3 vW;varying vec2 vU;${RUIDO}${LUZGL}${NOITEGL}
      void main(){vec2 u=vU;${balanco}vec4 c=texture2D(t,u);if(c.a<.02)discard;vec3 col=c.rgb*uCor;col=ambiente(col,vW)+col*luzFx(vW);gl_FragColor=vec4(col,c.a);}`,
    });
  }

  plantas() {
    const tb = carregaTex('img/bosque.webp'); tb.wrapS = T.RepeatWrapping;
    const faixa = (R, y0, h, rep, des, cor, ordem) => {
      const N = 60, p = [], u = [], ix = [];
      for (let i = 0; i <= N; i++) { const a = mist(-100, 100, i / N) * G; for (const j of [0, 1]) { p.push(Math.sin(a) * R, y0 + j * h, -Math.cos(a) * R); u.push(i / N * rep + des, j); } }
      for (let i = 0; i < N; i++) ix.push(i * 2, i * 2 + 2, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 1);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix);
      const mt = this.matPlaca(tb, `u.x+=(vn(vec2(vW.x*.25,uT*.9))-.5)*.0012*smoothstep(.2,.8,vU.y);vec2 ae=vec2(atan(vW.x,-vW.z),atan(vW.y-1.7,length(vW.xz)))*57.29578;for(int i=0;i<3;i++)if(uFu[i].z>.01&&length(ae-uFu[i].xy)+(vn(ae*1.7)-.5)*1.3<uFu[i].z*1.02)discard;if(uSerra.z>.5&&uSerra.z<1.5&&ae.y>uCS.x+uCS.y*ae.x*.01+(vn(ae*vec2(5.,1.))-.5)*.16)discard;`, { uFu: this.uS.uFu, uSerra: this.uS.uSerra, uCS: this.uS.uCS }, 'uniform vec4 uFu[3],uSerra,uCS;'); mt.uniforms.uCor.value = cor;
      const m = new T.Mesh(g, mt); m.renderOrder = ordem; m.frustumCulled = false; this.cena.add(m);
    };
    faixa(268, -.6, 37, 3.6, .37, .78, -4); faixa(214, -.45, 29, 3.1, .08, 1, -3);
    // jardim na frente da casa: mesma projeção usada na pintura
    const g = new T.PlaneGeometry(124, 52); g.translate(0, 21 + 1.7, 0); g.scale(.4, .4, 1); g.translate(0, 1.7 * .6, -60);
    this.jardim = new T.Mesh(g, this.matPlaca(carregaTex('img/jardim.webp'), `u.x+=(vn(vec2(vW.x*.6,uT*1.3))-.5)*.0011*smoothstep(.36,.60,vU.y);if(uVala.w>.01&&abs(vW.x/-vW.z*150.-uVala.y)/(uVala.z*.94)+(vn(vW.xy*2.2)-.5)*.35<uVala.w*1.05-.05)discard;`, {}, 'uniform vec4 uVala;'));
    this.jardim.renderOrder = 6; this.jardim.frustumCulled = false; this.cena.add(this.jardim);
  }

  capim() {
    const n = this.q.capim, base = [], ix = [], lad = []; let k = 0;
    for (let b = 0; b < 6; b++) {
      const a = b / 6 * 6.283 + sorte(-.4, .4), r = sorte(0, .035), h = sorte(.7, 1.15), inc = sorte(.15, .55), w = sorte(.006, .010);
      const cx = Math.cos(a), cz = Math.sin(a);
      for (let s = 0; s < 3; s++) { const t = s / 2.6, l = w * (1 - t * .75), x = cx * (r + inc * t * t * .13), z = cz * (r + inc * t * t * .13); for (const q of [-1, 1]) { base.push(x - cz * l * q, t * h, z + cx * l * q); lad.push(q); } }
      base.push(cx * (r + inc * .15), h, cz * (r + inc * .15)); lad.push(0);
      for (let s = 0; s < 2; s++) ix.push(k + s * 2, k + s * 2 + 1, k + s * 2 + 3, k + s * 2, k + s * 2 + 3, k + s * 2 + 2); ix.push(k + 4, k + 5, k + 6); k += 7;
    }
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(base, 3)); g.setAttribute('lado', new T.Float32BufferAttribute(lad, 1)); g.setIndex(ix);
    const a = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      let r, an; do { r = 2.4 + 24 * Math.pow(Math.random(), .62); an = sorte(-1.45, 1.45); } while (Math.abs(Math.sin(an) * r) < 3.5 && Math.cos(an) * r > 10.5);
      a[i * 4] = Math.sin(an) * r; a[i * 4 + 1] = -Math.cos(an) * r; a[i * 4 + 2] = sorte(.055, .115) * (1 + r * .012); a[i * 4 + 3] = Math.random();
    }
    g.setAttribute('inst', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const mt = new T.ShaderMaterial({
      uniforms: { ...uni }, side: T.DoubleSide, toneMapped: false,
      vertexShader: `attribute vec4 inst;attribute float lado;uniform float uT,uSoproR;uniform vec4 uSopro;varying vec3 vW;varying float vH,vS,vL;${RUIDO}
      void main(){vec3 p=position;float c=cos(inst.w*6.283),s=sin(inst.w*6.283);p.xz=mat2(c,-s,s,c)*p.xz;float e=inst.z;p*=vec3(1.+e*4.,e,1.+e*4.);vec3 w=vec3(inst.x+p.x,p.y,inst.y+p.z);
       float v=vn(w.xz*.35+vec2(uT*.9,uT*.35))-.35;float k=position.y*position.y;w.x-=v*k*.075;w.z-=v*k*.03;
       float d=length(w.xz-uSopro.xz);float on=exp(-pow((d-uSoproR)/14.,2.))*uSopro.w;w.z+=on*k*.16;w.y-=on*k*e*.35;w.x+=sin(uT*40.+inst.w*30.)*on*k*.02;
       vW=w;vH=position.y;vS=inst.w;vL=lado;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `uniform float uT;varying vec3 vW;varying float vH,vS,vL;${LUZGL}${NOITEGL}
      void main(){vec3 c=mix(vec3(.13,.23,.045),vec3(.50,.64,.20),pow(clamp(vH,0.,1.),1.15));c*=.78+.44*vS;c+=vec3(.10,.09,.0)*smoothstep(.2,1.,vL)*vH;if(vS>.93)c=mix(c,vec3(.66,.62,.30),.6*vH);c=ambiente(c,vW)+c*luzFx(vW);gl_FragColor=vec4(c,1.);}`,
    });
    const m = new T.Mesh(g, mt); m.frustumCulled = false; m.renderOrder = 7; this.cena.add(m);
  }

  postes() {
    // lampiões que acendem quando anoitece
    const p = []; for (const s of [-1, 1]) for (const z of [-62, -80, -98]) p.push(s * 5.6, 3.95, z);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    const m = new T.Points(g, new T.ShaderMaterial({
      uniforms: { ...uni, uPx: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
      vertexShader: `uniform float uPx;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=uPx*5.2/-v.z;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform float uNoite;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*26.)*1.4+exp(-r*4.2)*.55;a*=smoothstep(1.,.6,r);gl_FragColor=vec4(vec3(1.,.72,.36)*a*uNoite,1.);}`,
    })); m.renderOrder = 8; m.frustumCulled = false; this.lampioes = m; this.cena.add(m);
  }

  // Reino do Mar: baleias, cardume e bolhas
  mar() {
    const g = new T.Group(); g.visible = false; this.gMar = g; this.cena.add(g);
    const N = 30, S = 18, p = [], n = [], ix = [], perfil = t => {
      const r = Math.pow(Math.sin(Math.min(1, t * 1.02 + .015) * Math.PI), .62) * (1 - .30 * t) * (t < .5 ? 1 : 1 - suaveP(.5, 1, t) * .62);
      return Math.max(.02, r * 3.5);
    };
    function suaveP(a, b, x) { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); }
    for (let i = 0; i <= N; i++) { const t = i / N, r = perfil(t), y = Math.sin(t * 2.6 - .4) * .55 - .3; for (let k = 0; k <= S; k++) { const a = k / S * 6.2832; const ry = r * (Math.sin(a) < 0 ? 1.05 + .16 * Math.sin(t * 3.14) : .84); p.push(Math.cos(a) * r, y + Math.sin(a) * ry, (t - .42) * 26); } }
    for (let i = 0; i < N; i++) for (let k = 0; k < S; k++) { const a = i * (S + 1) + k; ix.push(a, a + S + 1, a + 1, a + 1, a + S + 1, a + S + 2); }
    const nad = (pts) => { const b = p.length / 3; for (const q of pts) p.push(...q); for (let i = 1; i < pts.length - 1; i++) ix.push(b, b + i, b + i + 1); };
    for (const s of [-1, 1]) {
      nad([[s * 2.6, -1.4, -4.2], [s * 4.6, -2.3, -3.6], [s * 7.4, -3.1, -1.2], [s * 9.0, -3.4, 1.9], [s * 7.2, -3.0, 1.4], [s * 4.6, -2.2, -.8], [s * 2.7, -1.6, -1.6]]);
      nad([[0, .35, 13.2], [s * 1.8, .45, 13.6], [s * 4.0, .6, 15.4], [s * 5.0, .7, 17.6], [s * 3.2, .55, 16.4], [s * 1.0, .4, 15.6], [0, .35, 15.0]]);
    }
    nad([[0, 2.0, 5.0], [0, 3.5, 7.2], [0, 1.6, 8.4]]);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setIndex(ix); geo.computeVertexNormals();
    const mt = new T.ShaderMaterial({
      uniforms: { ...uni }, side: T.DoubleSide, transparent: true, toneMapped: false,
      vertexShader: `uniform float uT;varying vec3 vN,vL,vW;void main(){vec3 p=position;float f=uT*.75+modelMatrix[3].x*.03;p.y+=sin(f-p.z*.16)*(.10+pow(max(p.z,0.)/14.,1.6)*2.6);p.y+=abs(p.x)>2.8&&p.z<4.?sin(f*1.1)*(abs(p.x)-2.6)*.24:0.;vL=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `uniform float uT,uMar;varying vec3 vN,vL,vW;${RUIDO}
      void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float b=smoothstep(.4,-1.6,vL.y);vec3 c=mix(vec3(.045,.13,.19),vec3(.50,.68,.70),b*.75);c*=.82+.36*fbm(vL.xz*.8);c*=1.-.45*smoothstep(.45,.55,fract(vL.x*2.4))*step(vL.y,-.7)*step(vL.z,1.)*step(-9.8,vL.z);
       float cau=pow(max(0.,1.-abs(fbm(vW.xz*.16+uT*.3)-fbm(vW.xz*.16-uT*.24+5.))*2.5),5.);c+=vec3(.35,.75,.70)*cau*max(n.y,0.)*.9;c+=vec3(.10,.34,.38)*pow(1.-abs(dot(n,normalize(cameraPosition-vW))),2.5);
       float d=length(vW-cameraPosition);c=mix(c,vec3(.03,.34,.45),clamp((d-40.)/230.,0.,.82));gl_FragColor=vec4(c,smoothstep(.15,.8,uMar));}`,
    });
    this.baleias = [[-26, 62, -120, 1.5, 0], [44, 84, -175, 1.9, 2.1], [6, 47, -85, 1.0, 4.4]].map(([x, y, z, s, f]) => { const m = new T.Mesh(geo, mt); m.scale.setScalar(s); m.frustumCulled = false; m.renderOrder = 9; g.add(m); return { m, x, y, z, f }; });
    // peixes
    const np = this.q.movel ? 160 : 360, pg = new T.InstancedBufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute([0, 0, -.5, .10, 0, 0, 0, .16, 0, 0, 0, -.5, 0, -.16, 0, .10, 0, 0, 0, 0, -.5, 0, .16, 0, -.10, 0, 0, 0, 0, -.5, -.10, 0, 0, 0, -.16, 0, .10, 0, 0, 0, 0, .42, 0, .16, 0, .10, 0, 0, 0, -.16, 0, 0, 0, .42, 0, 0, .36, 0, .2, .62, 0, -.2, .62], 3));
    const s = new Float32Array(np * 4); for (let i = 0; i < np; i++) { s[i * 4] = Math.random(); s[i * 4 + 1] = Math.random(); s[i * 4 + 2] = Math.random(); s[i * 4 + 3] = i % 3; }
    pg.setAttribute('inst', new T.InstancedBufferAttribute(s, 4)); pg.instanceCount = np;
    const pm = new T.Mesh(pg, new T.ShaderMaterial({
      uniforms: { ...uni }, side: T.DoubleSide, transparent: true, toneMapped: false,
      vertexShader: `attribute vec4 inst;uniform float uT;varying float vB;void main(){float k=inst.w;vec3 ce=k<.5?vec3(-22.,13.,-52.):k<1.5?vec3(30.,20.,-80.):vec3(2.,30.,-60.);float R=6.+inst.y*5.+k*2.;float a=inst.x*6.283+uT*(.55+.15*k);vec3 o=ce+vec3(cos(a)*R,(inst.z-.5)*8.+sin(a*2.+inst.y*6.)*1.4,sin(a)*R);
       vec3 p=position*(1.2+inst.z*.8);p.x+=sin(uT*9.+inst.x*50.+p.z*3.)*.09*(p.z+.5);float c=cos(-a),s=sin(-a);p.xz=mat2(c,-s,s,c)*p.xz;vB=.5+.5*sin(a*3.+inst.y*9.);gl_Position=projectionMatrix*viewMatrix*vec4(o+p,1.);}`,
      fragmentShader: `uniform float uMar;varying float vB;void main(){gl_FragColor=vec4(mix(vec3(.10,.40,.48),vec3(.80,.97,.95),vB*vB),smoothstep(.2,.9,uMar));}`,
    })); pm.frustumCulled = false; pm.renderOrder = 9; g.add(pm);
  }

  atualiza(dt, t) {
    uni.uT.value = t;
    uni.uSoproR.value += dt * 95; uni.uSopro.value.w = Math.max(0, uni.uSopro.value.w - dt * .55);
    uni.uClarao.value = Math.max(0, uni.uClarao.value - dt * 2.4); uni.uBrasa.value = Math.max(0, uni.uBrasa.value - dt * .10); this.uS.uSerra.value.w = Math.max(0, this.uS.uSerra.value.w - dt * .5); this.uS.uFu.value.forEach(v => { v.w = Math.max(0, v.w - dt * .16); });
    if (this.curando) { const c = this.curando, k = Math.min(1, (c.t += dt) / c.d), q = 1 - k * k * (3 - 2 * k); this.uS.uSerra.value.x = c.s.x * q; this.uS.uCS.value.z = c.c.z * q; this.uS.uCS.value.w = c.c.w * q; this.uS.uFu.value.forEach((v, i) => { v.z = c.f[i] * q; }); uni.uVala.value.w = c.v * q; if (k >= 1) this.inteira(); }
    this.gMar.visible = uni.uMar.value > .02;
    if (this.gMar.visible) for (const b of this.baleias) { const x = ((b.x + t * 3.1 + b.f * 40 + 130) % 260) - 130; b.m.position.set(x, b.y + Math.sin(t * .3 + b.f) * 3, b.z); b.m.rotation.set(Math.sin(t * .3 + b.f) * .10, -Math.PI / 2 - .12, 0); }
  }
  // corta a serra numa altura (graus) e deixa a parte de cima solta para deslizar
  cortaSerra(alt, inc = 0) { this.uS.uCS.value.set(alt, inc, 0, 0); this.uS.uSerra.value.z = 1; this.uS.uSerra.value.w = 1; }
  fatiaSerra() { this.uS.uCS.value.set(6, 0, 0, 0); this.uS.uSerra.value.z = 2; this.uS.uSerra.value.w = 1; }
  furaSerra(p, r) { const i = this.nFuro++ % 3, d = Math.hypot(p.x, p.z), v = this.uS.uFu.value[i]; v.set(Math.atan2(p.x, -p.z) / G, Math.atan2(p.y - 1.7, d) / G, r, 1); return v; }
  cura(d) { if (this.uS.uSerra.value.x || this.uS.uSerra.value.z || uni.uVala.value.w || this.nFuro) this.curando = { t: 0, d, s: this.uS.uSerra.value.clone(), c: this.uS.uCS.value.clone(), f: this.uS.uFu.value.map(v => v.z), v: uni.uVala.value.w }; }
  inteira() { this.curando = null; this.jardim.visible = true; const s = this.uS; s.uSerra.value.set(0, 0, 0, 0); s.uCS.value.set(6, 0, 0, 0); s.uFu.value.forEach(v => v.set(0, 0, 0, 0)); uni.uVala.value.w = 0; uni.uBrasa.value = 0; this.nFuro = 0; }
  sopro(x, z, f = 1) { uni.uSopro.value.set(x, 0, z, f); uni.uSopro.value.y = 0; uni.uSoproR.value = 0; }
}
