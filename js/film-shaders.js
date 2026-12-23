/* ==========================================================
   CALLAHAN // film-shaders.js — CAL vs ZİFİR: sahne efektleri (GLSL)
   Her sahnenin kendi parça gölgelendiricisi vardır, hiçbiri iki sahnede
   kullanılmaz. Ortak olan yalnızca BAŞ (gürültü, renk eğrisi, gren, bant).
   s: 2D sahne (ön çarpımlı saydam) · b, c: küçültülmüş kopyalar (parlama)
   P, Q, R: sahneye özel sayılar, anlamları her gölgelendiricinin başında.
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX = window.CX || {};
  var HEAD = 'precision highp float;varying vec2 v;uniform sampler2D s,b,c;uniform float t,as,fd,ba,gr,bl;uniform vec4 P,Q,R;\n' +
    'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n' +
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}\n' +
    'float fb(vec2 p){return n(p)*.52+n(p*2.03+7.1)*.27+n(p*4.1+3.7)*.14+n(p*8.3)*.07;}\n' +
    'vec3 blo(vec2 u){return texture2D(b,u).rgb*bl*.5+texture2D(c,u).rgb*bl*.55;}\n' +
    'vec4 fin(vec3 o){o=1.-exp(-max(o,0.)*1.32);o=mix(o,o*o*(3.-2.*o),.35);vec2 e=v-.5;o*=1.-.5*smoothstep(.2,.8,dot(e,e)*1.35);o+=(h(v*vec2(913.,517.)+fract(t)*7.)-.5)*gr;o*=fd;if(v.y<ba||v.y>1.-ba)o=vec3(0.);return vec4(o,1.);}\n';
  var F = {};

  /* 1 · Çöküş: gerçek sayfanın üstünde kırılan cam. Çıktı saydamdır.
     P: 1. darbe (x, y, yayılma), P.w: toplam gerilim · Q: 2. darbe · R: 3. darbe */
  F.glass = 'vec3 ck(vec2 at,float g,float sd){if(g<=0.)return vec3(0.);vec2 p=v-at;p.x*=as;float r=length(p);p+=(vec2(n(p*9.+sd),n(p*9.+sd+40.))-.5)*.05*smoothstep(0.,.2,r);' +
    'float N=15.,a=(atan(p.y,p.x)/6.28318+.5)*N,i=floor(a),l=.6*h(vec2(mod(i+N,N),sd));if(a-i<l)i-=1.;i=mod(i+N,N);float aa=mod(a-i+N,N),l0=.6*h(vec2(i,sd)),u=1.+.6*h(vec2(mod(i+1.,N),sd)),f=clamp((aa-l0)/(u-l0),0.,1.);' +
    'float ed=min(abs(aa-l0),abs(u-aa))*6.28/N*r,q=log(r*26.+1.)*1.7+h(vec2(i,sd+3.))*1.3+f*(h(vec2(i,sd+5.))-.5)*1.2,k=floor(q),e2=min(fract(q),1.-fract(q))*(r+.035)*.55;' +
    'if(h(vec2(i*7.+k,sd))<.38)e2=1.;float reach=g*(.55+.6*h(vec2(i,sd+9.)));float on=smoothstep(reach,reach-.03,r);float li=(smoothstep(.0021,.0004,ed)+.75*smoothstep(.0017,.0003,e2))*on;' +
    'return vec3(li,h(vec2(i*3.1+k*1.7,sd+2.))*on,on);}\n' +
    'void main(){vec3 A=ck(P.xy,P.z,1.),B=ck(Q.xy,Q.z,2.),C=ck(R.xy,R.z,3.);float li=max(A.x,max(B.x,C.x)),fa=fract(A.y*3.7+B.y*5.3+C.y*7.1),on=max(A.z,max(B.z,C.z));' +
    'vec2 of=(vec2(fa,fract(fa*17.3))-.5)*.05*on;vec4 S=texture2D(s,v+of);float hi=pow(fa,7.)*.34*on,dk=on*(.06+.34*fract(fa*9.1))*P.w;' +
    'vec3 o=S.rgb*(1.-dk*.5)+vec3(.80,.90,1.)*hi*(.6+.4*sin(v.y*30.+fa*20.))+vec3(.86,.95,1.)*li*.9;float al=max(S.a,1.-(1.-dk)*(1.-li*.9)*(1.-hi));gl_FragColor=vec4(min(o,vec3(al)),al);}';

  /* 2 · Yokluk: renk yok, etki yok. Yalnızca soğuk gri ve derin siyah.
     P.x: kırılma anındaki kısa beyaz · P.y: renk miktarı */
  F.cold = 'void main(){vec3 o=texture2D(s,v).rgb;float l=dot(o,vec3(.3,.59,.11));o=mix(vec3(l)*vec3(.90,.97,1.06),o,P.y);o+=vec3(.9,.95,1.)*P.x;gl_FragColor=fin(o);}';

  /* 3 · ZİFİR'in doğuşu: dikey yükselen ısı dalgası.
     P.xy: göz · P.z: netlik yarıçapı · P.w: ısı gücü · Q.x: fırın ışığı */
  F.heat = 'void main(){vec2 d=v-P.xy;d.x*=as;float m=smoothstep(P.z*.55,P.z*1.5,length(d))*P.w,q=v.y*3.2-t*1.15;' +
    'vec2 w=vec2(fb(vec2(v.x*11.,q))-.5,(fb(vec2(v.x*8.+9.,q*.8))-.5)*1.6);vec2 u=v+w*.05*m;vec4 S=texture2D(s,u);' +
    'float col=pow(fb(vec2(u.x*7.+3.,u.y*1.1-t*.28)),2.2),bk=pow(1.-u.y,1.6);vec3 o=vec3(1.,.27,.05)*col*bk*1.5*Q.x+vec3(.30,.05,.01)*exp(-length(d)*2.2)*.35*Q.x;' +
    'o+=vec3(1.,.5,.2)*pow(max(0.,1.-abs(fb(vec2(u.x*16.,u.y*1.6-t*.7))-.5)*9.),3.)*bk*bk*.10*Q.x;o=o*(1.-S.a)+S.rgb+blo(u);gl_FragColor=fin(o);}';

  /* 4 · CAL'ın dönüşü: diyafram açılır, tek dairesel dalga turuncuyu cyana boyar.
     P.x: açıklık · P.y: odak bulanıklığı · P.z: dalga yarıçapı (<0 yok) · Q.xy: merkez */
  F.iris = 'void main(){vec2 d=v-Q.xy;d.x*=as;float r=length(d),dw=r-P.z,wv=P.z>0.?exp(-dw*dw*1500.):0.;vec2 u=v-normalize(d+1e-5)*vec2(1./as,1.)*wv*.045;' +
    'vec4 S=vec4(0.);if(P.y>.001){for(int i=0;i<26;i++){float k=float(i),a=k*2.39996,q=sqrt((k+.5)/26.)*P.y;S+=mix(texture2D(s,u+vec2(cos(a)/as,sin(a))*q),texture2D(b,u+vec2(cos(a)/as,sin(a))*q),smoothstep(.003,.014,P.y));}S/=26.;}else S=texture2D(s,u);' +
    // mercek tüpü: içe doğru halkalar
    'float z=.22/(r+.05),rg=smoothstep(.10,.0,abs(fract(z*3.-t*.05)-.5))*smoothstep(.12,.5,r),sp=.6+.4*sin(atan(d.y,d.x)*8.+floor(z*3.-t*.05)*1.7);vec3 o=vec3(.10,.36,.44)*(rg*.75*sp+exp(-r*2.4)*.55);o=o*(1.-S.a)+S.rgb+blo(u);' +
    'float l=dot(o,vec3(.32,.5,.3)),in_=P.z>0.?smoothstep(.012,-.012,dw):0.;o=mix(mix(vec3(1.35,.50,.15)*l*1.25,o,.12),o,in_);o+=mix(vec3(1.,.8,.55),vec3(.55,.95,1.),in_)*wv*.55;' +
    // dokuz kanatlı diyafram
    'float A=P.x*1.35,tw=(1.-P.x)*1.9,an=atan(d.y,d.x)+tw,sg=6.28318/9.,i_=floor(an/sg+.5),aa=an-i_*sg,dd=cos(aa)*r-A;if(dd>0.&&P.x<.999){float sm=sin(aa)*r+dd*.75,sh=.5+.5*cos(i_*sg-tw-1.1);' +
    'vec3 bd=vec3(.030,.034,.040)*(.45+1.3*sh)*(1.-.5*smoothstep(0.,.5,dd));bd+=vec3(.20,.17,.14)*smoothstep(.004,0.,abs(sm))*.5+vec3(1.,.55,.25)*exp(-dd*90.)*.30*(.3+P.x);bd*=.75+.25*n(vec2(sm*260.,i_*9.));o=mix(o,bd,smoothstep(0.,.0025,dd));}gl_FragColor=fin(o);}';

  /* 5 · Yüzleşme: kaydırmalı odak. Her iki taraf hep karede, yalnızca biri nettir.
     P.x: CAL tarafının bulanıklığı · P.y: ZİFİR tarafının bulanıklığı · P.z: 0 yatay, 1 dikey düzen · P.w: sınır */
  F.rack = 'void main(){float w=mix(v.x,v.y,P.z);float R0=mix(P.x,P.y,smoothstep(P.w-.09,P.w+.09,w));vec2 br=1.+vec2(.018)*(P.x-P.y)*8.;vec2 u=(v-.5)/br+.5;vec3 o=vec3(0.);float W=0.;' +
    'for(int i=0;i<44;i++){float k=float(i),a=k*2.39996,q=sqrt((k+.5)/44.);vec2 z=u+vec2(cos(a)/as,sin(a))*q*R0;vec3 x=mix(texture2D(s,z).rgb,texture2D(b,z).rgb,smoothstep(.003,.016,R0));float l=.25+pow(max(x.r,max(x.g,x.b)),4.)*9.*smoothstep(.002,.02,R0);o+=x*l;W+=l;}' +
    'o/=W;o+=blo(u)*.8;gl_FragColor=fin(o);}';

  /* 6 · Savaş: solda düzenli altıgen matris ve kırılma, sağda akan turuncu duman.
     P.x: cephe · P.y: 1 ise dikey düzen · P.z: duman gücü · P.w: matris gücü · Q.xy: dalganın kaynağı · Q.z: darbe · Q.w: karakterleri kırma */
  F.war = 'vec4 hx(vec2 p){vec2 r=vec2(1.,1.7320508),k=r*.5,a=mod(p,r)-k,e=mod(p-k,r)-k,g=dot(a,a)<dot(e,e)?a:e;vec2 q=abs(g);return vec4(g,.5-max(dot(q,vec2(.5,.8660254)),q.x),h(p-g));}\n' +
    'void main(){vec2 p=v;p.x*=as;float w=mix(v.x,v.y,P.y),o_=mix(v.y,v.x,P.y);float tn=(fb(vec2(o_*4.,t*.35))-.5)*.26+(fb(vec2(o_*13.,t*1.1))-.5)*.05,F=w-P.x-tn;' +
    // matris tarafı
    'float N=17.;vec4 H=hx(p*N);vec2 cc=(p*N-H.xy)/N,dq=cc-vec2(Q.x*as,Q.y);float di=length(dq),wv=pow(.5+.5*sin(di*21.-t*4.4),6.),side=smoothstep(.03,-.03,F)*P.w;float hl=smoothstep(.11,.02,H.z),chk=step(.86,h(vec2(H.w*91.,floor(t*2.+H.w*7.))));' +
    'vec2 u=v+H.xy/N*vec2(1./as,1.)*(.55*wv+.10)*side*.55*Q.w*smoothstep(.10,.22,di);' +
    'vec3 M=vec3(.13,.83,.93)*(hl*(.10+.75*wv)+wv*.10+chk*.16)*(.35+.9*exp(-di*1.5))+vec3(.01,.045,.06);M+=vec3(.6,1.,1.)*exp(-abs(F+.012)*70.)*(.35+.65*hl);' +
    // duman tarafı: iki kez bükülmüş akış, içinde ince veri şeritleri
    'vec2 z=vec2(w*2.6+t*.30,o_*2.3);vec2 q=vec2(fb(z+vec2(0.,t*.16)),fb(z+vec2(5.2,-t*.13))),r=vec2(fb(z+q*2.6+vec2(1.7,9.2)+t*.12),fb(z+q*2.6+vec2(8.3,2.8)));float f=fb(z+r*2.8),st=o_*7.+r.y*9.+q.x*5.;' +
    'float rb=pow(.5+.5*sin(st*3.1),14.)*smoothstep(.25,.7,f),ci=floor(st*.493),cw=w*46.+t*(6.+5.*h(vec2(ci,3.))),cf=fract(cw),dt=pow(.5+.5*sin(st*3.1),70.)*smoothstep(.2,.6,f)*step(.35,h(vec2(ci,floor(cw))))*smoothstep(0.,.3,cf)*smoothstep(1.,.7,cf);' +
    'vec3 S_=vec3(1.,.27,.05)*(pow(f,2.6)*1.25)+vec3(1.,.55,.18)*dt*.75+vec3(1.,.40,.10)*rb*.28;S_*=P.z;S_+=vec3(1.,.62,.25)*exp(-max(F,0.)*26.)*.35*P.z;' +
    'vec3 bk=mix(M*P.w,S_,smoothstep(-.012,.012,F));vec4 T=texture2D(s,u);vec3 o=bk*(1.-T.a*.93)+T.rgb+blo(u)*.7;o+=vec3(1.,.7,.45)*Q.z*exp(-abs(F)*9.);gl_FragColor=fin(o);}';

  /* 7 · Yenilgi: görüş açısı daralır, renk ve netlik kaçar. Takılma, sahne saatinde yapılır.
     P.x: açıklık (1-0) · P.y: renk kaybı · P.z: kenar bulanıklığı · Q.xy: bakılan nokta */
  F.tunnelVision = 'void main(){vec2 d=(v-Q.xy)*vec2(as*.72,1.);float r=length(d)+(n(v*5.+t)-.5)*.02,k=smoothstep(P.x*.55,P.x*1.05,r);vec4 S=texture2D(s,v);vec3 lo=texture2D(b,v).rgb;' +
    'vec3 o=mix(S.rgb,lo,sat_(k*1.4+.0)*P.z);float hz=exp(-abs(v.y-.36)*5.);o+=vec3(.42,.13,.05)*hz*.42*(1.-S.a)+blo(v)*.7;float l=dot(o,vec3(.3,.59,.11));o=mix(o,vec3(l)*vec3(1.,.93,.88),P.y);o*=1.-smoothstep(P.x*.72,P.x*1.18,r);gl_FragColor=fin(o);}';
  F.tunnelVision = 'float sat_(float x){return clamp(x,0.,1.);}\n' + F.tunnelVision;

  /* 8 · Kablodan koda: devre kartı. Çizim 2D'dedir, burada bakırın üstünde tarayan ışık ve ark parlaması var.
     P.x: tarama yüksekliği · P.y: ark gücü · P.z: kart ışığı · Q.xy: CAL */
  F.board = 'void main(){vec4 S=texture2D(s,v);vec3 o=S.rgb;vec2 d=v-Q.xy;d.x*=as;float cu=smoothstep(.10,.45,o.r-o.b),sc=exp(-pow((v.y-P.x)*9.,2.));o+=vec3(1.,.74,.48)*cu*sc*1.1;' +
    'float gr_=smoothstep(.96,1.,sin(v.x*as*190.))*smoothstep(.96,1.,sin(v.y*190.));vec3 bk=vec3(.008,.040,.046)*(.6+.6*n(v*vec2(240.,3.)))*P.z+vec3(.05,.20,.22)*gr_*.22*P.z+vec3(.02,.16,.19)*exp(-length(d)*2.6)*P.z;' +
    'bk+=vec3(.20,.10,.62)*P.y*exp(-length(d)*1.9)*.55;o+=bk*(1.-S.a)+blo(v)*(1.+P.y*.5);gl_FragColor=fin(o);}';

  /* 9 · Son çarpışma: ortada kütleçekim merceği ve plazma. Renk ayrılması yalnızca orada.
     P.xy: merkez · P.z: yarıçap · P.w: güç · Q.x: akışın eğimi (CAL payı) · Q.y: çökme */
  F.singular = 'vec2 ln(vec2 d,float k){float r=length(d);return d*(1.-k*P.z*P.z/(r*r+P.z*P.z*.16));}\n' +
    'vec4 sm(vec2 d,float k){vec2 q=ln(d,k);return texture2D(s,P.xy+q*vec2(1./as,1.));}\n' +
    'void main(){vec2 d=v-P.xy;d.x*=as;float r=length(d),a=atan(d.y,d.x),k=.85*P.w,nb=exp(-r*r/(P.z*P.z*5.)),ab=.55*nb*P.w;' +
    'vec4 A=sm(d,k*(1.-ab)),B=sm(d,k),C=sm(d,k*(1.+ab));vec3 T=vec3(A.r,B.g,C.b);' +
    'float lr=log(r+.02),sw=a+lr*2.6-t*1.7,ar=fb(vec2(cos(sw),sin(sw))*2.2+lr*3.+t*.6),br=pow(.5+.5*sin(sw*2.+ar*5.),3.)*pow(ar,1.4);' +
    'float mx=smoothstep(-.5,.5,cos(a+lr*1.1)+Q.x);vec3 cl=mix(vec3(.12,.80,1.),vec3(1.,.34,.07),mx),bk=cl*br*(1.5*exp(-r*1.7)+.12)*P.w;bk+=cl*.05;' +
    'float rm=exp(-pow((r-P.z)/(P.z*.16),2.)),pl=fb(vec2(a*3.+t*2.,r*22.-t*5.))*exp(-abs(r-P.z*1.15)/(P.z*.5));bk+=(cl*pl*2.6+vec3(1.)*rm*1.5)*P.w;' +
    'vec3 rb=vec3(exp(-pow((r-P.z*1.34)/(P.z*.12),2.)),exp(-pow((r-P.z*1.24)/(P.z*.12),2.)),exp(-pow((r-P.z*1.14)/(P.z*.12),2.)));bk+=rb*.7*P.w;' +
    'vec3 o=bk*(1.-B.a*.9*smoothstep(P.z*1.1,P.z*2.4,r))+T*smoothstep(P.z*.6,P.z*1.5,r)+blo(v)*.7;o*=mix(1.,smoothstep(P.z*.62,P.z*.9,r),P.w);o*=1.-Q.y*smoothstep(P.z*.8,P.z*3.,r);gl_FragColor=fin(o);}';

  /* 10 · ZİFİR'in sonu: içeriden dışarı dikey piksel sıralaması. Patlama yok.
     P.xy: göz · P.z: ilerleme (0-1.6) · P.w: ışık */
  F.sort = 'void main(){float N=430.,x=(floor(v.x*N)+.5)/N,hn=h(vec2(floor(v.x*N),3.)),lo=n(vec2(v.x*22.,1.)),L=.10+.55*hn*lo+.18*lo;vec3 o=vec3(0.);float W=0.;' +
    'vec2 e=v-P.xy;e.x*=as;float d0=length(e)*1.55+hn*.16,k0=smoothstep(d0,d0+.22,P.z);vec3 S=texture2D(s,v).rgb;vec3 best=vec3(0.);float bm=0.;' +
    'for(int i=0;i<34;i++){float j=(float(i)+h(vec2(x*97.,3.)))/34.;vec2 u=vec2(x,v.y-j*L*(.4+P.z));vec2 q=u-P.xy;q.x*=as;float d=length(q)*1.55+hn*.16,k=smoothstep(d,d+.22,P.z),go=1.-smoothstep(d+.30+hn*.35,d+.75+hn*.45,P.z);vec3 T=texture2D(s,u).rgb;float m=max(T.r,max(T.g,T.b))*k*go*(1.-j*.75);if(m>bm){bm=m;best=T*(1.-j*.75)*go;}}' +
    'float ln=.72+.28*step(.35,fract(v.x*N));o=mix(S,best*1.15*ln,k0);o=max(o,best*step(.02,bm)*.8*ln*k0);o+=blo(v)*.35*(1.-smoothstep(.7,1.4,P.z));gl_FragColor=fin(o*P.w);}';

  /* 11 · Portföy: tek, kesintisiz odak geçişi.  P.x: bulanıklık yarıçapı */
  F.focus = 'void main(){vec3 o=vec3(0.);float W=0.;for(int y=-3;y<=3;y++)for(int x=-3;x<=3;x++){vec2 k=vec2(float(x)+.5*mod(float(y),2.),float(y)*.866);if(dot(k,k)>10.6)continue;vec2 z=v+k*P.x*vec2(1./as,1.)*.31;vec3 q=mix(texture2D(s,z).rgb,mix(texture2D(b,z).rgb,texture2D(c,z).rgb,smoothstep(.012,.05,P.x)),smoothstep(.004,.02,P.x));float l=.4+dot(q,q)*step(.002,P.x)*1.6;o+=q*l;W+=l;}o/=W;o+=blo(v)*.45;gl_FragColor=fin(o);}';

  /* 12 · Kapanış ve gizli son: efekt yok, görüntü olduğu gibi */
  F.plain = 'void main(){vec3 o=texture2D(s,v).rgb*fd;if(v.y<ba||v.y>1.-ba)o=vec3(0.);gl_FragColor=vec4(o,1.);}';

  CX.filmShaders = { head: HEAD, body: F };
})();
