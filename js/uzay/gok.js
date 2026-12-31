/* Uzay göğü: Dünya (gerçek NASA dokuları), atmosfer, Güneş, Samanyolu, yıldızlar. Dünya her pikselde ışın izlenerek çizilir. */
import { T, ORTAK, VS_TAM } from './motor.js?v=20261231b';

const DUNYA = `
uniform sampler2D uGun_,uBulut,uGece,uYol,uGur; uniform vec3 uX,uY,uZ,uDP,uIs; uniform mat3 uDR; uniform float uT,uYildiz,uIsS,uDunK,uBulutT,uKarart,uGeceK; uniform vec4 uVur[24]; uniform int uVurN;
const float HA=.0036,RA=1.026; const vec3 BR=vec3(5.2,12.4,31.0)*1.7;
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
  return c*.16*uYildiz;}
vec3 dunya(vec3 rd,out float ort){
  vec3 ro=-uDP; float b=dot(ro,rd),c=dot(ro,ro),h=b*b-c+1.,ha=b*b-c+RA*RA; ort=0.; vec3 s=uIs;
  if(ha<0.)return vec3(-1.);
  float a0=max(0.,-b-sqrt(ha)),a1=-b+sqrt(ha); if(a1<0.)return vec3(-1.); vec3 col=vec3(0.); bool yer=h>0.&&(-b-sqrt(h))>0.; if(yer)a1=-b-sqrt(h); vec3 tr; vec3 sc=hava(ro,rd,a0,a1,s,tr);
  if(yer){ vec3 n=normalize(ro+rd*a1),e=uDR*n; vec2 u=en(e); vec2 dx=dFdx(u),dy=dFdy(u); if(abs(dx.x)>.5)dx.x-=sign(dx.x); if(abs(dy.x)>.5)dy.x-=sign(dy.x);
    float mu=dot(n,s),nv=max(dot(n,-rd),0.); vec2 q=vec2(u.x*2.,u.y); float iv=length(dx)+length(dy);
    // bulut: dokuya ince ayrıntı
    vec2 bu=u+vec2(uBulutT,0.); vec2 wp=(texture(uGur,q*vec2(19.,19.)).rb-.5)*.0016; float cl=tx(uBulut,bu+wp,dx,dy).r; float dt1=texture(uGur,q*37.).b,dt2=texture(uGur,q*113.+.3).r,dt3=texture(uGur,q*311.+.7).b; float ay=smoothstep(.004,.0004,iv);
    float cd=cl*(1.+ay*((dt1-.5)*1.1+(dt2-.5)*.9+(dt3-.5)*.55)); cl=smoothstep(.02,.78,cd); cl=1.-pow(1.-cl,1.35); 
    vec3 st=uDR*s; vec2 su=en(normalize(e+st*.0035))+vec2(uBulutT,0.); float sh=tx(uBulut,su+wp,dx,dy).r; sh=smoothstep(.08,.70,sh);
    vec3 d=tx(uGun_,u,dx,dy).rgb; float sea=tx(uGece,vec2(u.x,u.y*.5),dx*vec2(1.,.5),dy*vec2(1.,.5)).r; float la=1.-sea;
    d*=1.+ay*la*((dt1-.5)*.6+(dt2-.5)*.5); d=mix(d,d*vec3(.55,.80,1.05)+vec3(.0015,.004,.010),sea);
    vec3 ts=gecir(n,s)*uIsS; float nl=smoothstep(-.03,.25,mu)*max(mu,0.)+max(mu+.05,0.)*.03; d=d*d*1.2+d*.55; vec3 g=d*2.1*ts*nl*(1.-sh*.68);
    vec3 H=normalize(s-rd); float sp=pow(max(dot(n,H),0.),mix(120.,200.,dt2))*sea*(.88+.24*dt1); sp+=pow(max(dot(n,H),0.),18.)*sea*.055; g+=ts*sp*.55*(1.-cl);
    // bulut ışığı
    float th=tx(uBulut,bu+wp-st.xy*vec2(.0009,.0009),dx,dy).r; vec3 cc=vec3(.95,.97,1.)*(ts*(nl*1.25+.03)*(.80+.35*clamp((cl-th)*2.,-1.,1.))); g=mix(g,cc,cl*.93);
    // gece: şehir ışıkları + vuruşlar
    float ni=smoothstep(.06,-.12,mu); vec3 k=vec3(0.); float ka=uKarart; vec3 V=vec3(0.);
    for(int i=0;i<uVurN;i++){ vec4 v=uVur[i]; if(v.w<0.)continue; float D=acos(clamp(dot(e,v.xyz),-1.,1.))*57.3; float ag=v.w; float r=.55+ag*.22; ka=max(ka,smoothstep(r*2.6,r*.7,D+(dt1-.5)*.8)*smoothstep(.1,.8,ag));
      float f=exp(-ag*2.4)*3.4+exp(-ag*.22)*.22; float gl=exp(-D*D/(.10+ag*.05))*f*7.+exp(-D*1.7/(.6+ag*.12))*f*.42; float ha2=exp(-pow((D-ag*1.5)*2.6,2.))*exp(-ag*1.3)*.05; float at=smoothstep(.35,.62,dt2*.6+dt1*.5)*smoothstep(r*1.7,r*.2,D)*exp(-ag*.05)*.30*step(.4,ag);
      V+=(vec3(1.,.62,.30)*gl+vec3(1.,.8,.6)*ha2+vec3(1.,.26,.05)*at)*(1.-cl*.35); }
    if(ni>0.){ vec2 nu=vec2(u.x,.5+u.y*.5); float l=tx(uGece,nu,dx*vec2(1.,.5),dy*vec2(1.,.5)).r; float ln=texture(uGur,q*173.).a,l2=texture(uGur,q*89.).a; l=l*(1.+ay*(ln*1.6+l2*.9-1.1)); l=max(l-.015,0.); k+=mix(vec3(1.,.55,.22),vec3(1.,.86,.62),sat(l*1.5))*l*2.6*uGeceK*(1.-cl*.72)*(1.-ka); k+=vec3(.0035,.0055,.011)*(.35+cl*1.1)*uDunK; }
    g+=k*ni+V; col=g*tr+sc; ort=1.; }
  else { col=sc; ort=1.-min(tr.g,1.); float mu=0.; vec3 pc=normalize(ro+rd*(-b)); float hh=length(ro+rd*(-b))-1.; float ag=exp(-pow((hh-.0155)/.0018,2.))*.030; col+=vec3(.25,.9,.42)*ag*smoothstep(.1,-.15,dot(pc,s))*uDunK; }
  return col; }
vec3 gunes(vec3 rd){ float m=dot(rd,uIs); float d=acos(clamp(m,-1.,1.)); vec3 c=vec3(1.,.96,.90)*(smoothstep(.0052,.0044,d)*140.+exp(-d*70.)*3.2+exp(-d*16.)*.34+.018/(1.+d*d*160.)); return c*uIsS*.55; }
vec3 gokyuzu(vec3 rd){ float o; vec3 c=dunya(rd,o); vec3 y=yildizlar(rd)+gunes(rd); if(c.x<0.)return y; return c+y*(1.-o)*(o<1.?1.:0.); }
`;
const FS_GOK = `#version 300 es
${ORTAK}
in vec2 v; out vec4 o; uniform float uAy,uPoz;
${DUNYA}
void main(){ vec2 q=v*2.-1.; vec3 rd=normalize(uZ+q.x*uX+q.y*uY); rd.y*=uAy; o=vec4(gokyuzu(rd)*uPoz,1.); }`;
const VS_YIL = `
in vec3 position; in vec4 aS; uniform mat4 viewMatrix,projectionMatrix; uniform vec3 cameraPosition,uDP; uniform float uB,uAy,uYildiz,uT; out vec4 c;
void main(){ vec3 d=position; d.y*=uAy; vec3 ro=-uDP; float b=dot(ro,position),h=b*b-dot(ro,ro)+1.012; float g=(h>0.&&b<0.)?0.:1.; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*d*10.,1.); p.z=p.w*.99999; gl_Position=g>0.?p:vec4(2.,2.,2.,1.);
 float s=aS.w; float tw=1.; gl_PointSize=uB*(1.55+s*s*2.6); c=vec4(aS.rgb,min(1.,s*1.3+.10)*uYildiz*tw); }`;
const FS_YIL = `precision highp float; in vec4 c; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); float a=exp(-r*7.)*smoothstep(1.,.5,r); o=vec4(c.rgb*a*c.a*c.a*5.2,0.); }`;

export class Gok {
  constructor(M, d) { // d: {gun,bulut,gece,yol}
    this.M = M; const fs = FS_GOK.replace('#version 300 es', '');
    this.u = { uGun_: { value: d.gun }, uBulut: { value: d.bulut }, uGece: { value: d.gece }, uYol: { value: d.yol }, uGur: { value: M.gur }, uX: { value: new T.Vector3() }, uY: { value: new T.Vector3() }, uZ: { value: new T.Vector3() }, uDP: { value: new T.Vector3(0, -1.2, 0) }, uIs: { value: new T.Vector3(1, .2, 0).normalize() }, uDR: { value: new T.Matrix3() }, uT: { value: 0 }, uYildiz: { value: 1 }, uIsS: { value: 3.2 }, uDunK: { value: 1 }, uBulutT: { value: 0 }, uKarart: { value: 0 }, uGeceK: { value: 1 }, uVur: { value: Array.from({ length: 24 }, () => new T.Vector4(0, 1, 0, -1)) }, uVurN: { value: 0 }, uAy: { value: 1 }, uPoz: { value: 1 } };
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
  cek(hedef, c, ay, yuz) { // kameranın yön tabanı
    const u = this.u, e = c.matrixWorld.elements, p = c.projectionMatrix.elements; const tx = 1 / p[0], ty = 1 / p[5]; u.uX.value.set(e[0], e[1], e[2]).multiplyScalar(tx); u.uY.value.set(e[4], e[5], e[6]).multiplyScalar(ty); u.uZ.value.set(-e[8], -e[9], -e[10]); u.uAy.value = ay;
    this.M.tk.material = this.m; const r = this.M.r; if (yuz === undefined) r.setRenderTarget(hedef); r.render(this.M.ts, this.M.tc); if (yuz === undefined) { this.yu.uB.value = Math.max(1.6, this.M.h / 420); r.render(this.ys, c); }
  }
}
export { DUNYA };
