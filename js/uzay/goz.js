/* Göz: ekranı dolduran makro göz. İris lifleri, kornea yansıması, kapak, kirpik; hepsi hesapla. */
import { T } from './motor.js?v=20261231a';

const FS = `precision highp float;precision highp sampler2D;precision highp samplerCube;in vec2 v;out vec4 o;
uniform samplerCube uEnv;uniform vec2 uBak,uYer;uniform float uAs,uZum,uKirp,uPup,uEnvK,uGenc,uT,uLod,uTers;uniform vec3 uIr1,uIr2,uTen,uK1,uK2,uK3;
float h1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.5+n3(p*2.03+7.1)*.25+n3(p*4.1+3.3)*.125+n3(p*8.3+1.7)*.0625;}
float ho(vec2 p){vec2 i=floor(p),f=fract(p);float d=9.,e=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 q=g+vec2(h1(vec3(i+g,1.7)),h1(vec3(i+g,5.3)))-f;float r=dot(q,q);if(r<d){e=d;d=r;}else if(r<e)e=r;}return sqrt(e)-sqrt(d);}
const float W=1.66;
float ust(float x){float q=clamp((x+.10)/W,-1.,1.);return .535*pow(max(1.-q*q,0.),.62)-.09*q-.02;}
float alt(float x){float q=clamp((x-.12)/W,-1.,1.);return -.575*pow(max(1.-q*q,0.),.80)-.09*q-.02;}
float yuk(vec2 p,float U,float L){ // deri yükseltisi
  float a=p.y>.0?p.y-U:L-p.y; float k=0.; if(p.y>(U+L)*.5){float c=.26+.05*p.x; k=-.055*exp(-pow((a-c)/.030,2.))-.020*exp(-pow((a-c-.13)/.02,2.))*(1.-uGenc)+.10*smoothstep(0.,.22,a)-.16*smoothstep(.22,.9,a);} else {k=.07*smoothstep(0.,.12,a)-.05*smoothstep(.12,.7,a)-.018*exp(-pow((a-.20-.06*p.x*p.x)/.018,2.))*(1.-uGenc*.7);k-=.010*exp(-pow((a-.36-.05*sin(p.x*2.))/.02,2.))*(1.-uGenc);}
  float g=fb(vec3(p*5.,1.)); float c=ho(p*mat2(1.,.35,-.35,1.)*27.+g*2.5); k+=(smoothstep(.0,.55,c)*.0016+(fb(vec3(p*19.,3.))-.5)*.0085+(fb(vec3(p.x*9.,p.y*34.,5.))-.5)*.006)*(1.-uGenc*.6)*smoothstep(.02,.16,a); return k;}
float kirpik(vec2 p,float yon,float U,float L){
  float t=0.; int n=yon>0.?84:54; for(int i=0;i<84;i++){if(i>=n)break; float s=float(i)*1.37+(yon>0.?3.:91.); float r1=h1(vec3(s,1.,2.)),r2=h1(vec3(s,4.,7.)),r3=h1(vec3(s,8.,5.)); float x=mix(-1.45,1.58,(float(i)+r1*1.6)/float(n)); if(abs(p.x-x)>.7)continue;
    float y=yon>0.?mix(ust(x),alt(x)*.80,uKirp):alt(x); vec2 k=vec2(x,y+yon*.035); float e=x/1.5; float bo=(yon>0.?.46:.24)*(.72+.5*r2)*(1.-.30*e*e); vec2 D=normalize(vec2(e*.95+(r1-.5)*.36,yon*(yon>0.?mix(.80,-.5,uKirp):.55))); vec2 N=vec2(-D.y,D.x)*sign(D.x+.001); vec2 q=p-k; float a=dot(q,D)/bo; if(a<-.02||a>1.)continue; float c=dot(q,N)+(yon>0.?.17:.08)*bo*a*a*(e>0.?1.:1.)*(.6+r3*.8); float w=(yon>0.?.0088:.0046)*(1.-a*.86)*(.8+.4*r3); float s0=.006+.020*a*a; t=max(t,(1.-smoothstep(w,w+s0,abs(c)))*(1.-.35*a*a)*min(1.,w/(w*.5+s0*.35)));}
  return t;}
vec3 cev(vec3 R,float l){vec3 d=vec3(-R.x*uTers,R.y,-R.z*uTers);vec3 e=textureLod(uEnv,normalize(d),l).rgb;return e/(1.+max(e.r,max(e.g,e.b))*.55);}
void main(){
  vec2 p=(v*2.-1.)*vec2(uAs,1.)*uZum+uYer; vec3 c=vec3(0.); float U0=ust(p.x),L=alt(p.x),U=mix(U0,L*.80,uKirp); float ic=min(p.y-L,U-p.y);
  // göz küresi
  vec2 q=p/1.72; float z2=1.-dot(q,q); vec3 N=vec3(q,sqrt(max(z2,.02))); vec2 g=uBak; vec2 d=(p-g)/mix(.63,.70,uGenc); float r=length(d); float a=atan(d.y,d.x);
  vec3 LK=normalize(vec3(.15,.55,.8));
  { // ak
    float vn=0.; for(int i=0;i<2;i++){float f=float(i);vec3 w=vec3(p*(2.6+f*2.4)+vec2(0.,f*4.),f*9.+uGenc*5.);vec2 e=vec2(fb(w),fb(w+17.))-.45;float m=abs(fb(vec3(p*vec2(1.3,4.2)*(1.+f)+e*2.2,f+4.))-.47);vn+=(1.-smoothstep(.0,.020-.006*f,m))*(.6-.25*f);}
    float kn=smoothstep(.72,1.55,abs(p.x-g.x*.4)); vec3 s=mix(vec3(.36,.35,.35),vec3(.33,.20,.175),kn*.85); s=mix(s,vec3(.50,.10,.07),vn*kn*(.55-.35*uGenc)); s*=.90+.16*fb(vec3(p*9.,2.)); float df=max(dot(N,LK),0.); c=s*(uK1*(df*df*.95+.05)+uK2*max(dot(N,normalize(vec3(.95,.1,.35))),0.)+uK3*.5);
  }
  float rI=1.-smoothstep(.955,1.055,r);
  { // iris
    vec3 u=vec3(cos(a),sin(a),0.); float e=(fb(vec3(d*2.3,8.))-.47); float rr=r+e*.10; float l1=n3(vec3(u.xy*21.,rr*2.6)),l2=n3(vec3(u.xy*46.+3.,rr*3.6+4.)),l3=n3(vec3(u.xy*90.+1.,rr*4.6+9.)); float li=l1*.45+l2*.35+l3*.20; li=smoothstep(.24,.80,li); float ko=.42+.05*sin(a*5.+e*9.)+e*.10; float ic2=smoothstep(ko+.05,ko-.05,r); 
    float cu=smoothstep(.60,.82,n3(vec3(u.xy*6.5,r*3.6+2.)))*smoothstep(ko,ko+.12,r)*smoothstep(.94,.7,r); vec3 k=mix(uIr1*.36,uIr1*1.55,li); k=mix(k,mix(uIr2*.45,uIr2*1.6,li),ic2*.85+.25*smoothstep(.75,.45,r)); k*=1.-.62*cu; k*=1.-.75*smoothstep(.80,1.02,r); k*=.80+.35*smoothstep(ko-.03,ko+.03,r); float hl=1.+.25*sin(r*46.+e*30.)*smoothstep(.6,.9,r)*.4; k*=hl;
    float kos=.42+1.15*pow(clamp(.5-.5*dot(d,normalize(LK.xy))/max(1.,r),0.,1.),1.4); vec3 i=k*(uK1*kos+uK2*.45*clamp(.5-.5*d.x,0.,1.)+uK3*.7); float pu=uPup*(1.+.012*sin(a*7.+1.)+.02*e); i*=smoothstep(pu-.012,pu+.030,r); i*=1.-.45*exp(-pow((r-pu)/.055,2.)); c=mix(c,i,rI); }
  // kapak gölgesi
  float go=smoothstep(-.05,.46,U-p.y+.02*sin(p.x*9.)); c*=mix(.07,1.,go)*mix(.45,1.,smoothstep(0.,.24,p.y-L)); c*=mix(.22,1.,smoothstep(1.60,.95,abs(p.x)));
  // kornea yansıması
  float kb=smoothstep(1.22,.86,r); vec3 Nc=normalize(vec3(d*.60,sqrt(max(1.-dot(d,d)*.36,.05)))); vec3 NN=normalize(mix(N,Nc,kb)); NN.xy+=(fb(vec3(p*7.,uT*.05))-.47)*.010; vec3 V=vec3(0.,0.,1.); vec3 R=reflect(-V,NN); R=normalize(vec3(R.xy*.80,R.z)); float F=.035+.965*pow(1.-max(NN.z,0.),4.2); vec3 y=cev(R,uLod)*uEnvK; float lg=smoothstep(.0,.16,U-p.y-.03); c=mix(c,c*.72,kb*min(1.,dot(y,vec3(.4))))+y*(F*mix(.30,1.,kb)+.030*kb)*lg;
  // gözyaşı çizgisi
  float gy=p.y-L; c+=(uK1*.8+uK2)*exp(-pow((gy-.028+.006*sin(p.x*14.))/.010,2.))*(.35+.65*n3(vec3(p.x*7.,2.,3.)))*.55*step(ic,.2);
  { // pınar
    vec2 m=(p-vec2(-1.50,-.03))/vec2(.17,.11); float w=1.-smoothstep(.7,1.15,length(m)+(.3*fb(vec3(p*8.,1.))-.12)); vec3 e=vec3(.52,.20,.16)*(uK1*.75+uK2*.3+uK3)*(.75+.5*fb(vec3(p*20.,6.))); c=mix(c,e+uK1*.16*smoothstep(.60,.70,n3(vec3(p*22.,4.))),w*.9); }
  // deri
  float ks=smoothstep(.006,-.006,ic); if(ic<.02){ float e=.004,h=yuk(p,U,L),hx=yuk(p+vec2(e,0.),mix(ust(p.x+e),alt(p.x+e)*.80,uKirp),alt(p.x+e)),hy=yuk(p+vec2(0.,e),U,L); vec3 n=normalize(vec3(-(hx-h)/e*.75,-(hy-h)/e*.75,1.)); n=normalize(n+vec3(p.x*.28,p.y*.22,0.)); bool us=p.y>(U+L)*.5; float a2=us?p.y-U:L-p.y; float md=fb(vec3(p*3.1,4.)); vec3 t=uTen*(.84+.30*md); t=mix(t,t*vec3(1.05,.70,.62),smoothstep(.20,.0,a2)*.75+.20*smoothstep(.55,.65,fb(vec3(p*6.,9.)))); t=mix(t,t*vec3(.80,.66,.72),(us?.45:.55)*smoothstep(.75,.15,a2)*(1.-uGenc*.6));
    float df=max(dot(n,LK),0.),d2=max(dot(n,normalize(vec3(.95,.12,.42))),0.); vec3 s=t*(uK1*(df*.95+.05)+uK2*pow(d2,1.3)*1.1+uK3*.55)+vec3(.10,.018,.008)*t*uK1*smoothstep(.0,.5,df)*(1.-df)*2.; vec3 H=normalize(LK+V); float sp=pow(max(dot(n,H),0.),34.)*.085+pow(max(dot(n,H),0.),9.)*.03; float H2=pow(max(dot(n,normalize(normalize(vec3(.95,.12,.42))+V)),0.),30.)*.22; s+=uK1*sp*(.6+.8*md)+uK2*H2; float ao=mix(.30,1.,smoothstep(-.02,.16,a2))*mix(1.,.55,us?exp(-pow((a2-.26-.05*p.x)/.035,2.)):0.); s*=ao; 
    float wl=1.-smoothstep(.030,.052,a2); vec3 wk=vec3(.55,.27,.22)*(uK1*.55+uK2*.35+uK3*.6)*(us?.38:.95)+uK1*.10*(us?.1:1.)*n3(vec3(p.x*26.,p.y*40.,2.))*smoothstep(.03,.0,abs(a2-.016)); s=mix(s,wk,wl); c=mix(c,s,ks); }
  // kirpikler
  float k1=kirpik(p,1.,U,L),k2=kirpik(p,-1.,U,L); vec3 kr=vec3(.0040,.0032,.0028)*(uK1+uK2); c=mix(c,kr,k1*.96); c=mix(c,kr*1.6,k2*.80);
  // kenarlarda odak dışı kararma
  c*=1.-.62*smoothstep(.75,1.75,length(p*vec2(.86,1.15))); o=vec4(max(c,0.),1.);
}`;
export class Goz {
  constructor(M) { this.M = M; this.m = M.tam(FS, { uBak: { value: new T.Vector2() }, uYer: { value: new T.Vector2() }, uAs: { value: 2.39 }, uZum: { value: 1 }, uKirp: { value: 0 }, uPup: { value: .33 }, uEnvK: { value: 1 }, uGenc: { value: 0 }, uT: { value: 0 }, uLod: { value: 1 }, uTers: { value: 1 }, uIr1: { value: new T.Vector3(.16, .26, .36) }, uIr2: { value: new T.Vector3(.34, .30, .22) }, uTen: { value: new T.Vector3(.52, .33, .25) }, uK1: { value: new T.Vector3(1, 1, 1) }, uK2: { value: new T.Vector3(.2, .3, .5) }, uK3: { value: new T.Vector3(.05, .05, .06) }, uEnv: { value: null } }); }
  /* o: {bak,yer,zum,kirp,pup,env,envK,genc,ir1,ir2,ten,k1,k2,k3,lod} */
  cek(o) { const u = this.m.uniforms, s = (k, a) => a && u[k].value.set(...a); s('uBak', o.bak || [0, 0]); s('uYer', o.yer || [0, 0]); s('uIr1', o.ir1); s('uIr2', o.ir2); s('uTen', o.ten); s('uK1', o.k1); s('uK2', o.k2); s('uK3', o.k3); u.uZum.value = o.zum || 1; u.uKirp.value = o.kirp || 0; u.uPup.value = o.pup || .33; u.uEnvK.value = o.envK || 1; u.uGenc.value = o.genc || 0; u.uLod.value = o.lod === undefined ? 1 : o.lod; u.uT.value = o.t || 0; u.uAs.value = this.M.w / this.M.h; u.uEnv.value = o.env; return (h) => this.M.ciz(this.m, h); }
}
