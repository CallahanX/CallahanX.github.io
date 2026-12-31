/* Şehir: ayrıntılı binalar (gerçek doku katmanları, pencerelerin arkasında oda), sokak eşyası. Boyanmış ışık. */
import { T, ORTAK } from './motor.js?v=20270101a';
import { UFUK } from './yer.js?v=20270101a';
import { h1 } from './parca.js?v=20270101a';

const KATSEC_YER = 'if(det==17){k=0;o=.9;}else if(det==18){k=8;o=1.3;}else if(det==1){k=15;o=.8;}else if(det==10){k=12;o=1.2;}';
export { KATSEC_YER };
export const KATMANY = [['kaldirim', .33], ['deste', .5], ['siva', .30], ['beton', .30], ['tas', .40], ['cati', .5], ['asfalt', .25], ['pas', .5], ['tahta', .6], ['kum', .4], ['oluk', .5], ['tugla', .55], ['damar', .9], ['mavitahta', .6], ['parke', .5], ['metal', .8]];
const V = `${ORTAK} in vec3 position; in vec4 aN,aC,aR,aX; in vec2 uv;
#ifdef INST
in mat4 instanceMatrix; in vec4 iS;
#endif
uniform mat4 modelMatrix,viewMatrix,projectionMatrix; uniform float uKayY,uYs; out vec3 vP,vN,vO,vON,vC; out vec4 vR; flat out vec4 vS; out vec2 vU; out float vA; flat out mat3 vM;
void main(){ mat4 M=modelMatrix; vS=vec4(.37,.61,.13,.83);
#ifdef INST
 M=M*instanceMatrix; vS=iS;
#endif
 vO=position; vON=normalize(aN.xyz); vec4 w=M*vec4(position,1.); w.y+=uKayY; vP=w.xyz; w.y*=uYs; vM=mat3(M); vM[0]=normalize(vM[0]); vM[1]=normalize(vM[1]); vM[2]=normalize(vM[2]); vN=vM*vON; vC=aC.rgb*aC.rgb*2.; vR=aR; vU=uv; vA=aX.x; gl_Position=projectionMatrix*viewMatrix*w; }`;
const F = `${ORTAK} in vec3 vP,vN,vO,vON,vC; in vec4 vR; flat in vec4 vS; in vec2 vU; in float vA; flat in mat3 vM; out vec4 o;
uniform highp sampler2DArray uKatA,uKatN; uniform float uKatS[24]; uniform sampler2D uGur,uFir; uniform vec3 uKon,uFlP,uFlC,uKarP,uGun,uGunC,uLam; uniform float uKayY,uKarR,uIsk,uSisY,uPoz,uT,uAyk,uKor; uniform vec2 uHz; ${UFUK}
float rp(float x,float f){ x+=(f-.5)*.30; return .60*smoothstep(-.06,.16,x)+.40*smoothstep(.26,.86,x); }
void main(){ int kt=int(vR.w*255./4.+.5); vec3 V=uKon-vP; float D=length(V); V/=D; vec3 on=normalize(vON),N=normalize(vN); if(!gl_FrontFacing){N=-N;} float h=vP.y*uHz.x+uHz.y; vec3 alb; float ro=vR.x,me=vR.y; vec3 E=vec3(0.);
 vec3 q=vO,a=abs(on),T,B; vec2 u; if(a.x>=a.y&&a.x>=a.z){u=q.zy;T=vec3(0.,0.,1.);B=vec3(0.,1.,0.);}else if(a.y>=a.z){u=q.xz;T=vec3(1.,0.,0.);B=vec3(0.,0.,1.);}else{u=q.xy;T=vec3(1.,0.,0.);B=vec3(0.,1.,0.);}
 float f=texture(uFir,u*.21).r*.5+texture(uFir,u*.083+.3).g*.35+texture(uFir,u*.6).b*.15; f=clamp((f-.5)*1.9+.5,0.,1.);
 float ku=length(vP.xz-uKarP.xz),fr=uKarR-ku; float ya=1.-smoothstep(-20.,10.,fr+(vS.z-.5)*120.); if(ya>.02&&ya<.98)ya*=step(.45,h11(floor(uT*24.)+vS.w*91.)); float isk=uIsk*ya;
 if(kt==16){ // cam: gökyüzü yansıması + arkada oda
  vec2 id=floor(vU),g=fract(vU); float k=h12(id*7.3+floor(vO.xz*.23)*3.1+floor(vO.y*.31)*11.7+vS.xy*313.); float yan=step(k,mix(.34,.62,vS.z)); vec3 L=transpose(vM)*(-V); vec3 bx=normalize(cross(vec3(0.,1.,0.),on)); vec3 r=vec3(dot(L,bx),L.y,-dot(L,on)); r.x=-r.x;
  float gw=1./max(length(vec2(dFdx(vU.x),dFdy(vU.x)))+1e-5,1e-5); vec3 p0=vec3((g.x-.5)*2.4,(g.y-.5)*2.1,0.); vec3 bo=vec3(2.6,1.35,4.2); vec3 t3=vec3((sign(r.x)*bo.x-p0.x)/(abs(r.x)<1e-3?1e-3*sign(r.x+1e-6):r.x),(sign(r.y)*bo.y-p0.y)/(abs(r.y)<1e-3?1e-3*sign(r.y+1e-6):r.y),bo.z/max(r.z,1e-3)); float t=min(t3.x,min(t3.y,t3.z)); vec3 hp=p0+r*t;
  float s1=fract(k*37.1),s2=fract(k*91.7),s3=fract(k*173.3); vec3 dv=mix(vec3(.95,.72,.46),vec3(.70,.78,.80),step(.72,s1)); dv=mix(dv,vec3(.85,.42,.30),step(.90,s2)); float w=t==t3.y?(r.y>0.?.95:.32):t==t3.z?.75:.55; vec3 od=dv*w; // duvar
  if(t==t3.z){ vec2 m=vec2(hp.x/bo.x,hp.y/bo.y); float tab=step(abs(m.x-(s1-.5)),.22)*step(abs(m.y-.25),.24); od=mix(od,vec3(.25+.4*s2,.25,.2+.3*s3),tab); float dol=step(abs(m.x+(s2-.5)*1.2),.35)*step(m.y,-.15+.3*s3); od*=1.-.72*dol; } else if(t!=t3.y&&hp.y<-.3)od*=.55;
  vec3 lm=vec3((s2-.5)*1.8,1.0,2.1); float ld=length(hp-lm); float isi=1.9/(.6+ld*ld*.42); od*=isi; { vec3 e=lm-p0; float pr=max(dot(e,r),0.); float dd=length(e-r*pr); if(pr<t)od+=vec3(1.4,1.2,.9)*exp(-dd*dd*26.)*2.4; }
  float per=smoothstep(.0,.05,abs(g.x-.5)-mix(.12,.52,s3)); float pl=.75+.25*sin(g.x*70.+s1*9.); od=mix(od,vec3(.95,.80,.60)*.62*pl*mix(vec3(1.),dv,.5),per*step(.25,s2)); vec3 is=mix(vec3(1.,.70,.40),vec3(.82,.92,1.),step(.80,s2)); float tv=step(.93,s1); is=mix(is,vec3(.35,.55,1.)*(.7+.3*h11(floor(uT*7.)+k*50.)),tv);
  float uz=smoothstep(140.,420.,D); od=mix(od,vec3(.55,.50,.42),uz*.7); vec3 kar=mix(vec3(.012,.015,.022),vec3(.10,.10,.11)*per,.5); alb=vec3(.02); vec3 R=reflect(-V,N); vec3 sk=gokR(vec3(R.x,abs(R.y)+.01,R.z))+parR(vec3(R.x,abs(R.y)+.01,R.z),.4); float nv=max(dot(N,V),0.),fl=.06+.94*pow(1.-nv,5.); fl=mix(fl,.45,vR.x>.09?.0:.10);
  vec3 c=kar*(uOr+uTe)*2.+od*is*yan*isk*1.05*(.55+.75*fract(k*13.7))+sk*fl; c*=.86+.28*f; o=vec4(c,1.);
 } else {
  int kk=min(kt,15); vec3 al; 
  if(kt>=17){ al=vec3(.35)*vC; ro=.6; } else { vec2 uu=u*uKatS[kk]; vec3 m=texture(uKatN,vec3(uu,float(kk))).xyz*2.-1.; al=texture(uKatA,vec3(uu,float(kk))).rgb*vC; T=normalize(T-on*dot(T,on)); B=normalize(B-on*dot(B,on)); vec3 nn=normalize(on*max(m.z,.25)+(T*m.x+B*m.y)*1.6); nn=vM*nn; N=gl_FrontFacing?nn:-nn; }
  float kir=texture(uGur,vec2(u.x*.9,u.y*.045)).b*.6+texture(uGur,u*.11).r*.4; al*=mix(1.,.62+.62*kir,kt==15?.2:.75)*(.88+.24*f); al=mix(al,al*mix(vec3(.80,.86,1.),vec3(1.12,1.,.84),vS.x),.7); { float r=vS.w*6.; vec3 bo=r<1.?vec3(1.18,1.06,.84):r<2.?vec3(.78,.88,.86):r<3.?vec3(1.10,.80,.70):r<4.?vec3(.72,.74,.80):r<5.?vec3(1.10,1.10,1.08):vec3(.90,.84,.68); al*=mix(vec3(1.),bo,kt==15?.35:.85); } // yağmur izi, bina boyası
  float ao=mix(.25,1.,vA)*mix(.55,1.,smoothstep(0.,9.,h)); float ca=dot(N,normalize(vec3(uBat.x,.25,uBat.z)))*.5+.5; vec3 am=mix(uOr*1.3+uTe,uUf*1.05+uOr*.5,ca*ca)*(.72+.38*N.y)+uTe*.5; float gn=rp(dot(N,uGun),f)*smoothstep(.15,.6,vA); vec3 I=am*ao*1.35+uGunC*gn*.62;
  vec3 L=uFlP-vP; float d2=dot(L,L); L/=sqrt(d2); I+=uFlC*(rp(dot(N,L),f)+.10)*2.4e5/(d2+2e4);
  float sk=exp(-h/5.5)*(1.-.4*max(N.y,0.)); I+=uLam*isk*sk*(.8+.5*sin(vP.x*.21+vS.x*9.)*sin(vP.z*.24))*1.1*mix(.4,1.,vA); I+=uLam*isk*.035*vA;
  vec3 c=al*(1.-me*.6)*I; vec3 H=normalize(uGun+V); c+=uGunC*gn*pow(max(dot(N,H),0.),mix(60.,6.,ro))*mix(.05,.5,me)*.6; vec3 R=reflect(-V,N); c+=gokR(vec3(R.x,abs(R.y),R.z))*(1.-ro)*(.10+.6*me)*al*ao; if(kt==18)c+=vC*vR.z*isk*2.6;
  if(uAyk>0.){ float yn=smoothstep(.45,.70,texture(uGur,vec2(vP.x+vP.z,0.)*.0021+.13).r); c+=al*vec3(1.,.27,.05)*uAyk*exp(-h/22.)*(.3+yn)*(.85+.15*sin(uT*8.+vS.x*40.)); }
  o=vec4(c,1.); }
 float fg=1.-exp(-D*uSisY*1.3*exp(-max(h,0.)*.006)); vec3 dr=-V; o.rgb=mix(o.rgb,gokR(vec3(dr.x,max(dr.y,.012),dr.z))+parR(vec3(dr.x,max(dr.y,.02),dr.z),.5),sat(fg)); o=vec4(max(o.rgb,0.)*uPoz,1.); }`;
export function binaMalzeme(u, K, fir, I, o = {}) { return new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: V, fragmentShader: F, defines: o.tek ? {} : { INST: 1 }, uniforms: Object.assign({}, u, { uKatA: { value: K.a }, uKatN: { value: K.n }, uKatS: { value: K.s }, uFir: { value: fir }, uGun: I.uGun, uGunC: I.uGunC, uLam: { value: new T.Vector3(1, .60, .28) } }), side: T.DoubleSide }); }
/* yerleştir: liste [[tür, x, z, açı, ölçek y], ...] */
export function dik(pk, mt, L) { const G = new T.Group(), T_ = {}; for (const q of L) (T_[q[0]] = T_[q[0]] || []).push(q); const o = new T.Object3D(); for (const ad in T_) { const A = T_[ad], p = pk[ad], g = p.g.clone(), m = new T.InstancedMesh(g, mt, A.length), S = new Float32Array(A.length * 4); A.forEach((q, i) => { o.position.set(q[1], q[5] || 0, q[2]); o.rotation.y = q[3] || 0; o.scale.set(1, q[4] || 1, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); const s = q[1] * .37 + q[2] * .11; S.set([h1(s), h1(s + 3), h1(s + 7), h1(s + 11)], i * 4); }); g.setAttribute('iS', new T.InstancedBufferAttribute(S, 4)); m.frustumCulled = false; G.add(m); } return G; }

/* sokak zemini: şeritli asfalt, yaya geçidi, kaldırım, çimenli bahçe, lamba havuzları, akan araç ışıkları */
const ZV = `${ORTAK} in vec3 position; uniform mat4 viewMatrix,projectionMatrix; uniform float uY; uniform vec2 uZ; out vec3 p; void main(){ p=vec3(position.x*26000.,uY,mix(uZ.x,uZ.y,position.y)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const ZF = `${ORTAK} in vec3 p; out vec4 o; uniform highp sampler2DArray uKatA,uKatN; uniform float uKatS[24]; uniform sampler2D uGur,uFir; uniform vec3 uKon,uKarP,uFlP,uFlC,uGun,uGunC,uLam; uniform float uT,uKarR,uSisY,uPoz,uIsk,uAra; uniform vec2 uYof; ${UFUK}
vec3 K(int k,vec2 q,out vec3 n){ vec2 u=q*uKatS[k]; vec3 m=texture(uKatN,vec3(u,float(k))).xyz*2.-1.; n=normalize(vec3(m.x*1.4,max(m.z,.2),m.y*1.4)); return texture(uKatA,vec3(u,float(k))).rgb; }
void main(){ vec3 V=p-uKon; float D=length(V); V/=D; vec3 p0=p; vec3 p=vec3(p0.x+uYof.x,p0.y,p0.z+uYof.y); vec2 q=p.xz/uAra,id=floor(q),l=(fract(q)-.5)*uAra; vec2 f=uAra*.5-abs(l); // f: yol ekseninden uzaklık
 float ya=1.-smoothstep(-30.,20.,uKarR-length(p0.xz-uKarP.xz)); vec2 w=max(fwidth(p.xz),.03); float yx=1.-smoothstep(5.6,5.6+w.x,f.x),yz=1.-smoothstep(5.6,5.6+w.y,f.y),yol=max(yx,yz); float kal=(1.-smoothstep(9.2,9.2+w.x,min(f.x,f.y)))*(1.-yol); vec3 n,n2,n3; vec3 c0=K(6,p.xz,n)*.62,c1=K(0,p.xz,n2)*.95,c2=K(5,p.xz,n3)*vec3(.35,.62,.22)*.8; vec3 al=mix(mix(c2,c1,kal),c0,yol); vec3 N=normalize(mix(mix(n3,n2,kal),n,yol)); float iz=texture(uGur,p.xz*.013).r*.6+texture(uGur,p.xz*.061).r*.4; al*=.70+.60*iz;
 float ck=smoothstep(.20,.02,abs(min(f.x,f.y)-5.72)); al=mix(al,vec3(.38,.36,.34),ck*.8*(1.-smoothstep(300.,900.,D))); // bordür
 float lod=1.-smoothstep(200.,700.,D); float kv=yx*yz; { float a=f.x,b=mod(p.z,6.); float s=yx*(1.-yz)*max((1.-smoothstep(.08,.08+w.x,abs(a)))*step(b,3.2),(1.-smoothstep(.07,.07+w.x,abs(a-5.1)))); a=f.y;b=mod(p.x,6.); s+=yz*(1.-yx)*max((1.-smoothstep(.08,.08+w.y,abs(a)))*step(b,3.2),(1.-smoothstep(.07,.07+w.y,abs(a-5.1)))); float z1=step(6.4,f.y)*step(f.y,9.)*yx*step(.5,fract(p.x/1.1)),z2=step(6.4,f.x)*step(f.x,9.)*yz*step(.5,fract(p.z/1.1)); s=max(s,max(z1,z2)); al=mix(al,vec3(.62,.60,.55)*(.6+.5*iz),sat(s)*lod*.85); }
 vec3 a=uAra*.5-f.xyy; float la=0.,lb=0.; { vec2 b=vec2(f.x-6.4,mod(p.z,26.)-13.),d=vec2(f.y-6.4,mod(p.x,26.)-13.); float k=1.+D*.003; la=exp(-dot(b,b)/(30.*k))+exp(-dot(d,d)/(30.*k)); }
 float is=uIsk*ya; float br=texture(uFir,p.xz*.045).g; vec3 I=(uOr*1.2+uTe)*.75+uGunC*max(dot(N,uGun),0.)*.35+uLam*is*(la*(1.5+.8*br)+.10); vec3 L=uFlP-p0; float d2=dot(L,L); I+=uFlC*.35*3e5/(d2+4e4); vec3 c=al*I;
 // ıslak asfalt yansıması ve araç farları
 float isl=yol*smoothstep(.46,.60,iz)*.8; vec3 R=reflect(V,N); c=mix(c,gokR(vec3(R.x,abs(R.y)+.02,R.z))*.8+uLam*is*la*.25,isl*(.04+.6*pow(1.-max(-V.y,0.),4.)));
 { float yo=fract(id.x*.5)>.2?1.:-1.; for(int j=0;j<2;j++){ vec2 e=j==0?vec2(l.x>0.?l.x-uAra*.5:l.x+uAra*.5,p.z):vec2(l.y>0.?l.y-uAra*.5:l.y+uAra*.5,p.x); if(j==0?yx<.5:yz<.5)continue; float ye=e.x>0.?1.:-1.; float s=e.y*ye+uT*8.5; float ci=floor(s/17.); float h=h12(vec2(ci,floor((j==0?p.x:p.z)/uAra+.5)*3.+ye)); if(h<.55)continue; float y=8.5-mod(s,17.); float x=abs(e.x)-2.7; float fa=smoothstep(1.8,3.6,y)*exp(-pow(max(y-3.,0.)*.26,2.))*exp(-pow(x*(.75-.05*y),2.)); c+=al*vec3(1.,.93,.78)*fa*1.5*(.3+.7*ya); c+=al*vec3(1.,.10,.05)*exp(-dot(vec2(x,y+3.4),vec2(x,y+3.4))*.6)*.7*(.3+.7*ya); } }
 float fg=1.-exp(-D*uSisY*1.2); c=mix(c,gokR(vec3(V.x,.012,V.z)),sat(fg)); o=vec4(max(c,0.)*uPoz,1.); }`;
export function zeminMalzeme(u, K, fir, I) { return new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: ZV, fragmentShader: ZF, uniforms: Object.assign({}, u, { uKatA: { value: K.a }, uKatN: { value: K.n }, uKatS: { value: K.s }, uFir: { value: fir }, uGun: I.uGun, uGunC: I.uGunC, uLam: { value: new T.Vector3(1, .60, .28) }, uYof: { value: new T.Vector2() }, uZ: { value: new T.Vector2(300, -26000) } }), side: T.DoubleSide }); }
/* araçlar: şeritte akan örnekler; her karede yerleri yazılır */
export class Trafik {
  constructor(pk, mt, A, n = 60) { this.A = A; this.m = [0, 1, 2, 3, 4].map((i) => { const g = pk['araba' + i].g.clone(), m = new T.InstancedMesh(g, mt, n); g.setAttribute('iS', new T.InstancedBufferAttribute(new Float32Array(n * 4).fill(.5), 4)); m.frustumCulled = false; m.count = 0; return m; }); this.g = new T.Group(); this.g.add(...this.m); this.o = new T.Object3D(); this.n = n; }
  yaz(t, kx, kz, uz = 260) { // yakın sokaklardaki araçlar (zemin gölgelendiricisindeki farlarla aynı kural)
    const A = this.A, f = (x) => x - Math.floor(x), h12 = (x, y) => { let a = f(x * .1031), b = f(y * .1031), c = f(x * .1031); const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return f((a + b) * c); }; const say = [0, 0, 0, 0, 0], o = this.o;
    for (let j = 0; j < 2; j++) { const m0 = Math.round((j ? kz : kx) / A); for (let r = m0 - 4; r <= m0 + 4; r++) for (const ye of [-1, 1]) { const mr = j ? kx : kz; for (let e = Math.floor(((mr - uz) * ye + t * 8.5) / 17); ; e += ye) { const y0 = (e * 17 + 8.5 - t * 8.5) * ye; if ((y0 - mr) > uz) break; if (y0 - mr < -uz) { if (Math.abs(y0 - mr) > uz + 40) break; continue; } const h = h12(e, r * 3 + ye); if (h < .55) continue; const k = Math.floor(h * 997) % 5, i = say[k]; if (i >= this.n) continue; const x = r * A + ye * 2.7; o.position.set(j ? y0 : x, 0, j ? x : y0); o.rotation.set(0, j ? (ye > 0 ? Math.PI : 0) : (ye > 0 ? Math.PI / 2 : -Math.PI / 2), 0); o.updateMatrix(); this.m[k].setMatrixAt(i, o.matrix); say[k]++; } } }
    this.m.forEach((m, k) => { m.count = say[k]; m.instanceMatrix.needsUpdate = true; });
  }
}

/* mahalle: yakında tam ayrıntılı, uzakta sade modeller, ufukta kutular. bx,bz: bakan kişinin yeri */
export function mahalle(pk, mt, sm, bg, o) {
  const A = 78, L = [], K = [], D = [], g = new T.Group(); let s = o.tohum || 17; const R = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }, tur = ['apA', 'apB', 'apC', 'tugla', 'blok', 'apA', 'apC', 'tugla'], DR = { apA: 17, apB: 16, apC: 15, tugla: 16, blok: 16, ofis: 24 };
  const yk = o.yakin || 150, or = o.orta || 460;
  for (let r = -1; r < 36; r++) for (let i = -30; i < 30; i++) {
    const X = (i + .5) * A, Z = -(r + .5) * A, d = Math.hypot(X - o.bx, Z - o.bz), m = Math.exp(-Math.pow((X + 330) / 430, 2)) * Math.exp(-Math.pow((r - 15) / 6.0, 2)); if (r < 0 && (Math.abs(X - o.bx) < A || !o.arka)) continue; if (Z > o.bz - 10 && Math.abs(X) > 700) continue;
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      if (R() < .07) { R(); continue; } const q = R(), t = d > or ? 0 : m > .25 && q < .5 ? 'ofis' : (r < 2 && q > .8 && Math.abs(i) < 3 && r > 0) ? 'blok' : tur[Math.floor(q * 8)];
      if (t) { const y = .84 + .46 * R(), x = X + a * (13.2 + .6 * R()), z = Z + b * (29.2 - DR[t] / 2); if (o.bos && o.bos(x, z, t)) continue; const e = Math.hypot(x - o.bx, z - o.bz); L.push([t + (e < yk ? '' : '_'), x, z, b > 0 ? 0 : Math.PI, y]); }
      else { let h = 15 + 22 * R() + m * (40 + 190 * R() * R()); if (R() < .06) h += 25; const w = 21 + 6 * R(), dz = 16 + 8 * R(), x = X + a * 14, z = Z + b * 17; K.push([x, z, w, dz, h]); if (h > 85) K.push([x, z, w * .6, dz * .6, h * (1.12 + .15 * R())]); if (h > 130) K.push([x, z, 1.2, 1.2, h * 1.42]); if (R() < .5) K.push([x + (R() - .5) * 9, z + (R() - .5) * 6, 4 + 4 * R(), 4 + 3 * R(), h + 3]); }
    }
    if (d < 210) for (let k = 0; k < 4; k++) for (let j = 0; j < 5; j++) { const u = -26 + j * 13, c = 31.4, x = X + (k < 2 ? (k ? c : -c) : u), z = Z + (k < 2 ? u : (k === 3 ? c : -c)); if (R() < .22 || (o.bos && o.bos(x, z, 'agac'))) continue; D.push([(o.palm && R() < .4 ? 'palm' + (R() * 2 | 0) : 'agac' + (R() * 3 | 0)), x, z, R() * 6.28, .75 + .35 * R()]); }
    if (d < 260) for (let j = 0; j < 3; j++) { const e = (n) => Math.abs(n % 1); for (const k of [-1, 1]) { const z = Math.round((Z + (j - 1) * 26) / 26 - .5) * 26 + 13; D.push(['lamba', X + k * (39 - 6.6), z, k > 0 ? 0 : Math.PI, 1]); } }
  }
  g.add(dik(pk, mt, L), dik(pk, mt, D)); const n = K.length, m = new T.InstancedMesh(bg.clone(), sm, n), q = new T.Object3D(), S = new Float32Array(n * 4); K.forEach((k, i) => { q.position.set(k[0], 0, k[1]); q.scale.set(k[2], k[4], k[3]); q.updateMatrix(); m.setMatrixAt(i, q.matrix); S.set([R(), R(), R(), R()], i * 4); }); m.geometry.setAttribute('iS', new T.InstancedBufferAttribute(S, 4)); m.frustumCulled = false; g.add(m); g.sayi = [L.length, D.length, n]; return g;
}
