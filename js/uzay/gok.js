/* Uzay göğü: Dünya (gerçek NASA dokuları), atmosfer, Güneş, Samanyolu, yıldızlar. Dünya her pikselde ışın izlenerek çizilir. */
import { T, ORTAK, VS_TAM } from './motor.js?v=20270101a';

const DUNYA = `
uniform sampler2D uGun_,uBulut,uGece,uYol,uGur; uniform vec3 uX,uY,uZ,uDP,uIs; uniform mat3 uDR; uniform float uGunK,uT,uYildiz,uIsS,uDunK,uBulutT,uKarart,uGeceK,uSis; uniform vec4 uVur[24]; uniform int uVurN; uniform sampler2D uYB,uYH,uYI; uniform mat3 uYM; uniform vec4 uYS; // yama: gerçek uydu görüntüsünden bulutlar (uYS: atlas payı, yarıçap, güç, ince ayrıntı)
const float HA=.0024,RA=1.0185; const vec3 BR=vec3(5.6,12.6,28.0)*1.35;
float gn(vec2 p){return texture(uGur,p).r;}
vec2 en(vec3 p){return vec2(atan(p.x,p.z)/6.2831853+.5,asin(clamp(p.y,-1.,1.))/PI+.5);}
vec4 tx(sampler2D s,vec2 u,vec2 dx,vec2 dy){return textureGrad(s,u,dx,dy);}
float yog(float h){return exp(-max(h,0.)/HA);}
vec3 gecir(vec3 p,vec3 s){ // güneşe giden yolda sönüm
  float r=length(p),m=dot(p,s)/r,h=r-1.; float c=1./(max(m,0.)+.065*exp(-9.*max(m,0.))+.012); float g=smoothstep(-.16,.03,m+sqrt(max(h,0.)*2.)*.8);
  return exp(-BR*HA*yog(h)*c*1.15)*g;}
vec3 hava(vec3 ro,vec3 rd,float a,float b,vec3 s,out vec3 tr){ // tek saçılma
  const int N=16; vec3 S=vec3(0.); float od=0.,j=.5+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.35; float mu=dot(rd,s); float ph=.75*(1.+mu*mu)*.0796*1.9, pm=.10*(1.-.62)/pow(1.+.58-1.5*mu*.78,1.5)*.16;
  for(int i=0;i<N;i++){float f=(float(i)+j)/float(N),d=b-a,t=a+d*f,dt=d/float(N);vec3 p=ro+rd*t;float h=length(p)-1.,q=yog(h)*dt;od+=q;S+=q*gecir(p,s)*exp(-BR*od);}
  tr=exp(-BR*od); return S*(BR*ph+vec3(6.)*pm)*uIsS;}
vec3 yildizlar(vec3 rd){ // Samanyolu + alan yıldızları
  mat3 G=mat3(-.0549,-.8734,-.4838,.4941,-.4448,.7470,-.8677,-.1981,.4560); vec3 g=G*rd; vec2 u=vec2(.5-atan(g.y,g.x)/6.2831853,asin(clamp(g.z,-1.,1.))*(3840./6.2831853)/1024.+.5);
  vec3 c=vec3(0.); if(u.y>0.&&u.y<1.){vec3 q=textureLod(uYol,vec2(fract(u.x),u.y),0.).rgb; c=q*q*q*1.0*smoothstep(0.,.12,u.y)*smoothstep(1.,.88,u.y);}
  float sb=lum(c); c=mix(vec3(sb),c,1.5)*vec3(.80,.92,1.25); c*=.10+1.15*smoothstep(.04,.55,sb); vec3 t=vec3(0.);
  for(int i=0;i<3;i++){ float n=i==0?210.:i==1?420.:760.; vec3 a=abs(rd),w; float yz=0.; vec2 f; if(a.x>a.y&&a.x>a.z){f=rd.yz/a.x;yz=rd.x>0.?0.:1.;}else if(a.y>a.z){f=rd.xz/a.y;yz=rd.y>0.?2.:3.;}else{f=rd.xy/a.z;yz=rd.z>0.?4.:5.;}
    f=f*n*.5+yz*977.; vec2 k=floor(f); vec3 h=fract(sin(vec3(dot(k,vec2(127.1,311.7)),dot(k,vec2(269.5,183.3)),dot(k,vec2(419.2,371.9))))*43758.5453); float yo=(i==0?.045:.06+.22*smoothstep(.03,.4,sb)); if(h.z>yo)continue; vec2 q=(fract(f)-.25-.5*h.xy)/max(fwidth(f.x)*.95,.02); float g=exp(-dot(q,q)*1.1)*min(1.,.02/max(fwidth(f.x),1e-4)*3.); float m=fract(h.z*7919.); t+=mix(vec3(1.,.70,.45),vec3(.62,.78,1.),smoothstep(.15,.75,m))*g*(i==0?1.8*m*m*m*m+.10:i==1?.30*m*m+.05:.13); }
  return (c*.15+t)*uYildiz;}
vec3 dunya(vec3 rd,out float ort){
  vec3 ro=-uDP; float b=dot(ro,rd),c=dot(ro,ro),h=b*b-c+1.,ha=b*b-c+RA*RA; ort=0.; vec3 s=uIs;
  if(ha<0.)return vec3(-1.);
  float a0=max(0.,-b-sqrt(ha)),a1=-b+sqrt(ha); if(a1<0.)return vec3(-1.); vec3 col=vec3(0.); bool yer=h>0.&&(-b-sqrt(h))>0.; if(yer)a1=-b-sqrt(h); vec3 tr; vec3 sc=hava(ro,rd,a0,a1,s,tr);
  if(yer){ vec3 n=normalize(ro+rd*a1),e=uDR*n; vec2 u=en(e); vec2 dx=dFdx(u),dy=dFdy(u); if(abs(dx.x)>.5)dx.x-=sign(dx.x); if(abs(dy.x)>.5)dy.x-=sign(dy.x);
    float mu=dot(n,s),nv=max(dot(n,-rd),0.); vec2 q=vec2(u.x*2.,u.y); float iv=length(dx)+length(dy);
    float dt1=texture(uGur,q*37.).b,dt2=texture(uGur,q*113.+.3).r; float ay=smoothstep(.004,.0004,iv);
    vec3 d=tx(uGun_,u,dx,dy).rgb; float sea=tx(uGece,vec2(u.x,u.y*.5),dx*vec2(1.,.5),dy*vec2(1.,.5)).r; float la=1.-sea;
    // bulutlar: yakında uydu görüntüsü, uzakta dünya haritası. cl parlaklık, al örtme, li kabartma ışığı, sh yere düşen gölge
    vec3 pb=uYM*n; float rb=length(pb.xy); float wb=pb.z>0.?smoothstep(uYS.y,uYS.y*.86,rb)*uYS.z:0.; float cl=0.,li=1.,sh=0.; vec3 tw=s-n*mu; float tl=max(length(tw),1e-3); float egim=clamp(tl/max(mu,.10),0.,6.);
    if(wb<1.){ vec2 bu=u+vec2(uBulutT,0.)+(texture(uGur,q*vec2(19.,19.)).rb-.5)*.0016; float g0=tx(uBulut,bu,dx,dy).r; g0=max(0.,g0+(dt1-.5)*.5*ay*min(1.,g0*3.)); cl=smoothstep(.03,.95,g0); cl*=cl*(1.6-.6*cl);
      vec2 su=en(normalize(e+uDR*tw*(.0016*egim/tl)))+(bu-u); float g1=tx(uBulut,su,dx,dy).r; sh=smoothstep(.10,.85,g1); li=.82+clamp((g0-g1)*1.3,-.5,.5); }
    if(wb>0.){ float o=.5/uYS.y; vec2 p=pb.xy*o+.5,px=dFdx(pb.xy)*o,py=dFdy(pb.xy)*o; vec2 sd=(uYM*tw).xy/tl*o; // sd: güneşe doğru birim yol
      vec2 pi=pb.xy*(.64/uYS.y)/.0804; vec2 pj=mat2(.8,.6,-.6,.8)*pi*3.7; vec2 ix=dFdx(pi),iy=dFdy(pi); float i1=textureGrad(uYI,pi,ix,iy).r-.494,i2=textureGrad(uYI,pj,ix*3.7,iy*3.7).r-.494;
      float c0=textureGrad(uYB,p,px,py).r; float ra=min(1.,c0*2.4)*(1.25-.55*c0); float in1=(i1*.42+i2*.26)*ra*uYS.w; float c=max(0.,c0+in1);
      // kabartma: güneşe doğru üç ölçekte eğim
      float e1=textureGrad(uYB,p+sd*.0009,px,py).r,e2=textureGrad(uYB,p+sd*.0032,px*2.,py*2.).r,e3=textureGrad(uYB,p+sd*.0110,px*4.,py*4.).r;
      float in2=(textureGrad(uYI,pi+(uYM*tw).xy/tl*.022,ix,iy).r-.494)*.42*ra*uYS.w; float kb=(c0+in1-e1-in2)*1.05+(c0-e2)*.55+(c0-e3)*.30; kb*=.30+.70*smoothstep(.12,.55,c0);
      // yükseklik: kızılötesi görüntüden, güneşe doğru ışın yürüyüşü
      vec2 hp=vec2(.5,1.); float h0=textureGrad(uYH,vec2(uYS.x+p.x*.5,p.y),px*hp,py*hp).r,gz=0.; for(int i=1;i<5;i++){float f=float(i)*.2;float hh=textureGrad(uYH,vec2(uYS.x+(p.x+sd.x*f*.0060*egim)*.5,p.y+sd.y*f*.0060*egim),px*hp*2.,py*hp*2.).r;gz=max(gz,smoothstep(.02,.22,hh-h0-f*.75));}
      float s1=textureGrad(uYB,p+sd*.0011*egim,px*1.5,py*1.5).r; float y=c*c; float L=clamp(.78+kb*(1.25+.55*min(egim,3.)),.10,1.7)*(1.-.66*gz);
      cl=mix(cl,y,wb); li=mix(li,L,wb); sh=mix(sh,max(smoothstep(.12,.75,s1),gz),wb); }
    float al=1.-exp(-cl*5.2);
    d*=1.+ay*la*((dt1-.5)*.6+(dt2-.5)*.5); d=mix(d,d*vec3(.26,.50,.82)+vec3(.0006,.0024,.0070),sea);
    vec3 ts=pow(gecir(n,s),vec3(.62))*uIsS; float nl=smoothstep(-.03,.25,mu)*max(mu,0.)+max(mu+.05,0.)*.03; d=d*d*1.2+d*.55; vec3 g=d*2.1*ts*nl*(1.-sh*.78);
    vec3 H=normalize(s-rd); float sp=pow(max(dot(n,H),0.),mix(120.,200.,dt2))*sea*(.88+.24*dt1); sp+=pow(max(dot(n,H),0.),18.)*sea*.055; g+=ts*sp*.55*(1.-al)*(1.-sh*.8);
    // bulut ışığı: gölgede gök mavisi, güneşte sıcak beyaz
    vec3 cc=ts*(nl+.10*pow(max(dot(rd,s),0.),5.)*smoothstep(-.02,.2,mu))*li*(.07+.58*cl)*vec3(1.,.985,.965)+vec3(.020,.034,.060)*uIsS*max(mu+.06,0.)*(1.2-li)*.9; g=mix(g,cc,al);
    // gece: şehir ışıkları + vuruşlar
    float ni=smoothstep(.06,-.12,mu); vec3 k=vec3(0.); float ka=uKarart; vec3 V=vec3(0.);
    for(int i=0;i<uVurN;i++){ vec4 v=uVur[i]; if(v.w<0.)continue; float D=acos(clamp(dot(e,v.xyz),-1.,1.))*57.3; float ag=v.w; float r=.55+ag*.22; ka=max(ka,smoothstep(r*2.6,r*.7,D+(dt1-.5)*.8)*smoothstep(.1,.8,ag));
      float f=exp(-ag*2.4)*3.4+exp(-ag*.22)*.22; float gl=exp(-D*D/(.10+ag*.05))*f*7.+exp(-D*1.7/(.6+ag*.12))*f*.42; float ha2=exp(-pow((D-ag*1.5)*2.6,2.))*exp(-ag*1.3)*.05; float at=smoothstep(.35,.62,dt2*.6+dt1*.5)*smoothstep(r*1.7,r*.2,D)*exp(-ag*.05)*.30*step(.4,ag);
      V+=(vec3(1.,.62,.30)*gl+vec3(1.,.8,.6)*ha2+vec3(1.,.26,.05)*at)*(1.-al*.35); }
    if(ni>0.){ vec2 nu=vec2(u.x,.5+u.y*.5); float l=tx(uGece,nu,dx*vec2(1.,.5),dy*vec2(1.,.5)).r; float ln=texture(uGur,q*173.).a,l2=texture(uGur,q*89.).a; l=l*mix(1.,.32+2.5*smoothstep(.40,.95,ln)*(.4+l2),smoothstep(.0030,.0006,iv)); l=max(l-.015,0.); k+=mix(vec3(1.,.55,.22),vec3(1.,.86,.62),sat(l*1.5))*l*2.6*uGeceK*(1.-al*.72)*(1.-ka); k+=vec3(.0035,.0055,.011)*(.30+al*.9*(.5+.5*li))*uDunK; }
    g+=k*ni+V; tr=pow(tr,vec3(.70)); col=g*tr+sc*uSis; ort=1.; }
  else { col=sc; ort=1.-min(tr.g,1.); float mu=0.; vec3 pc=normalize(ro+rd*(-b)); float hh=length(ro+rd*(-b))-1.; float ag=exp(-pow((hh-.0155)/.0018,2.))*.030; col+=vec3(.20,.42,.36)*ag*smoothstep(.1,-.15,dot(pc,s))*uDunK; }
  return col; }
vec3 gunes(vec3 rd){ // disk, taç ışınları, sıcak hale
  float d=acos(clamp(dot(rd,uIs),-1.,1.)); if(uGunK<=0.)return vec3(0.); vec3 X=normalize(cross(uIs,vec3(.13,1.,.21))),Y=cross(uIs,X); vec2 q=vec2(dot(rd,X),dot(rd,Y)); float r=.0088,a=atan(q.y,q.x)/6.2831853; float t1=texture(uGur,vec2(a*2.,.23)).r,t2=texture(uGur,vec2(a*7.,.61+d*.12)).b; float ta=.45+1.1*t1*t1+.8*pow(t2,3.);
  float k=smoothstep(r,r*.93,d),m=sqrt(max(0.,1.-d*d/(r*r))); vec3 c=vec3(1.,.93,.80)*k*(60.+80.*m); c+=vec3(1.,.80,.50)*exp(-max(d-r,0.)*95.)*5.5*(1.-k)*(.7+.5*ta); c+=vec3(1.,.66,.34)*exp(-d*19.)*.62*ta; c+=vec3(1.,.62,.34)*.017*ta/(1.+d*d*90.); return c*uIsS*.55*uGunK; }
vec3 gokyuzu(vec3 rd){ float o; vec3 c=dunya(rd,o); vec3 y=yildizlar(rd)+gunes(rd); if(c.x<0.)return y; return c+y*(1.-o)*(o<1.?1.:0.); }
`;
const FS_GOK = `#version 300 es
${ORTAK}
in vec2 v; out vec4 o; uniform float uAy,uPoz;
${DUNYA}
void main(){ vec2 q=v*2.-1.; vec3 rd=normalize(uZ+q.x*uX+q.y*uY); rd.y*=uAy; o=vec4(gokyuzu(rd)*uPoz,1.); }`;
const VS_YIL = `
in vec3 position; in vec4 aS; uniform mat4 viewMatrix,projectionMatrix; uniform vec3 cameraPosition,uDP; uniform float uB,uAy,uYildiz,uT; out vec4 c; out float k;
void main(){ vec3 d=position; d.y*=uAy; vec3 ro=-uDP; float b=dot(ro,position),h=b*b-dot(ro,ro)+1.012; float g=(h>0.&&b<0.)?0.:1.; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*d*10.,1.); p.z=p.w*.99999; gl_Position=g>0.?p:vec4(2.,2.,2.,1.);
 float s=aS.w; float tw=1.; float p1=step(.905,s); k=p1; gl_PointSize=uB*(1.25+s*s*2.0+p1*16.); c=vec4(mix(aS.rgb,vec3(.55,.75,1.),p1*.8),min(1.,s*1.3+.10)*uYildiz*tw); }`;
const FS_YIL = `precision highp float; in vec4 c; in float k; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); float a=exp(-r*8.)*smoothstep(1.,.5,r); if(k>.5){ vec2 b=abs(q); float d=sqrt(r); a=(exp(-r*150.)*1.6+exp(-d*13.)*.22+(exp(-b.y*46.)*exp(-b.x*5.)+exp(-b.x*46.)*exp(-b.y*5.))*.42)*smoothstep(1.,.6,d); } o=vec4(c.rgb*a*c.a*c.a*5.2,0.); }`;

export class Gok {
  constructor(M, d) { // d: {gun,bulut,gece,yol, ba,bb: uydu bulut yamaları, bh: yükseklikleri, bi: ince ayrıntı}
    this.M = M; this.yd = [d.ba, d.bb]; const fs = FS_GOK.replace('#version 300 es', '');
    this.u = { uGun_: { value: d.gun }, uBulut: { value: d.bulut }, uGece: { value: d.gece }, uYB: { value: d.ba }, uYH: { value: d.bh }, uYI: { value: d.bi }, uYM: { value: new T.Matrix3() }, uYS: { value: new T.Vector4(0, .64, 1, 1) }, uSis: { value: .58 }, uGunK: { value: 1 }, uYol: { value: d.yol }, uGur: { value: M.gur }, uX: { value: new T.Vector3() }, uY: { value: new T.Vector3() }, uZ: { value: new T.Vector3() }, uDP: { value: new T.Vector3(0, -1.2, 0) }, uIs: { value: new T.Vector3(1, .2, 0).normalize() }, uDR: { value: new T.Matrix3() }, uT: { value: 0 }, uYildiz: { value: 1 }, uIsS: { value: 3.2 }, uDunK: { value: 1 }, uBulutT: { value: 0 }, uKarart: { value: 0 }, uGeceK: { value: 1 }, uVur: { value: Array.from({ length: 24 }, () => new T.Vector4(0, 1, 0, -1)) }, uVurN: { value: 0 }, uAy: { value: 1 }, uPoz: { value: 1 } };
    this.m = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VS_TAM.replace('#version 300 es', ''), fragmentShader: fs, uniforms: this.u, depthTest: false, depthWrite: false, blending: T.NoBlending });
    // yıldız noktaları
    let s = 99; const rn = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; const n = 5200, P = new Float32Array(n * 3), S = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const z = rn() * 2 - 1, a = rn() * 6.2832, r = Math.sqrt(1 - z * z); P.set([r * Math.cos(a), z, r * Math.sin(a)], i * 3); const t = rn(), k = Math.pow(rn(), 9) * .95 + Math.pow(rn(), 3) * .10; const c = t < .25 ? [.72, .82, 1] : t < .75 ? [1, 1, 1] : t < .93 ? [1, .88, .72] : [1, .72, .5]; S.set([c[0], c[1], c[2], k], i * 4); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('aS', new T.BufferAttribute(S, 4)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e9);
    this.yu = { uDP: this.u.uDP, uB: { value: 2 }, uAy: this.u.uAy, uYildiz: this.u.uYildiz, uT: this.u.uT }; this.y = new T.Points(g, new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VS_YIL, fragmentShader: FS_YIL, uniforms: this.yu, depthTest: false, depthWrite: false, blending: T.AdditiveBlending, transparent: true, premultipliedAlpha: true })); this.y.frustumCulled = false; this.ys = new T.Scene(); this.ys.add(this.y); this.o = new T.Object3D();
  }
  /* Dünya'yı yönlendir: enlem/boylam bakan yüze gelsin */
  don(yuz, enlem, boylam, yatik = 0) { // yuz: Dünya merkezinden kameraya yön (dünya uzayı)
    const la = enlem * Math.PI / 180, lo = boylam * Math.PI / 180, e = new T.Vector3(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)), k = new T.Vector3(0, 1, 0);
    const taban = (z, up) => { const x = new T.Vector3().crossVectors(up, z).normalize(), y = new T.Vector3().crossVectors(z, x); return new T.Matrix4().makeBasis(x, y, z); };
    const A = taban(yuz.clone().normalize(), new T.Vector3(Math.sin(yatik), Math.cos(yatik), 0)), B = taban(e, k); const R = B.multiply(A.clone().transpose()); this.u.uDR.value.setFromMatrix4(R); return this;
  }
  /* uydu bulut yaması: yuz Dünya merkezinden kameraya yön, ad 0/1, don: dönüş, r: kapladığı yarıçap, kx/ky: merkezi kaydır */
  yama(yuz, ad = 0, don = 0, r = .64, kx = 0, ky = 0) {
    const u = this.u, c = yuz.clone().normalize(), x = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), Math.abs(c.y) > .9 ? new T.Vector3(0, 0, 1) : c).normalize(); if (Math.abs(c.y) > .9) x.set(1, 0, 0).addScaledVector(c, -c.x).normalize(); let y = new T.Vector3().crossVectors(c, x); c.addScaledVector(x, kx).addScaledVector(y, ky).normalize(); x.addScaledVector(c, -x.dot(c)).normalize(); y.crossVectors(c, x);
    const a = Math.cos(don), b = Math.sin(don), X = x.clone().multiplyScalar(a).addScaledVector(y, b), Y = y.clone().multiplyScalar(a).addScaledVector(x, -b); u.uYM.value.set(X.x, X.y, X.z, Y.x, Y.y, Y.z, c.x, c.y, c.z); u.uYB.value = this.yd[ad]; u.uYS.value.set(ad * .5, r, 1, 1); return this;
  }
  cek(hedef, c, ay, yuz) { // kameranın yön tabanı
    const u = this.u, e = c.matrixWorld.elements, p = c.projectionMatrix.elements; const tx = 1 / p[0], ty = 1 / p[5]; u.uX.value.set(e[0], e[1], e[2]).multiplyScalar(tx); u.uY.value.set(e[4], e[5], e[6]).multiplyScalar(ty); u.uZ.value.set(-e[8], -e[9], -e[10]); u.uAy.value = ay;
    this.M.tk.material = this.m; const r = this.M.r; if (yuz === undefined) r.setRenderTarget(hedef); r.render(this.M.ts, this.M.tc); if (yuz === undefined) { this.yu.uB.value = Math.max(1.6, this.M.h / 420); r.render(this.ys, c); }
  }
}
export { DUNYA };
