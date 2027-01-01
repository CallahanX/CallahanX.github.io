/* Kişiler: kemikli gövde, yüz ifadeleri ve boyanmış ışık (animasyon filmi görünümü) */
import { T, ORTAK, tuvalDoku } from './motor.js?v=20270101a';

const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const YON = 6; // boyama ışığı sayısı
/* fırça dokusu: R kıl izi, G iri leke, B ince tane; döşenebilir */
export function fircaDoku() {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); let s = 99; const R = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const kat = (adet, L, W, a) => { const k = document.createElement('canvas'); k.width = k.height = n; const h = k.getContext('2d'); h.fillStyle = '#808080'; h.fillRect(0, 0, n, n); for (let i = 0; i < adet; i++) { const x = R() * n, y = R() * n, t = -.5 + (R() - .5) * .9, l = L * (.5 + R()), w = W * (.4 + R()), v = 128 + (R() - .5) * 200; for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { if (Math.abs(x + dx - n / 2) > n / 2 + l || Math.abs(y + dy - n / 2) > n / 2 + l) continue; h.save(); h.translate(x + dx, y + dy); h.rotate(t); const m = Math.max(3, w / 1.6 | 0); for (let j = 0; j < m; j++) { const q = v + (h1(i * 31 + j) - .5) * 70; h.strokeStyle = `rgba(${q | 0},${q | 0},${q | 0},${a})`; h.lineWidth = w / m * 1.5; const yy = (j / m - .5) * w; h.beginPath(); h.moveTo(-l / 2 + h1(i + j * 7) * l * .12, yy); h.quadraticCurveTo(0, yy + w * .18, l / 2 - h1(i * 3 + j) * l * .2, yy); h.stroke(); } h.restore(); } } return h.getImageData(0, 0, n, n).data; };
  const a = kat(1500, 74, 15, .5), b = kat(420, 150, 46, .5), d = kat(5200, 22, 4, .55), o = g.createImageData(n, n); for (let i = 0; i < n * n; i++) { o.data[i * 4] = a[i * 4]; o.data[i * 4 + 1] = b[i * 4]; o.data[i * 4 + 2] = d[i * 4]; o.data[i * 4 + 3] = 255; } g.putImageData(o, 0, 0); return tuvalDoku(c, { sar: T.RepeatWrapping, duz: true, an: 4 });
}
const h1 = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* ortak boyama ışığı */
export const BOYA = `
uniform vec4 uYon[${YON}]; uniform vec3 uYonC[${YON}]; // yön + sarma, renk
uniform sampler2D uFir; uniform vec3 uGolT; // fırça ; gölge tonu
float D_g(float nh,float a){float q=a*a,d=nh*nh*(q-1.)+1.;return q/(PI*d*d);}
float boyaR(float x,float f,float y){ x+=(f-.5)*.34*y; return .60*smoothstep(-.06,.16,x)+.40*smoothstep(.26,.86,x); }
float boyaT(float x,float f){ x+=(f-.5)*.06; return .52*smoothstep(-.14,.42,x)+.48*smoothstep(.12,.98,x); } // ten: geniş ve düzgün geçiş, fırça izi kenarı kırmaz
`;
const VS = `
in vec3 position; in vec4 aN,aC,aR;
#ifdef INST
in mat4 instanceMatrix;
#endif
#ifdef EK
in vec4 aX;
#endif
#ifdef UV
in vec2 uv;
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
#if MORF>4
in vec4 aD4; uniform float uD4;
#endif
#if MORF>5
in vec4 aD5; uniform float uD5;
#endif
#if MORF>6
in vec4 aD6; uniform float uD6;
#endif
#if MORF>7
in vec4 aD7; uniform float uD7;
#endif
uniform mat4 modelMatrix,viewMatrix,projectionMatrix; uniform highp sampler2D uKem; uniform float uHat; uniform vec2 uCoz;
centroid out vec3 vP,vN,vO,vON; flat out mat3 vDM; out float vA; centroid out vec4 vR,vC; centroid out vec2 vU;
mat4 kem(float i){ int j=int(i*255.+.5); vec4 a=texelFetch(uKem,ivec2(0,j),0),b=texelFetch(uKem,ivec2(1,j),0),c=texelFetch(uKem,ivec2(2,j),0); return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.); }
void main(){
  vec3 p=position,n=normalize(aN.xyz);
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
#if MORF>4
  p+=aD4.xyz*uD4;
#endif
#if MORF>5
  p+=aD5.xyz*uD5;
#endif
#if MORF>6
  p+=aD6.xyz*uD6;
#endif
#if MORF>7
  p+=aD7.xyz*uD7;
#endif
#ifdef ITME
  p+=n*ITME;
#endif
  vO=position; vON=n; vC=vec4(1.); vA=1.;
#ifdef KEMIK
  vec4 w=vec4(aC.rgb,0.); w.w=max(0.,1.-w.x-w.y-w.z); mat4 K=kem(aX.x)*w.x; if(w.y>0.)K+=kem(aX.y)*w.y; if(w.z>0.)K+=kem(aX.z)*w.z; if(w.w>.002)K+=kem(aX.w)*w.w;
  p=(K*vec4(p,1.)).xyz; n=mat3(K)*n;
#else
  vC=vec4(aC.rgb*aC.rgb*2.,1.);
#ifdef EK
  vA=aX.x;
#endif
#endif
  mat4 MM=modelMatrix;
#ifdef INST
  MM=MM*instanceMatrix;
#endif
  { mat3 d=mat3(MM); vDM=d/max(length(d[0]),1e-6); } vec4 q=MM*vec4(p,1.); vP=q.xyz; vN=normalize(mat3(MM)*n); vR=aR;
#ifdef UV
  vU=uv;
#else
  vU=p.xy*.5;
#endif
 vec4 c=projectionMatrix*viewMatrix*q;
#ifdef HAT
  { vec2 d=normalize((projectionMatrix*viewMatrix*vec4(vN,0.)).xy*vec2(uCoz.x/uCoz.y,1.)+1e-6); float k=uHat*clamp(2.4/c.w,.35,1.5); c.xy+=d*vec2(uCoz.y/uCoz.x,1.)*k*c.w*2./1080.; c.z+=.00002*c.w; }
#endif
  gl_Position=c;
}`;
const FS = `${ORTAK}
centroid in vec3 vP,vN,vO,vON; flat in mat3 vDM; in float vA; centroid in vec4 vR,vC; centroid in vec2 vU; out vec4 o;
uniform vec3 cameraPosition; uniform sampler2D uAlb,uNor; uniform samplerCube uEnv; uniform float uEnvK,uPoz,uNorK,uTen,uFk,uSert,uKen,uGer,uNotr; uniform vec3 uTon,uOrt; uniform float uKap; uniform vec4 uIsP[4]; uniform vec3 uIsC[4]; uniform vec3 uGun,uGunC; uniform mat4 uGolM; uniform sampler2D uGol; uniform float uGolK; uniform vec3 uSis; uniform vec4 uSisP;
${BOYA}
#ifdef KAT
uniform highp sampler2DArray uKatA,uKatN; uniform float uKatS[24],uKatO;
#endif
#ifdef YANMA
uniform float uYanik; uniform vec4 uYaraP,uKes;
#endif
#ifdef GOZM
// göz küresi: ak, iris lifleri, göz bebeği, kapak gölgesi, kornea parlaması. uGz: göz merkezi ve yarıçapı, uBak: bakış (sağ-sol, yukarı-aşağı), uGzK: kapanma, uGzP: göz bebeği, uGzI: irisin sinüs yarıçapı
uniform vec4 uGz; uniform vec2 uBak; uniform float uGzK,uGzP,uGzI,uGzU; uniform vec3 uIr1,uIr2;
#endif
// yumuşak gölge: döndürülmüş 16 örnek; yarıçap gerçek ölçüde (yüzde yaklaşık 1 cm), böylece kenar basamak basamak kırılmaz
float golge(vec3 p,vec3 n){ vec4 q=uGolM*vec4(p+n*(uGolK+.0035),1.); vec3 s=q.xyz*.5+.5; if(any(lessThan(s,vec3(0.)))||any(greaterThan(s,vec3(1.))))return 1.; float yk=max(uGolK/.0022,.01),R=max(.0125/(2.*yk),1.6/float(textureSize(uGol,0).x)),a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,r=0.; for(int i=0;i<16;i++){ float f=(float(i)+.5)/16.,t=a+float(i)*2.39996; r+=step(s.z-.0010-R*.55*f,texture(uGol,s.xy+vec2(cos(t),sin(t))*sqrt(f)*R).r); } return smoothstep(.06,.94,r/16.); }
void main(){
#ifdef YANMA
  float ks=9.; if(uKes.w<900.){ ks=dot(vO,uKes.xyz)-uKes.w+(texture(uFir,vO.zy*.09+vO.x*.13).g-.5)*3.2+(texture(uFir,vO.xz*.31+vO.y*.21).r-.5)*.9; if(ks<0.)discard; }
#endif
#ifdef KAT
  vec4 tx=vec4(1.); vec3 pence=vec3(0.); int kt=int(vR.w*255./4.+.5); vec3 kq=vO*uKatS[kt]*uKatO,ka=abs(vON),kT,kB; vec2 ku,kx,ky; vec3 dx=dFdx(kq),dy=dFdy(kq); if(ka.x>=ka.y&&ka.x>=ka.z){ku=kq.zy;kx=dx.zy;ky=dy.zy;kT=vec3(0.,0.,1.);kB=vec3(0.,1.,0.);}else if(ka.y>=ka.z){ku=kq.xz;kx=dx.xz;ky=dy.xz;kT=vec3(1.,0.,0.);kB=vec3(0.,0.,1.);}else{ku=kq.xy;kx=dx.xy;ky=dy.xy;kT=vec3(1.,0.,0.);kB=vec3(0.,1.,0.);}
  tx.rgb=textureGrad(uKatA,vec3(ku,float(kt)),kx,ky).rgb; vec2 vU=ku*.31;
  if(kt==10){ vec3 a=textureGrad(uKatA,vec3(ku*4.7+.31,10.),kx*4.7,ky*4.7).rgb; tx.rgb*=mix(vec3(1.),a*2.1,.55); float b=texture(uFir,ku*.11).g; tx.rgb*=.80+.40*b;
#ifdef PEN
    vec2 g=ku*vec2(38.,86.),c=floor(g),q=abs(fract(g)-.5); float h=fract(sin(dot(c,vec2(12.9,78.2)))*4375.5),kl=step(.80,fract(sin(c.y*91.7+floor(c.x/23.)*7.3)*4375.5))*step(.45,fract(sin(floor(c.y/9.)*17.7+floor(c.x/23.)*3.1)*935.5)),w=max(fwidth(g.x),fwidth(g.y)),y=step(1.-.55*kl,h)*smoothstep(.34,.20,q.x)*smoothstep(.34,.20,q.y); y=mix(y,.0015,smoothstep(.45,1.2,w)); pence=mix(vec3(1.,.72,.42),vec3(.6,.85,1.),step(.985,h))*y*PEN;
#endif
  }
  if(kt==11){ vec2 g=ku/max(uKatS[11]*uKatO,1e-4)*vec2(1.6,2.6),c=floor(g),q=abs(fract(g)-.5); float h=fract(sin(dot(c,vec2(12.9,78.2)))*4375.5),w=max(fwidth(g.x),fwidth(g.y)); float pn=smoothstep(.36,.30,q.x)*smoothstep(.34,.28,q.y); pn=mix(pn,.42,smoothstep(.4,1.2,w)); float y=step(.42,h); y=mix(y,.58,smoothstep(.5,1.4,w)); tx.rgb=vec3(.02,.025,.035); pence=mix(vec3(1.,.70,.40),vec3(.62,.84,1.),step(.80,fract(h*7.3)))*pn*y*(.5+.9*fract(h*13.7)); }
#else
  vec4 tx=texture(uAlb,vU);
#endif
#ifdef ALFA
  if(tx.a<ALFA)discard;
#endif
  vec3 alb=tx.rgb*uTon*vC.rgb; alb=mix(alb,vec3(lum(alb))*vec3(.95,.99,1.08),uNotr*smoothstep(.10,.40,(min(alb.r,alb.g)-alb.b)/max(alb.r,.001))); vec3 V=normalize(cameraPosition-vP),N=normalize(vN); if(!gl_FrontFacing)N=-N; vec3 gN=N;
#ifdef HAT
  o=vec4(alb*alb*.12*uPoz*(uYonC[0]*.3+uYonC[1]*.3+.02),1.); return;
#endif
  float ro=vR.x,me=vR.y,em=vR.z,oc=mix(1.,vA,uKap); vec3 kz=vec3(0.);
#ifdef ISI
  kz=alb*(1.-tx.a)*ISI;
#endif
#ifdef EKR
  kz=tx.rgb*tx.rgb*EKR*(.94+.06*sin(vU.y*900.)); alb*=.03;
#endif
#ifdef YANMA
  if(ks<8.){ float k=exp(-ks*1.1); alb*=1.-.9*k; kz+=vec3(1.,.36,.09)*(exp(-ks*5.)*4.+k*pow(texture(uFir,vO.xz*.4+vO.y*.3).r,4.)*5.); }
  if(uYanik>0.){ float y=length(vO-uYaraP.xyz)/max(uYaraP.w,.01),g1=texture(uFir,vO.xz*.11+vO.y*.07).g,g2=texture(uFir,vO.xz*.43+vO.y*.31).r; float k=smoothstep(1.05,.55,y+(g1-.5)*.9+(g2-.5)*.35)*min(1.,uYanik*1.6),kr=k*(1.-k)*4.; alb=mix(alb,vec3(.018,.016,.016),k*.94); ro=mix(ro,.85,k); me*=1.-k; kz+=vec3(1.,.30,.06)*(pow(kr,3.)*1.5+k*pow(g2,5.)*7.)*uYanik; }
#endif
#ifdef KAT
  { vec3 q=textureGrad(uKatN,vec3(ku,float(kt)),kx,ky).xyz*2.-1.; if(uGer>0.){ vec3 q2=textureGrad(uKatN,vec3(ku*5.3+.17,float(kt)),kx*5.3,ky*5.3).xyz*2.-1.; q.xy+=q2.xy*.45*uGer; float y=lum(tx.rgb); ro=clamp(ro+(.42-y)*.38*uGer+(texture(uFir,ku*.7).g-.5)*.30*uGer,.12,.95); } vec3 g=normalize(vON),t=normalize(kT-g*dot(kT,g)),b=normalize(kB-g*dot(kB,g)); vec3 m=normalize(g*q.z+(t*q.x+b*q.y)*uNorK); N=normalize(vDM*m); if(!gl_FrontFacing)N=-N; }
#endif
#ifdef NOR
  { vec3 p1=dFdx(vP),p2=dFdy(vP); vec2 u1=dFdx(vU),u2=dFdy(vU); vec3 a=cross(p2,N),b=cross(N,p1); vec3 t=a*u1.x+b*u2.x,k=a*u1.y+b*u2.y; float m=inversesqrt(max(max(dot(t,t),dot(k,k)),1e-20)); vec3 q=texture(uNor,vU).xyz*2.-1.; q.xy*=uNorK*(gl_FrontFacing?1.:-1.); N=normalize(t*m*q.x+k*m*q.y+N*q.z); }
#endif
#ifdef GOZM
  bool gz=vR.w>.9; float gzA=1.,gzB=0.; vec3 gzN=N;
  if(gz){
    vec3 gn=normalize(vO-vec3(uGz.x*sign(vO.x),uGz.yz)),gf=vec3(sin(uBak.x)*cos(uBak.y),sin(uBak.y),cos(uBak.x)*cos(uBak.y)),gx=normalize(cross(vec3(0.,1.,0.),gf)),gy=cross(gf,gx);
    // model uzayı ile dünya arasındaki dönüş: yüzeydeki iki teğetten
    vec3 t1=dFdx(vP),t2=dFdy(vP),l1=dFdx(vO),l2=dFdy(vO); l1-=gn*dot(gn,l1); l2-=gn*dot(gn,l2); t1-=N*dot(N,t1); t2-=N*dot(N,t2); float A=dot(l1,l1),B=dot(l1,l2),C=dot(l2,l2),de=max(A*C-B*B,1e-24); float v1=dot(V,t1),v2=dot(V,t2); vec3 Vl=(l1*(v1*C-v2*B)+l2*(v2*A-v1*B))/de+gn*dot(V,N); vec3 Vg=vec3(dot(Vl,gx),dot(Vl,gy),max(dot(Vl,gf),.25));
    vec2 d=vec2(dot(gn,gx),dot(gn,gy))/uGzI; float on=step(0.,dot(gn,gf)),rd=length(d)+(1.-on)*9.; vec2 di=d-Vg.xy/Vg.z*.20*smoothstep(1.1,.7,rd); float r=length(di)+(1.-on)*9.,a=atan(di.y,di.x)/6.2832,w=max(fwidth(rd)*1.2,.02);
    float n1=texture(uFir,vec2(a*2.,r*.05+.3)).r,n2=texture(uFir,vec2(a*5.,r*.10+.7)).g,n3=texture(uFir,vec2(a*3.+.4,r*.55)).b,li=clamp((n1*.6+n2*.4-.5)*2.2+.5,0.,1.);
    vec3 ir=mix(uIr1*.45,uIr1*1.5,li); ir=mix(ir,mix(uIr2*.6,uIr2*1.5,li),smoothstep(.62,.40,r+(n3-.5)*.18)*.8); ir*=1.-.80*smoothstep(.74,1.02,r); float pu=uGzP; ir*=smoothstep(pu-w,pu+.05+w,r)*.985+.015;
    float kn=smoothstep(.30,.80,abs(gn.x)); vec3 ak=mix(vec3(.35,.33,.32),vec3(.31,.165,.135),kn*.62); float vn=smoothstep(.10,.0,abs(texture(uFir,gn.xy*vec2(.55,1.3)+.2).r-.5))*kn; ak=mix(ak,vec3(.46,.12,.09),vn*.30); ak*=.92+.16*n3;
    alb=mix(ir,ak,smoothstep(1.02-w,1.07+w,rd)); ro=.5; me=0.; em=0.;
    float us=mix(uGzU,-.20,uGzK); gzA=mix(.20,1.,smoothstep(us+.05,us-.17,gn.y))*mix(.60,1.,smoothstep(-.29,-.17,gn.y))*mix(.40,1.,smoothstep(.80,.42,abs(gn.x)));
    // kornea: iristen dışa doğru kabaran saydam tümsek
    vec3 e=(gx*d.x+gy*d.y)*uGzI; e-=gn*dot(gn,e); float e1=dot(e,l1),e2=dot(e,l2); vec3 ew=(t1*(e1*C-e2*B)+t2*(e2*A-e1*B))/de; gzB=smoothstep(1.25,.95,rd); gzN=normalize(N+ew*gzB*.75);
  }
#endif
  if(uGer>0.&&uTen<.5){ vec3 dn=fwidth(N); ro=max(ro,min(.75,sqrt(sqrt(dot(dn,dn)*.12)))); }
  float f1=texture(uFir,vU*uFk).r,f2=texture(uFir,vU*uFk*.43+.37).g,f3=texture(uFir,vU*uFk*2.3).b; float f=f1*.5+f2*.35+f3*.15; f=clamp((f-.5)*1.9*(.30+.70*uSert)+.5,0.,1.);
#ifdef GOZM
  if(gz)f=.5;
#endif
  alb*=.90+.20*f; float nv=max(dot(N,V),.03);
  // boyanmış ışık: iki tonlu geçiş, sınırda doygun renk
  vec3 I=uOrt+textureLod(uEnv,N,6.).rgb*uEnvK*.9; vec3 sp=vec3(0.),sn=vec3(0.); vec3 f0=mix(vec3(.035),alb,me); float gg=golge(vP,gN);
  for(int i=0;i<${YON};i++){ vec3 c=uYonC[i]; if(c.x+c.y+c.z<=0.)continue; vec3 L=uYon[i].xyz; float w=uYon[i].w,nl=dot(N,L); float x=(nl+w)/(1.+w); if(i==0){ float yg=smoothstep(.02,.30,dot(gN,L)); x=min(x,mix(-.3+.42*uTen*(1.-uSert),1.,mix(1.,gg,yg))); } float t=mix(boyaR(x,f,uSert),boyaT(x,f),uTen); { float g=i==0?clamp(nl,0.,1.)*gg:clamp((nl+w)/(1.+w),0.,1.); if(i>0)g*=g; g=mix(g,t,uTen*.45); t=mix(t,g,uGer); } t*=mix(1.,smoothstep(0.,.55,oc),.75); I+=c*t; sn+=c*max(0.,t*(1.-t))*4.;
    vec3 H=normalize(L+V); float r=max(ro*ro,.06),s=D_g(max(dot(N,H),0.),r)*.25/max(nv,.25); float sg=s; s=mix(s,.9*smoothstep(.35,.75,s*(.6+.8*f)),.55*(1.-uGer)); vec3 sk=mix(vec3(.05+.25*(1.-ro)*(1.-ro)),alb*.9+.1,me); if(uTen<.5){ sk=mix(sk,f0+(1.-f0)*pow(1.-max(dot(H,V),0.),5.),uGer); s=mix(s,min(sg,7.)*(i==0?gg:.35)*max(nl,0.)*1.6,uGer); } sp+=c*s*smoothstep(-.02,.15,x)*sk; }
  for(int i=0;i<4;i++){ vec3 c=uIsC[i]; if(c.x+c.y+c.z<=0.)continue; vec3 L=uIsP[i].xyz-vP; float d2=dot(L,L); L/=sqrt(d2); c/=d2+uIsP[i].w*uIsP[i].w; float t=mix(boyaR(dot(N,L),f,uSert),boyaT(dot(N,L),f),uTen); I+=c*t; sn+=c*t*(1.-t)*3.; }
  I*=mix(1.,oc,.55); vec3 c=alb*(1.-me)*I;
  if(uTen>0.){ float g=lum(alb); c+=mix(vec3(g),alb,1.6)*vec3(1.,.26,.12)*sn*.34*uTen; }else c+=alb*alb*sn*.5*(1.-uGer);
  c=mix(c,c*uGolT,(1.-smoothstep(0.,.35,lum(I)))*(1.-.5*uGer));
  vec3 R=reflect(-V,N); vec3 er=textureLod(uEnv,R,ro*6.5).rgb*uEnvK; float fr=pow(1.-nv,5.); c+=er*(f0+(max(vec3(1.-ro),f0)-f0)*fr*.6)*mix(.7,1.,me)*mix(.25,1.,oc);
  c+=sp*(uTen>0.?.30:1.);
  // kenar ışığı: fırça kenarlı ince şerit
  { float e=pow(1.-nv,3.2); for(int i=1;i<3;i++){ float k=smoothstep(.0,.5,dot(N,uYon[i].xyz)+.25); c+=uYonC[i]*smoothstep(.22,.42,e*(.7+.6*f))*k*(.05+.55*alb)*uKen*(1.-.88*uGer); } }
#ifdef GOZM
  if(gz){ c=alb*I*gzA; vec3 Rg=reflect(-V,gzN); float ka=smoothstep(.25,.75,gzA),fg=.022+.5*pow(1.-max(dot(gzN,V),0.),5.); vec3 y=textureLod(uEnv,Rg,1.2).rgb*uEnvK; c+=y*fg*(.5+.8*gzB)*ka; for(int i=0;i<${YON};i++){ float h=dot(gzN,normalize(uYon[i].xyz+V)); c+=min(uYonC[i],vec3(2.5))*(smoothstep(.9958,.9986,h)*.42+pow(max(h,0.),120.)*.02)*step(0.,dot(N,uYon[i].xyz))*ka; } }
#endif
  c+=alb*em*8.+kz;
#ifdef KAT
  c+=pence*1.7;
#endif
  { float d=length(cameraPosition-vP); float s=1.-exp(-max(0.,d-uSisP.z)*uSisP.x); c=mix(c,uSis,sat(s)); }
  o=vec4(max(c*uPoz,0.),1.);
}`;
/* döşenen malzeme katmanları: tek dizi dokuda */
export const KATMAN = [['altin', .55], ['gumusf', .55], ['gunes', .5], ['karoB', .42], ['karoS', .42], ['metal', .8], ['beyaz', .42], ['govde', .25], ['koyu', .8], ['tavan', .33], ['zirh', .125]];
export async function katAc(al, boy, L = KATMAN) { // dosyaları çözer: [renk, normal] resimleri
  return Promise.all(L.map((q) => Promise.all(['_a', '_n'].map(async (u) => createImageBitmap(new Blob([await al(q[0] + u + '.webp')]), { resizeWidth: boy, resizeHeight: boy, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: 'flipY' })))));
}
export function katDizi(M, im, L = KATMAN) {
  const g = M.r.getContext(), n = L.length, boy = im[0][0].width, K = Math.floor(Math.log2(boy)) + 1, an = g.getExtension('EXT_texture_filter_anisotropic'); g.activeTexture(g.TEXTURE0); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE);
  const o = [g.SRGB8_ALPHA8, g.RGBA8].map((ic, k) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D_ARRAY, t); g.texStorage3D(g.TEXTURE_2D_ARRAY, K, ic, boy, boy, n); for (let i = 0; i < n; i++) { g.texSubImage3D(g.TEXTURE_2D_ARRAY, 0, 0, 0, i, boy, boy, 1, g.RGBA, g.UNSIGNED_BYTE, im[i][k]); im[i][k].close && im[i][k].close(); } g.generateMipmap(g.TEXTURE_2D_ARRAY); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_WRAP_S, g.REPEAT); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_WRAP_T, g.REPEAT); if (an) g.texParameterf(g.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); const x = new T.Texture(); x.isDataArrayTexture = true; const p = M.r.properties.get(x); p.__webglTexture = t; p.__webglInit = true; return x; });
  g.bindTexture(g.TEXTURE_2D_ARRAY, null); M.r.resetState(); const s = new Float32Array(24).fill(.5); L.forEach((q, i) => { s[i] = q[1]; }); return { a: o[0], n: o[1], s };
}
export async function katmanlar(M, al, boy, L = KATMAN) { return katDizi(M, await katAc(al, boy, L), L); }
/* katmanlı cansız model */
const CIZGI = false; // çizgi film dış çizgisi: gerçekçi görüntüde kapalı
export function esya(I, K, p, o = {}) {
  const u = { uKatA: { value: K.a }, uKatN: { value: K.n }, uKatS: { value: K.s }, uKatO: { value: o.olc || 1 }, uNorK: { value: o.nk || 1.6 }, uFk: { value: o.fk || 1 }, uSert: { value: o.sert === undefined ? 1 : o.sert }, uKen: { value: o.ken === undefined ? .8 : o.ken }, uTon: { value: V3(...(o.ton || [1, 1, 1])) }, uNotr: { value: o.notr || 0 } }, d = { KAT: 1, EK: p.h.xk !== undefined, INST: !!o.inst };
  if (o.alb) { d.KAT = false; d.UV = 1; d.NOR = !!o.nor; d.ISI = o.isi; u.uAlb = { value: o.alb }; u.uNor = { value: o.nor || null }; u.uNorK.value = o.nk || 1; } if (o.pen) d.PEN = o.pen; if (o.ekr) d.EKR = o.ekr; if (o.yan) { d.YANMA = 1; u.uYanik = { value: 0 }; u.uYaraP = { value: new T.Vector4(0, 0, 0, 1) }; u.uKes = { value: new T.Vector4(0, 0, 1, 999) }; }
  const yap = (mt) => (o.inst ? new T.InstancedMesh(p.g, mt, o.inst) : new T.Mesh(p.g, mt)), G = new T.Group(), m = yap(boyaMalzeme(I, d, u, { side: T.DoubleSide })); m.userData.golge = !o.inst; G.add(m); G.m = m; m.frustumCulled = false;
  if (o.inst) m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  G.h = new T.Object3D(); if (CIZGI && o.hat !== 0) { const w = yap(boyaMalzeme(I, Object.assign({}, d, { HAT: 1, NOR: false, ISI: false, YANMA: false }), Object.assign({}, u, { uHat: { value: o.hat || 1 } }), { side: T.BackSide })); w.renderOrder = -1; w.frustumCulled = false; if (o.inst) w.instanceMatrix = m.instanceMatrix; G.add(w); G.h = w; } return G;
}
/* boyama ışıkları: bir setin paylaştığı değerler */
export function boyaIsik(I) { const o = Object.assign({}, I); o.uYon = { value: Array.from({ length: YON }, () => new T.Vector4(0, 1, 0, 0)) }; o.uYonC = { value: Array.from({ length: YON }, () => new T.Vector3()) }; o.uFir = { value: null }; o.uGer = { value: 1 }; o.uGolT = { value: V3(.75, .85, 1.15) }; o.uCoz = { value: new T.Vector2(1920, 804) }; return o; }
const GOLGE_F = `precision highp float; out vec4 o; void main(){o=vec4(1.);}`;
export function boyaGolge(uKem, d) { const m = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: `precision highp float;precision highp int;precision highp sampler2D;\n` + VS, fragmentShader: GOLGE_F, defines: Object.assign({ UV: 1 }, d), uniforms: { uKem: { value: uKem }, uHat: { value: 0 }, uCoz: { value: new T.Vector2(1, 1) } }, side: T.DoubleSide }); return m; }
export function boyaMalzeme(I, d = {}, u = {}, o = {}) {
  const de = { MORF: '0' }; for (const k in d) if (d[k] !== false && d[k] !== undefined) de[k] = d[k] === true ? 1 : d[k];
  return new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: `precision highp float;precision highp int;precision highp sampler2D;\n` + VS, fragmentShader: FS, defines: de, uniforms: Object.assign({}, I, { uAlb: { value: null }, uNor: { value: null }, uNorK: { value: 1 }, uTen: { value: 0 }, uFk: { value: 3 }, uSert: { value: 1 }, uKen: { value: 1 }, uTon: { value: V3(1, 1, 1) }, uKem: { value: null }, uHat: { value: 1.3 }, uKap: { value: 1 }, uKatO: { value: 1 }, uNotr: { value: 0 } }, u), side: o.side || T.FrontSide, blending: T.NoBlending });
}

/* ---------- iskelet ---------- */
/* kapsül listesinin yüzeyine uzaklık: [[a, b, yarıçap], ...] */
export const kapsuller = (K) => { const p = V3(), q = V3(); return (v) => { let e = 1e9; for (const [a, b, r] of K) { p.copy(v).sub(a); q.copy(b).sub(a); const t = Math.min(1, Math.max(0, p.dot(q) / Math.max(q.lengthSq(), 1e-12))); e = Math.min(e, p.addScaledVector(q, -t).length() - r); } return e; }; };
const _q = new T.Quaternion(), _m = new T.Matrix4(), _v = V3(), _w = V3();
export class Iskelet {
  constructor(j) {
    this.ad = j.ad.map((s) => s.replace('Bip01 ', '')); this.no = {}; this.ad.forEach((a, i) => { this.no[a] = i; }); this.ata = j.ata; const n = this.n = this.ad.length;
    this.sira = []; const gez = (p) => { for (let i = 0; i < n; i++) if (this.ata[i] === p) { this.sira.push(i); gez(i); } }; gez(-1);
    this.D = j.din.map((a) => { const m = new T.Matrix4(); m.set(a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8], a[9], a[10], a[11], 0, 0, 0, 1); return m; }); this.T = this.D.map((m) => m.clone().invert());
    this.Q0 = this.D.map((m) => new T.Quaternion().setFromRotationMatrix(m)); this.P0 = this.D.map((m) => V3().setFromMatrixPosition(m));
    this.yer = this.D.map((m, i) => { const p = this.ata[i]; const v = this.P0[i].clone(); return p < 0 ? v : v.sub(this.P0[p]).applyQuaternion(this.Q0[p].clone().invert()); }); this.lq = this.D.map((m, i) => { const p = this.ata[i]; return p < 0 ? this.Q0[i].clone() : this.Q0[p].clone().invert().multiply(this.Q0[i]); });
    this.L = this.lq.map((q) => q.clone()); this.Q = this.Q0.map((q) => q.clone()); this.P = this.P0.map((q) => q.clone()); this.kay = V3(); this.alt = this.ad.map((a, i) => { const s = []; for (const k of this.sira) { let p = k; while (p >= 0 && p !== i) p = this.ata[p]; if (p === i) s.push(k); } return s; });
    this.d = new Float32Array(n * 12); this.tx = new T.DataTexture(this.d, 3, n, T.RGBAFormat, T.FloatType); this.tx.needsUpdate = true;
  }
  sifir() { for (let i = 0; i < this.n; i++) this.L[i].copy(this.lq[i]); this.kay.set(0, 0, 0); this.hesap(this.sira); return this; }
  hesap(L) { for (const i of L) { const p = this.ata[i]; if (p < 0) { this.Q[i].copy(this.L[i]); this.P[i].copy(this.yer[i]).add(this.kay); } else { this.Q[i].multiplyQuaternions(this.Q[p], this.L[i]); this.P[i].copy(this.yer[i]).applyQuaternion(this.Q[p]).add(this.P[p]); } } }
  i(a) { return typeof a === 'number' ? a : this.no[a]; }
  /* kemiği dünya (model) ekseninde döndür */
  don(a, q) { const i = this.i(a), p = this.ata[i]; this.Q[i].premultiply(q).normalize(); if (p < 0) this.L[i].copy(this.Q[i]); else this.L[i].copy(this.Q[p]).invert().multiply(this.Q[i]); this.hesap(this.alt[i]); return this; }
  eks(a, x, y, z) { return this.don(a, _q.setFromEuler(new T.Euler(x, y, z, 'YXZ')).clone()); }
  /* boyun ve baş: köprücükler boyna bağlı olduğundan ters döndürülür, kollar yerinde kalır */
  boyun(x, y, z = 0) { const q = new T.Quaternion().setFromEuler(new T.Euler(x * .45, y * .4, 0, 'YXZ')), r = q.clone().invert(); this.don('Neck', q); for (const t of ['L', 'R']) this.don(t + ' Clavicle', r); return this.eks('Head', x * .55, y * .6, z); }
  /* a kemiğinin b ucunu h noktasına çevir */
  cevir(a, b, h) { const i = this.i(a), j = this.i(b); _v.copy(this.P[j]).sub(this.P[i]).normalize(); _w.copy(h).sub(this.P[i]).normalize(); return this.don(i, new T.Quaternion().setFromUnitVectors(_v, _w)); }
  /* iki kemikli uzanma: ust-orta-uc, h hedef, k dirsek yönü (nokta) */
  uzan(ust, orta, uc, h, k) {
    const a = this.i(ust), b = this.i(orta), c = this.i(uc), A = this.P[a].clone(), l1 = this.P[b].distanceTo(A), l2 = this.P[c].distanceTo(this.P[b]); const d = h.clone().sub(A); let L = d.length(); const mx = (l1 + l2) * .999; if (L > mx) { d.multiplyScalar(mx / L); L = mx; } const u = d.clone().normalize(), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)); const v = k.clone().sub(A); v.addScaledVector(u, -v.dot(u)).normalize();
    this.cevir(a, b, A.clone().addScaledVector(u, x).addScaledVector(v, y)); this.cevir(b, c, A.clone().add(d)); return this;
  }
  /* el yönü: ileri (parmak), avuç normali */
el(t, il, av, bk = .62) {
    const h = this.i(t + ' Hand'), fa = this.i(t + ' Forearm'), M = (a, b) => { const x = a.clone().normalize(), z = V3().crossVectors(x, b).normalize(), y2 = V3().crossVectors(z, x); return new T.Matrix4().makeBasis(x, y2, z); };
    const bul = () => { const f = this.P[this.i(t + ' Finger2')].clone().sub(this.P[h]).normalize(); return new T.Quaternion().setFromRotationMatrix(M(il, av)).multiply(new T.Quaternion().setFromRotationMatrix(M(f, this.avuc(t))).invert()); };
    if (bk) { const q = bul(), u = this.P[h].clone().sub(this.P[fa]).normalize(); let a = 2 * Math.atan2(q.x * u.x + q.y * u.y + q.z * u.z, q.w); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; this.don(fa, new T.Quaternion().setFromAxisAngle(u, a * bk)); }
    return this.don(h, bul());
  }
  /* avuç içi normali (güncel) */
  avuc(t) { const P = (k) => this.P[this.i(t + ' ' + k)]; const a = P('Finger1').clone().sub(P('Hand')), b = P('Finger4').clone().sub(P('Hand')); const n = V3().crossVectors(a, b).normalize(); return t === 'R' ? n : n.negate(); }
  /* parmak bükme: k 0..1 her boğum; bas: başparmak */
  parmak(t, f, a, b, c, yan = 0) { const n = this.avuc(t), i0 = this.i(t + ' Finger' + f), i1 = this.i(t + ' Finger' + f + '1'), i2 = this.i(t + ' Finger' + f + '2'); const d = this.P[i1].clone().sub(this.P[i0]).normalize(), ax = V3().crossVectors(d, n).normalize(); if (yan) this.don(i0, new T.Quaternion().setFromAxisAngle(n, yan)); this.don(i0, new T.Quaternion().setFromAxisAngle(ax, a)); this.don(i1, new T.Quaternion().setFromAxisAngle(ax, b)); this.don(i2, new T.Quaternion().setFromAxisAngle(ax, c)); return this; }
  /* başparmak ucunu h noktasına götür (CCD), ucu hafif bükük kalsın */
  basparmak(t, h, uc = .026, sin = [.85, .75, .80]) {
    const a = ['0', '01', '02'].map((q) => this.i(t + ' Finger' + q)), X = (i) => V3(1, 0, 0).applyQuaternion(this.Q[i]), tip = () => this.P[a[2]].clone().addScaledVector(X(a[2]), uc); // kemik ekseni x: uç, son boğumla birlikte döner
    for (let n = 0; n < 24; n++) for (const [i, k] of [[2, .22], [1, .5], [0, .8]]) {
      const b = a[i], p = this.P[b], u = tip().sub(p).normalize(), v = h.clone().sub(p).normalize(); this.don(b, new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(u, v), k));
      const o = this.L[b].angleTo(this.lq[b]); if (o > sin[i]) { this.L[b].slerp(this.lq[b], 1 - sin[i] / o); this.hesap(this.alt[b]); } // eklem sınırı: parmak geriye katlanmaz
    } return this;
  }
  /* bir elin sınır yüzeyi: tarak kemikleri ve parmaklar kapsül olarak. M: bu modelden hedef modele dönüşüm; r: [avuç, parmak] yarıçapı */
  elYuzey(t, r, M, o = {}) {
    const g = (a) => { const v = this.P[this.i(t + ' ' + a)].clone(); return M ? v.applyMatrix4(M) : v; }, K = [], H = g('Hand'); for (let f = 1; f < 5; f++) { const a = g('Finger' + f); K.push([H, a, r[0]]); if (o.parmak !== false) { const b = g('Finger' + f + '1'), c = g('Finger' + f + '2'); K.push([a, b, r[1]], [b, c, r[1]], [c, c.clone().addScaledVector(c.clone().sub(b).normalize(), r[1] * 2.4), r[1]]); } } if (o.bas) { const a = g('Finger0'), b = g('Finger01'), c = g('Finger02'); K.push([a, b, r[1] * 1.2], [b, c, r[1] * 1.1], [c, c.clone().addScaledVector(c.clone().sub(b).normalize(), r[1] * 2.4), r[1]]); }
    return kapsuller(K);
  }
  /* parmakları F yüzeyine (noktadan uzaklık) değene kadar boğum boğum kapat; içine girmez, havada kalmaz */
  kavra(t, F, o = {}) {
    const r = o.r || .0082, uc = o.uc || .021, mx = o.mx || [1.4, 1.75, 1.15], on = o.on || [-.25, .28, .18], ad = .035;
    for (const f of o.f || [1, 2, 3, 4]) {
      const I = ['', '1', '2'].map((q) => this.i(t + ' Finger' + f + q)), n = this.avuc(t), d = this.P[I[1]].clone().sub(this.P[I[0]]).normalize(), ax = V3().crossVectors(d, n).normalize(), don = (i, a) => this.don(i, new T.Quaternion().setFromAxisAngle(ax, a)); if (o.yan) this.don(I[0], new T.Quaternion().setFromAxisAngle(n, o.yan * (f - 2.5)));
      const uz = () => { const u = this.P[I[2]].clone().sub(this.P[I[1]]).normalize(), e = V3(0, 1, 0).applyQuaternion(this.Q[I[2]]), x = V3(1, 0, 0).applyQuaternion(this.Q[I[2]]); return this.P[I[2]].clone().addScaledVector(e.dot(u) > .3 ? e : x.dot(u) > .3 ? x : u, uc); };
      const deg = (j) => { const N = [this.P[I[0]], this.P[I[1]], this.P[I[2]], uz()]; for (let k = j; k < 3; k++) for (const w of [.4, .7, 1]) { _w.copy(N[k]).lerp(N[k + 1], w); if (F(_w) < r) return true; } return false; };
      for (let j = 0; j < 3; j++) don(I[j], on[j]);
      for (let j = 0; j < 3; j++) { let a = on[j]; while (deg(j) && a > on[j] - .5) { don(I[j], -ad); a -= ad; } while (a < mx[j]) { don(I[j], ad); a += ad; if (deg(j)) { don(I[j], -ad); a -= ad; break; } } }
    } return this;
  }
  sakla() { return { L: this.L.map((q) => q.clone()), k: this.kay.clone() }; }
  koy(p, q, t) { for (let i = 0; i < this.n; i++) { this.L[i].copy(p.L[i]); if (q) this.L[i].slerp(q.L[i], t); } this.kay.copy(p.k); if (q) this.kay.lerp(q.k, t); this.hesap(this.sira); return this; }
  yaz() { const d = this.d; for (let i = 0; i < this.n; i++) { _m.compose(this.P[i], this.Q[i], _v.set(1, 1, 1)).multiply(this.T[i]); const e = _m.elements, o = i * 12; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) d[o + r * 4 + c] = e[c * 4 + r]; } this.tx.needsUpdate = true; return this; }
}
/* kişi: { parca: {ad:{g,h}}, isk: json, doku: {ad:{a,n}}, ayar: {ad:{...}} } */
export class Kisi {
  constructor(I, V) {
    this.g = new T.Group(); this.k = new Iskelet(V.isk); this.m = {}; this.D = {}; this.I = I;
    for (const ad in V.parca) { const { g, h } = V.parca[ad], a = (V.ayar && V.ayar[ad]) || {}, dk = V.doku[a.dk || ad]; const mo = (h.mo || []), u = { uAlb: { value: dk.a }, uNor: { value: dk.n || null }, uKem: { value: this.k.tx }, uNorK: { value: a.nk === undefined ? 1 : a.nk }, uTen: { value: a.ten || 0 }, uFk: { value: a.fk || 3 }, uSert: { value: a.sert === undefined ? 1 : a.sert }, uKen: { value: a.ken === undefined ? 1 : a.ken }, uTon: { value: V3(...(a.ton || [1, 1, 1])) } }; const gz = h.gz && a.goz !== 0; if (gz) { Object.assign(u, { uGz: { value: new T.Vector4(...h.gz) }, uBak: { value: new T.Vector2() }, uGzK: { value: 0 }, uGzP: { value: .36 }, uGzI: { value: a.iris || .35 }, uGzU: { value: a.kapak || .19 }, uIr1: { value: V3(...(a.ir1 || [.090, .102, .092])) }, uIr2: { value: V3(...(a.ir2 || [.13, .095, .055])) } }); this.gz = u; } mo.forEach((q, i) => { u['uD' + i] = { value: 0 }; });
      const d = { EK: 1, KEMIK: 1, UV: 1, MORF: String(mo.length), NOR: !!dk.n, ALFA: a.alfa, ITME: a.it, GOZM: !!gz }; const q = new T.Mesh(g, boyaMalzeme(I, d, u, { side: a.cift ? T.DoubleSide : T.FrontSide })); q.frustumCulled = false; q.name = ad; q.userData.golge = a.golge !== false && !a.alfa; q.userData.gm = boyaGolge(this.k.tx, { EK: 1, KEMIK: 1, MORF: '0' }); this.g.add(q); this.m[ad] = q; this.D[ad] = mo;
      this.hat = this.hat || []; if (CIZGI && a.hat !== 0 && !a.alfa) { const hu = Object.assign({}, u, { uHat: { value: a.hat || 1.3 } }); const w = new T.Mesh(g, boyaMalzeme(I, Object.assign({}, d, { HAT: 1, NOR: false }), hu, { side: T.BackSide })); w.frustumCulled = false; w.renderOrder = -1; this.g.add(w); this.hat.push(w); } }
  }
  /* o.bak: [sağ-sol, yukarı-aşağı] bakış açısı, o.pup: göz bebeği */
  yuz(o) { if (this.gz) { const b = o.bak || [0, 0]; this.gz.uBak.value.set(b[0], b[1]); this.gz.uGzK.value = o.kirp || 0; this.gz.uGzP.value = o.pup || .36; } for (const ad in this.m) this.D[ad].forEach((q, i) => { this.m[ad].material.uniforms['uD' + i].value = (o[q[0]] || 0) * q[1]; }); }
  yaz() { this.k.yaz(); }
}
