/* SON EMİR: çizim motoru. three.js (MIT) üstünde: paket çözücü, malzemeler, ışık, son işlem. */
import * as T from './three.js';

/* ---------- ortak GLSL ---------- */
export const ORTAK = `
precision highp float; precision highp int; precision highp sampler2D; precision highp samplerCube;
#define PI 3.14159265
#define sat(x) clamp(x,0.,1.)
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
`;
const GURULTU = `
uniform sampler2D uGur;
float gn(vec2 p){return texture(uGur,p).r;}
float gf(vec2 p){return gn(p)*.5+gn(p*2.03+.17)*.25+gn(p*4.11+.53)*.125+gn(p*8.23+.31)*.0625+.03;}
float tri(vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;return gn(p.zy)*w.x+gn(p.xz)*w.y+gn(p.xy)*w.z;}
`;
const PBR = `
float D_g(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d+1e-6);}
float V_g(float nv,float nl,float a){float k=a*.5;return .25/((nv*(1.-k)+k)*(nl*(1.-k)+k)+1e-5);}
vec3 envB(vec3 f0,float r,float nv){const vec4 c0=vec4(-1.,-.0275,-.572,.022),c1=vec4(1.,.0425,1.04,-.04);vec4 q=r*c0+c1;float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;vec2 ab=vec2(-1.04,1.04)*a+q.zw;return f0*ab.x+ab.y;}
`;

export const VS_TAM = `#version 300 es
in vec3 position; out vec2 v; void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;

/* ---------- yükleyiciler ---------- */
export async function indir(url, say) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  if (!say || !r.body) return r.arrayBuffer();
  const rd = r.body.getReader(), par = []; let n = 0;
  for (;;) { const q = await rd.read(); if (q.done) break; par.push(q.value); n += q.value.length; say(q.value.length); }
  const o = new Uint8Array(n); let k = 0; for (const p of par) { o.set(p, k); k += p.length; } return o.buffer;
}
async function ac(buf) { return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }

/* paket: fark + zikzak + bayt düzlemi + gzip */
export async function paket(buf) {
  const b = await ac(buf), dv = new DataView(b); if (dv.getUint32(0, true) !== 0x5A555247) throw new Error('paket');
  const hl = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, hl)).trim()), u8 = new Uint8Array(b, 8 + hl), out = {};
  const kol = (off, n, k, by, f) => { // k sütun, her biri by bayt
    for (let c = 0; c < k; c++) { let a = 0, o = off + c * by * n; for (let i = 0; i < n; i++) { let z = 0; for (let q = 0; q < by; q++) z |= u8[o + q * n + i] << (8 * q); a = (a + ((z >>> 1) ^ -(z & 1))) | 0; f(i, c, a); } }
  };
  for (const h of H) {
    const n = h.n, g = new T.BufferGeometry();
    const P = new Float32Array(n * 3); kol(h.p, n, 3, 2, (i, c, a) => { P[i * 3 + c] = h.lo[c] + (a & 65535) * h.sc; });
    const N = new Int16Array(n * 4), ox = new Float32Array(n * 2), m = 2 / ((1 << h.nb) - 1); kol(h.nr, n, 2, 2, (i, c, a) => { ox[i * 2 + c] = a * m - 1; });
    for (let i = 0; i < n; i++) { let x = ox[i * 2], z = ox[i * 2 + 1]; const y = 1 - Math.abs(x) - Math.abs(z); if (y < 0) { const t = (1 - Math.abs(z)) * (x >= 0 ? 1 : -1); z = (1 - Math.abs(x)) * (z >= 0 ? 1 : -1); x = t; } const l = 32767 / Math.hypot(x, y, z); N[i * 4] = x * l; N[i * 4 + 1] = y * l; N[i * 4 + 2] = z * l; }
    const by = (off, k) => { const A = new Uint8Array(n * 4); kol(off, n, k, 1, (i, c, a) => { A[i * 4 + c] = a & 255; }); return A; };
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('aN', new T.BufferAttribute(N, 4, true));
    g.setAttribute('aC', new T.BufferAttribute(by(h.c, 3), 4, true)); g.setAttribute('aR', new T.BufferAttribute(by(h.r, 4), 4, true));
    if (h.u !== undefined) { const U = new Float32Array(n * 2); kol(h.u, n, 2, 2, (i, c, a) => { U[i * 2 + c] = ((a & 65535) - 4096) / 4096; }); g.setAttribute('uv', new T.BufferAttribute(U, 2)); }
    if (h.lk) { const A = new Uint8Array(n * 4), B = h.lk > 4 ? new Uint8Array(n * 4) : null; kol(h.l, n, h.lk, 1, (i, c, a) => { (c < 4 ? A : B)[i * 4 + (c & 3)] = a & 255; }); g.setAttribute('aL', new T.BufferAttribute(A, 4, true)); if (B) g.setAttribute('aM', new T.BufferAttribute(B, 4, true)); }
    if (h.xk) g.setAttribute('aX', new T.BufferAttribute(by(h.x, h.xk), 4, true));
    if (h.mo) h.mo.forEach((q, j) => { const D = new Int16Array(n * 4); kol(q[2], n, 3, 2, (i, c, a) => { D[i * 4 + c] = ((a << 16) >> 16); }); g.setAttribute('aD' + j, new T.BufferAttribute(D, 4, false)); });
    const I = n > 65535 ? new Uint32Array(h.t * 3) : new Uint16Array(h.t * 3); kol(h.i, h.t * 3, 1, 4, (i, c, a) => { I[i] = a; }); g.setIndex(new T.BufferAttribute(I, 1));
    const lo = h.lo, r = 65535 * h.sc; g.boundingSphere = null; g.computeBoundingSphere(); g.computeBoundingBox && g.computeBoundingBox();
    out[h.ad] = { g, h };
  }
  return out;
}
export async function doku(buf, o = {}) {
  const im = await createImageBitmap(new Blob([buf]), { imageOrientation: o.ters === false ? 'none' : 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const t = new T.Texture(im); t.flipY = false; t.colorSpace = o.duz ? T.NoColorSpace : T.SRGBColorSpace; t.wrapS = t.wrapT = o.sar || T.ClampToEdgeWrapping; if (o.sarS) t.wrapS = o.sarS;
  t.generateMipmaps = o.mip !== false; t.minFilter = o.mip === false ? T.LinearFilter : T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = o.an || 1; if (o.tek) { t.format = T.RedFormat; t.unpackAlignment = 1; } t.needsUpdate = true; return t;
}
export function tuvalDoku(c, o = {}) { const t = new T.Texture(c); t.colorSpace = o.duz ? T.NoColorSpace : T.SRGBColorSpace; t.wrapS = t.wrapT = o.sar || T.ClampToEdgeWrapping; t.generateMipmaps = o.mip !== false; t.minFilter = o.mip === false ? T.LinearFilter : T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = o.an || 1; t.needsUpdate = true; return t; }

/* tekrarlayan gürültü dokusu (R: pürüzsüz, G: hücresel, B: ince, A: beyaz) */
function gurultu() {
  const n = 512, d = new Uint16Array(n * n * 4), yf = (v) => { if (v < 6.2e-5) return 0; const e = Math.floor(Math.log2(v)); return ((e + 15) << 10) | Math.min(1023, Math.round((v / Math.pow(2, e) - 1) * 1024)); }; let s = 1234567; const rn = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const kat = (f) => { const g = new Float32Array(f * f); for (let i = 0; i < f * f; i++) g[i] = rn(); return (x, y) => { const X = x * f / n, Y = y * f / n, i = Math.floor(X), j = Math.floor(Y); let u = X - i, v = Y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => g[((j + b) % f) * f + (i + a) % f]; return (q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v; }; };
  const A = [8, 16, 32, 64].map(kat), B = [32, 64, 128].map(kat), pts = []; for (let i = 0; i < 12 * 12; i++) pts.push([rn(), rn()]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let a = 0, k = .5; for (const f of A) { a += f(x, y) * k; k *= .5; } let b = 0; k = .5; for (const f of B) { b += f(x, y) * k; k *= .5; }
    const gx = x / n * 12, gy = y / n * 12, i = Math.floor(gx), j = Math.floor(gy); let m = 9; for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) { const p = pts[((j + r + 12) % 12) * 12 + (i + q + 12) % 12]; const dx = i + q + p[0] - gx, dy = j + r + p[1] - gy; m = Math.min(m, dx * dx + dy * dy); }
    const o = (y * n + x) * 4; d[o] = yf(Math.min(1, a / .9375)); d[o + 1] = yf(Math.min(1, Math.sqrt(m) * .7843)); d[o + 2] = yf(Math.min(1, b / .875)); d[o + 3] = yf(rn());
  }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat, T.HalfFloatType); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

/* ---------- malzemeler ---------- */
const VS_SET = `#version 300 es
${ORTAK}
in vec3 position; in vec4 aN,aC,aR;
#ifdef UV
in vec2 uv;
#endif
#ifdef PISMIS
in vec4 aL;
#endif
#ifdef PISMIS2
in vec4 aM;
#endif
#ifdef EK
in vec4 aX;
#endif
#if MORF>0
in vec4 aD0; uniform float uD0;
#endif
#if MORF>1
in vec4 aD1; uniform float uD1;
#endif
#if MORF>2
in vec4 aD2; uniform float uD2;
#endif
#if MORF>3
in vec4 aD3; uniform float uD3;
#endif
#ifdef INST
in mat4 instanceMatrix;
#endif
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
#ifdef INCE
centroid out vec4 vZ;
#endif
centroid out vec3 vP,vN,vO,vON; centroid out vec4 vC,vR,vL,vM,vX; centroid out vec2 vU; out float vI;
#ifdef BAS
uniform mat4 uBas; uniform vec3 uBasM;
#endif
void main(){
  vec3 p=position,n=normalize(aN.xyz); vX=vec4(0.);
#ifdef EK
  vX=aX;
#endif
#if MORF>0
  p+=aD0.xyz*uD0;
#endif
#if MORF>1
  p+=aD1.xyz*uD1;
#endif
#if MORF>2
  p+=aD2.xyz*uD2;
#endif
#if MORF>3
  p+=aD3.xyz*uD3;
#endif
  vO=p; vON=n;
#ifdef BAS
  {float w=vX.x; vec3 q=(uBas*vec4(p-uBasM,1.)).xyz+uBasM; p=mix(p,q,w); n=normalize(mix(n,mat3(uBas)*n,w));}
#endif
  mat4 M=modelMatrix;
#ifdef INST
  M=M*instanceMatrix; vI=float(gl_InstanceID);
#else
  vI=0.;
#endif
  vec4 w=M*vec4(p,1.); vP=w.xyz; vN=normalize(mat3(M)*n); vC=aC; vR=aR;
#ifdef UV
  vU=uv;
#else
  vU=vec2(0.);
#endif
#ifdef PISMIS
  vL=aL;
#else
  vL=vec4(1.);
#endif
#ifdef PISMIS2
  vM=aM;
#else
  vM=vec4(0.);
#endif
  gl_Position=projectionMatrix*viewMatrix*w;
#ifdef INCE
  {int q=gl_VertexID; q^=q>>4; q^=q>>8; vZ=vec4(q&1,(q>>1)&1,(q>>2)&1,(q>>3)&1);}
#endif
}`;
const FS_SET = `#version 300 es
${ORTAK}${GURULTU}${PBR}
centroid in vec3 vP,vN,vO,vON; centroid in vec4 vC,vR,vL,vM,vX; centroid in vec2 vU; in float vI; out vec4 o;
#ifdef INCE
centroid in vec4 vZ; uniform mat4 projectionMatrix,viewMatrix;
#endif
uniform vec3 cameraPosition; uniform vec3 uG[8]; uniform float uGs[8]; uniform float uT,uAyna,uPoz,uAlfa;
uniform vec3 uSis; uniform vec4 uSisP; // renk ; yoğunluk, yükseklik, başlangıç, -
uniform samplerCube uEnv; uniform float uEnvK,uEnvM;
uniform vec4 uIsP[4]; uniform vec3 uIsC[4]; // konum+yarıçap, renk
uniform vec3 uGun,uGunC; uniform mat4 uGolM; uniform sampler2D uGol; uniform float uGolK;
uniform vec3 uOrt; // yönsüz ek ışık
#ifdef DOKU
uniform sampler2D uDoku;
#endif
#ifdef EKRAN
uniform sampler2D uEkran;
#endif
#ifdef YANSI
uniform sampler2D uYansi; uniform vec2 uCoz;
#endif
#ifdef DUNYA_IS
uniform vec4 uDun; uniform vec3 uDunC; // Dünya yönü + açısal boy, renk
#endif
uniform vec3 uBoya; uniform float uYanik;
#ifdef KAT
uniform highp sampler2DArray uKatA,uKatN; uniform float uKatS[24],uKatT; uniform mat4 uKatM;
 vec3 katAl(int k,vec3 p,vec3 on,float o,out vec3 nn){ vec3 q=p*uKatS[k]*o,a=abs(on),dx=dFdx(q),dy=dFdy(q),T,B; vec2 u,x,y; if(a.x>=a.y&&a.x>=a.z){u=q.zy;x=dx.zy;y=dy.zy;T=vec3(0.,0.,1.);B=vec3(0.,1.,0.);}else if(a.y>=a.z){u=q.xz;x=dx.xz;y=dy.xz;T=vec3(1.,0.,0.);B=vec3(0.,0.,1.);}else{u=q.xy;x=dx.xy;y=dy.xy;T=vec3(1.,0.,0.);B=vec3(0.,1.,0.);}
  vec3 m=textureGrad(uKatN,vec3(u,float(k)),x,y).xyz*2.-1.; T=normalize(T-on*dot(T,on));B=normalize(B-on*dot(B,on)); nn=normalize(on*max(m.z,.2)+(T*m.x+B*m.y)*1.5); return textureGrad(uKatA,vec3(u,float(k)),x,y).rgb; }
#endif
float golge(vec3 p,vec3 n){
#ifdef GOLGE
  vec4 q=uGolM*vec4(p+n*uGolK,1.); vec3 s=q.xyz*.5+.5; if(any(lessThan(s,vec3(0.)))||any(greaterThan(s,vec3(1.))))return 1.;
  float r=0.,a=h12(gl_FragCoord.xy)*6.283; vec2 t=1.6/vec2(textureSize(uGol,0)); mat2 R=mat2(cos(a),-sin(a),sin(a),cos(a));
  for(int i=0;i<8;i++){float f=float(i)+.5; vec2 d=R*(sqrt(f/8.)*vec2(cos(f*2.4),sin(f*2.4))); r+=step(s.z-.0008,texture(uGol,s.xy+d*t*1.8).r);} return r/8.;
#else
  return 1.;
#endif
}
void main(){
#ifdef INCE
  {vec4 q=abs(vZ-.5); if(max(max(q.x,q.y),max(q.z,q.w))>.53||dot(vN,vN)>1.03)discard;} // kıl kadar ince yüzlerde ara değerler taşıyor: parlak nokta olup öndekilerin üstüne çıkmasın
  {vec4 q=projectionMatrix*viewMatrix*vec4(vP,1.); gl_FragDepth=q.z/q.w*.5+.5;}
#endif
#ifdef ICKARA
  if(!gl_FrontFacing){ o=vec4(.002,.002,.003,1.); return; } // giysinin içi: ek yerlerinden arkadaki ışık sızmasın
#endif
  vec3 N=normalize(vN),V=normalize(cameraPosition-vP); if(!gl_FrontFacing)N=-N; vec3 gN=N;
  vec3 alb=vC.rgb*vC.rgb*(vC.rgb*.305+.682)+vC.rgb*.0125; alb*=uBoya; float ro=vR.x,me=vR.y,em=vR.z; int det=int(vR.w*255./4.+.5); vec3 E=vec3(0.); float al=uAlfa,sp=1.,I_=1.;
#ifdef DOKU
  vec4 tx=texture(uDoku,vU); 
  #ifdef ALFA
  al*=tx.a; if(al<ALFA)discard;
  #endif
  alb=tx.rgb*mix(vec3(1.),alb,0.)*uBoya*vC.rgb*2.; 
#endif
#ifdef KAT
  { int k=-1; float o=1.; KATSEC if(k>=0){ vec3 nn,on=normalize(vON),t=katAl(k,vO,on,o,nn); float mx=max(alb.r,max(alb.g,alb.b)),mn=min(alb.r,min(alb.g,alb.b)); float ds=sat((mx-mn)/max(mx,.001)*1.6-.35); float l=lum(t); alb=t*mix(vec3(uKatT),alb*uKatT*4.+.0,ds)*(.8+.4*gf(vO.xz*.31+vO.yy*.17)); vec3 dn=nn-on; dn=mat3(uKatM)*dn; N=normalize(N+(gl_FrontFacing?dn:-dn)); ro=clamp(mix(.62,.26,sat(l*2.2/max(uKatT,.01)*uKatT))+(gf(vO.zy*.7+vO.xx*.4)-.5)*.3,.12,.9); me=mix(me,.6,.5); det=0; I_=1.+1.15*dot(N-gN,normalize(vec3(.35,.75,.55)))+.45*dot(N-gN,V); sp*=.55+.9*sat(l*3.); } }
#endif
#ifndef SADE
  if(det==1||det==13){ // boyalı metal levha
    vec2 q=abs(vON.x)>.6?vO.zy:abs(vON.y)>.6?vO.xz:vO.xy; float a=gf(q*.9),b=texture(uGur,q*vec2(3.1,.7)).b,c=texture(uGur,q*5.3).b;
    alb*=.80+.42*a; ro=clamp(ro+(a-.5)*.34+(b-.5)*.18,.12,.95); float s=smoothstep(.70,.86,c*.6+b*.5); alb=mix(alb,vec3(.30,.31,.33),s*.35*(1.-me)); me=mix(me,.9,s*.4);
    vec3 bu=vec3(texture(uGur,q*2.7).r-texture(uGur,q*2.7+vec2(.006,0.)).r,0.,texture(uGur,q*2.7).r-texture(uGur,q*2.7+vec2(0.,.006)).r); N=normalize(N+(abs(vON.x)>.6?bu.yzx:abs(vON.y)>.6?bu:bu.xzy)*.22);
  #ifndef GEMI
    // gemi içi levhalar: ton farkı kısılır, yerine ek yeri, havalandırma yarığı ve cıvata ayrıntısı gelir
    alb=mix(alb,vec3(.043,.047,.055)*(.85+.3*a),.74*(1.-me*.6)); { vec2 g=q*vec2(1.55,2.05)+.13,id=floor(g),f=fract(g); vec2 fw=fwidth(q)*1.1+1e-4,m=min(f,1.-f)/vec2(1.55,2.05); float r=h12(id+3.1),L=1.-smoothstep(.0025,.0025+max(fw.x,fw.y),min(m.x,m.y)); L*=sat(.006/max(fw.x,fw.y)); float lod=smoothstep(.02,.004,max(fw.x,fw.y));
      vec2 k=abs(f-.5); if(r<.20){ float y=(f.y-.5)*9.; float s2=smoothstep(.30,.42,abs(fract(y)-.5))*step(k.x,.36)*step(k.y,.33); L=max(L,s2*lod*.9); } else if(r<.42){ vec2 b=m-.035; L=max(L,(1.-smoothstep(.007,.007+fw.x,length(b)))*lod*.8); } else if(r<.56){ float b=max(k.x-.36,k.y-.30); L=max(L,(1.-smoothstep(.0,.012,abs(b)))*lod*.7); } else if(r<.62){ float b=max(k.x-.10,abs(k.y-.34)-.02); alb=mix(alb,vec3(.42,.05,.045),(1.-smoothstep(.0,.01,b))*lod*.75); }
      alb*=1.-L*.82; ro=mix(ro,.85,L); sp*=1.-L*.7; }
  #endif
  }else if(det==2){ // cilalı zemin
    vec2 q=vP.xz; vec2 f=abs(fract(q/1.2+.5)-.5)*1.2; float l=smoothstep(.012,.004,min(f.x,f.y)); float a=gf(q*.35),b=gf(q*1.7+.3); alb*=1.-l*.8; ro=clamp(.10+a*.16+b*.10+l*.5,.05,.9);
    float w=texture(uGur,q*vec2(.8,6.)).b; ro+=(w-.5)*.05; sp*=1.-l*.7;
  }else if(det==3){ // dokuma kumaş
    vec2 q=(abs(vON.x)>.6?vO.zy:vO.xy)*1900.; float fq=max(fwidth(q.x),fwidth(q.y)); float w=(sin(q.x+q.y)*.5)*smoothstep(1.5,.6,fq)+.5; float a=gf(vO.xy*3.+vO.zz); alb*=.86+.22*a+.10*(w-.5); { vec2 k1=vec2(vO.x+vO.z*.7,vO.y*.42+vO.z*.1)*1.05; float e=.007,k0=texture(uGur,k1).r*.7+texture(uGur,k1*2.7+.3).r*.3; vec2 kg=vec2(texture(uGur,k1+vec2(e,0.)).r*.7+texture(uGur,(k1+vec2(e,0.))*2.7+.3).r*.3,texture(uGur,k1+vec2(0.,e)).r*.7+texture(uGur,(k1+vec2(0.,e))*2.7+.3).r*.3)-k0; vec3 kx=vec3(1.,0.,.7)-N*dot(N,vec3(1.,0.,.7)); kx/=max(length(kx),.2); vec3 ky=vec3(0.,1.,0.)-N*N.y; N=normalize(N-(kx*kg.x+ky*kg.y*.6)*KIRIS); alb*=.90+.2*k0; } float f=pow(1.-sat(dot(N,V)),3.); alb+=vec3(.018,.020,.024)*f*uBoya; ro=.78; sp*=.55;
    #ifdef KUMAS
    alb*=KUMAS;
    #endif

  }else if(det==4){ // deri: iri kırışık, ince tane ve taneler arası çizgi
    float a=texture(uGur,vO.xy*9.+vO.zz*7.).g,b=gf(vO.zy*5.+vO.xx*3.); ro=clamp(ro+.17+(a-.5)*.16,.3,.9); alb*=.8+.4*b; vec3 bu=vec3(a-texture(uGur,vO.xy*9.+vO.zz*7.+vec2(.008,0.)).g,0.,b-.5)*.07; N=normalize(N+bu);
    vec3 q=vO*1180.; float ld=1.-smoothstep(.24,.70,length(fwidth(q))*.6); if(ld>.01){ vec3 c0=floor(q-.5),bk=vec3(0.); float d1=9.,d2=9.; for(int i=0;i<8;i++){ vec3 g=c0+vec3(i&1,(i>>1)&1,i>>2); float h=h12(g.xy+g.z*17.31); vec3 o=g+.5+(vec3(h,fract(h*57.31),fract(h*913.7))-.5)*.72,e=q-o; float d=dot(e,e); if(d<d1){ d2=d1; d1=d; bk=e; }else if(d<d2)d2=d; } float cz=smoothstep(.0,.22,sqrt(d2)-sqrt(d1)); bk-=N*dot(bk,N); N=normalize(N+bk*.22*ld*(1.2-cz*.5)); alb*=mix(1.,.72+.28*cz,ld); ro=mix(ro,ro+(1.-cz)*.16,ld); sp*=mix(1.,.55+.45*cz,ld); }
  }else if(det==10){ float a=texture(uGur,(vO.xy+vO.zz)*vec2(1.5,28.)).b; ro=clamp(ro+(a-.5)*.3,.1,.9); alb*=.86+.28*a;
  }else if(det==11){ float a=gf(vO.xz*4.+vO.yy); alb*=.7+.6*a; ro=.85-.2*a;
  }else if(det==17){ // taş kaldırım
    vec2 q=vO.xz*vec2(2.2,3.4); float r=floor(q.y); q.x+=fract(r*.5)*.999+h11(r)*.2; vec2 id=vec2(floor(q.x),r),f=fract(q); vec2 e=min(f,1.-f)/vec2(2.2,3.4); float l=smoothstep(.003,.011,min(e.x,e.y)); float k=h12(id); float a=gf(vO.xz*1.3),b=texture(uGur,vO.xz*4.7).b; if(abs(vON.y)<.5)l=1.; alb*=mix(.35,1.,l)*(.74+.42*k)*(.75+.5*a); float w=smoothstep(.50,.62,gf(vO.xz*.21+.3)); ro=mix(.70+.2*(b-.5),.16,w*.75)+ (1.-l)*.2; alb*=1.-w*.35; vec3 bu=vec3(b-texture(uGur,vO.xz*4.7+vec2(.01,0.)).b,0.,b-texture(uGur,vO.xz*4.7+vec2(0.,.01)).b)*.5*(1.-w); N=normalize(N+bu); sp*=.8;
  }else if(det==18){ // ahşap
    vec3 q=vO*vec3(1.,1.,1.); vec2 g=abs(vON.x)>.6?vO.zy:vec2(max(abs(vO.x),abs(vO.z)*.37)==0.?0.:vO.x+vO.y,vO.z+vO.y*.3); float a=texture(uGur,g*vec2(.9,9.)*.35).b,b=texture(uGur,g*vec2(.3,3.1)).r; alb*=.62+.5*a+.28*b; ro=clamp(ro+(a-.5)*.25,.2,.9);
  }else if(det==12){ vec2 q=vO.xy*3.+vO.zz*2.1; float a=texture(uGur,q).g; vec3 bu=vec3(a-texture(uGur,q+vec2(.012,0.)).g,a-texture(uGur,q+vec2(0.,.012)).g,texture(uGur,q*1.7).r-.5)*1.3; N=normalize(N+bu);
  }
  if(det==13){ vec2 q=abs(vON.x)>.6?vO.zy:abs(vON.y)>.6?vO.xz:vO.xy; vec2 c=floor(q*PLAKA),f=fract(q*PLAKA); float r=h12(c+floor(vC.rg*7.)); vec2 e=min(f,1.-f); float l=smoothstep(.0,.05,min(e.x,e.y)); alb*=mix(.55,1.,l)*(.82+.36*r); ro=clamp(ro+(r-.5)*.22,.15,.9);
    { vec2 g=q*PLAKA*4.,i2=floor(g),f2=fract(g); vec2 fw=fwidth(g)+1e-4; float ld=smoothstep(.55,.12,max(fw.x,fw.y)); vec2 e2=min(f2,1.-f2); float l2=smoothstep(.02,.02+max(fw.x,fw.y)*1.2,min(e2.x,e2.y)); float r2=h12(i2+c*3.1); alb*=mix(1.,mix(.74,1.,l2)*(.90+.18*r2),ld); ro=clamp(ro+(r2-.5)*.14*ld,.12,.92); float kir=texture(uGur,vO.xz*vec2(.55,.045)+vO.yy*.31).r*texture(uGur,vO.xz*vec2(2.1,.13)+.4).b; alb*=1.-.42*smoothstep(.22,.50,kir); } }
#endif
#ifndef SADE
  if(det>=6&&det<=9)alb*=.04;
#endif
  // pişmiş ışık
  vec3 I=uOrt;
#ifdef PISMIS
  vec4 a=vL*vL,b=vM*vM; float G0=a.x*uGs[0],G1=a.y*uGs[1],G2=a.z*uGs[2],G3=a.w*uGs[3];
  I+=uG[0]*G0+uG[1]*G1+uG[2]*G2+uG[3]*G3;
  #ifdef PISMIS2
  I+=uG[4]*(b.x*uGs[4])+uG[5]*(b.y*uGs[5])+uG[6]*(b.z*uGs[6])+uG[7]*(b.w*uGs[7]);
  #endif
#endif
  I*=max(I_,.15); float nv=max(dot(N,V),.02); vec3 f0=mix(vec3(.04),alb,me),df=alb*(1.-me); vec3 c=vec3(0.);
#ifdef TEN
  // yumuşak ten: ışık kenarda kızarır
  {float w=sat(1.-lum(I)*1.4); df*=mix(vec3(1.),vec3(1.10,.93,.86),w*.6); float g=texture(uGur,vU*47.).b,k=texture(uGur,vU*93.).g; ro=clamp(.42+(g-.5)*.22+(k-.5)*.14,.26,.8); vec3 bu=vec3(g-texture(uGur,vU*47.+vec2(.012,0.)).b,0.,g-texture(uGur,vU*47.+vec2(0.,.012)).b)*.10+vec3(k-texture(uGur,vU*93.+vec2(.01,0.)).g,0.,k-texture(uGur,vU*93.+vec2(0.,.01)).g)*.10; N=normalize(N+bu); f0=vec3(.028);}
#endif
  c+=df*I;
  // yansıma: ortam küpü + kapanma
  vec3 R=reflect(-V,N); float oc=1.;
#ifdef PISMIS
  oc=sat(lum(I)*uEnvM);
#else
  oc=vL.x;
#endif
  vec3 er=textureLod(uEnv,vec3(R.x,R.y*uAyna,R.z),ro*7.).rgb*uEnvK;
#ifdef YANSI
  { vec2 q=gl_FragCoord.xy/uCoz; q.x=1.-(1.-q.x); vec2 j=(vec2(gn(vP.xz*.7),gn(vP.zx*.7+.4))-.5)*.02; vec3 y=vec3(0.); float sr=ro*.045; float an=h12(gl_FragCoord.xy)*6.283; for(int i=0;i<10;i++){float f=(float(i)+.5)/10.; float t=an+float(i)*2.4; y+=min(textureLod(uYansi,q+j+vec2(cos(t),sin(t)*2.2)*sr*sqrt(f),1.+ro*5.).rgb,vec3(6.));} er=y/10.; oc=1.; }
#endif
  c+=er*envB(f0,ro,nv)*mix(oc,1.,.15)*sp;
  // güneş
  #ifdef GUNES
  { float nl=dot(N,uGun),g=nl>0.?golge(vP,gN):0.; 
  #if defined(PISMIS)&&!defined(GACIK)
    g*=smoothstep(.0,.25,a.w*1.5);
  #endif
    if(g>0.){vec3 H=normalize(uGun+V); float r=max(ro*ro,.03); c+=uGunC*nl*g*(df+ (f0+(1.-f0)*pow(1.-sat(dot(H,V)),5.))*D_g(sat(dot(N,H)),r)*V_g(nv,nl,r)*PI*sp);} }
  #endif
  #ifdef DUNYA_IS
  { float d=dot(N,uDun.xyz); float w=sat((d+uDun.w)/(1.+uDun.w)); c+=df*uDunC*w*w*oc; }
  #endif
  for(int i=0;i<4;i++){ if(uIsC[i].x+uIsC[i].y+uIsC[i].z<=0.)continue; vec3 L=uIsP[i].xyz-vP; float d2=dot(L,L),d=sqrt(d2); L/=d; float at=1./(d2+uIsP[i].w*uIsP[i].w); float nl=sat(dot(N,L)); vec3 H=normalize(L+V); float r=max(ro*ro,.05); c+=uIsC[i]*at*nl*(df+f0*D_g(sat(dot(N,H)),r)*V_g(nv,max(nl,.02),r)*PI*sp)*mix(oc,1.,.3); }
  // ışıyanlar
#ifndef SADE

  if(det==7)E=uG[1]*em*9.; else if(det==8)E=uG[2]*em*16.; else if(det==9){float k=h12(floor(vO.xz*23.)+floor(vO.y*31.)); vec3 q=k<.62?vec3(.55,.85,1.):k<.80?vec3(1.,.62,.25):vec3(1.,.18,.12); E=q*em*2.6*(.55+.45*step(.35,fract(k*7.+uT*(.2+k*.9))))*(.25+lum(uG[5])*2.2);}
  #ifdef EKRAN
  else if(det==6){ vec2 q=vec2(fract(vU.x),fract(vU.y)); float k=floor(vU.x)+floor(h12(floor(vP.xz*.7+3.))*4.); vec2 c2=vec2(mod(k,4.),floor(mod(k,8.)/4.)); vec3 s=texture(uEkran,(c2+clamp(q,.01,.99))/vec2(4.,2.)).rgb; float l=.93+.07*sin(q.y*220.+uT*3.); E=s*l*em*uG[5]*3.4; ro=.12; }
  #endif
  #ifdef GEMI
  else if(det==14){ vec2 q=vO.zy; float iri=smoothstep(3.,6.,abs(vO.x))*step(.8,abs(vON.x)); vec2 g=abs(fract(q*vec2(.55,1.6))-.5); float cz=smoothstep(.10,.16,g.y)*smoothstep(.06,.10,g.x); E=uG[6]*em*mix(14.*(.85+.15*sin(uT*41.+vI*7.)),2.2+7.5*(1.-cz),iri); } else if(det==15){float k=h12(floor(vO.xz*PENC.x)+floor(vO.y*PENC.y)*17.); E=mix(vec3(1.,.82,.55),vec3(.6,.85,1.),step(.7,k))*step(.42,k)*em*1.7*uG[5];} else if(det==16){float k=fract(uT*.75+vC.g*3.); E=vC.rgb*em*22.*smoothstep(.0,.03,k)*smoothstep(.16,.04,k);}
  #endif
#endif
  c+=E;
#ifdef YANMA
  { float d=length(vO-uYaraP.xyz)/uYaraP.w; float k=gf(vO.xz*.21+vO.yy*.13)*1.3; float y=smoothstep(1.,.35,d+k*.5)*uYanik; c*=1.-y*.88; float e=smoothstep(.55,.75,texture(uGur,vO.xz*.5+vO.yy*.3).r+y*.25)*y; c+=vec3(1.,.28,.05)*e*2.6*(.7+.3*sin(uT*9.+k*20.)); }
#endif
  // sis
  { float d=length(cameraPosition-vP); float f=1.-exp(-max(0.,d-uSisP.z)*uSisP.x*exp(-max(0.,vP.y)*uSisP.y)); c=mix(c,uSis,sat(f)); }
  o=vec4(max(c*uPoz,0.),al);
}`;

/* gerçek malzeme katmanları: yüklenince bütün setler aynı dokuyu paylaşır */
export const KATV = () => ({ uKatA: { value: null }, uKatN: { value: null }, uKatS: { value: new Float32Array(24).fill(.5) }, uKatT: { value: .6 }, uKatM: { value: new T.Matrix4() } });
let GL_N = 0;
/* ışık durumu: bir setin paylaştığı değerler */
export function isik() {
  const v = [], s = new Float32Array(8).fill(1); for (let i = 0; i < 8; i++) v.push(new T.Vector3());
  return {
    uG: { value: v }, uGs: { value: s }, uT: { value: 0 }, uAyna: { value: 1 }, uPoz: { value: 1 }, uSis: { value: new T.Vector3() }, uSisP: { value: new T.Vector4(0, .1, 0, 0) },
    uEnv: { value: null }, uEnvK: { value: 1 }, uEnvM: { value: 4 }, uIsP: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, 0, 0, 1)) }, uIsC: { value: [0, 1, 2, 3].map(() => new T.Vector3()) },
    uGun: { value: new T.Vector3(0, 1, 0) }, uGunC: { value: new T.Vector3() }, uGolM: { value: new T.Matrix4() }, uGol: { value: null }, uGolK: { value: .02 }, uOrt: { value: new T.Vector3() },
    uDun: { value: new T.Vector4(0, -1, 0, .5) }, uDunC: { value: new T.Vector3() }, uGur: { value: null }, uEkran: { value: null }, uYansi: { value: null }, uCoz: { value: new T.Vector2(1, 1) }
  };
}
let YAZILIM = false; // ekran kartı yerine işlemciyle çizen tarayıcı
export function malzeme(I, d = {}, u = {}, o = {}) {
  const de = {}; for (const k in d) if (d[k] !== false) de[k] = d[k] === true ? 1 : d[k]; if (!YAZILIM) delete de.INCE;
  let fs = FS_SET; if (de.YANMA) fs = fs.replace('uniform vec3 uBoya;', 'uniform vec3 uBoya; uniform vec4 uYaraP;'); if (o.fs) fs = o.fs(fs);
  if (de.KAT && !de.KATSEC) de.KATSEC = 'if(det==1){k=abs(vON.y)>.6?9:7;o=.62;}else if(det==13){k=8;o=.7;}'; if (!de.MORF) de.MORF = '0'; if (!('PLAKA' in de)) de.PLAKA = '.35'; if (!('KIRIS' in de)) de.KIRIS = '2.4'; if (!('PENC' in de)) de.PENC = 'vec2(1.3,1.1)';
  return new T.RawShaderMaterial({ glslVersion: null, vertexShader: VS_SET.replace('#version 300 es', ''), fragmentShader: fs.replace('#version 300 es', ''), defines: de, name: 'set' + (GL_N++),
    uniforms: Object.assign({}, I, { uBoya: { value: new T.Vector3(1, 1, 1) }, uYanik: { value: 0 }, uAlfa: { value: 1 }, uDoku: { value: null } }, u), side: o.side || T.FrontSide, transparent: !!o.saydam, depthWrite: o.dw !== false, depthTest: true, blending: o.saydam ? T.CustomBlending : T.NoBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, alphaToCoverage: !!o.a2c, glslVersion: T.GLSL3 });
}
const FS_GOLGE = `precision highp float; out vec4 o; void main(){o=vec4(1.);}`;

/* ---------- son işlem ---------- */
const FS = {
  kopya: `in vec2 v;out vec4 o;uniform sampler2D a;void main(){o=texture(a,v);}`,
  // parlaklık süz + ilk küçültme (Karis)
  suz: `in vec2 v;out vec4 o;uniform sampler2D a;uniform vec2 p;uniform float e;vec3 q(vec2 d){vec3 c=min(texture(a,v+d*p).rgb,vec3(60.));float l=max(c.r,max(c.g,c.b));c*=max(0.,l-e)/max(l,1e-4);return c;}
  void main(){vec3 s=vec3(0.);float w=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 c=q(vec2(x,y)*1.5);float k=1./(1.+max(c.r,max(c.g,c.b)));k*=(x==0?2.:1.)*(y==0?2.:1.);s+=c*k;w+=k;}o=vec4(s/w,1.);}`,
  alt: `in vec2 v;out vec4 o;uniform sampler2D a;uniform vec2 p;vec3 q(float x,float y){return texture(a,v+vec2(x,y)*p).rgb;}
  void main(){vec3 c=q(0.,0.)*.125+(q(-2.,-2.)+q(2.,-2.)+q(-2.,2.)+q(2.,2.))*.03125+(q(0.,-2.)+q(0.,2.)+q(-2.,0.)+q(2.,0.))*.0625+(q(-1.,-1.)+q(1.,-1.)+q(-1.,1.)+q(1.,1.))*.125;o=vec4(c,1.);}`,
  ust: `in vec2 v;out vec4 o;uniform sampler2D a,b;uniform vec2 p;uniform float k;vec3 q(float x,float y){return texture(a,v+vec2(x,y)*p).rgb;}
  void main(){vec3 c=(q(0.,0.)*4.+(q(-1.,0.)+q(1.,0.)+q(0.,-1.)+q(0.,1.))*2.+q(-1.,-1.)+q(1.,-1.)+q(-1.,1.)+q(1.,1.))/16.;o=vec4(texture(b,v).rgb+c*k,1.);}`,
  serit: `in vec2 v;out vec4 o;uniform sampler2D a;uniform vec2 p;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-9;i<10;i++){float x=float(i),k=exp(-x*x*.03);s+=max(texture(a,v+vec2(x*p.x*2.,0.)).rgb-.25,0.)*k;w+=k;}o=vec4(s/w,1.);}`,
  // odak bulanıklığı: CoC alfa kanalında
  coc: `in vec2 v;out vec4 o;uniform sampler2D a,d;uniform vec4 f;uniform vec2 nf,bo;void main(){float z=texture(d,v).r;float l=nf.x*nf.y/(nf.y-z*(nf.y-nf.x));float c=clamp((l-f.x)/max(l,1e-3)*f.y,-1.,1.);if(l<f.x)c*=f.z;float ac=min(abs(c),1.);vec2 p=bo*(1.+1.6*ac);vec3 q=vec3(0.),lm=vec3(mix(40.,7.,smoothstep(.15,.7,ac)));float w=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 u=v+vec2(x,y)*p;vec3 t=min(texture(a,u).rgb,lm);float k=(x==0?1.:.55)*(y==0?1.:.55)/(1.+max(t.r,max(t.g,t.b))*.5);if(c>.04){float l2=nf.x*nf.y/(nf.y-texture(d,u).r*(nf.y-nf.x));k*=.004+smoothstep(.25,.7,clamp((l2-f.x)/max(l2,1e-3)*f.y,0.,1.)/c);}q+=t*k;w+=k;}o=vec4(q/w,c);}`,
  dof: `in vec2 v;out vec4 o;uniform sampler2D a;uniform vec2 p;uniform float R;float h(vec2 q){return fract(52.9829189*fract(dot(q,vec2(.06711056,.00583715))));}
  float sat_(float n){return clamp(n/56.*2.6,0.,1.);}
  void main(){vec4 c=texture(a,v);float r0=abs(c.a);vec3 s=c.rgb;float w=1.;float an=h(gl_FragCoord.xy)*6.2832;const int N=56;float mx=0.,nc=0.;
   for(int i=0;i<N;i++){float f=(float(i)+.5)/float(N),r=sqrt(f)*R,t=an+float(i)*2.39996;vec4 q=texture(a,v+vec2(cos(t),sin(t))*r*p);float k=abs(q.a)*R;if(q.a>c.a+.02)k=min(k,r0*R*1.6);float m=smoothstep(r-1.4,r+1.4,k);if(c.a>.04&&q.a>=0.)m*=smoothstep(.12,.55,q.a/c.a);float g=1.+min(max(q.r,max(q.g,q.b)),8.)*.25*step(.05,abs(q.a));s+=q.rgb*m*g;w+=m*g;if(q.a<0.){mx=max(mx,m*-q.a);nc+=m;}}
   o=vec4(s/w,max(c.a>=0.?r0:0.,max(c.a<0.?r0*sat_(nc):0.,mx*sat_(nc))));}`,
  dolgu: `in vec2 v;out vec4 o;uniform sampler2D a;uniform vec2 p;void main(){vec4 c=texture(a,v);vec4 s=c;float w=1.;float r=smoothstep(.04,.5,c.a)*1.35;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){if(x==0&&y==0)continue;vec4 q=texture(a,v+vec2(x,y)*p*r);float k=smoothstep(.02,.14,q.a)*(x*y==0?1.:.7);s+=q*k;w+=k;}o=s/w;}`,
  dofk: `in vec2 v;out vec4 o;uniform sampler2D a,b;void main(){vec4 q=texture(b,v);o=vec4(mix(texture(a,v).rgb,q.rgb,smoothstep(.02,.14,q.a)),1.);}`,
  // boyama: 8 dilimli Kuwahara süzgeci (fırça lekesi) ve derinlikten ince çizgi
  boya: `in vec2 v;out vec4 o;uniform sampler2D a,d,uFir;uniform vec2 p,nf;uniform float k,r,ciz,uT;
  float D(vec2 q){float z=texture(d,q).r;return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
  vec3 ic(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 di(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.004);}
  void main(){vec3 c0=ic(texture(a,v).rgb);float L=D(v);vec4 f=texture(uFir,v*vec2(p.y/p.x,1.)*2.2+vec2(L*.013,0.));float R=r*mix(1.,1.75,smoothstep(8.,60.,L))*(.75+.6*f.g);float t0=(f.g-.5)*2.2;vec3 s=vec3(0.);float w=0.;
   for(int i=0;i<8;i++){float t=t0+float(i)*.7853982;vec2 e=vec2(cos(t),sin(t)),g=vec2(-e.y,e.x);vec3 m=c0,q=c0*c0;vec3 x;
    x=ic(texture(a,v+e*R*.55*p).rgb);m+=x;q+=x*x;x=ic(texture(a,v+(e*.95+g*.30)*R*p).rgb);m+=x;q+=x*x;x=ic(texture(a,v+(e*.95-g*.30)*R*p).rgb);m+=x;q+=x*x;x=ic(texture(a,v+e*R*1.45*p).rgb);m+=x;q+=x*x;
    m*=.2;q=abs(q*.2-m*m);float y=1./(1.+pow(900.*(q.r+q.g+q.b),3.));y+=1e-4;s+=m*y;w+=y;}
   vec3 c=mix(c0,s/w,k);c*=1.+(f.r-.5)*.10*k;c=di(clamp(c,0.,.9995));
   if(ciz>0.){float l=D(v-vec2(p.x,0.)),q=D(v+vec2(p.x,0.)),n=D(v+vec2(0.,p.y)),m=D(v-vec2(0.,p.y));float e=max(abs(l+q-2.*L),abs(n+m-2.*L))/L;float x=smoothstep(.012,.05,e)*(1.-smoothstep(60.,400.,L));float y=min(min(l,q),min(n,m));x*=.55+.45*step(L*.985,y+1e-3);c*=1.-ciz*x*(.55+.45*f.b);}
   o=vec4(c,1.);}`,
  // kamera hareket bulanıklığı
  har: `in vec2 v;out vec4 o;uniform sampler2D a,d;uniform mat4 I,E;uniform float k,yk;uniform vec2 nf;float h(vec2 q){return fract(52.9829189*fract(dot(q,vec2(.06711056,.00583715))));}
  void main(){float z=texture(d,v).r;vec4 q=vec4(v*2.-1.,min(z,.99999)*2.-1.,1.),w=I*q;w/=w.w;vec4 e=E*w;vec2 u=e.xy/e.w*.5+.5;vec2 m=(v-u)*k;if(yk>0.){float L=nf.x*nf.y/(nf.y-z*(nf.y-nf.x));m*=smoothstep(yk,yk*1.7,L);}float l=length(m);m*=min(1.,.09/max(l,1e-5));float px=min(l,.09)*float(textureSize(a,0).x);if(px<.7){o=vec4(texture(a,v).rgb,1.);return;}
   vec3 s=vec3(0.);int n=int(clamp(ceil(px/1.8),3.,26.));float j=mix(.5,h(gl_FragCoord.xy),.75);for(int i=0;i<n;i++){float t=(float(i)+j)/float(n)-.5;s+=min(texture(a,v+m*t).rgb,vec3(30.));}o=vec4(s/float(n),1.);}`,
  isin: `in vec2 v;out vec4 o;uniform sampler2D a;uniform vec2 c;uniform float k,e;float h(vec2 q){return fract(52.9829189*fract(dot(q,vec2(.06711056,.00583715))));}
  void main(){vec2 d=(c-v)*.92/52.;vec2 q=v+d*h(gl_FragCoord.xy);float w=1.;vec3 s=vec3(0.);for(int i=0;i<52;i++){vec3 t=texture(a,q).rgb;s+=max(min(t,vec3(6.))-e,0.)*w;w*=.975;q+=d;}o=vec4(s*k/52.,1.);}`,
  bitis: `in vec2 v;out vec4 o;uniform sampler2D a,b,s,g,uGur;uniform vec2 coz;uniform float bl,se,gi,uT,poz,vin,sat_,kon,kar,ca,flas,cizik,alfa;uniform vec3 gol,ort,isi,flasC;
  vec3 agx(vec3 c){const mat3 m=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
   c=m*max(c,1e-10);c=clamp(log2(c),-12.47393,4.026069);c=(c+12.47393)/16.5;vec3 x=c,x2=x*x,x4=x2*x2;c=15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232;return c;}
  vec3 agxo(vec3 c){const mat3 m=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);return m*c;}
  void main(){vec2 q=v,d=v-.5;float r2=dot(d*vec2(1.,coz.y/coz.x*1.6),d*vec2(1.,coz.y/coz.x*1.6));vec3 c;
   if(ca>0.){vec2 e=d*r2*ca;c=vec3(texture(a,q+e).r,texture(a,q).g,texture(a,q-e).b);}else c=texture(a,q).rgb;
   c+=texture(b,v).rgb*bl+texture(s,v).rgb*vec3(.45,.65,1.)*se+texture(g,v).rgb*gi;
   c*=poz;c=c*(1.-flas)+flasC*flas;
   c*=mix(1.,smoothstep(1.05,.12,r2*2.4),vin);
   c=agx(c);
   // renk: gölge/orta/ışık
   float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat_);c=pow(max(c,0.),vec3(kon));c=c*(1.+isi*l)+gol*(1.-l)*(1.-l)*.5+ort*l*(1.-l);
   c=agxo(c);c=clamp(c,0.,1.);
   c*=1.-kar;o=vec4(clamp(c,0.,1.)*alfa,alfa);}`,
  // kenar yumuşatma (FXAA kalite), ardından yerel sınırlı keskinlik, en son ince gren
  keskin: `in vec2 v;out vec4 o;uniform sampler2D a;uniform vec2 p;uniform float uT,gren,ks,alfa;float L(vec3 c){return dot(c,vec3(.299,.587,.114));}float l_(vec2 q){return L(textureLod(a,q,0.).rgb);}
  float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  void main(){vec4 O=textureLod(a,v,0.);vec3 N=textureLod(a,v+vec2(0.,p.y),0.).rgb,S=textureLod(a,v-vec2(0.,p.y),0.).rgb,E=textureLod(a,v+vec2(p.x,0.),0.).rgb,W=textureLod(a,v-vec2(p.x,0.),0.).rgb;float m=L(O.rgb),n=L(N),s=L(S),e=L(E),w=L(W),hi=max(m,max(max(n,s),max(e,w))),lo=min(m,min(min(n,s),min(e,w))),r=hi-lo;vec3 c=O.rgb;float ke=0.;
   if(r>max(.028,hi*.105)){float ne=l_(v+p),sw=l_(v-p),nw=l_(v+vec2(-p.x,p.y)),se=l_(v+vec2(p.x,-p.y));float ver=abs(nw+ne-2.*n)+2.*abs(w+e-2.*m)+abs(sw+se-2.*s),hor=abs(nw+sw-2.*w)+2.*abs(n+s-2.*m)+abs(ne+se-2.*e);
    // yatay kenar: dikey yönde ikinci türev büyük
    bool H=hor>=ver;float st=H?p.y:p.x,l1=H?s:w,l2=H?n:e,g1=abs(l1-m),g2=abs(l2-m);bool ilk=g1>=g2;float g=.25*max(g1,g2),lo_=ilk?.5*(l1+m):.5*(l2+m);if(ilk)st=-st;
    float av=(2.*(n+s+e+w)+ne+nw+se+sw)/12.,sb=smoothstep(0.,1.,clamp(abs(av-m)/r,0.,1.));sb=sb*sb*.72;
    vec2 u=v;if(H)u.y+=st*.5;else u.x+=st*.5;vec2 d=H?vec2(p.x,0.):vec2(0.,p.y);vec2 A=u-d,B=u+d;float a1=l_(A)-lo_,b1=l_(B)-lo_;bool da=abs(a1)>=g,db=abs(b1)>=g;float k=1.5;
    for(int i=0;i<10;i++){if(da&&db)break;if(!da){A-=d*k;a1=l_(A)-lo_;da=abs(a1)>=g;}if(!db){B+=d*k;b1=l_(B)-lo_;db=abs(b1)>=g;}k=i<3?1.5:i<6?2.:i<8?4.:8.;}
    float x1=H?v.x-A.x:v.y-A.y,x2=H?B.x-v.x:B.y-v.y;bool yk=x1<x2;float q=.5-min(x1,x2)/(x1+x2);bool iyi=((yk?a1:b1)<0.)!=(m<lo_);float of=max(iyi?q:0.,sb);vec2 z=v;if(H)z.y+=of*st;else z.x+=of*st;c=textureLod(a,z,0.).rgb;ke=1.;}
   vec3 mn=min(O.rgb,min(min(N,S),min(E,W))),mx=max(O.rgb,max(max(N,S),max(E,W)));vec3 k=c+(c*4.-N-S-E-W)*ks*(1.-.65*ke);c=clamp(k,mn-.012,mx+.012);
   float g=h(gl_FragCoord.xy+fract(uT*7.13)*vec2(311.,173.))+h(gl_FragCoord.yx+fract(uT*3.7)*vec2(97.,211.))-1.;c+=g*gren*(1.-.6*m)*alfa;o=vec4(clamp(c,0.,alfa),O.a);}`
};

export class Motor {
  constructor(tuval, o = {}) {
    this.tuval = tuval; const r = this.r = new T.WebGLRenderer({ canvas: tuval, antialias: false, alpha: true, premultipliedAlpha: true, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.sakla }); try { const g = r.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); YAZILIM = /swiftshader|llvmpipe|software|basic render/i.test(String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER))); } catch (h) { YAZILIM = false; }
    r.autoClear = false; r.toneMapping = T.NoToneMapping; r.outputColorSpace = T.LinearSRGBColorSpace; r.setPixelRatio(1); r.info.autoReset = true; r.setClearColor(0x000000, 0);
    this.ms = o.ms === undefined ? 4 : o.ms; this.gur = gurultu(); this.tk = new T.Mesh(new T.BufferGeometry(), null); this.tk.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.tk.frustumCulled = false;
    this.ts = new T.Scene(); this.ts.add(this.tk); this.tc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.gec = {}; for (const k in FS) this.gec[k] = this.tam(FS[k]);
    this.ayar = { bl: .055, se: .02, esik: .9, poz: 1, vin: .35, gren: .014, ks: .16, sat_: 1.06, kon: 1.0, kar: 0, ca: .0022, flas: 0, flasC: new T.Vector3(1, 1, 1), gol: new T.Vector3(), ort: new T.Vector3(), isi: new T.Vector3(), odak: null, har: 1, isin: 0, isinM: new T.Vector2(.5, .5), isinE: .6, alfa: 1 };
    this.gm = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: `in vec3 position;\n#ifdef INST\nin mat4 instanceMatrix;\n#endif\nuniform mat4 modelMatrix,viewMatrix,projectionMatrix;void main(){mat4 M=modelMatrix;\n#ifdef INST\nM=M*instanceMatrix;\n#endif\ngl_Position=projectionMatrix*viewMatrix*M*vec4(position,1.);}`, fragmentShader: FS_GOLGE, side: T.DoubleSide }); this.gmi = this.gm.clone(); this.gmi.defines = { INST: 1 };
    this.boyut(o.w || 1280, o.h || 536);
  }
  tam(fs, u = {}, o = {}) {
    const un = {}; const re = /uniform\s+(\w+)\s+([^;]+);/g; let m; while ((m = re.exec(fs))) for (const n of m[2].split(',')) { const q = n.trim().replace(/\[.*/, ''); un[q] = { value: null }; }
    Object.assign(un, u); return new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VS_TAM.replace('#version 300 es', ''), fragmentShader: (fs.indexOf('precision') < 0 ? 'precision highp float;precision highp sampler2D;\n' : '') + fs.replace('#version 300 es', ''), uniforms: un, depthTest: !!o.derin, depthWrite: false, depthFunc: o.df || T.LessEqualDepth, blending: o.kar || T.NoBlending, blendSrc: o.src || T.OneFactor, blendDst: o.dst || T.OneFactor, transparent: !!o.kar });
  }
  rt(w, h, o = {}) { return new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), Object.assign({ type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false, colorSpace: T.NoColorSpace }, o)); }
  boyut(w, h) {
    w = Math.max(16, Math.round(w)); h = Math.max(16, Math.round(h)); if (this.w === w && this.h === h) return; this.w = w; this.h = h; const q = this.kutu; if (q) this.r.setSize(q.W, q.H, false); else this.r.setSize(w, h, false);
    for (const k of ['A', 'B', 'C', 'D', 'E', 'H1', 'H2', 'G', 'S', 'Y']) if (this[k]) { if (this[k].depthTexture) this[k].depthTexture.dispose(); this[k].dispose(); } if (this.M) this.M.forEach((q) => q.dispose()); if (this.U) this.U.forEach((q) => q.dispose());
    const dt = new T.DepthTexture(w, h); dt.type = T.UnsignedIntType; dt.format = T.DepthFormat; dt.minFilter = dt.magFilter = T.NearestFilter;
    this.A = this.rt(w, h, { samples: this.ms, depthBuffer: true, depthTexture: dt }); this.B = this.rt(w, h); this.C = this.rt(w, h); this.D = this.rt(w, h); this.E = this.rt(w, h);
    const w2 = w >> 1, h2 = h >> 1; const hb = Math.max(2, Math.round(h / 430)); this.H1 = this.rt(w / hb, h / hb); this.H2 = this.rt(w / hb, h / hb); this.G = this.rt(w2 >> 1, h2 >> 1); this.S = this.rt(w >> 3, h >> 2);
    this.Y = this.rt(w2, h2, { depthBuffer: true, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
    this.M = []; this.U = []; let a = w2, b = h2; for (let i = 0; i < 6; i++) { this.M.push(this.rt(a, b)); if (i < 5) this.U.push(this.rt(a, b)); a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); }
  }
  /* kutu: {W,H tuval; x,y,w,h film alanı} verilirse son görüntü tuvalin o bölümüne çizilir */
  ciz(m, hedef, u) { if (typeof m === 'string') m = this.gec[m]; if (u) for (const k in u) if (m.uniforms[k]) m.uniforms[k].value = u[k]; this.tk.material = m; this.r.setRenderTarget(hedef || null); if (!hedef && this.kutu) this.r.setViewport(this.kutu.x, this.kutu.y, this.kutu.w, this.kutu.h); this.r.render(this.ts, this.tc); }
  golge(sahne, isikYon, merkez, yari, I, nesneler) { // yönlü gölge
    const n = 2048; if (!this.GR) { const d = new T.DepthTexture(n, n); d.type = T.UnsignedIntType; d.minFilter = d.magFilter = T.NearestFilter; this.GR = this.rt(n, n, { type: T.UnsignedByteType, depthBuffer: true, depthTexture: d }); this.gc = new T.OrthographicCamera(-1, 1, 1, -1, .1, 10); }
    const c = this.gc; c.left = c.bottom = -yari; c.right = c.top = yari; c.near = .1; c.far = yari * 4; c.position.copy(isikYon).multiplyScalar(yari * 2).add(merkez); c.up.set(0, Math.abs(isikYon.y) > .95 ? 0 : 1, Math.abs(isikYon.y) > .95 ? 1 : 0); c.lookAt(merkez); c.updateProjectionMatrix(); c.updateMatrixWorld();
    const es = []; sahne.traverse((q) => { if (q.isMesh || q.isPoints) { if (q.userData.golge && q.visible) { es.push([q, q.material]); q.material = q.userData.gm || (q.isInstancedMesh ? this.gmi : this.gm); } else if (q.visible) { es.push([q, null]); q.visible = false; } } });
    this.r.setRenderTarget(this.GR); this.r.clear(true, true, false); this.r.render(sahne, c); for (const [q, m] of es) { if (m) q.material = m; else q.visible = true; }
    I.uGolM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); I.uGol.value = this.GR.depthTexture; I.uGolK.value = yari * .0022;
  }
  /* kare: {gok:fn(hedef,kam), sahne, kam, onKam(eski görünüm-izdüşüm), yansi:{kok,I}, parca:[Object3D sahnesi], I} */
  kare(k, hedef) {
    const r = this.r, a = this.ayar, c = k.kam; c.updateMatrixWorld(); const PV = this.pv = (this.pv || new T.Matrix4()).multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), IP = this.ip = (this.ip || new T.Matrix4()).copy(PV).invert();
    if (k.yansi) { const y = k.yansi; y.once && y.once(); r.setRenderTarget(this.Y); r.clear(true, true, false); if (k.gok) k.gok(this.Y, c, -1); y.kok.scale.y = -1; y.kok.position.y = 2 * (y.y || 0); y.kok.updateMatrixWorld(true); y.I.uAyna.value = -1; const gz = (y.gizle || []).map((q) => [q, q.visible]); gz.forEach((q) => { q[0].visible = false; }); r.setRenderTarget(this.Y); r.render(k.sahne, c); gz.forEach((q) => { q[0].visible = q[1]; }); y.kok.scale.y = 1; y.kok.position.y = 0; y.kok.updateMatrixWorld(true); y.I.uAyna.value = 1; y.I.uYansi.value = this.Y.texture; y.I.uCoz.value.set(this.w, this.h); y.sonra && y.sonra(); }
    r.setRenderTarget(this.A); r.clear(true, true, false); if (k.gok) k.gok(this.A, c, 1); if (k.sahne) { r.setRenderTarget(this.A); r.render(k.sahne, c); }
    let s = this.A;
    if (k.parca) { this.ciz('kopya', this.B, { a: s.texture }); r.setRenderTarget(this.B); for (const p of k.parca) { p.traverse((q) => { const u = q.material && q.material.uniforms; if (u && u.uDer) { u.uDer.value = this.A.depthTexture; u.uCoz && u.uCoz.value.set(this.w, this.h); u.uNF && u.uNF.value.set(c.near, c.far); } }); r.setRenderTarget(this.B); r.render(p, c); } s = this.B; }
    let bos = s === this.B ? this.C : this.B; const d = this.A.depthTexture;
    if (a.boya > 0 && this.fir) { this.ciz('boya', bos, { a: s.texture, d, uFir: this.fir, p: new T.Vector2(1 / this.w, 1 / this.h), nf: [c.near, c.far], k: a.boya, r: (a.boyaR || 2.6) * this.h / 804, ciz: a.ciz || 0, uT: k.t || 0 }); s = bos; bos = this.D; }
    if (a.odak && a.odak.y > 0) { this.ciz('coc', this.H1, { a: s.texture, d, f: a.odak, nf: [c.near, c.far], bo: new T.Vector2(.5 / this.H1.width, .5 / this.H1.height) }); this.ciz('dof', this.H2, { a: this.H1.texture, p: new T.Vector2(1 / this.H1.width, 1 / this.H1.height), R: a.odakR || (this.H1.height * .030) }); const pq = new T.Vector2(1 / this.H1.width, 1 / this.H1.height); this.ciz('dolgu', this.H1, { a: this.H2.texture, p: pq }); this.ciz('dolgu', this.H2, { a: this.H1.texture, p: pq }); this.ciz('dofk', bos, { a: s.texture, b: this.H2.texture }); { const t = s; s = bos; bos = t === this.A ? this.C : t; } }
    if (a.har > 0 && k.eski) { this.ciz('har', bos, { a: s.texture, d, I: IP, E: k.eski, k: a.har, yk: a.yk || 0, nf: [c.near, c.far] }); const t = s; s = bos; bos = (t === this.A ? this.C : t); if (bos === s) bos = this.D; }
    this.son(s, hedef, k.t || 0);
  }
  son(s, hedef, t) {
    const a = this.ayar, M = this.M, U = this.U; this.ciz('suz', M[0], { a: s.texture, p: new T.Vector2(1 / this.w, 1 / this.h), e: a.esik });
    for (let i = 1; i < 6; i++) this.ciz('alt', M[i], { a: M[i - 1].texture, p: new T.Vector2(1 / M[i - 1].width, 1 / M[i - 1].height) });
    let u = M[5]; for (let i = 4; i >= 0; i--) { this.ciz('ust', U[i], { a: u.texture, b: M[i].texture, p: new T.Vector2(1 / u.width, 1 / u.height), k: 1.0 }); u = U[i]; }
    if (a.se > 0) this.ciz('serit', this.S, { a: M[2].texture, p: new T.Vector2(1 / M[2].width, 0) });
    if (a.isin > 0) this.ciz('isin', this.G, { a: M[1].texture, c: a.isinM, k: a.isin, e: a.isinE });
    this.ciz('bitis', this.E, { a: s.texture, b: u.texture, s: this.S.texture, g: this.G.texture, uGur: this.gur, coz: new T.Vector2(this.w, this.h), bl: a.bl, se: a.se, gi: a.isin > 0 ? 1 : 0, uT: t, poz: a.poz, vin: a.vin, sat_: a.sat_, kon: a.kon, kar: a.kar, ca: a.ca, flas: a.flas, flasC: a.flasC, gol: a.gol, ort: a.ort, isi: a.isi, alfa: a.alfa });
    this.ciz('keskin', hedef, { a: this.E.texture, p: new T.Vector2(1 / this.w, 1 / this.h), uT: t, gren: a.gren, ks: a.ks, alfa: a.alfa });
  }
  kupCek(sahne, merkez, boy, gok, near = .05, far = 200) { // ortam küpü (mip'li)
    const R = new T.WebGLCubeRenderTarget(boy, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, colorSpace: T.NoColorSpace, depthBuffer: true });
    this.kupYenile(R, sahne, merkez, gok, near, far); return R;
  }
  kupYenile(R, sahne, merkez, gok, near = .05, far = 200) {
    const c = new T.PerspectiveCamera(-90, 1, near, far), D = [[1, 0, 0, 0, 1, 0], [-1, 0, 0, 0, 1, 0], [0, 1, 0, 0, 0, -1], [0, -1, 0, 0, 0, 1], [0, 0, 1, 0, 1, 0], [0, 0, -1, 0, 1, 0]]; const g = R.texture.generateMipmaps; R.texture.generateMipmaps = false;
    // three.js küp yüzü düzeni: CubeCamera ile aynı (fov -90)
    c.fov = -90; c.updateProjectionMatrix();
    for (let i = 0; i < 6; i++) { const d = D[i]; c.up.set(d[3], d[4], d[5]); c.position.copy(merkez); c.lookAt(merkez.x + d[0], merkez.y + d[1], merkez.z + d[2]); c.updateMatrixWorld(); if (i === 5) R.texture.generateMipmaps = g; this.r.setRenderTarget(R, i); this.r.clear(true, true, false); if (gok) { gok(R, c, 1, i); this.r.setRenderTarget(R, i); } if (sahne) this.r.render(sahne, c); }
    this.r.setRenderTarget(null);
  }
  at() { this.r.dispose(); this.r.forceContextLoss && this.r.forceContextLoss(); }
}
export { T };
