/* ==========================================================
   CALLAHAN // film-scenes.js — CAL vs ZİFİR: sahneler
   - Her kare yalnızca zamana (t) bağlı çizilir: ileri/geri sarılabilir,
     atlanan kare görüntüyü bozmaz.
   - Çöküş (ilk 10 sn) gerçek sayfanın üstüne 2D canvas ile çizilir.
     Sonrası WebGL'dir: uzay boşluğu, binlerce ışık telinden kurulan
     hologramlar, sese göre yayılan dalgalar, HDR parlama.
   - Tellerin yeri köşe gölgelendiricisinde hesaplanır; işlemci yalnızca
     kamera ve birkaç değer gönderir. WebGL yoksa sade 2D anlatım çizilir.
   - Dış kütüphane, resim ve model dosyası yok; her şey kodla üretilir.
   Yalnızca film başlatılınca yüklenir (js/film.js).
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX = window.CX || {};
  var CY = '34,211,238', RD = '229,35,58', AM = '255,42,46', WH = '235,244,255', CU = '232,140,80';
  var TAU = Math.PI * 2;
  var MONO = '"JetBrains Mono", ui-monospace, monospace', SANS = 'Inter, system-ui, sans-serif';

  /* ---------- Matematik ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sat(v) { return clamp(v, 0, 1); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ss(a, b, t) { var k = sat((t - a) / (b - a)); return k * k * (3 - 2 * k); }
  /** a-b arasında 1, kenarlarda i / o saniyede yumuşar */
  function win(t, a, b, i, o) { return ss(a, a + (i || 0.01), t) * (1 - ss(b - (o || 0.01), b, t)); }
  function rnd(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function noise(x) { var i = Math.floor(x), f = x - i; f = f * f * (3 - 2 * f); return lerp(rnd(i), rnd(i + 1), f) * 2 - 1; }
  function out3(k) { k = 1 - sat(k); return 1 - k * k * k; }
  function rgba(c, a) { return 'rgba(' + c + ',' + (a < 0 ? 0 : a > 1 ? 1 : a).toFixed(3) + ')'; }
  function table(T, y) {
    if (y <= T[0][0]) return T[0][1];
    for (var i = 1; i < T.length; i++) if (y <= T[i][0]) { var k = (y - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return lerp(T[i - 1][1], T[i][1], k); }
    return T[T.length - 1][1];
  }


  /* ---------- ZİFİR: üçgenin içindeki göz ----------
     Ne olduğu bilerek belirsiz: duman, yanan kenar, üçgen göz bebeği.
     Piksel başına WebGL'de çizilir; WebGL yoksa sade 2D hali kullanılır.
     u: güç, çatlak, zaman, gövde · k: yatay sıkışma, konuşma, kapak, kenar ilerlemesi · l: bakış */
  var EXT = 2.1;
  var UVS = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
  var UFS = 'precision highp float;varying vec2 v;uniform vec4 u,k;uniform vec2 l;' +
    'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
    'float fb(vec2 p){return n(p)*.52+n(p*2.03+7.1)*.27+n(p*4.1+3.7)*.14+n(p*8.3)*.07;}' +
    'float tr(vec2 p,float r){p.x=abs(p.x)-r;p.y+=r*.57735;if(p.x+1.73205*p.y>0.)p=vec2(p.x-1.73205*p.y,-1.73205*p.x-p.y)/2.;p.x-=clamp(p.x,-2.*r,0.);return -length(p)*sign(p.y);}' +
    'vec2 ro(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}' +
    'void main(){float t=u.z;vec2 p=v*' + EXT.toFixed(1) + ';float g=floor(t*8.),b=floor(p.y*8.+g*.37);p.x+=(h(vec2(b,g))-.5)*.34*step(.94-k.y*.10-u.y*.25,h(vec2(g,b+3.)));p.x/=k.x;' +
    'vec2 w=vec2(fb(p*1.7+vec2(0.,-t*.32)),fb(p*1.7+vec2(5.2,-t*.27)))-.5;float d=tr(p+w*.07,1.08),ds=tr(p+w*1.25,1.02);vec3 H=vec3(1.,.045,.05),W=vec3(1.,.42,.32);' +
    // duman ve gövde
    'float sm=smoothstep(.60,-.10,ds)*smoothstep(.12,.62,fb(p*2.4+w*2.6-vec2(0.,t*.45))+.22)*u.w*smoothstep(2.05,1.3,length(v*' + EXT.toFixed(1) + '));float so=smoothstep(.014,-.014,d)*u.w;float a=max(sm*.93,so*.985);' +
    'vec3 c=H*sm*(1.-so)*(.02+.11*exp(-max(ds,0.)*7.)*fb(p*5.+w*3.));' +
    'float vn=pow(1.-abs(2.*fb(p*2.6+w*1.8)-1.),9.);c+=so*(vec3(.006,.005,.008)+H*vn*(.07+.12*sin(t*1.7)*sin(t*1.7)+k.y*.5)*smoothstep(.0,-.5,d));' +
    // yanan kenar ve hayalet üçgenler
    'float an=fract(atan(p.x,p.y)/6.28318+.5),rv=smoothstep(k.w,k.w-.04,an);float fr=fb(p*3.6+vec2(0.,-t*1.1));' +
    'c+=rv*(W*exp(-abs(d)*120.)*2.1*smoothstep(.30,.72,fr)+H*exp(-abs(d)*24.)*.85*fr*fr);' +
    'float g1=tr(ro(p,.09*sin(t*.5)+.03*k.y)*(1.13),1.08),g2=tr(ro(p,-.13*sin(t*.37+1.)),.86),g3=tr(ro(p,3.14159+.1*sin(t*.6))+vec2(0.,.02),.50);' +
    'c+=H*u.w*rv*(exp(-abs(g1)*70.)*.42*fr+exp(-abs(g2)*95.)*.30+exp(-abs(g3)*110.)*.13);' +
    // göz
    'vec2 q=v*' + EXT.toFixed(1) + '/vec2(k.x*.35+.65,1.)-vec2(0.,-.02);float ax=min(abs(q.x)/.64,1.),hh=k.z*(q.y>0.?.30*(1.-pow(ax,1.25))+.05*exp(-ax*ax*9.):.25*(1.-pow(ax,1.5)))+w.y*.02*k.z,ed=abs(q.y)-hh,on=smoothstep(.0,.06,k.z)*step(abs(q.x),.66);' +
    'float in_=smoothstep(.008,-.008,ed)*on;vec2 e=q-l*vec2(.17,.09);float R=length(e),A=atan(e.y,e.x),ir=.275;' +
    'float vv=pow(1.-abs(2.*n(vec2(A*5.+w.x*3.,R*5.-1.))-1.),7.);vec3 sc=vec3(.035,.010,.008)+vec3(.80,.05,.02)*vv*smoothstep(.2,.6,R)*1.1;' +
    'vec2 dr=e/max(R,1e-3);float fi=n(dr*5.5+R*4.-t*.3)*.40+n(dr*16.-R*5.+t*.15+7.)*.35+n(dr*46.+R*7.+3.)*.25;fi=max(fi*1.3-.10,0.);vec3 ic=mix(W*.95,vec3(.85,.03,.03),smoothstep(.09,.24,R))*(.03+1.25*fi*fi*fi)*(1.+k.y*.9);ic*=1.-.9*smoothstep(ir-.045,ir,R);' +
    'vec3 ey=mix(ic,sc,smoothstep(ir-.006,ir+.012,R));float pu=tr(e*vec2(1.6,.74)+vec2(0.,-.005),.135+.035*k.y);ey*=smoothstep(.0,.035,pu);ey+=vec3(1.,.16,.12)*exp(-abs(pu-.004)*120.)*.55;' +
    'ey+=vec3(.9,.8,.7)*smoothstep(.035,.0,length(e-vec2(-.085,.10)))*.55;ey*=.22+.78*smoothstep(.0,-.10,ed);' +
    'c=mix(c,ey,in_);a=max(a,in_);c+=on*(W*exp(-abs(ed)*110.)*1.1*smoothstep(.2,.65,fr)+H*exp(-max(ed,0.)*20.)*.16*(.5+fr))*smoothstep(.70,.55,abs(q.x))*(1.-in_*.5);' +
    // çatlak
    'if(u.y>.004){vec2 cp=p*3.1+vec2(n(p*7.)-.5,n(p*7.+9.)-.5)*.30,ci=floor(cp),cf=fract(cp);float d1=9.,d2=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(float(x),float(y));float D=length(o+vec2(h(ci+o),h(ci+o+17.3))*.9-cf);if(D<d1){d2=d1;d1=D;}else d2=min(d2,D);}' +
    'float cr=d2-d1,cm=smoothstep(1.02-u.y*1.1,1.18-u.y*1.1,n(p*1.7+31.)*.8+.1);c+=vec3(.75,.92,1.)*u.y*so*cm*(smoothstep(.034,.006,cr)*2.6+exp(-cr*17.)*.40);}' +
    'c*=u.x;c=c/(1.+c*.12);a=max(a,min(1.,max(c.r,max(c.g,c.b))));gl_FragColor=vec4(min(c,vec3(a)),a);}';
  function entityGL(mk) {
    try {
      var c = mk(512, 512), x = c.getContext('webgl', { alpha: true, antialias: false, depth: false }); if (!x) return null;
      var pr = x.createProgram(); [[x.VERTEX_SHADER, UVS], [x.FRAGMENT_SHADER, UFS]].forEach(function (d) { var o = x.createShader(d[0]); x.shaderSource(o, d[1]); x.compileShader(o); if (!x.getShaderParameter(o, x.COMPILE_STATUS)) throw new Error(x.getShaderInfoLog(o)); x.attachShader(pr, o); });
      x.linkProgram(pr); if (!x.getProgramParameter(pr, x.LINK_STATUS)) throw new Error('link'); x.useProgram(pr);
      x.bindBuffer(x.ARRAY_BUFFER, x.createBuffer()); x.bufferData(x.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), x.STATIC_DRAW); var a = x.getAttribLocation(pr, 'p'); x.enableVertexAttribArray(a); x.vertexAttribPointer(a, 2, x.FLOAT, false, 0, 0);
      var U = x.getUniformLocation(pr, 'u'), K = x.getUniformLocation(pr, 'k'), Lk = x.getUniformLocation(pr, 'l');
      return {
        draw: function (px, u, k, l) { px = clamp(Math.round(px / 64) * 64, 128, 960); if (c.width !== px) { c.width = c.height = px; } x.viewport(0, 0, px, px); x.uniform4f(U, u[0], u[1], u[2], u[3]); x.uniform4f(K, k[0], k[1], k[2], k[3]); x.uniform2f(Lk, l[0], l[1]); x.drawArrays(x.TRIANGLES, 0, 3); return x.isContextLost() ? null : c; },
        kill: function () { var e = x.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); }
      };
    } catch (e) { if (window.console) console.warn('[CX:film-zifir]', e); return null; }
  }

  /* ---------- Gölgelendiriciler: ortak ---------- */
  var HS = 'float h1(float i,float k){return fract(sin(i*12.9898+k*78.233)*43758.5453);}vec3 h3(float i){return vec3(h1(i,1.),h1(i,2.),h1(i,3.))*2.-1.;}' +
    'vec3 sn(vec3 p){return sin(p.yzx*1.31+1.7*sin(p.zxy*.73+vec3(.4,1.9,3.1)))*.6+sin(p.zxy*2.87+1.3*sin(p.xyz*1.9+vec3(2.2,.3,4.1)))*.4;}' +
    'float vn(float x,float k){float i=floor(x),f=fract(x);return mix(h1(i,k),h1(i+1.,k),f)*2.-1.;}';
  var UNOISE = 'float h0(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h0(i),h0(i+vec2(1,0)),f.x),mix(h0(i+vec2(0,1)),h0(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}';
  var BVS = 'attribute vec2 p;uniform mat4 M;uniform vec3 O,X,Y;varying vec2 v;void main(){v=p;gl_Position=M*vec4(O+X*p.x+Y*p.y,1.);}';
  var HALO = 'precision highp float;varying vec2 v;uniform vec3 c;uniform float n;void main(){float r=length(v);float e=pow(max(0.,1.-r),2.)*exp(-r*n);gl_FragColor=vec4(c*e,1.);}';
  /* Işık teli: her tel (a.x), boyunca (a.y), iki kenar (a.z). Biçim shape() ile gelir. */
  function strandVS(shape) {
    return 'precision highp float;attribute vec3 a;uniform mat4 M;uniform vec2 rs;uniform float t,wd,px;uniform vec3 C1,C2;varying float vs;varying vec3 vc;' + HS + shape +
      'void main(){float I=1.,K=0.;vec3 P=shape(a.x,a.y,I,K);float d1,d2;vec3 Q=shape(a.x,a.y+.004,d1,d2);vec4 p=M*vec4(P,1.),q=M*vec4(Q,1.);' +
      'vec2 d=(q.xy/max(q.w,.05)-p.xy/max(p.w,.05))*rs;d=length(d)>1e-6?normalize(d):vec2(1.,0.);float w=wd*(.45+1.5*pow(h1(a.x,31.),4.))*rs.y/max(p.w,.2),w2=max(w,px);' +
      'I*=min(1.,w/w2);I*=smoothstep(.15,.9,p.w);p.xy+=vec2(-d.y,d.x)*a.z*w2*1.6/rs*p.w;vs=a.z;vc=mix(C1,C2,clamp(K,0.,1.5))*I;gl_Position=I>.0015?p:vec4(2.,2.,2.,1.);}';
  }
  var SFS = 'precision highp float;varying float vs;varying vec3 vc;void main(){float e=exp(-vs*vs*5.5)-.004;gl_FragColor=vec4(vc*e+vc*vc*exp(-vs*vs*26.)*.22,1.);}';

  /* CAL: iç içe halkalar + küre kabuğunda dolanan teller. v: konuşma, y: vahşilik, b: dağılma, m: toplanma */
  var CAL_S = 'uniform vec3 O,Z;uniform vec4 v;uniform float R;' +
    'vec3 shape(float i,float s,out float I,out float K){float u=h1(i,4.),r,th,ps;vec3 p;float sp=(h1(i,6.)-.5);I=1.;K=pow(h1(i,7.),3.);' +
    'if(u<.30){float k=floor(h1(i,5.)*6.);r=k<1.?.40:k<2.?.50:k<3.?.64:k<4.?.78:k<5.?.92:1.08;r+=(h1(i,8.)-.5)*.045;th=h1(i,9.)*6.283+t*sp*1.5+s*(.4+2.6*h1(i,10.));' +
      'float wv=v.x*.13*sin(th*7.+t*13.+k)+v.y*(.16*sin(th*5.-t*7.+k*1.7)+.10*sin(th*13.+t*11.));r+=wv*r;p=vec3(cos(th)*r,sin(th)*r,(h1(i,11.)-.5)*.16+wv*.8);p+=sn(p*7.+i)*.012*(1.+v.y*4.);I=1.15;}' +
    'else if(u<.93){vec3 ax=normalize(h3(i)+vec3(0.,0.,.001)),bx=normalize(cross(ax,vec3(.3,.9,.2))),cx=cross(ax,bx);r=.80+.30*h1(i,12.);th=h1(i,9.)*6.283+t*sp*.9+s*(.25+1.5*h1(i,10.)*h1(i,10.));' +
      'p=(bx*cos(th)+cx*sin(th))*r;p+=sn(p*2.6+t*.23+i*.02)*.13;vec3 j=sn(p*13.+floor(i*.2));p+=j*.030+floor(j*2.)*.012;' +
      'p*=1.+v.x*.10*sin(p.y*9.-t*12.)+v.y*(.26*sin(p.y*4.+p.x*3.-t*8.)+.12*sin(p.x*11.+t*9.));float fr=smoothstep(.25,.85,length(p.xy));I=(.16+.84*fr)*(.35+1.2*h1(i,13.));}' +
    'else{r=1.15+.75*h1(i,12.);th=h1(i,9.)*6.283+t*sp*.8+s*(.5+1.4*h1(i,10.));float ti=(h1(i,14.)-.5)*1.7;p=vec3(cos(th)*r,sin(th)*r*cos(ti),sin(th)*r*sin(ti));I=.6;}' +
    'float as=clamp(v.w*1.8-h1(i,15.)*.8,0.,1.);as=1.-pow(1.-as,3.);p+=normalize(h3(i+.5))*(1.-as)*3.2+sn(p*1.5+i)*(1.-as)*1.2;I*=as*as;' +
    'p+=normalize(p+h3(i)*.6)*v.z*(.5+3.4*h1(i,16.));p+=sn(p*1.2+t*.4)*v.z*.45;p.y-=v.z*v.z*.22;I*=smoothstep(0.,.18,s)*smoothstep(1.,.82,s)*(.65+.35*sin(t*(3.+9.*h1(i,17.))+i))*(1.-.35*min(v.z,1.));' +
    'I*=1.+v.x*.9;return O+p*R*Z;}';

  /* ZİFİR: üçgen baş + ince gövde. v: konuşma, öfke, dağılma, toplanma · bd: gövdenin ne kadarı göründü */
  var ZIF_S = 'uniform vec3 O;uniform vec4 v;uniform float R,bd,yw;' +
    'vec2 ed(float q){q=fract(q)*3.;vec2 A=vec2(0.,1.247),B=vec2(1.08,-.6235),C=vec2(-1.08,-.6235);return q<1.?mix(A,B,q):q<2.?mix(B,C,q-1.):mix(C,A,q-2.);}' +
    'vec3 bz(vec3 a,vec3 b,vec3 c,float s){return mix(mix(a,b,s),mix(b,c,s),s);}' +
    'vec3 shape(float i,float s,out float I,out float K){float u=h1(i,4.);vec3 p;I=1.;K=pow(h1(i,7.),4.)*.8;' +
    'if(u<.40){float l=h1(i,5.);l=l<.45?1.+(h1(i,8.)-.5)*.13:l<.8?1.03+.42*h1(i,9.)*h1(i,9.):.72+.2*h1(i,9.);float q=h1(i,6.)+s*(.10+.30*h1(i,10.))+t*.02*(h1(i,11.)-.5);p=vec3(ed(q)*l,(h1(i,12.)-.5)*.22);' +
      'p+=sn(p*2.4+vec3(0.,-t*.6,i*.03))*(.045+.13*step(1.06,l)+v.y*.12);p+=sn(p*12.+i)*.022;p.xy*=1.+v.x*.09*sin(q*40.+t*15.);I=(l>.94&&l<1.06)?.80:.42;}' +
    'else if(u<.50){float a=h1(i,6.)*6.283;vec2 e=ed(h1(i,8.))*.98;vec2 c=vec2(cos(a)*.62,sin(a)*.26);p=vec3(mix(e,c,s),.06);p+=sn(p*4.+t*.3+i)*.07*(1.-s);I=.42+v.x*.6;}' +
    'else{float k=h1(i,13.),sd=h1(i,14.)<.5?-1.:1.;vec3 j=h3(i)*vec3(.085,.05,.09);float f=1.;' +
      'if(k<.17){p=bz(vec3(0.,-.55,0.),vec3(.05,-1.6,.12),vec3(0.,-2.95,0.),s*.55+h1(i,15.)*.45);p.x*=1.;f=1.1;j*=1.4;}' +
      'else if(k<.27){p=bz(vec3(sd*.55,-1.18,0.),vec3(sd*.46,-1.95,.05),vec3(sd*.15,-2.95,0.),s*.7+h1(i,15.)*.3);j*=.8;f=.9;}' +
      'else if(k<.38){float y=-1.15-1.5*h1(i,15.),w=.40*(1.-.42*smoothstep(-1.2,-2.7,y)),th=s*3.4-.13;p=vec3(cos(th)*w,y-.12*sin(th)-.1,sin(th)*.2);f=.7;}' +
      'else if(k<.46){p=bz(vec3(sd*.02,-.92,0.),vec3(sd*.46,-.98,0.),vec3(sd*.72,-1.24,0.),s);j*=.7;}' +
      'else if(k<.70){p=bz(vec3(sd*.70,-1.20,0.),vec3(sd*1.34,-2.25,-.2),vec3(sd*.98,-3.25,.25),s);j*=.6;}' +
      'else if(k<.78){float fg=floor(h1(i,16.)*4.)-1.5;p=bz(vec3(sd*.98,-3.2,.25),vec3(sd*(1.0+fg*.12),-3.55,.3),vec3(sd*(.90+fg*.17),-4.25,.25),s);j*=.25;f=1.8;}' +
      'else if(k<.93){p=bz(vec3(sd*.10,-2.85,0.),vec3(sd*.50,-3.9,.1),vec3(sd*.34,-5.6,0.),s);j*=.7;}' +
      'else{p=bz(vec3(sd*.3*h1(i,15.),-1.2,-.1),vec3(sd*1.4*h1(i,16.),-2.6,-.5),vec3(sd*2.2*h1(i,17.),-4.6,-.9),s);p+=sn(p*1.4+vec3(0.,t*.8,i))*.35*s;f=.5;}' +
      'p+=j+sn(p*3.+vec3(0.,t*.7,i*.05))*.075+sn(p*14.+i)*.02;p.x+=.05*v.y*sin(p.y*7.-t*13.);p.x*=1.+v.x*.12*sin(p.y*8.+t*13.);I=.85*f*smoothstep(bd*6.,bd*6.-.7,-p.y-.4)*(.8+.5*sin(p.y*3.+t*2.6+i));}' +
    'float c=cos(yw),n=sin(yw);p.xz=vec2(p.x*c+p.z*n,p.z*c-p.x*n);' +
    'float as=clamp(v.w*1.9-h1(i,18.)*.9,0.,1.);as=1.-pow(1.-as,3.);p+=(h3(i+.7)*2.6+sn(p*1.3+i)*1.4)*(1.-as);I*=as;' +
    'p+=(normalize(p+h3(i)*.8)*(.4+4.*h1(i,19.))+vec3(0.,0.,1.))*v.z;p+=sn(p*1.3+i)*v.z*.6;I*=1.-smoothstep(.5,1.9,v.z*(.7+.6*h1(i,20.)));' +
    'I*=smoothstep(0.,.12,s)*smoothstep(1.,.88,s)*(.7+.3*sin(t*(4.+9.*h1(i,17.))+i))*(1.+v.x*1.1);return O+p*R;}';

  /* Dalga saldırısı: A'dan B'ye akan teller. f: uç, genlik, yayılma, kalınlık · h: şimşek keskinliği */
  var WAV_S = 'uniform vec3 A,B;uniform vec4 f;uniform float hd,sd;' +
    'vec3 shape(float i,float s,out float I,out float K){float j=i+sd*17.;vec3 D=B-A,n=normalize(cross(D,vec3(.02,.1,1.))),b=normalize(cross(D,n));float L=length(D),e=s*f.x;' +
    'float a=h1(j,4.)*6.283,r=sqrt(h1(j,5.))*f.z,en=sin(3.1416*pow(s,.8));vec3 p=A+D*e;p+=(n*cos(a)+b*sin(a))*r*(.18+en*(.6+.8*h1(j,6.)));' +
    'float fr=1.5+3.*h1(j,7.),sp=5.+7.*h1(j,8.);float w=sin(e*L*fr-t*sp+h1(j,9.)*6.3)+.45*sin(e*L*fr*2.7-t*sp*1.6+i);p+=(n*w+b*sin(e*L*fr*.8-t*sp*.9+i))*f.y*(.15+en)*(.4+h1(j,10.));' +
    'p+=(n*vn(e*L*2.2+floor(t*14.)*7.,j)+b*vn(e*L*2.2+floor(t*14.)*7.,j+3.))*hd*.42*en+(n*vn(e*L*8.,j+floor(t*14.))+b*vn(e*L*8.,j+5.+floor(t*14.)))*hd*.13*en;' +
    'float pl=pow(.5+.5*sin(e*L*1.6-t*(9.+5.*h1(j,11.))+h1(j,12.)*6.3),5.);I=(.25+1.6*pl)*(.3+h1(j,13.))*smoothstep(0.,.06,s)*smoothstep(1.,.93,s)*f.w;K=pl*.7+hd*.3;return p;}';

  /* Konuşma halkaları: sesin son 1,5 saniyesi dışarı doğru yayılır */
  var RNG_S = 'uniform vec3 O;uniform float R,H[32];uniform vec4 v;' +
    'vec3 shape(float i,float s,out float I,out float K){float n=i/26.,r=1.12+n*v.x;float ag=fract(n*26./26.);int k=int(ag*30.);float e=mix(H[k],H[k+1],fract(ag*30.));' +
    'float th=s*6.2832,w=e*(.10+.10*n)*(sin(th*(9.+floor(h1(i,2.)*14.))+t*9.*(h1(i,3.)-.5)*2.)+.6*sin(th*23.-t*7.+i))*.8;r+=w;I=pow(e,1.4)*(1.-n)*v.y;K=e*.5;vec3 p=vec3(cos(th)*r,sin(th)*r,-n*v.z+w*.6);return O+p*R;}';

  /* Dalga denizi: boşluğu dolduran yatay teller; konuşan kimse onun rengiyle kabarır */
  var SEA_S = 'uniform vec3 A,B;uniform float HA[41],HB[41];uniform vec4 q,w1;uniform float am;' +
    'float hs(float d,int m){float x=min(d*3.2,39.9);int k=int(x);return m==0?mix(HA[k],HA[k+1],fract(x)):mix(HB[k],HB[k+1],fract(x));}' +
    'vec3 shape(float i,float s,out float I,out float K){float x=(s-.5)*44.,z=9.-i*.36-pow(i/110.,2.)*16.;vec2 g=vec2(x,z);float da=distance(g,A.xz),db=distance(g,B.xz);' +
    'float ea=hs(da,0)/(1.+da*.16),eb=hs(db,1)/(1.+db*.16);float y=(sin(x*.35+t*.5+z*.3)+sin(x*.21-t*.37+z*.7))*.10*am+sin(x*1.7+z*1.1+t*1.3)*.03*am;' +
    'y+=ea*sin(da*3.2-t*15.)*.75*q.x+eb*sin(db*3.2-t*15.)*.75*q.y;float dw=distance(g,w1.xy),W=exp(-pow((dw-w1.z)*.8,2.))*w1.w;y+=W*1.3*sin(dw*2.4-w1.z*2.4+1.57);' +
    'float bt=q.z*(sin(x*.9+t*5.)*sin(z*.7+t*3.)+.5*sin(x*2.3-t*8.+z));y+=bt*.55;K=0.;I=(.10+.10*am)*smoothstep(-34.,-8.,z)*exp(-abs(x)*.045);' +
    'I+=(ea*q.x+eb*q.y)*1.3+W*1.4+abs(bt)*.35;K=clamp((eb*q.y+.0001)/(ea*q.x+eb*q.y+.0002),0.,1.);if(w1.w>.01)K=mix(K,q.w,clamp(W*2.,0.,1.));I*=smoothstep(0.,.08,s)*smoothstep(1.,.92,s);return vec3(x,-2.35+y,z);}';

  /* ULTRON: dalgalanan dev beyaz ışık. v: güç, yarıçap, taşma */
  var ULT_S = 'uniform vec3 O;uniform vec4 v;' +
    'vec3 shape(float i,float s,out float I,out float K){float u=h1(i,4.);vec3 p,d=normalize(h3(i)+.0001);K=h1(i,7.);' +
    'if(u<.62){vec3 b=normalize(cross(d,vec3(.3,.9,.2))),c=cross(d,b);float th=h1(i,9.)*6.283+s*(1.2+4.*h1(i,10.))+t*(h1(i,6.)-.5)*1.4,r=v.y*(.35+.75*h1(i,12.));p=(b*cos(th)+c*sin(th))*r;' +
      'p*=1.+.13*sin(p.y*3.2/v.y*3.-t*6.)+.09*sin(p.x*9./v.y+t*7.+i)+.05*sin(th*17.-t*14.);p+=sn(p*1.7/v.y*2.+t*.5)*.12*v.y;I=.8;}' +
    'else{float r=v.y*(.2+s*(1.2+2.6*pow(h1(i,12.),2.)*(1.+v.z)));p=d*r;p+=sn(p*1.1-vec3(t*1.4)+i*.1)*.16*v.y*s*s*2.;I=1.1*(1.-s)*(.5+.5*sin(s*22.-t*18.+i));}' +
    'I*=v.x*smoothstep(0.,.1,s)*smoothstep(1.,.85,s);return O+p;}';

  /* Noktalar: k=0 yıldız, 1 toz, 2 kıvılcım (O'dan saçılır; v: hız, yarıçap, yaş(<0 sürekli), boy) */
  var PVS = 'precision highp float;attribute vec3 a;uniform mat4 M;uniform float t,k,ph;uniform vec3 O,C1,C2;uniform vec4 v;uniform float as;varying vec4 c;varying float sp;varying vec3 sd;' + HS +
    'vec3 fp(vec3 d,float i,float g){vec3 p=O+d*v.y*(.75+.4*h1(i,8.))+d*v.x*(1.-exp(-g*2.2))*(.3+pow(h1(i,9.),2.)*1.6)+sn(d*3.+g*2.+i)*.35*g*v.x*.4;p.y-=g*g*.5;return p;}' +
    'void main(){sp=0.;sd=vec3(1.,0.,0.);vec4 P2=vec4(0.);float i=a.x*37.+a.y*0.+floor(a.x);vec3 p;float I=1.,z=1.;vec3 h=h3(i);' +
    'if(k<.5){p=normalize(h)*60.;float m=pow(h1(i,5.),9.);I=(.07+.30*h1(i,8.)*h1(i,8.)+2.2*m)*(.80+.20*sin(t*(1.+3.*h1(i,6.))+i));z=1.15+1.9*m;if(m>.22){sp=1.;z*=6.5;I*=1.3;}c.rgb=mix(vec3(.62,.75,1.),vec3(1.,.82,.62),h1(i,7.));}' +
    'else if(k<1.5){p=vec3(h.x*11.,h.y*5.,h.z*9.-1.);p+=sn(p*.4+t*.12+i)*.8;I=.12+.5*pow(h1(i,5.),4.);z=(.016+.05*pow(h1(i,6.),6.));c.rgb=mix(C1,C2,h1(i,7.));}' +
    'else{float l=.7+1.5*h1(i,5.),g=v.z<0.?fract(t/l+h1(i,6.)):v.z/l/1.6;vec3 d=normalize(h);p=fp(d,i,g);if(v.z>=0.){sp=2.;P2=M*vec4(fp(d,i,max(0.,g-.035)),1.);}I=(1.-g)*step(g,1.)*2.2*(.4+h1(i,7.));z=v.w*(.4+h1(i,10.));c.rgb=mix(C1,C2,pow(h1(i,11.),2.));}' +
    'gl_Position=M*vec4(p,1.);float w=max(gl_Position.w,.05);if(k<.5)gl_PointSize=max(1.,z*ph/720.);else{float s=z*ph/w*2.2;I*=smoothstep(.4,1.6,w);if(k<1.5&&w<3.)I*=.35;I*=min(1.,s/1.3);if(sp>1.5){vec2 m=(gl_Position.xy/w-P2.xy/max(P2.w,.05))*vec2(as,1.)*ph*.5;float L=length(m),S=clamp(max(L,s*1.6),2.,ph*.16);sd=vec3(m/max(L,1e-3),S/clamp(s*.24,1.1,ph*.0036));gl_PointSize=S;}else gl_PointSize=clamp(s,1.3,60.);}c.a=I;}';
  var PFS = 'precision highp float;varying vec4 c;varying float sp;varying vec3 sd;uniform float k,g;void main(){vec2 q=gl_PointCoord*2.-1.;float d=length(q),e=k<.5?exp(-d*d*4.):smoothstep(1.,.62,d)*(.72+.28*smoothstep(.3,.85,d))+.6*exp(-d*d*7.);if(sp>1.5){vec2 r=vec2(q.x*sd.x-q.y*sd.y,q.x*sd.y+q.y*sd.x);float y=r.y*sd.z;e=exp(-y*y*1.4)*smoothstep(-1.,.75,r.x)*smoothstep(1.,.85,r.x)*1.7;}else if(sp>.5)e=exp(-d*d*70.)*1.5+exp(-d*7.)*.22*smoothstep(1.,.6,d)+(exp(-abs(q.x)*48.)*exp(-abs(q.y)*5.)+exp(-abs(q.y)*48.)*exp(-abs(q.x)*5.))*.30*smoothstep(1.,.5,d);gl_FragColor=vec4(c.rgb*c.a*e*g,1.);}';

  /* Uzay: bulutsu bir kez dokuya çizilir, sonra her karede ucuzca okunur */
  var BAKE = 'precision highp float;varying vec2 v;' + UNOISE + 'void main(){vec2 p=(v*.5+.5)*vec2(7.,3.5);vec2 w=vec2(fb(p*.8+3.),fb(p*.8+vec2(9.2,1.7)))-.5,w2=vec2(fb(p*3.3+w*2.+5.),fb(p*3.3+w*2.+vec2(1.3,8.1)))-.5;' +
    'float f=fb(p*31.+w2*7.)-.5,a=fb(p+w*2.6+w2*.35)+f*.16,b=fb(p*1.7+w*3.4+w2*.5+11.)+f*.14,d=fb(p*3.1+w*2.2+w2*.9+23.)+f*.12;' +
    'float band=exp(-pow((v.y+.10*sin(v.x*2.6)+w.y*.7)*1.55,2.)),n=smoothstep(.32,.86,a*.72+b*.34)*band,l=smoothstep(.45,.70,d)*band,r=1.-abs(2.*fb(p*2.1+w*4.2+w2*.8+40.)-1.),r2=1.-abs(2.*fb(p*5.3+w*5.+w2*1.4+61.)-1.);' +
    'gl_FragColor=vec4(n,smoothstep(.34,.82,b)*(.22+.78*band),l,(pow(r,9.)*.7+pow(r2,12.)*.5)*(.15+.85*band)*smoothstep(.30,.62,a));}';
  var SKY = 'precision highp float;varying vec2 v;uniform sampler2D s;uniform vec3 cx,cy,cz,T1,T2,pl;uniform vec2 fv;uniform float g,fs,t,hq;uniform vec4 L1;' + UNOISE +
    'float ht(vec3 p){vec2 q=p.xy*3.2+p.z*1.7+t*.003;return fb(q+1.6*fb(q*1.3+4.));}' +
    'void main(){vec3 d=normalize(cz+cx*v.x*fv.x+cy*v.y*fv.y);vec2 u=vec2(atan(d.x,-d.z)/2.6*.5+.5,asin(clamp(d.y,-1.,1.))/2.2+.5);vec4 n=texture2D(s,u);' +
    'if(hq>.5){vec2 q=u*vec2(150.,75.);float f=fb(q+n.rg*9.),f2=1.-abs(2.*fb(q*1.9+n.bg*7.+31.)-1.);n.r*=.62+.76*f;n.g*=.70+.60*f;n.a*=.45+1.3*f2*f2;}' +
    'vec3 c=vec3(.0028,.004,.0095)+T1*pow(n.r,1.55)*1.02+T2*pow(n.g,1.7)*.58+(T1+.30)*pow(n.r*n.g,1.35)*.85;c+=(T1*1.25+T2*.6+.05)*n.a*(.22+.95*n.r);c*=1.-.84*pow(n.b,1.6);' +
    'c+=(T1*.6+vec3(.25,.3,.42))*L1.w*exp(-pow(distance(v,L1.xy)/L1.z,2.))*(n.r*1.5+n.g*.8+n.a*1.2+.06);' +
    // gezegen: kabartmalı yüzey, gölge sınırı, ince hava katmanı
    'float b=dot(d,pl),cc=sqrt(max(0.,1.-b*b)),R=fs;if(b>0.&&cc<R*1.5){float q=cc/R;vec3 nn=normalize(d-pl*b+1e-5),S=normalize(vec3(-.55,.8,.12));float lit=max(0.,dot(nn,normalize(vec3(-.55,.8,.1))));vec3 at=T2*.45+vec3(.14,.28,.46);' +
    'if(q<1.){float z=sqrt(1.-q*q);vec3 sf=vec3(nn.xy*q,z);float h=ht(sf),hx=ht(sf+vec3(.012,0.,0.)),hy=ht(sf+vec3(0.,.012,0.));vec3 bn=normalize(sf-vec3(hx-h,hy-h,0.)*9.);float L=pow(max(0.,dot(bn,S)),1.2)*smoothstep(-.05,.25,dot(sf,S));' +
      'float cl=smoothstep(.50,.78,fb(sf.xy*vec2(5.,11.)+h*2.+t*.006));vec3 al=mix(vec3(.045,.055,.080),vec3(.17,.16,.19),smoothstep(.35,.65,h))+T1*.10;al=mix(al,vec3(.34,.37,.44),cl*.6);c=vec3(.0025,.004,.007)+al*L*1.55;c+=at*(pow(q,9.)*.55+pow(q,42.)*1.1)*pow(lit,1.3);c+=at*pow(q,30.)*.05;}' +
    'else c+=at*(exp(-(q-1.)*70.)*1.1+exp(-(q-1.)*15.)*.22)*pow(lit,1.2);}gl_FragColor=vec4(c*g,1.);}';

  /* CAL'ın merceği. e: açıklık, konuşma, saldırı (mavi), dalgalanma */
  var EYE = 'precision highp float;varying vec2 v;uniform vec4 e;uniform vec2 l;uniform float t,g;' + UNOISE +
    'void main(){vec2 p=v*1.25;float A=atan(p.y,p.x),R=length(p);R+=e.w*(.09*sin(A*6.+t*8.)+.05*sin(A*13.-t*11.))*R+e.y*.02*sin(A*9.+t*14.);vec2 q=p-l*.13;float r=length(q)*(1.+(R/max(length(p),1e-3)-1.)),a=atan(q.y,q.x);' +
    'vec3 G=mix(vec3(1.,.50,.10),vec3(.12,.55,1.),e.z),D=mix(vec3(1.,.16,.03),vec3(.05,.22,1.),e.z),W=mix(vec3(1.,.86,.62),vec3(.8,.94,1.),e.z);' +
    'vec2 dr=q/max(length(q),1e-3);float f=n2(dr*4.5+r*3.-t*.35)*.38+n2(dr*13.-r*4.+t*.2+7.)*.36+n2(dr*41.+r*6.+13.)*.26;f=f*1.35-.12;f=max(f,0.);float ir=smoothstep(.42,.38,r)*smoothstep(.10,.17,r);vec3 c=mix(W,D,smoothstep(.12,.36,r))*ir*pow(f,2.4)*3.4;' +
    'float pr=.085+.03*e.y;c+=W*exp(-r*r/(pr*pr)*1.3)*2.6+G*exp(-r*5.5)*.55;' +
    'c+=G*exp(-abs(r-.40)*95.)*1.5+W*exp(-abs(r-.145)*120.)*.8;float ds=step(.35,fract(a*3.5+t*.18)),d2=step(.6,fract(a*9.-t*.3));c+=D*exp(-abs(r-.50)*110.)*ds*1.4+G*exp(-abs(r-.56)*140.)*d2;' +
    'float op=e.x*.62*(1.-pow(min(abs(p.x)/.72,1.),2.2))+.004,lid=smoothstep(op,op-.05,abs(p.y));c*=mix(lid,1.,smoothstep(.95,1.,e.x));c+=G*exp(-abs(abs(p.y)-op)*60.)*(1.-smoothstep(.55,.72,abs(p.x)))*(1.-smoothstep(.9,1.,e.x))*1.2;' +
    'gl_FragColor=vec4(c*g*smoothstep(1.25,.9,length(p)),1.);}';

  /* Sitenin parçaları: aynı kareler boşlukta süzülür, sonda sayfayı yeniden kurar */
  var TVS = 'precision highp float;attribute vec4 a;uniform mat4 M;uniform float t,m,z0;varying vec3 uv;varying float e;' + HS +
    'mat3 rt(vec3 r){vec3 c=cos(r),s=sin(r);return mat3(c.y*c.z,c.y*s.z,-s.y,s.x*s.y*c.z-c.x*s.z,s.x*s.y*s.z+c.x*c.z,s.x*c.y,c.x*s.y*c.z+s.x*s.z,c.x*s.y*s.z-s.x*c.z,c.x*c.y);}' +
    'void main(){float i=a.x+a.y*14.;vec2 g=(a.xy+a.zw)/vec2(14.,9.);vec3 h=h3(i+3.);float k=clamp(m*1.7-h1(i,8.)*.7,0.,1.);k=1.-pow(1.-k,4.);vec3 hm=vec3((a.x+.5)/14.*8.-4.,2.5-(a.y+.5)/9.*5.,z0);' +
    'vec3 w=vec3(h.x*9.+(h.x>0.?1.5:-1.5),h.y*4.2,h.z*6.-4.5);w+=sn(vec3(i)+t*.11)*.6;vec3 r=mix(h*3.+vec3(.21,.3,.17)*h.zxy*t,vec3(0.),k);vec3 q=vec3((a.z-.5)*8./14.,(.5-a.w)*5./9.,0.);mat3 X=rt(r);vec3 p=mix(w,hm,k)+X*q*mix(.55+.8*h1(i,9.),1.,k);p.z+=sin(k*3.1416)*1.6;' +
    'uv=vec3(g,k);vec3 n=X*vec3(0.,0.,1.);e=mix(.18+.5*abs(n.x*.5+n.y*.6+n.z*.35),1.,k);gl_Position=M*vec4(p,1.);e*=smoothstep(.6,2.2,gl_Position.w);}';
  var TFS = 'precision highp float;varying vec3 uv;varying float e;uniform sampler2D s;uniform float al,gw;uniform vec3 T1;void main(){vec3 c=texture2D(s,uv.xy).rgb;vec2 f=fract(uv.xy*vec2(14.,9.));vec2 b=min(f,1.-f);float ed=exp(-min(b.x,b.y)*26.)*(1.-smoothstep(.96,1.,uv.z))+gw*exp(-min(b.x,b.y)*14.);float rim=exp(-min(b.x,b.y)*70.)*(1.-smoothstep(.96,1.,uv.z));c=c*c*e*1.35+T1*(ed*(.13+gw)+rim*.55)*e;gl_FragColor=vec4(c*al,al*.96);}';

  /* Son işlem: çok kademeli parlama + bileşik */
  var QFS = 'precision highp float;varying vec2 v;';
  var DN = QFS + 'uniform sampler2D s;uniform vec2 p;uniform float th;void main(){vec2 u=v*.5+.5;vec3 c=(texture2D(s,u+p*vec2(1.,1.)).rgb+texture2D(s,u+p*vec2(-1.,1.)).rgb+texture2D(s,u+p*vec2(1.,-1.)).rgb+texture2D(s,u-p).rgb)*.25;c=min(c,vec3(24.));float l=max(c.r,max(c.g,c.b));c*=mix(1.,smoothstep(.02,.9,l),th);gl_FragColor=vec4(c,1.);}';
  var UP = QFS + 'uniform sampler2D s;uniform vec2 p;uniform float g;void main(){vec2 u=v*.5+.5;vec3 c=texture2D(s,u).rgb*4.+(texture2D(s,u+vec2(p.x,0.)).rgb+texture2D(s,u-vec2(p.x,0.)).rgb+texture2D(s,u+vec2(0.,p.y)).rgb+texture2D(s,u-vec2(0.,p.y)).rgb)*2.+texture2D(s,u+p).rgb+texture2D(s,u-p).rgb+texture2D(s,u+vec2(p.x,-p.y)).rgb+texture2D(s,u+vec2(-p.x,p.y)).rgb;gl_FragColor=vec4(c/16.*g,1.);}';
  var FIN = QFS + 'uniform sampler2D s,b,o;uniform float t,ab,bl,fl,fd,ba,gr,as,gx,ho,ex;uniform vec4 sh;uniform vec3 gd;uniform vec3 fc;' +
    'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
    'void main(){vec2 u=v*.5+.5,q=u-sh.xy;q.x*=as;float d=length(q),w=d-sh.z;u-=normalize(q+1e-5)*sh.w*exp(-w*w*90.)*vec2(1./as,1.);' +
    'float ln=floor(u.y*46.+floor(t*17.)*3.),gg=step(1.-gx*.4,h(vec2(ln,floor(t*17.))));u.x+=(h(vec2(ln,floor(t*17.)+3.))-.5)*.09*gg*gx;vec2 k=(u-.5)*(ab+ab*3.*dot(u-.5,u-.5))+vec2(gg*gx*.008,0.);' +
    'vec3 m0=texture2D(s,u).rgb,c=vec3((texture2D(s,u+k).r+texture2D(s,u+k*.5).r+m0.r)/3.,m0.g,(texture2D(s,u-k).b+texture2D(s,u-k*.5).b+m0.b)/3.);vec3 bb=texture2D(b,u).rgb;c=c*.97+bb*bl;' +
    // ışık huzmeleri: parlak kaynaktan dışarı süzülür
    'if(gd.z>.004){vec2 D=(gd.xy-u)*.037,q2=u+D*h(v*vec2(311.,733.)+fract(t));vec3 a=vec3(0.);float w=1.;for(int i=0;i<24;i++){vec3 e=max(texture2D(b,q2).rgb-.55,0.);a+=e/(1.+e*.35)*w;w*=.93;q2+=D;}c+=a*gd.z*.022;}' +
    'vec4 T=texture2D(o,vec2(u.x,u.y));c=mix(c,c*(1.-T.a*.35)+T.rgb*1.6,ho);' +
    'c*=ex;float l=max(c.r,max(c.g,c.b));c+=vec3(1.)*max(0.,l-1.9)*.16;c=1.-exp(-c*1.25);c=mix(c,c*c*(3.-2.*c),.30);' +
    'float r2=dot(v*vec2(.9,1.),v*vec2(.9,1.));c*=1.-.45*smoothstep(.35,1.9,r2);c+=(h(v*vec2(913.,517.)+fract(t)*7.)-.5)*gr;c=mix(c,fc,clamp(fl,0.,1.))*fd;if(v.y*.5+.5<ba||v.y*.5+.5>1.-ba)c=vec3(0.);gl_FragColor=vec4(c,1.);}';

  CX.createFilmStage = function (cv, glcv, opts) {
    var g = cv.getContext('2d'), W = 0, H = 0, U = 1, VW = 1280, VH = 720, tall = false;
    var calm = !!opts.calm, L = opts.pick, lines = opts.data.lines, env = opts.data.env, fx = {}, head = entityGL(mk);
    function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

    /* ---------- Parlama damgaları ---------- */
    var glowCache = {};
    function glowImg(c) {
      if (glowCache[c]) return glowCache[c];
      var k = mk(128, 128), x = k.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, rgba(c, 1)); gr.addColorStop(0.18, rgba(c, 0.55)); gr.addColorStop(0.45, rgba(c, 0.16)); gr.addColorStop(1, rgba(c, 0));
      x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
      return (glowCache[c] = k);
    }
    function glow(x, y, r, c, a) {
      if (a <= 0.004 || r <= 0) return;
      var o = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, a);
      g.drawImage(glowImg(c), x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = o;
    }
    /** Anamorfik yatay ışık çizgisi */
    function flare(x, y, w, c, a) {
      if (a <= 0.004) return;
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, a);
      g.drawImage(glowImg(c), x - w, y - 2.4, w * 2, 4.8); g.drawImage(glowImg(c), x - w * 0.4, y - 7, w * 0.8, 14);
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    function line(pts, c, w, a) {
      if (a <= 0.004 || pts.length < 2) return;
      g.strokeStyle = rgba(c, a); g.lineWidth = w; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.stroke();
    }
    function text(s, x, y, size, c, a, font, align, weight) {
      if (a <= 0.004) return;
      g.font = (weight || 500) + ' ' + size + 'px ' + (font || MONO); g.textAlign = align || 'center'; g.textBaseline = 'middle';
      g.fillStyle = rgba(c, a); g.fillText(s, x, y);
    }
    function talk(who, t) {
      var e = env && env[who];
      if (e) { var p = t * 20, i = Math.floor(p); return lerp(+(e[i] || 0), +(e[i + 1] || 0), p - i) / 9; }
      for (var k = 0; k < lines.length; k++) { var l = lines[k]; if (l.who === who && t > l.t && t < l.t + l.max * 0.85) return 0.45 + 0.4 * noise(t * 9); }
      return 0;
    }


    /** Çöküşte çatlakların ardından bakan göz */
    function peek(t, x, y, S, k, tk) {
      glow(x, y, S * 3, AM, 0.17 * k); var mt = g.getTransform(), im = head && head.draw(2 * EXT * S * Math.hypot(mt.a, mt.b), [k, 0, t, 0], [1, tk, k, 1.08], [0.12 * noise(t * 1.3), 0.12 * noise(t * 1.1 + 9)]);
      if (im) g.drawImage(im, x - EXT * S, y - EXT * S, 2 * EXT * S, 2 * EXT * S); glow(x, y, S * 0.8, AM, 0.12 * k); flare(x, y, S * 1.6, AM, 0.2 * k);
    }

    /* ---------- Çöküş: gerçek sayfanın üstüne çizilenler ---------- */
    var CR = [];
    (function () { for (var i = 0; i < 17; i++) { var a = i / 17 * TAU + rnd(i) * 0.3, P = [[0, 0]], q = null; for (var j = 1; j < 13; j++) { a += (rnd(i * 31 + j) - 0.5) * 0.62; P.push([P[j - 1][0] + Math.cos(a) * 80, P[j - 1][1] + Math.sin(a) * 80]); } q = P[3 + i % 4]; var b = a + (i % 2 ? 1 : -1) * 0.9, B = [q]; for (j = 1; j < 7; j++) { b += (rnd(i * 13 + j) - 0.5) * 0.7; B.push([B[j - 1][0] + Math.cos(b) * 58, B[j - 1][1] + Math.sin(b) * 58]); } CR.push(P, B); } })();
    function part(P, k) { var n = k * (P.length - 1), i = Math.floor(n), R = P.slice(0, i + 1); if (i < P.length - 1) R.push([lerp(P[i][0], P[i + 1][0], n - i), lerp(P[i][1], P[i + 1][1], n - i)]); return R; }
    function collapse(t) {
      var al = ss(1, 9, t), i;
      g.fillStyle = 'rgba(3,4,6,' + (0.55 * ss(4, 10, t)).toFixed(3) + ')'; g.fillRect(-VW, -VH, VW * 2, VH * 2);
      glow(0, 0, VW * 0.75, AM, 0.34 * al * (0.7 + 0.3 * Math.sin(t * 5)));
      // çatlaklardan bakan ZİFİR
      var ey = win(t, 6.2, 10.4, 0.8, 0.2); if (ey > 0) peek(t, 0, 10, Math.min(VH * 0.34, VW * 0.3), ey, 0);
      if (!calm) for (i = 0; i < 16; i++) { // yırtılma şeritleri
        var st = Math.floor(t * 9), h = rnd(i * 7 + st); if (h > al * 0.55) continue;
        var y = (rnd(i + st * 3) - 0.5) * VH; g.fillStyle = rgba([CY, RD, AM][i % 3], 0.14 + 0.2 * rnd(i + st)); g.fillRect((rnd(st + i * 5) - 0.6) * VW, y, VW * (0.2 + rnd(i) * 0.6), 2 + rnd(i + 2) * 16);
      }
      var M = L({
        tr: ['callahan.exe yanıt vermiyor', 'ÇEKİRDEK PANİĞİ 0x07BE', 'index.html okunamadı', 'S3: erişim reddedildi', 'Yetkisiz süreç: zifir', 'css/style.css bozuldu', 'BELLEK TAŞTI', 'CAL bağlantısı kesiliyor', 'Yedekler siliniyor...', 'root erişimi alındı'],
        en: ['callahan.exe is not responding', 'KERNEL PANIC 0x07BE', 'index.html unreadable', 'S3: access denied', 'Unauthorised process: zifir', 'css/style.css corrupted', 'OUT OF MEMORY', 'CAL link dropping', 'Deleting backups...', 'root access granted']
      });
      for (i = 0; i < 24; i++) {
        var ta = 2.4 + 6.4 * Math.pow(i / 24, 0.6), k = t - ta; if (k < 0) continue;
        var w = Math.min(300, VW * 0.46), x0 = (rnd(i + 60) - 0.5) * (VW - w), y0 = (rnd(i + 80) - 0.5) * (VH - 130), dr = Math.max(0, t - 8.4 - rnd(i) * 1.2); y0 += dr * dr * 420; var sc = 0.85 + 0.15 * out3(k * 6);
        g.save(); g.translate(x0, y0); g.scale(sc, sc); g.rotate(dr * (rnd(i + 2) - 0.5) * 1.6); g.fillStyle = 'rgba(12,14,19,.96)'; g.fillRect(-w / 2, -44, w, 88); g.strokeStyle = rgba(i % 3 ? RD : AM, 0.95); g.lineWidth = 1.4; g.strokeRect(-w / 2, -44, w, 88); g.fillStyle = rgba(i % 3 ? RD : AM, 0.9); g.fillRect(-w / 2, -44, w, 20);
        text(L({ tr: 'KRİTİK HATA', en: 'CRITICAL ERROR' }), -w / 2 + 9, -33, 11, '10,10,12', 1, MONO, 'left', 700); text('×', w / 2 - 12, -33, 14, '10,10,12', 1, MONO, 'center', 700); text(M[i % M.length], -w / 2 + 14, 2, Math.min(14, w / 20), WH, 1, MONO, 'left'); text('pid 1982 · ' + (0xA000 + i * 733).toString(16), -w / 2 + 14, 25, 11, '130,142,160', 1, MONO, 'left'); g.restore();
      }
      var ck = ss(5, 10.2, t); if (ck > 0) { g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; for (i = 0; i < CR.length; i++) { var P = part(CR[i], sat(ck * 1.3 - (i % 2) * 0.25)); line(P, AM, 9, 0.2 * ck); line(P, AM, 3.4, 0.7 * ck); line(P, '255,232,200', 1.3, ck); } g.globalCompositeOperation = 'source-over'; glow(0, 0, 240 * ck, AM, ck); }
    }

    /* ---------- WebGL: hedefler, programlar, geometri ---------- */
    var tier = opts.tier || 1, big32 = false, aniso = null, gl = null, PR = {}, RT = [], sceneT = null, bake = null, page = null, ovT = null, GEO = {}, HDR = null, dead = false, cam = null, M = null;
    var GOLD = [[1, 0.40, 0.065], [1, 0.76, 0.36]], RED = [[1, 0.03, 0.045], [1, 0.26, 0.17]], BLUE = [[0.07, 0.38, 1], [0.55, 0.86, 1]], ICE = [[0.42, 0.66, 1], [1, 1, 1]];
    function mul(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
    function mix3(a, b, k) { return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }
    function prog(vs, fs) {
      var sh = function (ty, src) { var o = gl.createShader(ty); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      var p = gl.createProgram(), u = {}, i, n, q; gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link ' + gl.getProgramInfoLog(p));
      n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (i = 0; i < n; i++) { q = gl.getActiveUniform(p, i); u[q.name.replace('[0]', '')] = { l: gl.getUniformLocation(p, q.name), ty: q.type, n: q.size }; }
      return { p: p, u: u };
    }
    function use(P, o) {
      gl.useProgram(P.p); for (var k in o) { var u = P.u[k], v = o[k]; if (!u) continue;
        if (u.ty === gl.SAMPLER_2D) gl.uniform1i(u.l, v); else if (u.ty === gl.FLOAT_MAT4) gl.uniformMatrix4fv(u.l, false, v); else if (u.ty === gl.FLOAT) { if (u.n > 1) gl.uniform1fv(u.l, v); else gl.uniform1f(u.l, v); }
        else if (u.ty === gl.FLOAT_VEC2) gl.uniform2fv(u.l, v); else if (u.ty === gl.FLOAT_VEC3) gl.uniform3fv(u.l, v); else gl.uniform4fv(u.l, v); }
    }
    function texture(w, h, data) { var x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k[0], k[1]); }); if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, data || gl.UNSIGNED_BYTE, null); return x; }
    function target(w, h, ty) { var o = { w: w, h: h, x: texture(w, h, ty), f: gl.createFramebuffer() }; gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.x, 0); return o; }
    function free(o) { if (o) { gl.deleteTexture(o.x); gl.deleteFramebuffer(o.f); } }
    function into(o) { gl.bindFramebuffer(gl.FRAMEBUFFER, o ? o.f : null); gl.viewport(0, 0, o ? o.w : W, o ? o.h : H); }
    function bindT(x, n) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x); }
    /** n tel × m nokta: her nokta iki kenar; ortak dizinle üçgen şerit */
    function strands(n, m, full) {
      var big = n * m * 2 > 65535, e = full || 0.996, v = new Float32Array(n * m * 6), ix = new (big ? Uint32Array : Uint16Array)(n * (m - 1) * 6), p = 0, q = 0, i, j, b;
      for (i = 0; i < n; i++) for (j = 0; j < m; j++) { v[p++] = i; v[p++] = j / (m - 1) * e; v[p++] = -1; v[p++] = i; v[p++] = j / (m - 1) * e; v[p++] = 1; if (j < m - 1) { b = (i * m + j) * 2; ix[q++] = b; ix[q++] = b + 1; ix[q++] = b + 2; ix[q++] = b + 2; ix[q++] = b + 1; ix[q++] = b + 3; } }
      var o = geo(v, 3, ix, (m - 1) * 6); o.big = big; return o;
    }
    function geo(v, size, ix, per) { var o = { b: gl.createBuffer(), s: size, per: per || 1, n: ix ? ix.length : v.length / size }; gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); if (ix) { o.i = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); } return o; }
    function emit(G, count, ty) { gl.bindBuffer(gl.ARRAY_BUFFER, G.b); gl.vertexAttribPointer(0, G.s, gl.FLOAT, false, 0, 0); var n = count ? Math.min(G.n, count * G.per) : G.n; if (G.i) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G.i); gl.drawElements(gl.TRIANGLES, n, G.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0); } else gl.drawArrays(ty === undefined ? gl.TRIANGLES : ty, 0, n); }
    function quad() { emit(GEO.q); }
    function pageArt() { // sitenin temsili yüzü: parçalar bundan kesilir
      var c = mk(2048, 2048), x = c.getContext('2d'); x.scale(2048 / 1536, 2048 / 960); var i, R = function (a, b, w, h, f, s) { if (f) { x.fillStyle = f; x.fillRect(a, b, w, h); } if (s) { x.strokeStyle = s; x.lineWidth = 2; x.strokeRect(a, b, w, h); } }, T = function (s, a, b, f, col) { x.font = f; x.fillStyle = col; x.fillText(s, a, b); };
      R(0, 0, 1536, 960, '#0a0d12'); R(0, 0, 1536, 74, '#0e1319'); R(0, 73, 1536, 2, '#e5233a'); T('callahan.exe', 56, 47, '700 27px ' + MONO, '#fff');
      L({ tr: ['Ana Sayfa', 'Deneyim', 'Projeler', 'Terminal', 'Eğitim', 'İletişim'], en: ['Home', 'Experience', 'Projects', 'Terminal', 'Education', 'Contact'] }).forEach(function (s, n) { T(s, 620 + n * 146, 46, '500 21px ' + SANS, '#b8c4d4'); });
      T('// callahan.exe', 74, 176, '500 27px ' + MONO, '#ff4a61'); T('Doğukan Özkan', 70, 262, '700 82px ' + SANS, '#fff');
      T(L({ tr: 'Elektrik-Elektronik ve Savunma Sanayii Altyapılı', en: 'Electrical, Electronics and Defence Industry' }), 74, 322, '500 27px ' + SANS, '#aab6c6'); T(L({ tr: 'Bilgisayar Programcılığı Öğrencisi', en: 'Computer Programming Student' }), 74, 360, '500 27px ' + SANS, '#aab6c6');
      R(74, 398, 236, 62, '#d61f36'); T(L({ tr: 'Projeleri İncele', en: 'View Projects' }), 104, 437, '700 23px ' + SANS, '#fff'); R(330, 398, 220, 62, null, '#22d3ee'); T(L({ tr: 'İletişime Geç', en: 'Get in Touch' }), 364, 437, '700 23px ' + SANS, '#22d3ee');
      for (i = 0; i < 6; i++) { x.strokeStyle = i % 2 ? '#22d3ee' : '#e5233a'; x.lineWidth = i === 5 ? 5 : 2.5; x.beginPath(); x.arc(1210, 292, 168 - i * 27, i, i + 5.1); x.stroke(); } x.fillStyle = '#ff4a61'; x.beginPath(); x.arc(1210, 292, 21, 0, TAU); x.fill();
      [['UDEA', 'cobot · PCB · AOI'], ['CS Savunma', 'IPC/WHMA-A-620'], ['Amiral Defence', L({ tr: 'Vitrin proje', en: 'Showcase' })], ['GRID', L({ tr: 'Simülasyon', en: 'Simulation' })]].forEach(function (d, n) { var a = 74 + n * 354; R(a, 520, 326, 170, '#10161e', '#2c3746'); R(a, 520, 326, 5, n % 2 ? '#22d3ee' : '#e5233a'); T(d[0], a + 24, 582, '700 31px ' + SANS, '#fff'); T(d[1], a + 24, 624, '500 20px ' + MONO, '#8fa0b4'); R(a + 24, 648, 210, 8, '#263140'); });
      R(74, 728, 1388, 196, '#06090d', '#2c3746'); T('callahan@callahanos:~$ aws zifir start', 104, 782, '500 25px ' + MONO, '#22d3ee'); T('StartInstances: i-07be52d0a91f4c8e2 (zifir)', 104, 824, '500 22px ' + MONO, '#8fa0b4'); T('stopped -> pending -> running', 104, 862, '500 22px ' + MONO, '#ff4a61'); T('callahan@callahanos:~$ _', 104, 902, '500 25px ' + MONO, '#22d3ee');
      return c;
    }
    function initGL() {
      try {
        var at = { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' };
        gl = glcv.getContext('webgl', at); if (!gl) return;
        var hf = gl.getExtension('OES_texture_half_float'), ok = hf && gl.getExtension('OES_texture_half_float_linear'); gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('WEBGL_color_buffer_float'); HDR = gl.UNSIGNED_BYTE;
        if (ok) { var tt = target(4, 4, hf.HALF_FLOAT_OES); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) HDR = hf.HALF_FLOAT_OES; free(tt); while (gl.getError()) { /* temizle */ } }
        [['cal', strandVS(CAL_S), SFS], ['zif', strandVS(ZIF_S), SFS], ['wav', strandVS(WAV_S), SFS], ['rng', strandVS(RNG_S), SFS], ['sea', strandVS(SEA_S), SFS], ['ult', strandVS(ULT_S), SFS], ['pts', PVS, PFS], ['bake', UVS, BAKE], ['sky', UVS, SKY], ['eye', BVS, EYE], ['ent', BVS, UFS], ['halo', BVS, HALO], ['til', TVS, TFS], ['dn', UVS, DN], ['up', UVS, UP], ['fin', UVS, FIN]].forEach(function (d) { PR[d[0]] = prog(d[1], d[2]); });
        gl.enableVertexAttribArray(0); GEO.q = geo(new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), 2);
        big32 = !!gl.getExtension('OES_element_index_uint'); aniso = gl.getExtension('EXT_texture_filter_anisotropic'); detail();
        var i, j, P = new Float32Array(9000 * 3), Q = []; for (i = 0; i < 9000; i++) P[i * 3] = i; GEO.p = geo(P, 3);
        for (j = 0; j < 9; j++) for (i = 0; i < 14; i++) [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(function (c) { Q.push(i, j, c[0], c[1]); }); GEO.t = geo(new Float32Array(Q), 4);
        page = texture(); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pageArt()); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); ovT = texture();
        glcv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); dead = true; });
      } catch (err) { gl = null; if (window.console) console.warn('[CX:film-gl]', err); }
    }
    /** Ayrıntı kademesi: 2 yoğun teller ve 4K bulutsu, 1 telefon ve zayıf ekran kartı */
    function detail() {
      if (!big32 && tier > 1) tier = 1; [GEO.s, GEO.r, GEO.sea].forEach(function (o) { if (o) { gl.deleteBuffer(o.b); gl.deleteBuffer(o.i); } }); free(bake);
      GEO.s = tier > 1 ? strands(952, 84) : strands(560, 40); GEO.r = strands(26, tier > 1 ? 560 : 260, 1); GEO.sea = strands(110, tier > 1 ? 1100 : 420);
      bake = target(tier > 1 ? 4096 : 2048, tier > 1 ? 2048 : 1024, HDR); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { free(bake); bake = target(2048, 1024); }
      into(bake); gl.disable(gl.BLEND); use(PR.bake, {}); quad();
    }
    function sizeGL() {
      if (!gl || dead) return; free(sceneT); RT.forEach(free); RT = []; sceneT = target(W, H, HDR); var w = W, h = H;
      for (var i = 0; i < 6; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); RT.push(target(w, h, HDR)); }
    }

    /* ---------- Kamera ---------- */
    function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; } function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
    function nrm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } function crs(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; } function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    function look(p, q, fov, roll) {
      var f = nrm(sub(q, p)), x = nrm(crs(f, [Math.sin(roll), Math.cos(roll), 0])), y = crs(x, f), e = 1 / Math.tan(fov / 2), as = W / H, n = 0.05, r = 200, c = (r + n) / (n - r), d = 2 * r * n / (n - r), tx = -dot(x, p), ty = -dot(y, p), tz = dot(f, p);
      M = [x[0] * e / as, y[0] * e, -f[0] * c, f[0], x[1] * e / as, y[1] * e, -f[1] * c, f[1], x[2] * e / as, y[2] * e, -f[2] * c, f[2], tx * e / as, ty * e, tz * c + d, -tz];
      cam = { p: p, x: x, y: y, f: f, fv: [as / e, 1 / e] };
    }
    function screen(p) { var w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; return [(M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12]) / w, (M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13]) / w]; }

    /* ---------- Çizim yardımcıları ---------- */
    function add1() { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); } function over() { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
    function tel(P, G, c, k, wd, o, n) { if (k <= 0.004) return; o.M = M; o.rs = [W / 2, H / 2]; o.t = o.t || T0; o.wd = wd; o.px = Math.max(0.85, H / (tier > 1 ? 1150 : 900)); if (G === GEO.s && (n || 560) > 40) { n = n || 560; if (tier > 1) { n *= 1.7; k *= 0.80; } n = Math.ceil(n * lod); } o.C1 = mul(c[0], k); o.C2 = mul(c[1], k * 1.25); use(P, o); emit(G, n); }
    function dots(k, n, c, g, o) { if (g <= 0.004) return; o.M = M; o.t = T0; o.k = k; o.ph = Math.min(H, W * 1.2); o.as = W / H; o.C1 = c[0]; o.C2 = c[1]; o.g = g; o.O = o.O || [0, 0, 0]; o.v = o.v || [0, 0, 0, 0]; use(PR.pts, o); emit(GEO.p, n, gl.POINTS); }
    function board(P, o, at2, s) { o.M = M; o.O = at2; o.X = mul(cam.x, s); o.Y = mul(cam.y, s); use(P, o); quad(); }
    var T0 = 0, lod = 1;
    function hist(who, t, n) { var a = new Float32Array(n); for (var i = 0; i < n; i++) a[i] = talk(who, t - i / 20); return a; }
    function wave(A, B, c, k, o) { tel(PR.wav, GEO.s, c, k, o.w || 0.012, { A: A, B: B, f: [o.end === undefined ? 1 : o.end, o.amp || 0.2, o.sp || 0.3, 1], hd: o.hard || 0, sd: o.seed || 0 }, o.n || 120); }
    function bolt3(A, B, c, k, seed, w) { w = w || 1; wave(A, B, c, k * 2.4, { w: 0.02 * w, amp: 0.05, sp: 0.02, hard: 1, seed: seed, n: 3 }); wave(A, B, c, k * 0.9, { w: 0.008 * w, amp: 0.25, sp: 0.25, hard: 1.5, seed: seed + 40, n: 9 }); }
    function rings(O, R, c, who, k) { tel(PR.rng, GEO.r, c, k, 0.010, { O: O, R: R, H: hist(who, T0, 32), v: [1.9, 1, 0.5, 0] }); }
    function drawCal(O, R, s) { // s: talk, wild, brk, asm, open, chg, pow, look
      if (s.asm <= 0.01 || s.pow <= 0.004) return; var c = [mix3(GOLD[0], BLUE[0], s.chg * 0.35), mix3(GOLD[1], BLUE[1], s.chg * 0.75)]; if (s.wild > 0) c[0] = mix3(c[0], [1, 0.16, 0.03], 0.55 * s.wild);
      if (s.brk < 1.2) board(PR.eye, { e: [s.open, s.talk, s.chg, s.wild + s.brk * 2], l: s.look || [0, 0], t: T0 % 100, g: s.pow * ss(0.4, 1, s.asm) * (1 - ss(0.1, 1.1, s.brk)) * (1 + s.talk * 0.7) * 0.9 }, O, R * 0.78 * 1.25);
      tel(PR.cal, GEO.s, c, s.pow * (1 + s.wild * 0.5) * 0.92, 0.0085 * R, { O: O, R: R, Z: [1, 1, 1], v: [s.talk, s.wild, s.brk, s.asm] }, s.n || 560);
      dots(2, 150, c, s.pow * 0.8 * s.asm, { O: O, v: [0.5 + s.wild * 2 + s.talk * 0.6, R * 1.05, -1, 0.018] });
    }
    function drawZif(O, R, s) { // s: talk, rage, brk, asm, body, eyes, pow, yaw, look, solid
      if (s.asm <= 0.01 || s.pow <= 0.004) return;
      var sol = (s.solid === undefined ? 1 : s.solid) * ss(0.55, 1, s.asm) * (1 - ss(0, 0.15, s.brk)), sq = 0.55 + 0.45 * Math.cos((s.yaw || 0) * 1.1);
      if (sol > 0.01) { over(); board(PR.ent, { u: [s.pow * (1.5 + s.talk * 0.9), s.crack || 0, T0 % 100, sol], k: [sq, s.talk, s.eyes * (1 - 0.96 * win(T0 % 6.7, 5.9, 6.12, 0.09, 0.09)), ss(0.25, 0.9, s.asm) * 1.08], l: s.look || [0.12 * noise(T0 * 1.3), 0.12 * noise(T0 * 1.1 + 9)] }, O, R * EXT); add1(); }
      tel(PR.zif, GEO.s, RED, s.pow * 1.05, 0.0075 * R, { O: O, R: R, v: [s.talk, s.rage, s.brk, s.asm], bd: s.body, yw: s.yaw || 0 }, s.n || 560);
      if (!s.quiet) dots(2, 110, RED, s.pow * 0.7 * s.asm, { O: O, v: [0.5 + s.rage * 1.6, R * 0.8, -1, 0.016] });
    }

    /* ---------- Yazılar (2D katman, son işlemde karışır) ---------- */
    function tag(s, x, y, size, c, a, al) { text(s, x, y, size, c, a, MONO, al || 'center', 700); }
    function banner(title, line2, c, a, y) {
      if (a <= 0.01) return; var w = Math.min(560, VW * 0.88), h = 116, jx = rnd(Math.floor(T0 * 19)) > 0.86 ? (rnd(Math.floor(T0 * 31)) - 0.5) * 22 : 0; fx.ho = 1;
      g.save(); g.translate(jx, y); g.fillStyle = rgba('6,3,5', 0.62 * a); g.fillRect(-w / 2, -h / 2, w, h); g.strokeStyle = rgba(c, 0.9 * a); g.lineWidth = 1.5; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (k) { line([[k[0] * w / 2, k[1] * (h / 2 - 22)], [k[0] * w / 2, k[1] * h / 2], [k[0] * (w / 2 - 22), k[1] * h / 2]], c, 2.4, a); });
      line([[-w / 2, -h / 2], [w / 2, -h / 2]], c, 0.8, 0.35 * a); line([[-w / 2, h / 2], [w / 2, h / 2]], c, 0.8, 0.35 * a); tag(title, 0, -14, Math.min(38, w / 13.5), '255,240,240', a); tag(line2, 0, 27, Math.min(14, w / 34), c, a * 0.95); g.restore();
    }
    function note2(t, a, b, rows, x, y, c, al) { var k = win(t, a, b, 0.25, 0.4); if (k <= 0) return; fx.ho = 1; rows.forEach(function (r, n) { var m = sat((t - a - n * 0.55) / 0.5), s = r.slice(0, Math.ceil(r.length * m)); tag(s, x, y + n * 23, tall ? 15 : 14, n === rows.length - 1 && r.charAt(0) === '!' ? '255,90,90' : c, k * (n ? 0.85 : 1), al || 'left'); }); }

    /* ---------- Film: çöküşten sonrası ---------- */
    var C = opts.data.cues, LN = {}; lines.forEach(function (l) { LN[l.id] = l.t; });
    function shots() {
      var l = LN, b = C.battle, F = C.fall, S = [
        [C.off, 'M', [0, 0.5, 9.4], [0, 0.25, 8.2]], [C.cal, 'A', [0.5, 0.25, 6.4], [0.15, 0, 4.1]], [l['zifir-01'] - 0.4, 'A', [-1.9, 0.75, 3.7], [-1.5, 0.6, 3.3], 'B'], [l['cal-01'] - 0.3, 'A', [1.1, 0.2, 3.9], [-0.5, 0.05, 3.3]],
        [l['zifir-02'] - 0.15, 'B', [-0.5, -0.3, 4.9], [0.1, -0.15, 3.5]], [l['cal-02'] - 0.3, 'M', [-0.5, 0.35, 8.6], [0.7, 0.2, 7.6]], [C.storm, 'B', [-1.6, -0.7, 3.9], [-0.6, -0.2, 3.1]], [l['cal-03'] - 0.3, 'A', [1.9, 0.6, 3.9], [0.5, 0.1, 4.5]],
        [l['zifir-04'] - 0.25, 'B', [1.0, -2.1, 5.0], [0.2, -1.5, 4.0], [0, -0.75, 0]], [l['cal-04'] - 0.25, 'A', [-0.9, 0.3, 3.4], [0.3, 0.1, 2.9]], [l['zifir-05'] - 0.15, 'B', [0.4, 0.1, 3.0], [0.1, 0, 2.6]], [l['cal-05'] - 0.05, 'M', [-1.6, 0.7, 8.2], [0.5, 0.2, 7.3]],
        [l['zifir-06'] - 0.25, 'B', [-2.0, 0.0, 4.4], [-0.6, 0.1, 3.5]], [l['zifir-06'] + 4.2, 'B', [0.9, -2.6, 8.6], [0.1, -1.6, 7.0], [0, -1.35, 0]], [l['cal-06'] - 0.25, 'A', [0.8, -0.2, 3.1], [0.3, 0, 2.6]], [l['zifir-07'] - 0.3, 'B', [0, 0.02, 2.7], [0, 0, 1.35]],
        [b, 'M', [-3.8, 0.8, 7.6], [-0.4, 0.4, 9]], [b + 4, 'A', [-2.5, 0.9, 3.4], [-1.7, 0.5, 4.2], 'M'], [b + 7, 'M', [0.8, -0.5, 4.8], [-0.6, 0.6, 4.0]], [b + 10.2, 'B', [2.4, 0.5, 5.4], [0.7, -1.2, 6.4], [0, -0.9, 0]], [b + 13.6, 'M', [3.4, 1.4, 8.8], [-1.4, 0.1, 7.2]],
        [F, 'A', [1.1, 0.4, 4.8], [0.3, 0.9, 5.4]], [l['zifir-08'] - 0.3, 'B', [-2.3, -2.0, 5.2], [-1.1, -1.3, 4.3], [0, -0.35, 0]], [l['cal-07'] - 0.25, 'A', [0.6, 0.7, 3.1], [0.1, 0.35, 2.5]], [C.down, 'M', [0, 1.3, 9.6], [0, 0.9, 8.8]],
        [l['zifir-09'] - 0.25, 'B', [-0.6, 0, 3.8], [-0.2, 0, 3.2]], [l['ultron-01'] - 0.35, 'U', [0.4, -3.6, 15.4], [0, -3.3, 17.4], [0, -1.6, 0]], [l['ultron-02'] - 0.25, 'M', [2.4, -0.9, 7.2], [1.5, -0.5, 6.2], [0.3, 0.6, 0]], [C.blast, 'M', [0, 0.2, 9], [0, 0, 8.4]], [C.site, 'P', [1.8, 0.5, 9.4], [0, 0, 6.4]]];
      return S;
    }
    var SHOTS = null;
    function scene(t) {
      T0 = t; var i, h, k, u, U1 = tall, A = U1 ? [0, -1.55, 0] : [-2.7, 0, 0], B = U1 ? [0, 1.55, -0.3] : [2.7, 0.35, -0.2], UL = [0, 3.4, -9], RA = U1 ? 0.82 : 1, RB = U1 ? 0.72 : 0.85;
      var cT = talk('CAL', t), zT = talk('ZİFİR', t), uT = talk('ULTRON', t), l = LN, b = C.battle, F = C.fall, st = calm ? 0.25 : 1;
      var storm = win(t, C.storm, l['cal-03'] + 2, 0.6, 2) + 0.35 * win(t, l['cal-03'] + 2, b, 1, 0.5), war = win(t, b, F + 0.4, 0.5, 1.2), fallen = ss(F, F + 0.25, t), drop = out3((t - F) / 3);
      A = [A[0] + (U1 ? 0 : drop * 0.5), A[1] - drop * (U1 ? 0.35 : 1.15) + Math.sin(t * 0.8) * 0.04, A[2] + drop * 0.6]; B = [B[0], B[1] + Math.sin(t * 0.7 + 2) * 0.05, B[2]];
      // mücadelenin sınırı: 0 CAL'da, 1 ZİFİR'de
      var m = table([[b, 0.12], [b + 1.6, 0.62], [b + 4, 0.5], [b + 6, 0.64], [b + 9, 0.56], [b + 12, 0.42], [b + 15, 0.3], [F - 0.9, 0.12], [F, 0.02]], t) + 0.025 * noise(t * 3) * war;
      // kamera
      if (!SHOTS) SHOTS = shots(); for (i = SHOTS.length - 1; i > 0 && t < SHOTS[i][0]; i--);
      var s = SHOTS[i], en = i < SHOTS.length - 1 ? SHOTS[i + 1][0] : C.back + 1, q = sat((t - s[0]) / (en - s[0])), MID = [0, 0, 0], sj = { A: A, B: B, M: MID, U: UL, P: [0, 0, 0] }[s[1]], zf = U1 ? (s[1] === 'M' ? 1.12 : s[1] === 'P' ? 2.05 : 1.12) : 1; q = lerp(q, q * q * (3 - 2 * q), 0.5);
      var of = mix3(s[2], s[3], q), tg = sj; if (s[4]) tg = s[4] === 'B' ? mix3(A, B, 0.62) : s[4] === 'M' ? mix3(A, B, 0.4) : add(sj, U1 && s[1] !== 'U' ? mul(s[4], 0.8) : s[4]); of = [of[0] * (U1 ? 0.45 : 1), of[1], of[2] * zf];
      var ks = (0.018 * storm + 0.05 * war + 0.13 * win(t, F, F + 1.6, 0.02, 1.5) + 0.12 * win(t, C.blast, C.blast + 2, 0.02, 1.8) + 0.02 * zT * ss(l['zifir-06'], l['zifir-06'] + 1, t) + 0.06 * win(t, C.ultron, C.blast, 2, 0.1)) * st;
      look(add(add(sj, of), [noise(t * 11) * ks, noise(t * 12 + 40) * ks, 0]), add(tg, [noise(t * 0.5) * 0.05 + noise(t * 13 + 9) * ks * 0.6, noise(t * 0.43 + 7) * 0.05 + noise(t * 14 + 70) * ks * 0.6, 0]), U1 ? 1.02 : 0.76, 0.02 * Math.sin(t * 0.31) + noise(t * 9 + 3) * ks * 0.15);

      // ULTRON: önce uzak bir kıpırtı, sonra her yeri kaplayan ışık
      var ue = ss(C.ripple, C.ultron, t) * 0.10 + 0.5 * ss(C.ultron - 0.6, C.ultron + 1.6, t) + 0.6 * ss(C.ultron + 2.5, C.blast, t), blast = t - C.blast, af = blast > 0 ? 1 - ss(0.2, 2.4, blast) : 1, ur = 0.5 + 3.2 * ue + (blast > 0 ? 16 * out3(blast / 1.6) : 0), after = ss(C.blast + 0.8, C.site + 0.6, t);
      // şimşek anları
      var fl = 0, FS2 = [], rate = 2.6, n0 = Math.floor(t * rate); for (i = n0; i > n0 - 2; i--) { var t1 = (i + rnd(i) * 0.5) / rate, ag = t - t1; if (ag < 0 || ag > 0.55 || rnd(i + 7) > 0.35 + 0.6 * Math.max(storm, war)) continue; var sg = Math.max(storm, war * 0.7) * (1 - ag / 0.55) * (ag > 0.09 && ag < 0.15 ? 0.25 : 1); if (sg > 0.02) { FS2.push([i, sg]); fl = Math.max(fl, sg); } }
      var lp = FS2.length ? [rnd(FS2[0][0] + 3) * 1.6 - 0.8, rnd(FS2[0][0] + 5) * 0.9 - 0.1] : [0, 0];

      // ---- gökyüzü
      var up = ss(C.space, C.space + 2, t), lit = 0.9 + 0.2 * ss(C.cal, C.cal + 2.6, t), redK = ss(C.zifir - 1, C.zifir + 1.5, t) * (1 - after), ice = Math.max(after, ss(C.ultron, C.blast, t) * 0.8);
      var N1 = mix3([0.10, 0.20, 0.46], [0.52, 0.055, 0.10], redK * (0.5 + 0.35 * Math.max(war, fallen))), N2 = mix3([0.30, 0.16, 0.40], [0.42, 0.10, 0.14], redK * 0.6); N1 = mix3(N1, [0.18, 0.42, 0.82], ice); N2 = mix3(N2, [0.22, 0.46, 0.72], ice);
      N1 = mix3(N1, [0.46, 0.25, 0.10], 0.35 * lit * (1 - redK) * (1 - ice));
      var dim = up * lit * (1 - 0.72 * win(t, F + 1.5, C.ultron + 0.5, 2.5, 2)); into(sceneT); gl.disable(gl.BLEND); bindT(bake.x, 0);
      use(PR.sky, { s: 0, cx: cam.x, cy: cam.y, cz: cam.f, fv: cam.fv, T1: mul(N1, 1.55), T2: mul(N2, 1.35), pl: nrm(U1 ? [0.25, 0.42, -1] : [0.50, 0.20, -1]), fs: U1 ? 0.13 : 0.15, g: dim * (1 - 0.42 * war), t: t % 1000, L1: [lp[0], lp[1], 0.75, fl * (1.4 - 0.65 * war)], hq: tier > 1 ? 1 : 0 }); quad();
      add1(); dots(0, tier > 1 ? 9000 : 3600, ICE, dim * 0.95, {});
      // ---- şimşekler: arkada, uzakta
      FS2.forEach(function (f) { var j = f[0], x = (rnd(j + 3) * 2 - 1) * 15, z = -13 - rnd(j + 4) * 5, y = 6 + rnd(j + 6) * 3; bolt3([x, y, z], [x + (rnd(j + 8) - 0.5) * 12, -3 + rnd(j + 9) * 5, z + 3], war > 0.5 && j % 2 ? BLUE : [[0.6, 0.35, 0.9], [1, 0.85, 0.95]], f[1] * 2.2, j % 60, 3.2); if (rnd(j + 12) > 0.4) bolt3([x, y, z], [x + (rnd(j + 18) - 0.5) * 16, 1 + rnd(j + 9) * 3, z + 1], [[0.6, 0.35, 0.9], [1, 0.85, 0.95]], f[1] * 1.5, (j + 21) % 60, 2.6); });
      // ---- sitenin parçaları
      var pg = ss(C.site, C.title - 0.6, t), td = win(t, C.title - 0.5, C.back - 1.3, 0.6, 0.9);
      over(); bindT(page, 1); use(PR.til, { M: M, t: t, m: pg, z0: -1.2, s: 1, al: up * (t < C.site ? 0.30 + 0.45 * lit * (1 - ss(F, C.down, t) * 0.5) : 1) * (blast > 0 && t < C.site ? ss(0.8, 2.6, blast) : 1) * (1 - td * 0.93), gw: 0.6 * win(t, C.site, C.title + 0.3, 1.2, 1), T1: t < C.zifir ? [0.9, 0.5, 0.2] : t < C.blast ? [0.9, 0.16, 0.14] : [0.45, 0.75, 1] }); emit(GEO.t); add1();

      // ---- dalga denizi
      var w1 = [0, 0, 0, 0], sk = 0, sc = [GOLD[0], RED[0]], sg2 = 1.5 * ss(C.cal, C.cal + 2, t) * (1 - 0.7 * win(t, C.down - 1, C.ripple + 0.6, 1, 0.6)) * (1 - pg);
      if (t < C.cal + 3.4) w1 = [A[0], A[2], (t - C.cal) * 9, 1.5 * win(t, C.cal, C.cal + 3.4, 0.1, 1.6)];
      else if (t > C.ripple && t < C.blast) { u = (t - C.ripple) % 1.6; w1 = [0, -9, u * 13, (0.7 + ue) * (1 - ss(1, 1.6, u))]; sc = [ICE[0], RED[0]]; sk = 0; sg2 = Math.max(sg2, 0.5 * ss(C.ripple, C.ripple + 0.5, t)); }
      else if (blast >= 0 && blast < 4) { w1 = [0, -9, blast * 16, 2.4 * (1 - ss(2, 4, blast))]; sc = [ICE[0], ICE[1]]; }
      if (blast >= 0) sc = [ICE[0], ICE[1]];
      if (sg2 > 0.01) tel(PR.sea, GEO.sea, sc, sg2, 0.013, { A: A, B: B, HA: t > C.ultron ? hist('ULTRON', t, 41) : hist('CAL', t, 41), HB: hist('ZİFİR', t, 41), q: [1.15, 1.15, war * 0.9 + storm * 0.10, sk], w1: w1, am: 1 });
      dots(1, 420, t > C.blast ? ICE : t > C.zifir ? [GOLD[1], RED[1]] : GOLD, 0.55 * up * lit, {});

      // ---- ULTRON
      if (ue > 0.01 && (blast < 3 || pg > 0)) { var pw = blast < 0 ? (0.35 + 0.65 * ue) * (1 + uT * 0.6) : af, uo = UL, ru = ur * (1 + uT * 0.10);
        if (blast > 0 && t > C.site - 0.6) { pw = 0.42 * ss(C.site - 0.6, C.site + 1.5, t) * (1 + uT * 0.8) * (1 - td * 0.35) * (1 - 0.7 * ss(C.title - 0.5, C.title + 1, t)); ru = U1 ? 2.6 : 3.4; uo = [0, 0.4, -7]; }
        tel(PR.ult, GEO.s, ICE, pw * 0.42, 0.018, { O: uo, v: [1, ru, Math.max(0, ue - 0.4), 0], t: t }); board(PR.halo, { c: mul([0.50, 0.72, 1], pw * 0.8), n: 2.4 }, uo, ru * 3.4); board(PR.halo, { c: mul([1, 1, 1], pw * 1.5), n: 6 }, uo, ru * 1.7);
        dots(2, 700, ICE, pw * 0.8, { O: uo, v: [ru * 1.6, ru * 0.8, -1, 0.035] }); rings(uo, ru * 1.0, ICE, 'ULTRON', 1.6);
        for (i = 0; i < 4; i++) { u = (t * 0.42 + i / 4) % 1; tel(PR.cal, GEO.s, ICE, pw * 1.1 * (1 - u) * ss(0, 0.12, u), 0.022, { O: uo, R: ru * (0.8 + u * 2.4), Z: [1, 1, 0.3], v: [0.35 + uT * 0.6, 0.40, 0, 1], t: t + i * 9 }, 165); } }

      // ---- ZİFİR'in silueti ve gölgeleri
      var za = 0.16 * ss(l['zifir-01'] - 1.2, l['zifir-01'] + 0.4, t) + 0.84 * ss(C.zifir - 1.0, C.zifir + 1.3, t), zb = blast > 0 ? blast * 1.5 : 0, rage = 0.12 + storm * 0.5 + war * 0.7 + 0.5 * win(t, C.ultron, C.blast, 2, 0.1), body = table([[C.zifir + 1, 0.05], [l['zifir-04'] - 1, 0.12], [l['zifir-04'] + 2, 0.72], [l['zifir-06'] + 6, 1]], t);
      if (zb < 1.6) { var arm = Math.max(ss(b + 9.4, b + 12.4, t), 0) * (blast > 0 ? 0 : 1); if (arm > 0) for (i = 0; i < 6; i++) { h = i - 2.5; drawZif([B[0] * 0.75 + h * (U1 ? 0.85 : 1.9), B[1] + 0.5 - Math.abs(h) * 0.12, -4.2 - (i % 3) * 1.3], RB * (0.8 + rnd(i) * 0.25), { talk: zT * 0.5, rage: 0.6, brk: 0, asm: sat(arm * 1.8 - rnd(i + 4) * 0.8), body: 1, eyes: 0.9, pow: 0.75 * (1 - 0.3 * fallen), yaw: -h * 0.12, solid: 0.9, quiet: 1, n: 260 }); }
        drawZif(B, RB, { talk: zT, rage: rage, brk: zb, asm: za, body: body, eyes: ss(C.zifir - 0.3, C.zifir + 0.4, t) * (0.72 + 0.3 * zT + 0.3 * war), crack: ss(C.ultron + 1, C.blast, t), pow: (za < 0.3 ? 0.7 + zT : 1) * (1 - 0.3 * ss(C.ultron + 1, C.blast, t)), yaw: U1 ? 0.12 * Math.sin(t * 0.4) : (s[1] === 'B' ? -0.12 : -0.45) + 0.10 * Math.sin(t * 0.4), look: t > C.ripple ? [-0.5, 0.75] : undefined }); rings([B[0], B[1], B[2] - 0.3], RB * 1.15, RED, 'ZİFİR', 1.5 * (1 - ss(0, 0.3, zb))); }

      // ---- CAL
      var ca = ss(C.cal, C.cal + 2.6, t), co = ss(C.cal + 2.2, C.cal + 2.9, t) * (1 - 0.95 * win(t % 7.3, 4.4, 4.65, 0.11, 0.11)), wild = ss(b, b + 1.4, t) * 0.75 * (1 - fallen) + 0.10 * storm, hurt = 0.12 * win(t, b + 7, F, 2, 0.1), brk = hurt + fallen * (0.28 + 0.12 * ss(F, F + 3, t)) + 1.5 * ss(C.down - 0.9, C.down + 1.6, t), cp = (0.25 + 0.75 * ss(C.cal, C.cal + 0.5, t)) * (1 - 0.62 * fallen * (1 - 0.45 * cT)) * (1 - ss(C.down, C.down + 1.4, t));
      if (fallen > 0) cp *= 0.8 + 0.35 * noise(t * 9);
      if (cp > 0.004) { drawCal(A, RA, { talk: cT, wild: wild, brk: brk, asm: ca, open: fallen ? 0.5 + 0.2 * cT : co, chg: war * (0.65 + 0.35 * Math.sin(t * 5)), pow: cp, look: s[1] === 'A' ? [0.35 * Math.sin(t * 0.6), 0.2 * Math.sin(t * 0.43)] : U1 ? [0, 0.8] : [0.85, 0.1] }); rings([A[0], A[1], A[2] - 0.2], RA, GOLD, 'CAL', 1.5); }
      if (t > C.cal - 0.1 && t < C.cal + 3) { u = t - C.cal; for (i = 0; i < 3; i++) { k = u - i * 0.42; if (k > 0) tel(PR.cal, GEO.s, GOLD, 1.5 * Math.exp(-k * 1.5), 0.012, { O: A, R: 0.3 + k * 6, Z: [1, 0.96, 0.4], v: [0.5, 0.5, 0, 1] }, 170); } board(PR.halo, { c: mul([1, 0.55, 0.2], 1.6 * Math.exp(-u * 1.1)), n: 3 }, A, 3.6); }
      // haber: Muhafızlara giden dalga
      k = win(t, l['cal-03'] + 2.3, l['cal-03'] + 5.4, 0.3, 0.8); if (k > 0) { wave(A, UL, BLUE, k * 0.8, { end: ss(l['cal-03'] + 2.3, l['cal-03'] + 3.6, t), amp: 0.16, sp: 0.12, n: 60, w: 0.008 }); }

      // ---- dalga savaşı
      if (war > 0.01) {
        var X = mix3(A, B, m), dA = nrm(sub(B, A)), a0 = add(A, mul(dA, RA * 0.75)), b0 = add(B, mul(dA, -RB * 0.6)), kk = war * (1 - fallen);
        X[1] += 0.15 * noise(t * 2.1); X[2] += 0.2;
        wave(a0, X, BLUE, kk * 0.75, { amp: 0.17, sp: 0.85, n: 210, w: 0.012 }); wave(a0, X, BLUE, kk * 1.0, { amp: 0.10, sp: 0.30, n: 26, w: 0.026, seed: 3 }); wave(a0, X, GOLD, kk * 0.7, { amp: 0.24, sp: 1.0, n: 46, seed: 7 });
        wave(b0, X, RED, kk * 0.95, { amp: 0.20, sp: 0.95, n: 220, w: 0.013, seed: 11 }); wave(b0, X, RED, kk * 1.3, { amp: 0.12, sp: 0.35, n: 26, w: 0.028, seed: 5 });
        // çarpışma zarı
        var nz = U1 ? [1.25, 0.32, 1] : [0.32, 1.35, 1]; tel(PR.cal, GEO.s, BLUE, kk * 0.7, 0.010, { O: add(X, mul(dA, -0.16)), R: 1.15, Z: nz, v: [0.4, 0.9, 0.05, 1] }, 200); tel(PR.cal, GEO.s, RED, kk * 0.7, 0.010, { O: add(X, mul(dA, 0.16)), R: 1.2, Z: nz, v: [0.5, 1, 0.05, 1], t: t + 40 }, 200);
        board(PR.halo, { c: mul([1, 0.80, 0.86], kk * (0.55 + 0.3 * noise(t * 11))), n: 7 }, X, 2.0); dots(2, 520, [BLUE[1], RED[1]], kk, { O: X, v: [3.4, 0.35, -1, 0.026] });
        for (i = 0; i < 4; i++) { h = Math.floor(t * 9) + i * 13; if (rnd(h) < 0.45) continue; var an = rnd(h + 1) * TAU; bolt3(X, add(X, [Math.cos(an) * 2.4, Math.sin(an) * 1.9, rnd(h + 2) - 0.5]), i % 2 ? BLUE : RED, kk * 0.8, h % 60); }
        // CAL'ı vuran akımlar
        k = kk * ss(b + 3.6, b + 5, t); if (k > 0) for (i = 0; i < 3; i++) { h = Math.floor(t * 7 + i * 0.37) + i * 19; if (rnd(h + 4) < 0.4) continue; bolt3(add(A, [3.2 * (rnd(h) - 0.2), 2.4 * (rnd(h + 1) - 0.4), 0.4]), add(A, [(rnd(h + 2) - 0.5) * RA, (rnd(h + 3) - 0.5) * RA, 0.3]), RED, k * 0.9, (h + 9) % 60); }
      }
      if (fallen > 0 && t < F + 3) { u = t - F; board(PR.halo, { c: mul([1, 0.5, 0.36], 3.2 * Math.exp(-u * 2.4)), n: 3 }, A, 4 + u); dots(2, tier > 1 ? 2600 : 1300, [GOLD[1], RED[0]], 1.5, { O: A, v: [4.6, 0.6, u * 0.75, 0.04] }); }
      if (blast > 0 && blast < 4) dots(2, tier > 1 ? 3400 : 1800, [ICE[1], RED[1]], 1.7, { O: B, v: [9, 0.6, blast * 0.6, 0.05] });

      // ---- son işlem değerleri
      fx.ab = 0.0012 + 0.0010 * war + 0.0016 * storm * fl + 0.006 * win(t, F, F + 1.4, 0.01, 1.3) + 0.006 * win(t, C.blast, C.blast + 2.4, 0.01, 2.2); var ul = ue * af * (t < C.blast + 2.4 ? 1 : 0); fx.bl = 0.62 - 0.22 * war - 0.26 * Math.min(1, ul); fx.ex = 1 - 0.10 * war - 0.16 * Math.min(1, ul);
      fx.gx = (0.55 * win(t, C.error - 0.2, C.error + 1.1, 0.05, 0.6) + 0.35 * win(t, C.storm, C.storm + 0.8, 0.05, 0.4) + 0.5 * win(t, l['cal-02'] - 0.5, l['cal-02'], 0.05, 0.1) * 0 + 0.8 * win(t, F - 0.1, F + 0.7, 0.05, 0.5) + 0.7 * win(t, C.down - 0.4, C.down + 0.9, 0.2, 0.5) + 0.3 * storm * fl + 0.4 * win(t, C.ultron, C.ultron + 0.7, 0.05, 0.4)) * st;
      var hit = function (t2, p, du, a) { var g1 = (t - t2) / du; if (g1 > 0 && g1 < 1) { var q1 = screen(p); fx.sh = [0.5 + q1[0] / 2, 0.5 + q1[1] / 2, g1 * 1.4, a * (1 - g1) * st]; } };
      hit(C.cal, A, 1.6, 0.05); hit(b + 0.1, A, 1.2, 0.07); hit(b + 4.2, A, 1, 0.05); hit(b + 9.2, B, 1.2, 0.06); hit(F, A, 1.7, 0.11); hit(C.ultron, UL, 1.5, 0.07); hit(C.blast, UL, 1.9, 0.14);
      var gs = ue > 0.05 ? [UL, (0.35 + 0.9 * ue) * af] : war > 0.05 ? [mix3(A, B, m), 0.55 * war * (1 - fallen)] : [A, 0.8 * win(t, C.cal, C.cal + 3.4, 0.2, 2.6)], gp = screen(gs[0]); fx.gd = [0.5 + gp[0] / 2, 0.5 + gp[1] / 2, gs[1]];
      fx.fc = [0.95, 0.98, 1]; fx.fl = Math.max(0.10 * fl * fl * st, 0.6 * Math.pow(1 - ss(F, F + 0.4, t), 2) * (t >= F ? 1 : 0) * st, blast > -0.5 ? Math.pow(ss(-0.5, 0.1, blast) * (1 - ss(0.7, 2.9, blast)), 1.6) : 0); if (fallen > 0 && t < F + 1) fx.fc = [1, 0.62, 0.50];
      if (t > C.back - 0.7) fx.fl = Math.max(fx.fl, 0.45 * ss(C.back - 0.7, C.back + 0.1, t));
      fx.fd = t < C.space ? 0 : ss(C.space, C.space + 0.8, t) * (1 - 0.9 * win(t, C.cal - 0.22, C.cal + 0.05, 0.02, 0.04)); fx.bar = tall ? 0 : 0.075 * (1 - ss(C.back - 1.4, C.back - 0.3, t));

      // ---- yazılar
      banner(L({ tr: 'BAĞLANTI HATASI', en: 'CONNECTION ERROR' }), L({ tr: 'callahan.exe · ana sistem yanıt vermiyor', en: 'callahan.exe · main system not responding' }), '255,70,84', win(t, C.error, C.cal - 0.35, 0.05, 0.25) * (t < C.error + 0.7 && rnd(Math.floor(t * 21)) < 0.35 ? 0.2 : 1), 0);
      var lx = U1 ? -VW * 0.44 : -VW * 0.45, ly = U1 ? -VH * 0.36 : -VH * 0.36;
      note2(t, C.cal + 2.4, l['zifir-01'] - 0.4, L({ tr: ['CAL ÇEVRİMİÇİ', 'yedek çekirdek: aktif'], en: ['CAL ONLINE', 'backup core: active'] }), lx, ly, '255,190,110');
      note2(t, l['cal-03'], l['cal-03'] + 5.4, L({ tr: ['GÜVENLİK PROTOKOLÜ BAŞLATILDI', 'Muhafızlara haber gönderiliyor...', 'sinyal: yolda'], en: ['SECURITY PROTOCOL STARTED', 'Sending word to the Guardians...', 'signal: in transit'] }), lx, ly, '255,190,110');
      note2(t, l['cal-04'], l['cal-04'] + 4.4, L({ tr: ['ana sistem: bağlanıyor...', '! ERİŞİM REDDEDİLDİ'], en: ['main system: connecting...', '! ACCESS DENIED'] }), lx, ly, '255,190,110');
      note2(t, F + 1, C.down - 0.4, L({ tr: ['CAL ÇEKİRDEK: %3', 'sinyal: ULAŞTI'], en: ['CAL CORE: 3%', 'signal: DELIVERED'] }), lx, ly, '255,150,110');
      if (td > 0) { fx.ho = 1; k = ss(C.title - 0.3, C.title + 0.5, t); h = Math.min(74, VW / 10.5); g.save(); g.scale(1 + (1 - k) * 0.12, 1 + (1 - k) * 0.12); text('ULTRON DEVREDE', 0, -h * 0.42, h, '255,255,255', td, SANS, 'center', 700); g.restore();
        text(L({ tr: 'SİSTEM TEMİZLENDİ', en: 'ULTRON ONLINE · SYSTEM CLEANSED' }), 0, h * 0.62, L({ tr: h * 0.46, en: h * 0.34 }), '150,205,255', td * ss(C.title + 0.6, C.title + 1.3, t), MONO, 'center', 700); line([[-VW * 0.3 * k, h * 0.1 + 6], [VW * 0.3 * k, h * 0.1 + 6]], '170,215,255', 1.6, td * 0.8); }
    }
    function post(t) {
      var i, a; gl.disable(gl.BLEND); for (i = 0; i < 6; i++) { a = i ? RT[i - 1] : sceneT; into(RT[i]); bindT(a.x, 0); use(PR.dn, { s: 0, p: [0.5 / a.w * 1.9, 0.5 / a.h * 1.9], th: i ? 0 : 1 }); quad(); }
      add1(); for (i = 5; i > 0; i--) { into(RT[i - 1]); bindT(RT[i].x, 0); use(PR.up, { s: 0, p: [1 / RT[i].w, 1 / RT[i].h], g: 0.62 }); quad(); }
      gl.disable(gl.BLEND); into(null); if (fx.ho) { bindT(ovT, 2); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); }
      bindT(sceneT.x, 0); bindT(RT[0].x, 1); bindT(ovT, 2); use(PR.fin, { s: 0, b: 1, o: 2, t: t % 10, ab: fx.ab, bl: fx.bl, fl: fx.fl, fd: fx.fd, ba: fx.bar, gr: fx.gr, as: W / H, gx: fx.gx, ho: fx.ho, ex: fx.ex, sh: fx.sh, fc: fx.fc, gd: fx.gd }); quad();
    }
    /** WebGL yoksa: aynı hikâyenin sade 2D anlatımı */
    function plain(t) {
      var i, A = tall ? [0, VH * 0.2] : [-VW * 0.26, 0], B = tall ? [0, -VH * 0.2] : [VW * 0.26, -20], c = talk('CAL', t), z = talk('ZİFİR', t), b = C.battle, F = C.fall, R = tall ? 90 : 110; g.fillStyle = '#04060b'; g.fillRect(-VW, -VH, VW * 2, VH * 2); if (t < C.space) return;
      for (i = 0; i < 260; i++) { g.fillStyle = rgba(WH, 0.2 + 0.6 * rnd(i + 3)); g.fillRect((rnd(i) - 0.5) * VW, (rnd(i + 1.5) - 0.5) * VH, 1.6, 1.6); }
      var circ = function (p, r, col, a, tk) { g.strokeStyle = rgba(col, a); g.lineWidth = 2; for (var n = 0; n < 5; n++) { g.beginPath(); for (var j = 0; j <= 90; j++) { var an = j / 90 * TAU, q = r * (0.4 + n * 0.17) * (1 + tk * 0.16 * Math.sin(an * 9 + t * 12 + n)); g[j ? 'lineTo' : 'moveTo'](p[0] + Math.cos(an) * q, p[1] + Math.sin(an) * q); } g.stroke(); } glow(p[0], p[1], r * 2.2, col, 0.5 * a); };
      if (t > C.cal && t < C.down) circ(A, R, '255,150,50', t > F ? 0.35 : 1, c + (t > b ? 0.8 : 0));
      if (t > C.zifir && t < C.blast) { for (i = 0; i < 4; i++) line([[B[0], B[1] - R * (1 + i * 0.09)], [B[0] + R * (0.9 + i * 0.09), B[1] + R * 0.6], [B[0] - R * (0.9 + i * 0.09), B[1] + R * 0.6], [B[0], B[1] - R * (1 + i * 0.09)]], '255,40,50', 2, 1 - i * 0.2); circ(B, R * (0.3 + z * 0.1), '255,60,60', 1, z); }
      if (t > b && t < F) for (i = 0; i < 26; i++) { var P = [], m = lerp(0.6, 0.1, ss(b, F, t)); for (var j = 0; j <= 40; j++) { var f = j / 40; P.push([lerp(A[0], B[0], f), lerp(A[1], B[1], f) + Math.sin(f * 14 - t * 9 + i) * 60 * Math.sin(f * Math.PI) * rnd(i)]); } var cut = Math.max(1, Math.round(40 * m)); line(P.slice(0, cut + 1), '70,150,255', 1.6, 0.6); line(P.slice(cut), '255,40,50', 1.6, 0.6); }
      var ue = ss(C.ripple, C.blast, t); if (ue > 0) glow(0, -VH * 0.2, VW * (0.1 + ue * 0.9), WH, ue * (1 - ss(C.blast + 1, C.site, t) * 0.7)); fx.fl = win(t, C.blast - 0.3, C.site, 0.4, 2);
      if (t > C.error && t < C.cal - 0.3) text(L({ tr: 'BAĞLANTI HATASI', en: 'CONNECTION ERROR' }), 0, 0, 36, '255,80,90', 1, MONO, 'center', 700);
      if (t > C.title && t < C.back) { text('ULTRON DEVREDE', 0, -26, Math.min(70, VW / 11), WH, 1, SANS, 'center', 700); text(L({ tr: 'SİSTEM TEMİZLENDİ', en: 'SYSTEM CLEANSED' }), 0, 40, Math.min(32, VW / 20), '150,205,255', 1, MONO, 'center', 700); }
    }
    initGL();
    var warm = false;

    return {
      /** q: kalite (1 tam); yavaş cihazda tel sayısı da azalır */
      size: function (w, h, q) { lod = q >= 0.95 ? 1 : q > 0.6 ? 0.7 : 0.45; W = w; H = h; cv.width = w; cv.height = h; glcv.width = w; glcv.height = h; tall = w / h < 1; U = tall ? w / 620 : Math.min(h / 720, w / 1080); VW = w / U; VH = h / U; try { sizeGL(); } catch (e) { gl = null; } },
      /** t anındaki kareyi çizer. true dönerse WebGL katmanı, false ise saydam 2D katman gösterilir. */
      frame: function (t) {
        fx = { ab: 0.0016, bl: 0.7, fl: 0, fd: 1, sh: [0.5, 0.5, 0, 0], bar: tall ? 0 : 0.075, gr: 0.020, gx: 0, ho: 0, ex: 1, fc: [1, 1, 1], gd: [0, 0, 0] };
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.setTransform(U, 0, 0, U, W / 2, H / 2);
        if (t < C.off) {
          if (gl && !dead && !warm && t > 0.3) { warm = true; scene(C.battle + 6); post(0); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(U, 0, 0, U, W / 2, H / 2); fx.ho = 0; } // ilk kare takılmasın diye önceden derlet
          collapse(t); return false;
        }
        if (gl && !dead) { scene(t); post(t); return true; }
        plain(t); g.setTransform(1, 0, 0, 1, 0, 0); if (fx.fl > 0) { g.fillStyle = 'rgba(240,248,255,' + Math.min(1, fx.fl) + ')'; g.fillRect(0, 0, W, H); }
        return false;
      },
      /** Ağır bir sahneyi ekrana göstermeden çizip süresini (ms) ölçer */
      bench: function () { if (!gl || dead) return 0; var a = performance.now(), px = new Uint8Array(4); scene(C.battle + 8); post(0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); return performance.now() - a; },
      detail: function (n) { if (gl && !dead && n !== tier) { tier = n; detail(); } },
      destroy: function () { try { if (head) head.kill(); var e = gl && gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } catch (x) { /* yoksay */ } gl = null; }
    };
  };
})();
