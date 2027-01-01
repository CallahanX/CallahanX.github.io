/* Parçacıklar: patlama, kıvılcım, enkaz, parıltı, şok halkası, duman; ve füze izleri. Hepsi zamanın işlevidir (geri sarılabilir). */
import { T, ORTAK } from './motor.js?v=20270101a';

export const h1 = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const VS = `${ORTAK}
in vec3 position; in vec4 iP,iQ,iC,iV; uniform mat4 viewMatrix,projectionMatrix; uniform vec3 cameraPosition; uniform vec2 uAyn;
out vec2 v; out vec4 c,q; out float z; out vec3 vR,vU;
void main(){ vec3 p=iP.xyz; vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); v=position.xy; float s=iP.w;
 int k=int(iQ.x+.5);
 if(k==1){ vec3 d=normalize(iV.xyz+1e-6),w=normalize(p-cameraPosition),y=normalize(cross(d,w)+1e-6); p+=d*(v.x*.5-.5)*iV.w+y*v.y*s; }
 else if(k==8){ vec3 d=normalize(iV.xyz+1e-6),w=normalize(p-cameraPosition),y=normalize(cross(d,w)+1e-6); p+=d*(.46-.5*v.x)*iV.w+y*v.y*s; }
 else if(k==3&&iV.w>0.){ vec3 n=normalize(iV.xyz); vec3 a=normalize(cross(n,abs(n.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))),b=cross(n,a); p+=(a*v.x+b*v.y)*s; }
 else { float a=iQ.z,ca=cos(a),sa=sin(a); vec2 r=mat2(ca,sa,-sa,ca)*v; if(k==7)r=v+vec2(0.,.90); p+=(X*r.x+Y*r.y)*s; }
 vR=X; vU=Y; p.y=p.y*uAyn.x+uAyn.y; vec4 e=viewMatrix*vec4(p,1.); z=-e.z; gl_Position=projectionMatrix*e; c=iC; q=vec4(iQ.x,iQ.y,s,iQ.w); }`;
const FS = `${ORTAK}
in vec2 v; in vec4 c,q; in float z; in vec3 vR,vU; out vec4 o; uniform sampler2D uP1,uP2,uP3,uPY,uGur,uDer; uniform vec2 uCoz,uNF; uniform vec3 uGun,uGunC,uOrtR; uniform float uPoz;
vec4 kare(sampler2D t,float f,vec2 u){ f=clamp(f,0.,.999)*63.; float a=floor(f),b=min(a+1.,63.),w=f-a; vec2 p=vec2(u.x,u.y); p=clamp(p,.004,.996); vec2 A=vec2(mod(a,8.),7.-floor(a/8.)),B=vec2(mod(b,8.),7.-floor(b/8.)); float ld=clamp(log2(max(length(dFdx(u)),length(dFdy(u)))*float(textureSize(t,0).x)/8.)-.35,0.,4.); vec4 x=textureLod(t,(A+p)/8.,ld),y=textureLod(t,(B+p)/8.,ld); return mix(x,y,w); }
void main(){ int k=int(q.x+.5); float d=texture(uDer,gl_FragCoord.xy/uCoz).r; float L=uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); if(z>L)discard; float sf=sat((L-z)/max(q.z*.35,.001)); vec3 r=vec3(0.); float a=0.,l=dot(v,v);
 if(k==0){ if(l>1.)discard; float g=(1.-l)*(1.-l)*(1.-l)*(.10/(.03+l*3.6)*.72+exp(-l*8.)*.20); r=c.rgb*c.a*g; if(q.y>0.){ float x=exp(-abs(v.y)*(26.+q.y*20.))*exp(-abs(v.x)*3.2)*smoothstep(1.,.5,abs(v.x)); r+=c.rgb*c.a*x*q.y*.35; } }
 else if(k==1){ float g=exp(-v.y*v.y*5.)*smoothstep(-1.,1.,v.x)*smoothstep(1.,.92,v.x); r=c.rgb*c.a*g; }
 else if(k==8){ // roket alevi: x=0 lüle, x=1 kuyruk
   float x=.5-.5*v.x,t=q.y; float n=texture(uGur,vec2(x*.55-t*1.9+q.w,v.y*.16+q.w*3.1)).r,n2=texture(uGur,vec2(x*1.7-t*3.7,v.y*.5+q.w)).b; float w=mix(.20,.62,1.-exp(-x*5.))*(1.-x*x*.55)*(.72+.62*n); float y=abs(v.y)/w,y2=y*y; float son=smoothstep(1.,.35,x+(n2-.5)*.5)*smoothstep(0.,.035,x+.02);
   float cek=exp(-y2*11.)*exp(-x*3.4),ort=exp(-y2*3.6)*exp(-x*2.1),dis=exp(-y2*1.5)*(1.-x)*(.35+.9*n*n2*2.); float el=pow(.5+.5*cos(x*44.),4.)*exp(-y2*20.)*exp(-x*5.);
   r=(mix(c.rgb,vec3(1.,.97,.92),.85)*(cek*3.4+el*1.6)+mix(c.rgb,vec3(1.,.80,.52),.35)*ort*1.35+c.rgb*dis*.42)*c.a*son*mix(.4,1.,sf); }
 else if(k==2||k==7){ vec2 u=v*.5+.5; vec4 t=k==7?kare(uPY,q.y,u):q.w<1.5?kare(uP1,q.y,u):q.w<2.5?kare(uP2,q.y,u):kare(uP3,q.y,u); float in_=texture(uGur,u*2.3+q.w*3.7+q.y*.05).b*.55+texture(uGur,u*5.1-q.w*2.1).b*.45-.5; float is=smoothstep(.0,.35,t.g+t.r); t.rgb*=1.+in_*.75*is; t.a*=1.+in_*.9*(1.-t.a); float E=t.r*t.r*2.6,K=smoothstep(.02,1.05,t.g)*1.06,G=t.b*t.b*12.; a=t.a*sat(c.a)*mix(.4,1.,sf);
   r=vec3(1.,.20,.025)*E*2.3+vec3(1.,.47,.12)*E*E*2.7+vec3(1.,.82,.52)*E*E*E*E*2.6; r*=c.rgb*sat(c.a)*.66*mix(.5,1.,sf); r+=(uGunC*vec3(1.,.95,.90)*K*K*.058+uOrtR*.08+vec3(1.,.16,.018)*G*G*.055*c.rgb)*a; }
 else if(k==3){ float s=sqrt(l); if(s>1.)discard; float w=mix(.02,.13,q.y); float g=exp(-pow((s-(1.-w))/w*1.7,2.))*smoothstep(1.,.97,s); float n=texture(uGur,vec2(atan(v.y,v.x)*.32,q.w)).r; r=c.rgb*c.a*g*pow(n*1.5,2.)*sf; }
 else if(k==4){ if(l>1.)discard; vec2 u=v*.35+q.w*vec2(3.7,1.9); float n=texture(uGur,u).r*.6+texture(uGur,u*2.3+.4).r*.4; float g=smoothstep(1.,.1,l+ (n-.5)*1.5); a=g*c.a*sf; float s2=.55+.45*dot(normalize(vec2(dot(uGun,vR),dot(uGun,vU))+1e-4),v)*1.1; r=c.rgb*a*(uGunC*.16*max(s2,.1)+uOrtR); }
 else if(k==5){ vec2 u=abs(v*vec2(1.,1.5+2.5*fract(q.w*7.))); float n=h12(floor(v*2.5+q.w*31.)); if(u.x*(.5+n*.9)+u.y*(.7+.6*fract(n*7.))>.86)discard; a=1.; float s2=sat(.35+.65*sin(q.w*60.+q.y*9.)); r=c.rgb*(uGunC*.16*s2*s2*s2+uOrtR*.5)+vec3(1.,.22,.03)*c.a*n*n*sat(1.-u.x*1.2); }
 o=vec4(r*uPoz,a); }`;
const IZV = `${ORTAK} in vec3 position; in vec4 aA,aB; in vec3 aC; out vec3 vS,vP; uniform mat4 viewMatrix,projectionMatrix; uniform vec2 uAyn; out vec4 a,b; out float z; void main(){a=aA;b=aB;vS=aC;vP=position;vec4 e=viewMatrix*vec4(position.x,position.y*uAyn.x+uAyn.y,position.z,1.);z=-e.z;gl_Position=projectionMatrix*e;}`;
const IZF = `${ORTAK} in vec4 a,b; in float z; in vec3 vS,vP; out vec4 o; uniform vec3 cameraPosition,uGun; uniform sampler2D uGur,uDer; uniform vec2 uCoz,uNF; uniform vec3 uGunC,uOrtR; uniform float uPoz,uIzK;
float DG(float s,float v,float e){ float n1=texture(uGur,vec2(s*.21,v*.105+e)).r,n2=texture(uGur,vec2(s*.53+n1*.10,v*.26+e*3.1)).r,n3=texture(uGur,vec2(s*1.45-n1*.2,v*.70+e*5.3)).b; return n1*.50+n2*.33+n3*.17; }
void main(){ float d=texture(uDer,gl_FragCoord.xy/uCoz).r; float L=uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); if(z>L)discard; float v=a.y; 
 if(a.w>2.5){ // ışık alan duman sütunu
   bool ko=a.w>3.7; float e=(a.w-(ko?4.:3.))*2.5,s=a.z,n=DG(s,v,e); float fv=fwidth(v),an=smoothstep(1.5,7.,fwidth(s)*2./max(fv,1e-5)); float in_=smoothstep(.62,.12,b.a); n=mix(n,.47,max(an*.8,in_*.42)); float r=abs(v)*1.06+(n-.5)*1.5; float k=smoothstep(.92+.10*in_,.18-.22*in_,r)*min(b.a,1.)*smoothstep(.0014,.0055,fv); if(k<.004)discard; float h=.07; vec2 g=vec2(DG(s+h,v,e)-n,DG(s,v+h,e)-n)/h;
   vec3 C=normalize(cameraPosition-vP),S=normalize(vS),T=cross(S,C); g*=(1.-an*.85)*(1.-in_*.62); vec3 N=normalize(S*(v*.95-g.y*.9)+C*sqrt(max(.05,1.-v*v))*.8-T*g.x*.9); float l=dot(N,uGun)*.62+.38; l=max(l,.0); l=l*l*1.25+.03; float ic=smoothstep(.62,.30,n);
   vec3 c=(ko?vec3(.17,.155,.15):vec3(.88,.90,.93))*(uGunC*uIzK*(ko?.055:.165)*l*mix(1.,.72,ic)+uOrtR*(ko?1.1:1.7))+b.rgb*(ko?mix(1.6,.15,ic)*mix(1.,.4,abs(v)):1.); o=vec4(c*k*uPoz,k*.97); return; }
 if(a.w<.5){ float g=exp(-v*v*4.5); o=vec4(b.rgb*b.a*g*uPoz,0.); }
 else { float n=texture(uGur,vec2(a.x*a.z,v*.23+a.z*.37)).r*.62+texture(uGur,vec2(a.x*a.z*3.1,v*.6)).b*.38; float g=smoothstep(1.,.0,abs(v)+(n-.5)*1.5); float k=g*min(b.a,1.); o=vec4(b.rgb*k*uPoz,k*(a.w>1.5?.0:1.)); } }`;

export class Parca {
  constructor(M, V, n = 3600) {
    this.n = n; this.k = 0; this.d = new Float32Array(n * 16); this.s = new Float32Array(n * 16); this.z = new Float32Array(n); this.ix = new Uint32Array(n);
    const g = this.g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.at = [];
    ['iP', 'iQ', 'iC', 'iV'].forEach((ad) => { const a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(ad, a); this.at.push(a); }); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e9);
    this.u = { uP1: { value: V.p1 }, uP2: { value: V.p2 }, uP3: { value: V.p3 }, uPY: { value: V.py }, uGur: { value: M.gur }, uDer: { value: null }, uCoz: { value: new T.Vector2() }, uNF: { value: new T.Vector2(1, 100) }, uGun: { value: new T.Vector3(0, 1, 0) }, uGunC: { value: new T.Vector3(4, 4, 4) }, uOrtR: { value: new T.Vector3(.02, .03, .05) }, uPoz: { value: 1 }, uIzK: { value: 1 }, uAyn: { value: new T.Vector2(1, 0) } };
    const mt = (vs, fs) => new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
    this.m = new T.Mesh(g, mt(VS, FS)); this.m.frustumCulled = false; this.m.renderOrder = 2; this.S = new T.Scene(); this.S.add(this.m);
    const N = this.N = 26000; const ig = this.ig = new T.BufferGeometry(); this.ip = new Float32Array(N * 3); this.ia = new Float32Array(N * 4); this.ib = new Float32Array(N * 4); this.ic = new Float32Array(N * 3); ig.setAttribute('aC', new T.BufferAttribute(this.ic, 3).setUsage(T.DynamicDrawUsage)); ig.setAttribute('position', new T.BufferAttribute(this.ip, 3).setUsage(T.DynamicDrawUsage)); ig.setAttribute('aA', new T.BufferAttribute(this.ia, 4).setUsage(T.DynamicDrawUsage)); ig.setAttribute('aB', new T.BufferAttribute(this.ib, 4).setUsage(T.DynamicDrawUsage)); this.ii = new Uint32Array(N * 3); ig.setIndex(new T.BufferAttribute(this.ii, 1).setUsage(T.DynamicDrawUsage)); ig.boundingSphere = new T.Sphere(new T.Vector3(), 1e9);
    this.im = new T.Mesh(ig, mt(IZV, IZF)); this.im.frustumCulled = false; this.im.renderOrder = 1; this.S.add(this.im); this.iv = 0; this.ik = 0; this.a = new T.Vector3(); this.b = new T.Vector3(); this.c = new T.Vector3(); this.e = new T.Vector3();
  }
  basla(kam, h) { if (h) this.ph = h; this.px = Math.tan(kam.fov * Math.PI / 360) * 2 / (this.ph || 720) * .85; this.k = 0; this.iv = 0; this.ik = 0; this.kam = kam; }
  ek(tur, x, y, z, boy, r, g, b, al, kare = 0, don = 0, toh = 0, vx = 0, vy = 0, vz = 0, uz = 0) { if (this.k >= this.n) return; this.d.set([x, y, z, boy, tur, kare, don, toh, r, g, b, al, vx, vy, vz, uz], this.k * 16); this.k++; }
  /* iz: p(i,vec) i. noktayı yazar (0 = baş). gen(u), ren(u,dizi) */
  iz(n, p, gen, ren, tur = 0, sik = 6, faz = null) {
    if (this.iv + n * 2 > this.N) return; const c = this.kam.position, a = this.a, b = this.b, t = this.c, s = this.e, q = [0, 0, 0, 0]; let v0 = this.iv; p(0, a); p(1, b);
    const ps = []; for (let i = 0; i < n; i++) { const w = new Float32Array(3); p(i, a); w[0] = a.x; w[1] = a.y; w[2] = a.z; ps.push(w); }
    for (let i = 0; i < n; i++) { const A = ps[Math.max(0, i - 1)], B = ps[Math.min(n - 1, i + 1)], P = ps[i]; t.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]); s.set(P[0] - c.x, P[1] - c.y, P[2] - c.z); const mn = s.length() * this.px; s.cross(t).normalize(); const u = i / (n - 1); let g = gen(u); ren(u, q); if (g < mn) { q[3] *= g / mn; g = mn; } for (const y of [-1, 1]) { const j = this.iv++; this.ip[j * 3] = P[0] + s.x * g * y; this.ip[j * 3 + 1] = P[1] + s.y * g * y; this.ip[j * 3 + 2] = P[2] + s.z * g * y; this.ia[j * 4] = u; this.ia[j * 4 + 1] = y; this.ia[j * 4 + 2] = faz ? (typeof faz === 'function' ? faz(i, u) : faz[0] - faz[1] * u) : sik; this.ic[j * 3] = s.x; this.ic[j * 3 + 1] = s.y; this.ic[j * 3 + 2] = s.z; this.ia[j * 4 + 3] = tur; this.ib.set(q, j * 4); } }
    for (let i = 0; i < n - 1; i++) { const k = v0 + i * 2; this.ii.set([k, k + 1, k + 2, k + 2, k + 1, k + 3], this.ik); this.ik += 6; }
  }
  bitir() {
    const c = this.kam.position, n = this.k, d = this.d, w = this.kam.matrixWorld.elements; for (let i = 0; i < n; i++) { const o = i * 16; this.z[i] = -((d[o] - c.x) * w[8] + (d[o + 1] - c.y) * w[9] + (d[o + 2] - c.z) * w[10]); } const ix = Array.from({ length: n }, (_, i) => i); ix.sort((a, b) => this.z[b] - this.z[a]);
    const A = this.at.map((q) => q.array); for (let i = 0; i < n; i++) { const o = ix[i] * 16; for (let j = 0; j < 4; j++) { const q = A[j]; q[i * 4] = d[o + j * 4]; q[i * 4 + 1] = d[o + j * 4 + 1]; q[i * 4 + 2] = d[o + j * 4 + 2]; q[i * 4 + 3] = d[o + j * 4 + 3]; } }
    this.at.forEach((q) => { q.needsUpdate = true; }); this.g.instanceCount = n; this.m.visible = n > 0; for (const k of ['position', 'aA', 'aB', 'aC']) this.ig.attributes[k].needsUpdate = true; this.ig.index.needsUpdate = true; this.ig.setDrawRange(0, this.ik); this.im.visible = this.ik > 0;
  }
  /* patlama. e: {p:[x,y,z], t:başlangıç, b:boy, s:süre, n:tohum, k:kıvılcım, h:halka(1), en:enkaz, v:[sürüklenme]} ; dönüş: ışık şiddeti */
  patla(t, e) {
    const y = t - e.t; if (y < 0) return 0; const S = e.s || 3, b = e.b, n = e.n || 1, v = e.v || [0, 0, 0], X = e.p[0] + v[0] * y, Y = e.p[1] + v[1] * y, Z = e.p[2] + v[2] * y; const u = y / S; let I = 0;
    if (y < .9) { const f = Math.exp(-y * 9), g = Math.min(1, y * 40 + .3); this.ek(0, X, Y, Z, Math.min(b, 14 + b * .25) * (1.9 + y * 2), 1, .74, .46, 3.4 * f * g, 1.2); I = Math.exp(-y * 4.5); this.ek(0, X, Y, Z, b * 1.4, 1, .42, .13, .40 * Math.exp(-y * 2.6), 0); }
    if (u < 1) { const m = e.ad === undefined ? 3 : e.ad; for (let i = 0; i < m; i++) { const g = i * .045 * S, w = (y - g) / (S - g); if (w < 0) continue; const o = i ? b * .42 : 0, a = h1(n + i * 7.3) * 6.28, q = h1(n * 3.1 + i) * 2 - 1, f = Math.pow(w, .62), al = Math.min(1, (1 - w) * 2.2) * (i ? .9 : 1); this.ek(2, X + Math.cos(a) * o * (1 + w), Y + q * o * (1 + w), Z + Math.sin(a) * o * (1 + w), b * (i ? .72 : 1) * (.86 + w * .45), 1, 1, 1, al, f, h1(n + i) * 6.28 + w * .25 * (i % 2 ? 1 : -1), 1 + (Math.floor(n) + i) % 3); } I += .55 * Math.pow(1 - u, 3); }
    if (e.h && y < 1.6) { const w = y / 1.6, q = h1(n * 1.7) * 6.28; this.ek(3, X, Y, Z, b * (.6 + 5.2 * (1 - Math.pow(1 - w, 2.2))), .75, .88, 1, 1.0 * Math.pow(1 - w, 2.6) * e.h, w * .5, 0, n * .13, Math.cos(q) * .5, 1, Math.sin(q) * .5, 1); }
    const K = e.k === undefined ? 36 : e.k; for (let i = 0; i < K; i++) { const L = .5 + h1(n + i * 1.31) * S * .75; if (y > L) continue; const a = h1(n * 2 + i * 3.7) * 6.2832, c = h1(n * 5 + i * 1.9) * 2 - 1, r = Math.sqrt(1 - c * c), sp = b * (1.2 + 4.8 * Math.pow(h1(n + i * 9.1), 2)), d = (1 - Math.exp(-y * 1.15)) / 1.15, dx = r * Math.cos(a), dy = c, dz = r * Math.sin(a), gy = e.g ? -e.g * y * y * .5 : 0, w = y / L, hv = Math.exp(-y * 1.15); this.ek(1, X + dx * sp * d, Y + dy * sp * d + gy, Z + dz * sp * d, b * .012 * (1.2 - w) + .0, 1, .62 - w * .38, .28 - w * .24, 7 * Math.pow(1 - w, 1.4), 0, 0, 0, dx, dy + (e.g ? -e.g * y / Math.max(sp * hv, .1) : 0), dz, Math.min(b * .9, sp * hv * .075 + b * .02)); }
    const E = e.en || 0; for (let i = 0; i < E; i++) { const L = S * 1.6; if (y > L) continue; const a = h1(n * 7 + i * 2.7) * 6.2832, c = h1(n * 3 + i * 4.9) * 2 - 1, r = Math.sqrt(1 - c * c), sp = b * (.35 + 1.5 * h1(n + i * 5.3)), dx = r * Math.cos(a), dz = r * Math.sin(a); this.ek(5, X + dx * sp * y, Y + c * sp * y, Z + dz * sp * y, b * (.010 + .045 * Math.pow(h1(n + i * 8.7), 4)), .30, .31, .34, 1.1 * Math.exp(-y * 1.5), y, y * (h1(i + n) * 8 - 4), h1(i * 3.3 + n)); }
    return I;
  }
}
