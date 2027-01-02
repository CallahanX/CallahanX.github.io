/* ==========================================================
   CALLAHAN // nano-zemin.js — Canlı nano yüzey
   Sayfadaki kartların zemini: her kart altıgen nano plakalardan
   örülür. Plakalar gözdeki ve sürüdeki metalle aynı ışığı yansıtır,
   kaydırdıkça parıltı üzerlerinden geçer, imleç ya da parmak
   yaklaşınca aralarındaki ışık uyanır, basılınca dalga yayılır.
   - Tek tuval, içeriğin altında ve uzay sahnesinin üstünde durur
   - Yalnızca bir şey değişince çizer; sayfa dururken döngü yoktur
   - WebGL 2 yoksa ya da cihaz zayıfsa kurulmaz: kartlar css/nano.css
     içindeki hazır dokuyla aynı görünümü alır
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.register || !CX.nanoEnv) return;

  /* Yüzey listesi: seçici → köşe kesikleri (sol üst, sağ üst, sağ alt, sol alt) ve ton (0 camgöbeği, 1 kırmızı) */
  var LISTE = [
    ['.prose, .legal-doc > .legal-sec', [18, 4, 18, 4], 0],   // içindeki tablolar sonra çizilir, üstte kalır
    ['.pf-bag a, .pf-bag #cal-ask', [12, 3, 12, 3], 0],
    ['.upd-film, .showcase', [20, 4, 20, 4], 1],
    ['.card, .upd-list, .brief, .matrix, .gp-table, .legal-note, .legal-table-wrap, .li-cta', [18, 4, 18, 4], 0],
    ['.article-card', [18, 4, 18, 4], 1],
    ['.method-steps', [18, 4, 0, 0], 1], ['.method-panel', [0, 0, 18, 4], 1],
    ['.gp-nav', [14, 4, 14, 4], 1],
    ['.form-shell', [20, 4, 20, 4], 1], ['.contact-side', [18, 4, 18, 4], 0],
    ['[data-nano-yuzey]', [18, 4, 18, 4], 0]
  ];
  var EN = 16, S3 = Math.sqrt(3), F = 16, PAY = 150, MAX = 64;   // plaka eni (px), karta düşen sayı, tuvalin alt ve üst payı, en çok kart

  var VS = ['#version 300 es', 'precision highp float;',
    'layout(location=0) in vec2 q;layout(location=1) in vec4 a0;layout(location=2) in vec4 a1;layout(location=3) in vec4 a2;layout(location=4) in vec4 a3;',
    'uniform vec2 uV;uniform float uPay;out vec2 vP;flat out vec2 vW;flat out vec4 vC,vO,vT;flat out vec2 vS;',
    'void main(){vec2 k=vec2(34.);vP=mix(-k,a0.zw+k,q);vW=a0.zw;vC=a1;vO=a2;vT=a3;vS=a0.xy;',
    '  vec2 s=(a0.xy+vP+vec2(0.,uPay))/vec2(uV.x,uV.y+2.*uPay)*2.-1.;gl_Position=vec4(s.x,-s.y,0,1);}'].join('\n');

  function fs() {
    return ['#version 300 es', 'precision highp float;',
      'in vec2 vP;flat in vec2 vW,vS;flat in vec4 vC,vO,vT;out vec4 o;',
      'uniform vec2 uV;uniform vec3 uM;uniform vec4 uD[4];uniform float uPx,uEn,uY;',
      CX.nanoEnv,
      'float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}',
      'vec4 hx(vec2 p){const vec2 s=vec2(1.,1.7320508);vec4 c=floor(vec4(p,p-vec2(.5,.8660254))/s.xyxy)+.5;vec4 h=vec4(p-c.xy*s,p-(c.zw+.5)*s);return dot(h.xy,h.xy)<dot(h.zw,h.zw)?vec4(h.xy,c.xy):vec4(h.zw,c.zw+.5);}',
      // kutunun dış çizgisine uzaklık (içeride eksi); köşeler kesiktir
      'float kutu(vec2 p,vec2 w,vec4 c){vec2 m=p-w*.5,q=abs(m)-w*.5;float e=m.y<0.?(m.x<0.?c.x:c.y):(m.x<0.?c.w:c.z);float d=length(max(q,0.))+min(max(q.x,q.y),0.);return max(d,(q.x+q.y+e)*.7071068);}',
      'vec3 ton(vec3 m){m=clamp(m*(2.51*m+.03)/(m*(2.43*m+.59)+.14),0.,1.);return pow(m,vec3(.4545));}',
      // fotoğrafı çevreleyen çelik halka: CAL'ın gözündekiyle aynı; sayfa kaydıkça döner
      'void halka(){vec2 c=vP-vW*.5;float r=length(c),R=vW.x*.5,g=R*.088,tt=(r-R+g*.55)/(g*.5);vec2 d=c/max(r,1.);float n=24.,u=(atan(d.y,d.x)+uY*.0016)/6.2831853*n,id=floor(u),f=fract(u)-.5,yay=6.2831853*R/n;',
      '  float cik=length(c-vec2(-R,0.)),k=vO.z>9e8?1.:smoothstep(0.,40.,vO.z-h1(vec2(id,3.))*60.-abs(mod(id+n*.5,n)-n*.5)*12.);',
      '  float kap=smoothstep(1.,1.-2./(g*.5)/uPx*1.2,abs(tt))*smoothstep(.5,.5-1.6/yay/uPx*1.5,abs(f)+.9/yay)*k;float isik=step(mod(id,8.),.5);',
      '  float yan=smoothstep(.38,.5,abs(f))*sign(f);vec3 N=normalize(vec3(d*tt*.95+vec2(-d.y,d.x)*yan*.7,.8));N.y=-N.y;vec2 sc=vS+vP,mv=uM.xy-sc;vec3 L=vec3(mv.x,-mv.y,80.);float La=uM.z/(1.+dot(L,L)/16000.);',
      '  vec3 m=ortam(reflect(vec3(0,0,-1),N))*.9+vec3(.008,.010,.014)+vec3(.9,.96,1.05)*La*.16*max(dot(N,normalize(L)),0.);float ic=smoothstep(.42,.2,abs(tt))*smoothstep(.40,.30,abs(f));',
      '  m=mix(m,vec3(1.,.07,.11)*.85,ic*isik);m*=mix(1.,.14,smoothstep(.16,.06,abs(tt+.30))*(1.-isik));float yar=smoothstep(1.6,.3,abs(r-R+g*1.35))*k;float A=max(kap,yar*.55);m=mix(vec3(.03,.60,.78)*.5,m,kap);',
      '  o=vec4(ton(m)*A,A+.45*exp(-max(r-R,0.)/8.)*step(R,r)*k*(1.-A));}',
      // kenar hattı: CAL'ın gözünün üstünde kalan kısım örülü, altı henüz dağınık plakalar
      'void omurga(){vec2 p=vP;float en=9.;vec2 gp=vec2(p.x-vW.x*.5,p.y)/en;vec4 g=hx(gp);vec2 mer=p-g.xy*en;float rn=h1(g.zw+3.),rn2=h1(g.zw*1.7+9.),xx=abs(mer.x-vW.x*.5),sy=vS.y+mer.y;',
      '  float oran=clamp((vO.y-sy)/70.+.5-rn*.4,0.,1.),dolu=step(xx,en*.6)+step(xx,en*1.6)*step(.72,h1(vec2(floor(mer.y/en/5.),1.))),daginik=step(xx,en*1.1)*step(rn,.16);float t=mix(daginik*.75,min(dolu,1.),oran);if(t<.01){o=vec4(0);return;}',
      '  vec2 l=g.xy;float ac=(1.-oran)*(.6+rn2*.7),ax=rn2*6.28;vec2 k=vec2(cos(ax),sin(ax));l+=k*dot(l,k)*(1./max(cos(ac),.1)-1.);vec2 a=abs(l);float d=max(dot(a,vec2(.5,.8660254)),a.x)*2.,px=2./(en*uPx),b=.93*t,pl=smoothstep(b+px*.6,b-px*.6,d);',
      '  vec2 yon=a.x>dot(a,vec2(.5,.8660254))?vec2(sign(l.x),0.):vec2(sign(l.x)*.5,sign(l.y)*.8660254);float pah=smoothstep(b-.3,b-.04,d);vec3 N=normalize(vec3((vec2(rn,rn2)-.5)*.3+yon*pah*.7+k*sin(ac)*.7,1.));N.y=-N.y;',
      '  vec2 sv=(vS+p-uV*.5)/uV.y;vec3 m=ortam(reflect(-normalize(vec3(-sv.x*.4,sv.y*.9,1.)),N))*.42+vec3(.008,.010,.013);float uc=exp(-abs(vO.y-sy)/46.),no=step(h1(vec2(floor(mer.y/en/9.),5.)),.35)*step(xx,en*.3)*oran;',
      '  vec3 ren=vec3(.03,.60,.78);m+=ren*(uc*.35*pah+no*.28);float sonu=smoothstep(0.,60.,p.y)*smoothstep(0.,60.,vW.y-p.y);float A=pl*sonu*mix(.55,.95,oran);o=vec4(ton(m)*A,A);}',
      'void main(){if(vT.z>1.5){omurga();return;}if(vT.z>.5){halka();return;}',
      '  vec2 p=vP,w=vW;float e=kutu(p,w,vC);',
      // plaka: ızgara kartın ortasına oturur
      '  vec2 gp=(p-w*.5)/uEn;vec4 g=hx(gp);vec2 mer=p-g.xy*uEn;float rn=h1(g.zw+vT.y*17.),rn2=h1(g.zw*1.7+vT.y*5.+9.);',
      '  float em=kutu(mer,w,vC);',
      // kurulma: cephe plakaya varınca plaka dönerek yerine oturur
      '  float t=vO.z>9e8?1.:clamp((vO.z-length(mer-vO.xy)-rn*vO.w*.8)/max(vO.w,1.),0.,1.);',
      // köşelerden taşan plakalar: malzeme kartın dışına doğru büyür
      '  float kTL=length(mer-vec2(vC.x*.4)),kBR=length(mer-w+vec2(vC.z*.4)),yakin=min(vC.x>8.?kTL:1e3,vC.z>8.?kBR:1e3);',
      '  bool dis=e>0.;if(dis){float buyu=em>26.?0.:smoothstep(0.,.18,exp(-yakin/15.)*1.25-rn*.62);t*=buyu;}',
      '  vec2 sc=vS+mer;float dal=0.,dt;vec2 dy=vec2(0);',
      '  for(int i=0;i<4;i++){if(uD[i].w<=0.)continue;vec2 v=sc-uD[i].xy;float l=length(v);dt=(l-uD[i].z)/24.;float k=exp(-dt*dt)*uD[i].w;dal+=k;dy+=v/max(l,1.)*k;}',
      '  vec2 mv=uM.xy-sc;float md=length(mv),ma=uM.z*exp(-md*md/9000.),mi=uM.z*exp(-md*md/38000.);',
      '  vec2 eg=(vec2(rn,rn2)-.5)*.10+dy*.55+mv/max(md,1.)*ma*.10;',
      '  float ac=(1.-t)*1.45,ax=rn2*6.28;vec2 l=g.xy;if(t<1.){vec2 k=vec2(cos(ax),sin(ax));float u=dot(l,k);l+=k*u*(1./max(cos(ac),.06)-1.);eg+=k*sin(ac)*.9;}',
      '  vec2 a=abs(l);float d=max(dot(a,vec2(.5,.8660254)),a.x)*2.;',
      '  float boy=(.955-.10*min(dal,1.))*smoothstep(0.,.45,t),px=2./(uEn*uPx);float pl=smoothstep(boy+px*.6,boy-px*.6,d);',
      // plakanın altı yüzlü pahı
      '  vec2 yon=a.x>dot(a,vec2(.5,.8660254))?vec2(sign(l.x),0.):vec2(sign(l.x)*.5,sign(l.y)*.8660254);float pah=smoothstep(boy-.20,boy-.03,d);',
      '  float sak=mix(1.,.30,smoothstep(6.,84.,-e));vec3 N=normalize(vec3(eg*mix(.6,1.,sak)+yon*pah*.56*mix(.55,1.,sak),1.));N.y=-N.y;',
      '  vec2 sv=(vS+p-uV*.5)/uV.y;vec3 V=normalize(vec3(-sv.x*.55,sv.y*.75,1.)),r=reflect(-V,N);',
      '  vec3 ren=mix(vec3(.03,.60,.78),vec3(1.,.07,.11),vT.x),m=ortam(r)*mix(.10+.12*rn*rn*sak,.040*(.12+.88*sak),pah)+vec3(.0022,.0027,.0038)*(.5+1.5*rn2*rn2);',
      '  float ser=r.y*.72+r.x*.42;m+=vec3(.95,1.,1.12)*(.024*exp(-pow((ser-.30)/.10,2.))+.010*exp(-pow((ser+.26)/.07,2.)))*mix(.5,.35+rn,sak);',
      // imlecin ışığı
      '  vec3 L=vec3(mv.x,-mv.y,95.);float La=uM.z/(1.+dot(L,L)/16000.);L=normalize(L);m+=vec3(.9,.96,1.05)*La*(.020*max(dot(N,L),0.)+.085*pow(max(dot(r,L),0.),22.));',
      // plakaların arasındaki ışık
      '  float ara=1.-pl;float kv=exp(-min(kTL,kBR)/70.);float isi=(mi*.24+kv*.09+.008)*sak+min(dal,1.4)*.6+(1.-t)*step(.001,t)*.9;',
      '  m=mix(m*pl,m*(1.-sak)*.45+ren*isi,ara*smoothstep(0.,.3,t));m+=ren*(pah*pl*(isi*.16)+(1.-t)*.05);',
      // kenar: tornalanmış çelik çerçeve ve ince ışık hattı
      '  float ic=smoothstep(.6,-.6,e),kur=smoothstep(.15,.8,t);',
      '  {float h=1.2;vec2 n2=vec2(kutu(p+vec2(h,0.),w,vC)-kutu(p-vec2(h,0.),w,vC),kutu(p+vec2(0.,h),w,vC)-kutu(p-vec2(0.,h),w,vC));n2/=max(length(n2),1e-3);',
      '   float cer=smoothstep(-3.1,-2.3,e);vec3 Nc=normalize(vec3(n2.x,-n2.y,.55+1.1*smoothstep(-.4,-2.6,e)));vec3 mc=ortam(reflect(-V,Nc))*.85+vec3(.010,.012,.016)+vec3(.9,.96,1.05)*La*.10*max(dot(Nc,L),0.);',
      '   if(!dis)m=mix(m,mc,cer*kur);float oy=smoothstep(1.5,.4,abs(e+4.2));if(!dis)m=mix(m,m*.25,oy*kur);',
      '   float hat=smoothstep(1.1,.2,abs(e+4.2));float tl=exp(-length(p-vec2(vC.x*.5))/58.),br=exp(-length(p-w+vec2(vC.z*.5))/58.);',
      '   m+=(vec3(1.,.07,.11)*tl*step(8.,vC.x)+vec3(.03,.60,.78)*br*step(8.,vC.z)+ren*(mi*.5+dal*.6))*hat*kur*.95*float(!dis);}',
      '  m=ton(m);',
      // dışarı taşan plakalar kenarda kesilmez; içeridekiler çerçeveyle sınırlanır
      '  float A=dis?pl*step(.01,t)*.96*(1.-ic):ic*mix(pl*smoothstep(0.,.3,t),1.,smoothstep(.55,1.,t))*vT.w;',
      '  float go=e>0.?.40*exp(-e/9.)*smoothstep(.2,1.,vO.z>9e8?1.:clamp((vO.z-length(p-vO.xy))/max(vO.w,1.),0.,1.)):0.;',
      '  o=vec4(m*A,A+go*(1.-A));}'].join('\n');
  }

  var kat = null, cv = null, gl = null, prog = null, U = {}, vb = null, buf = new Float32Array(MAX * F);
  var yuz = [], acik = false, film = false, bozuk = false, raf = 0, son = 0, W = 0, H = 0, dpr = 1, boyH = 0;
  var goz = null, ciz2 = false, fare = { x: -999, y: -999, g: 0, hedef: 0, t: 0, dok: false }, dalga = [], is = [], ro = null, ekran = {};

  function lvl() { return CX.kalite ? CX.kalite() : 0; }
  function kurGl() {
    prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs()]].forEach(function (d) { var s = gl.createShader(d[0]); gl.shaderSource(s, d[1]); gl.compileShader(s); gl.attachShader(prog, s); });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { if (window.console) console.warn('[CX:zemin]', gl.getProgramInfoLog(prog), gl.getAttachedShaders(prog).map(function (s) { return gl.getShaderInfoLog(s); }).join('|')); return false; }
    ['uV', 'uPay', 'uM', 'uD', 'uPx', 'uEn', 'uY'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
    for (var i = 1; i < 5; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, F * 4, (i - 1) * 16); gl.vertexAttribDivisor(i, 1); }
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return true;
  }
  function tuval() {
    if (gl) return true;
    if (bozuk) return false;
    kat = CX.el('div', { class: 'nano-kat', 'aria-hidden': 'true' }, [cv = CX.el('canvas')]);
    try { gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false }); } catch (e) { gl = null; }
    if (!gl || !kurGl()) { gl = null; bozuk = true; return false; }
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); bozuk = true; ayar(); });
    cv.addEventListener('webglcontextrestored', function () { bozuk = !kurGl(); W = 0; ayar(); });
    document.body.appendChild(kat);
    return true;
  }

  /* ---------- Yüzeyler ---------- */
  function topla() {
    var eski = yuz; yuz = [];
    LISTE.forEach(function (l) {
      CX.$$(l[0]).forEach(function (el) {
        if (el.closest('.cal-panel, .term-win, .legal-modal, .drawer, .palette') || yuz.some(function (y) { return y.el === el; })) return;
        var v = eski.filter(function (y) { return y.el === el; })[0];
        yuz.push(v || { el: el, k: l[1], ton: l[2], tohum: (yuz.length * 7.31) % 11, ox: 0, oy: 0, rv: Infinity, yum: 70, gizli: null, bek: el.closest('.reveal') });
        if (!v && ro) ro.observe(el);
      });
    });
    [['.pf-halka', 1], ['.nano-omurga', 2]].forEach(function (l) { CX.$$(l[0]).forEach(function (el) { var v = eski.filter(function (y) { return y.el === el; })[0]; yuz.unshift(v || { el: el, k: [0, 0, 0, 0], ton: 0, tohum: 1, ox: 0, oy: 0, rv: Infinity, yum: 60, tur: l[1] }); }); });
    yuz.forEach(function (y) { if (!y.tur) y.el.classList.add('nano-y'); });
    ciz();
  }

  /* ---------- Kenar hattı: gözün durduğu hizada ilerler ---------- */
  function omurgaYer(s, r) {
    if (!goz) goz = CX.$('#sensor-wrap');
    if (!goz || goz.getAttribute('data-where') === 'mobile' || W < 1264) return false;
    var g = goz.getAttribute('data-where') === 'side' ? goz.getBoundingClientRect() : null;
    if (g && g.width) { s.gx = g.left + g.width / 2; s.gy = g.top + g.height / 2; }
    if (!s.gx) return false;
    s.ox = 0; s.oy = s.gy; s.el.style.left = (s.gx - r.width / 2).toFixed(1) + 'px'; return Math.abs(r.left + r.width / 2 - s.gx) < 3 || (ciz2 = true);
  }

  /* ---------- Çizim ---------- */
  function kare(now) {
    raf = 0; if (!acik || film) return;
    var dt = Math.min(.05, (now - son) / 1000 || .016), surer = false, i, n = 0; son = now;
    var w = document.documentElement.clientWidth, h = window.innerHeight, y = window.scrollY, k = lvl();
    dpr = Math.min(window.devicePixelRatio || 1, [2, 1.5, 1.25][k] || 1.25);
    if (w !== W || h !== H || cv.width !== Math.round(w * dpr)) { W = w; H = h; cv.width = Math.round(W * dpr); cv.height = Math.round((H + 2 * PAY) * dpr); cv.style.width = W + 'px'; cv.style.height = (H + 2 * PAY) + 'px'; }
    // tuval sayfayla birlikte kayar: iki kare arasında tarayıcı onu kartlarla aynı anda taşır
    cv.style.transform = 'translate3d(0,' + (y - PAY).toFixed(2) + 'px,0)';
    is = is.filter(function (f) { return f(now, dt) !== false; }); if (is.length) surer = true;
    fare.g += (fare.hedef - fare.g) * (1 - Math.exp(-dt * (fare.hedef ? 9 : 4))); if (Math.abs(fare.hedef - fare.g) > .004) surer = true; else fare.g = fare.hedef;
    var ilk = now < 4000 && document.documentElement.classList.contains('nano-ilk');   // açılışta kartlar kurulana kadar zemin de bekler
    for (i = 0; i < yuz.length && n < MAX && !ilk; i++) {
      var s = yuz[i]; if (s.bek) { if (!s.bek.classList.contains('in')) continue; s.bek = null; }
      if (s.rv <= 0) continue;
      var r = s.el.getBoundingClientRect(); if (!r.width || r.bottom < -PAY - 40 || r.top > H + PAY + 40) continue;
      if (s.tur === 2) { if (!omurgaYer(s, r)) continue; }
      var j = n * F, ks = s.k, kk = r.width < 300 && ks[0] > 14 ? .75 : 1;
      buf[j] = r.left; buf[j + 1] = r.top; buf[j + 2] = r.width; buf[j + 3] = r.height;
      buf[j + 4] = ks[0] * kk; buf[j + 5] = ks[1]; buf[j + 6] = ks[2] * kk; buf[j + 7] = ks[3];
      buf[j + 8] = s.ox; buf[j + 9] = s.oy; buf[j + 10] = s.rv === Infinity ? 1e9 : s.rv; buf[j + 11] = s.yum;
      buf[j + 12] = s.ton; buf[j + 13] = s.tohum; buf[j + 14] = s.tur || 0; buf[j + 15] = s.sol || .93; n++;
    }
    var D = new Float32Array(16);
    dalga = dalga.filter(function (d) { d.t += dt; return d.t < d.sure; });
    dalga.slice(-4).forEach(function (d, q) { var u = d.t / d.sure; D[q * 4] = d.x; D[q * 4 + 1] = d.y - y; D[q * 4 + 2] = d.hiz * d.t * (1 - .25 * u); D[q * 4 + 3] = d.guc * (1 - u) * (1 - u) * Math.min(1, d.t * 30); });
    if (dalga.length) surer = true;
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (n) {
      gl.useProgram(prog); gl.uniform2f(U.uV, W, H); gl.uniform1f(U.uPay, PAY); gl.uniform3f(U.uM, fare.x, fare.y, fare.g); gl.uniform4fv(U.uD, D); gl.uniform1f(U.uPx, dpr); gl.uniform1f(U.uEn, EN); gl.uniform1f(U.uY, y);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf, 0, n * F); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    }
    // kare içindeki bir işlev ciz() çağırdıysa sıradaki kare zaten istenmiştir
    if ((surer || ciz2) && !raf) { ciz2 = false; raf = requestAnimationFrame(kare); }
  }
  function ciz() { if (acik && !film && !raf) { son = performance.now(); raf = requestAnimationFrame(kare); } }

  /* ---------- Açma, kapama ---------- */
  function ayar() {
    var ol = !bozuk && lvl() < 3 && !!yuz.length && tuval(), kok = document.documentElement;
    acik = ol; film = /\b(film-on|uz-on)\b/.test(kok.className);
    if (kok.classList.contains('zemin-on') !== (ol && !film)) kok.classList.toggle('zemin-on', ol && !film);
    if (kat) kat.style.display = ol && !film ? '' : 'none';
    ciz();
  }

  CX.register('zemin', function () {
    if (window.ResizeObserver) { ro = new ResizeObserver(ciz); ro.observe(document.body); }
    topla();
    if (!yuz.length) return;
    window.addEventListener('scroll', ciz, { passive: true });
    window.addEventListener('resize', ciz);
    var yer = function (e) { fare.x = e.clientX; fare.y = e.clientY; };
    window.addEventListener('pointermove', function (e) { yer(e); if (e.pointerType === 'mouse') fare.hedef = 1; ciz(); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', function () { fare.hedef = 0; ciz(); });
    window.addEventListener('pointerdown', function (e) { yer(e); fare.hedef = 1; if (e.button === 0) CX.zemin.dalga(e.clientX, e.clientY, 1); }, { passive: true });
    ['pointerup', 'pointercancel'].forEach(function (n) { window.addEventListener(n, function (e) { if (e.pointerType !== 'mouse') { fare.hedef = 0; ciz(); } }, { passive: true }); });
    new MutationObserver(ayar).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('cx:kalite', ayar);
    document.addEventListener('cx:lang', function () { setTimeout(topla, 0); });
    document.addEventListener('cx:visibility', function (e) { if (e.detail) ciz(); });
    if (CX.kalite && document.documentElement.hasAttribute('data-kalite')) ayar();
  });

  CX.zemin = {
    acik: function () { return acik && !film; }, ciz: ciz, topla: topla, EN: EN,
    /** Ekrandaki bir noktadan yayılan dalga */
    dalga: function (x, y, guc) { if (!acik || film) return; dalga.push({ x: x, y: y + window.scrollY, t: 0, sure: .9, hiz: 620, guc: guc || 1 }); ciz(); },
    /** Her karede f(now, dt) çağrılır; false dönünce biter */
    surdur: function (f) { is.push(f); ciz(); },
    /** kok ve içindeki yüzeyleri (x, y) noktasından rv yarıçapına kadar kurulu gösterir; kok'un sol üstüne göre */
    kirp: function (kok, x, y, rv, yum) {
      var k = kok.getBoundingClientRect();
      yuz.forEach(function (s) { if (s.el !== kok && !kok.contains(s.el)) return; var r = s.el.getBoundingClientRect(); s.ox = x + k.left - r.left; s.oy = y + k.top - r.top; s.rv = rv; if (yum) s.yum = yum; });
      ciz();
    },
    var: function (el) { return acik && !film && yuz.some(function (s) { return s.el === el; }); },
    /** Kartın plaka merkezleri (kartın sol üstüne göre), ust..alt arası */
    hucre: function (el, ust, alt) {
      var r = el.getBoundingClientRect(), a = [], dy = EN * S3 / 2, nx = Math.ceil(r.width / EN / 2) + 1, ny = Math.ceil(r.height / dy / 2) + 1, i, j, x, y;
      for (j = -ny; j <= ny; j++) for (i = -nx; i <= nx; i++) { x = r.width / 2 + (i + (j & 1 ? .5 : 0)) * EN; y = r.height / 2 + j * dy; if (x > 2 && x < r.width - 2 && y > Math.max(2, ust || 0) && y < Math.min(r.height - 2, alt || 1e9)) a.push(x, y); }
      return a;
    }
  };
})();
