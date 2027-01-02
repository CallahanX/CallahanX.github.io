/* ==========================================================
   CALLAHAN // cosmos-yenile.js — Gezegen baştan oluşur
   Ekrandaki gezegen belirli aralıklarla bütünüyle dağılıp sıfırdan kurulur:
     1. Yüzey altıgen plakalara ayrılıp kopar; altındaki katmanlar da
        dıştan içe çözülür, gezegenin yerinde boş uzay kalır
     2. Gezegenin maddesi merkezin çevresinde dönen bir buluta dönüşür
     3. Parçacıklar merkeze akar: önce çekirdek, sonra katman katman
        gövde, en son yüzey (iri mozaikten ince ayrıntıya) kurulur
   - Gezegen önce ayrı bir dokuya çizilir: parçacıklar rengini oradan
     alır. Gezegen kodları (js/cosmos.js) değişmez
   - Dev ufukta (merkez ekranın altında) katmanlar görünen en derin
     yerden başlar: ufuk aşağıdan yükselir
   - Aynı anda tek gezegen yenilenir; kaydırırken ve kalite
     ölçülürken başlamaz
   - Efekt yokken hiçbir şey çizilmez, hareket azaltmada kurulmaz
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX) return;
  var ILK = 9, ARA = 40, ARA_SAKIN = 90, BOSLUK = 14;      // sn: gezegen görününce ilk bekleme, tekrar aralığı, okuma sayfalarında aralık, iki yenilenme arası en az
  // sn: DT yüzeyi dolaşan dağılma cephesi, DK çekirdeğin yüzeyden sonra dağılma payı, TB çekirdeğin kurulması, RK katmanların yüzeye varması,
  //     TY yüzeyin başlaması, RT yüzeyi dolaşan kurulma cephesi; D1 ve D2 tek plakanın dağılma ve kurulma süresi
  var DT = 1.7, DK = 0.9, TB = 4.1, RK = 2.5, TY = 6.7, RT = 1.7, D1 = 0.85, D2 = 1.6;
  var SON = TY + RT * 1.2 + 0.35 + D2, COK = 64000;
  var KAT = [1, 0.86, 0.68, 0.46, 0.20];                    // yüzey ve içteki dört katman (0 en derin, 1 yüzey)

  function s2(n) { return n.toFixed(2); }
  var ORTAK = [
    'uniform vec3 at, L, W; uniform vec2 sp; uniform float px, en, sn, halka, r0; uniform vec4 C;',
    'float h1(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }',
    /* altıgen ızgara: xy hücre içi konum, zw hücre kimliği */
    'vec4 hx(vec2 p){ const vec2 s = vec2(1.,1.7320508); vec4 c = floor(vec4(p, p-vec2(.5,.8660254))/s.xyxy)+.5; vec4 h = vec4(p-c.xy*s, p-(c.zw+.5)*s); return dot(h.xy,h.xy) < dot(h.zw,h.zw) ? vec4(h.xy, c.xy) : vec4(h.zw, c.zw+.5); }',
    /* diskten küre yüzeyine açılım ve geri dönüş: plakalar kenara doğru daralır */
    'vec2 ac(vec2 d){ float r = length(d); return d*((r < 1. ? asin(r) : .5707963+r)/max(r,1e-5)); }',
    'vec2 kapa(vec2 m){ float s = length(m); return m*((s < 1.5707963 ? sin(s) : s-.5707963)/max(s,1e-5)); }',
    /* f derinliğindeki (0 en derin, 1 yüzey) plakanın dağılmaya ve kurulmaya başladığı an */
    'vec2 zaman(vec2 id, vec2 m, float f){ float a = h1(id+.5), b = h1(id*1.7+9.), w = .05*sin(m.x*9.+m.y*5.)+.04*sin(m.y*13.-m.x*4.);',
    '  float z = (min(length(m-C.xy)/sp.x, 1.1)+w)*' + s2(DT) + '+(1.-f)*' + s2(DK) + '+a*.30, c = min(length(m-C.zw)/sp.y, 1.1)+w;',
    '  return vec2(z, f > .97 ? ' + s2(TY) + '+c*' + s2(RT) + '+b*.35 : ' + s2(TB) + '+f*' + s2(RK) + '+c*.30+b*.45); }'
  ].join('\n');

  var KAT_V = '#version 300 es\nin vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }';
  function kat(veil) {
    return veil + ORTAK + [
      'uniform sampler2D K; uniform float guc, cek, cy; uniform vec4 kb[5]; out vec4 o;',     // kb: şimdiki yarıçap, son yarıçap, derinlik, koyuluk
      'vec4 al(vec2 d){ return texture(K, vec2((at.x+d.x*at.z)*px/res.x, 1.-(at.y-d.y*at.z)*px/res.y)); }',
      'float kn(vec2 u){ u = abs(u); return max(dot(u, vec2(.5,.8660254)), u.x)*2.; }',
      'float vl;',
      /* yüzey: dağılırken plaka kalkar, kenarı parlar, gözeler kopar; kurulurken mozaik netleşir */
      'vec4 yuzey(vec2 d, float r, vec4 k){',
      '  float ro = kb[0].x; if (r >= ro && r < 1.) return vec4(0.);',
      '  vec2 e = r < 1. ? d/ro : d, q = ac(e)*at.z/en; vec4 h = hx(q); vec2 z = zaman(h.zw, (q-h.xy)*en/at.z, 1.); float s1 = (sn-z.x)/' + s2(D1) + ', s2 = (sn-z.y)/' + s2(D2) + ';',
      '  if (s1 <= 0. || s2 >= 1.) return k; if (s1 >= 1.3 && s2 <= 0.) return vec4(0.);',
      '  s1 = min(s1, 1.3); float el = min(length(e), 1.), w = 2./(en*px), t = kn(h.xy), rn = h1(h.zw+3.), l = pow(max(dot(vec3(e, sqrt(max(1.-el*el, 0.))), L), 0.), .75); vec4 a = hx(q*4.); float rs = h1(a.zw+h.zw*.37), var; vec3 y;',
      '  if (s2 <= 0.) {',
      '    float bo = 1.-.20*smoothstep(0.,.35,s1), pl = smoothstep(bo+w, bo-w, t), ko = rs*.62+.34-s1; var = pl*smoothstep(0., .08, ko);',
      '    float kop = exp(-pow(ko/.09, 2.)), eg = dot(h.xy, vec2(-.6,.8))*(.4+1.2*rn)*smoothstep(0.,.4,s1);',
      '    y = k.rgb*(1.+eg*1.5) + (vec3(.34,.50,.58)*smoothstep(bo-.15, bo-.02, t)*.85*smoothstep(0.,.25,s1) + vec3(.36,.56,.64)*kop*.55)*vl*(.22+.78*l);',
      '  } else {',
      '    float gel = s2*2.5-rs*.95, oz = r < 1. ? kb[0].x : 1.; var = smoothstep(0., .05, gel); vec4 b = hx(q*9.+2.); vec3 G = mix(al(e).rgb, k.rgb, step(.999, ro));',
      '    vec3 A = al(kapa((q-a.xy/4.)*en/at.z)).rgb, B = al(kapa((q-b.xy/9.)*en/at.z)).rgb; y = mix(mix(A, B, smoothstep(.36,.50,s2+rn*.06)), G, smoothstep(.56,.76,s2+rn*.06));',
      '    float c1 = smoothstep(.93-w*1.5, .985, t); y += (vec3(.38,.60,.68)*exp(-max(gel,0.)*4.5)*.80*(.22+.78*l) + vec3(.28,.46,.54)*c1*(1.-smoothstep(.50,1.,s2))*(.14+.60*l))*vl;',
      '  }',
      '  float al = r < 1. ? smoothstep(0., 1.5/(at.z*px), ro-r)*max(k.a, step(ro, .999)) : k.a; return vec4(r < 1. ? y*al : y, al)*var;',
      '}',
      /* iç katman: koyu metal kafes ve plakalar. yon -1: katmanın arka yarısı, içeriden görünür */
      'vec4 katman(int i, float yon, vec2 d, float r){',
      '  vec4 B = kb[i]; float ro = B.x; if (r >= ro) return vec4(0.);',
      '  vec2 e = d/ro; float el = r/ro, co = sqrt(max(1.-el*el, 0.)); vec2 q = ac(e)*B.y*at.z/en*(.86+.16*float(i)); vec4 h = hx(q); vec2 id = h.zw+vec2(float(i)*37.+11., yon < 0. ? 23. : 0.);',
      '  vec2 z = zaman(id, ac(e), B.z); float s1 = (sn-z.x)/' + s2(D1) + ', s2 = (sn-z.y)/' + s2(D2 * 0.7) + '; if (s1 >= 1. && s2 <= 0.) return vec4(0.);',
      '  float w = 1.6/(en*px)/max(co, .16), t = kn(h.xy), rn = h1(id+3.); vec4 a = hx(q*4.); float rs = h1(a.zw+id*.37), ge = s2*2.2-rs*.95;',
      '  float var = s2 > 0. ? smoothstep(0., .08, ge) : smoothstep(0., .08, rs*.62+.34-s1), ye = s2 > 0. ? exp(-max(ge,0.)*3.2) : exp(-pow((rs*.62+.34-s1)/.09, 2.))*.7*step(0., s1);',
      '  float is = smoothstep(.865-w, .865+w, t), pl = smoothstep(.79+w, .79-w, t)*step(yon > 0. ? .30 : .62, rn), c2 = smoothstep(.80, .98, kn(a.xy))*smoothstep(.9, .3, w*4.);',
      '  float l = yon > 0. ? pow(max(dot(vec3(e, co), L), 0.), .75)+.75*smoothstep(.90, 1., el)*max(dot(e, normalize(L.xy+1e-4)), 0.) : .40*max(dot(vec3(-e, co), L), 0.)+.05, eg = dot(h.xy, vec2(-.6,.8))*(.3+1.1*rn);',
      '  vec3 y = (vec3(.056,.064,.078)+vec3(.330,.365,.410)*l*(.55+.75*rn)*(1.+eg))*pl + vec3(.15,.18,.21)*c2*pl*(.12+l) + vec3(.62,.71,.80)*is*(.15+l);',
      '  y = y*B.w*(yon > 0. ? 1. : .62) + vec3(.22,.56,.68)*(ye*(is+.40*pl)*.85*(.35+.65*l) + cek*(1.-B.z)*(yon > 0. ? .62 : 1.)*(is+pl*.34)*(.30+.70*co));',
      '  return vec4(y*vl, 1.)*max(is, pl)*var*smoothstep(0., 1.5/(at.z*px), ro-r);',
      '}',
      'void main(){',
      '  vec4 k = texelFetch(K, ivec2(gl_FragCoord.xy), 0); vec2 p = vec2(gl_FragCoord.x, res.y-gl_FragCoord.y)/px, d = vec2(p.x-at.x, at.y-p.y)/at.z; float r = length(d);',
      '  if (k.a+k.r+k.g+k.b < .003 && r > 1.) discard;',
      '  if (r > 1. && halka < .5) { vec2 y = zaman(vec2(0.), ac(d), 1.); o = k*(1.-smoothstep(0., 1.2, sn-y.x+.3)*(1.-smoothstep(.1, 1.7, sn-y.y))); return; }',   // hava: yüzeyle birlikte sönüp yanar
      '  vl = pow(veil(), .46)*guc; o = yuzey(d, r, k); if (r > 1. || o.a > .995) return;',
      '  for (int i = 1; i < 5; i++) { o += (1.-o.a)*katman(i, 1., d, r); if (o.a > .99) return; }',
      '  float cr = r0 < .01 ? r/cy : max(r-r0, 0.)/(1.-r0)/.34; o.rgb += (1.-o.a)*(vec3(.50,.84,.95)*exp(-cr*cr*2.6)*.80+vec3(.12,.29,.38)*exp(-cr*1.25)*.60)*cek*(r0 < .01 ? 1. : .42)*vl;',                       // çekirdeğin ışığı
      '  for (int i = 4; i > 0; i--) { o += (1.-o.a)*katman(i, -1., d, r); if (o.a > .99) return; }',
      '}'].join('\n');
  }

  var TOZ_V = '#version 300 es\nprecision highp float; precision highp sampler2D;\n' + ORTAK + [
    'layout(location=0) in vec4 a; uniform sampler2D K; uniform vec2 res; uniform vec4 bb; uniform vec3 hr; uniform vec4 scr; uniform float guc, yan, disk, rs, bi; out vec3 c; out vec3 yn; out float op;',
    'float veil2(vec2 p){ float y = scr.w > 0. ? smoothstep(scr.w+.05, scr.w-.20, 1.-p.y*px/res.y) : 1.; return 1.-scr.z*y*smoothstep(scr.y+.14-.025*yan, scr.y-.08*(1.-yan), abs(p.x*px/res.x-scr.x)); }',
    'vec3 don(vec3 p, float u){ float s = sin(u), k = cos(u); return p*k + cross(W,p)*s + W*dot(W,p)*(1.-k); }',
    'vec4 b; vec2 z; float th, rd;',
    'float dal(vec3 n){ return .5+.28*sin(n.x*5.1+n.y*7.3+n.z*3.1+C.x*9.)+.22*sin(n.y*15.7-n.x*11.9+n.z*6.+C.y*7.); }',
    /* parçacığın t anındaki yeri (gezegen yarıçapı cinsinden, z bize doğru) */
    'vec3 konum(vec3 n, float t){',
    '  float u = max(t-z.x, 0.), g = clamp(1.+(t-z.y)/1.7, 0., 1.), k = (1.-exp(-u*1.35))*(1.-g*g*(2.5-1.5*g)); vec3 p, ti = vec3(sin(b.z*6.28+t*1.3), sin(b.w*6.28+t*1.1), cos(b.x*6.28+t));',
    '  if (disk > .5) {',
    /* buluttaki yörünge: eksene dik düzlemde toplanır, hep aynı yöne döner, başka bir noktaya iner */
    '    float hh = dot(n, W), v = clamp(u/max(z.y-z.x, .1), 0., 1.), rr; vec3 e = n-W*hh; rr = length(e); e /= max(rr, 1e-3);',
    '    float da = dal(vec3(rd*2.1, th, b.w*.6)); float ac1 = th*mix(v, v*v*(3.-2.*v), .75); vec3 U = normalize(cross(W, vec3(.13,.21,.97))), V = cross(W, U); float fi = atan(dot(e, V), dot(e, U))+ac1;',
    '    return don(e, ac1+k*.44*sin(2.*(fi-t*.55)+5.2*log(rd)))*mix(rr, rd, k) + W*mix(hh, hh*.16+(b.y-.5)*(.05+.22*rd*da), k) + k*.03*ti;',
    '  }',
    '  float e = dal(n), f = dal(n.zxy*1.3+.7); p = don(n*(1.+k*hr.x*(.02+.95*b.x*b.x*(.25+1.1*e)+.22*e)), (k*hr.y+k*u*hr.z)*(.12+.38*b.y+.85*f));',
    '  return p + k*hr.x*.10*ti;',
    '}',
    'vec4 renk(vec3 n){ return textureLod(K, clamp(vec2((at.x+n.x*at.z)*px/res.x, 1.-(at.y-n.y*at.z)*px/res.y), .004, .996), 0.); }',
    'void main(){',
    '  gl_Position = vec4(2.,2.,0.,1.); gl_PointSize = 1.; c = vec3(0.); yn = vec3(1.,0.,1.); op = 0.;',
    '  vec2 d = mix(bb.xy, bb.zw, a.xy); float r = length(d); if (r > .997 && halka < .5) return;',
    '  b = fract(a.zwxy*vec4(97.3,61.7,83.1,71.9)+a.yxwz*13.); float sec = fract(a.x*517.3+a.w*91.7), der = fract(a.y*311.9+a.z*57.3), f = 1., yz = step(sec, .52), on = disk > .5 && b.w > .5 ? -1. : 1.;',
    /* yarısı yüzeyden, yarısı gezegenin içinden */
    '  float zz = sqrt(max(1.-r*r, 0.)); vec3 n = r < 1. ? vec3(d, yz > .5 ? zz*on : zz*(der*2.-1.)) : vec3(d, -dot(d, W.xy)/max(W.z, .05)), m;',
    '  if (r < 1. && yz < .5) { float ro = length(n); f = (ro-r0)/(1.-r0); if (f < 0.) return; f = min(f, .96); }',
    '  rd = r > 1. ? r*(.9+.5*b.x) : .22+1.40*pow(b.x, 1.05); th = disk > .5 ? (r > 1. ? 1.6+.8*b.z : (2.3+1.3*b.z)/pow(rd+.15, .9)*(f > .97 ? 1.25 : .9)) : 0.; m = disk > .5 ? don(n, th) : n;',
    '  float ro = max(length(n), .02), rm = max(length(m), .02); vec2 q, e; vec4 h;',
    '  e = r < 1. ? n.xy/ro : d; q = ac(e)*at.z/en; h = hx(q); z.x = zaman(f > .97 ? h.zw : a.xy*91., f > .97 ? (q-h.xy)*en/at.z : ac(e), f).x + a.z*.55;',
    '  e = r < 1. ? m.xy/rm : m.xy; q = ac(e)*at.z/en; h = hx(q); z.y = zaman(f > .97 ? h.zw : a.yx*77., f > .97 ? (q-h.xy)*en/at.z : ac(e), f).y + a.w*.50;',
    '  if (sn < z.x || sn > z.y) return;',
    '  vec4 k = renk(n), k2 = renk(m); if (k.a < .06 && r > 1.) return; k.rgb /= max(k.a, .2); k2.rgb /= max(k2.a, .2);',
    '  vec3 P = konum(n, sn), O = konum(n, sn-.035); float ar = P.z < 0. ? smoothstep(rs-.03, rs+.02, length(P.xy)) : 1.; if (ar <= 0.) return;',
    '  float ps = disk > .5 ? 1.+.16*P.z : 1.; vec2 p = vec2(at.x+P.x*at.z, at.y-P.y*at.z), v = vec2(P.x-O.x, O.y-P.y)*at.z;',
    '  float bo = (.74+1.5*b.z*b.z*b.z)*(at.z < 170.*bi ? .85 : 1.1)*ps*bi, uz = clamp(length(v)/(bo*2.4), 1., 3.2), ta = sn*(1.5+3.5*b.x)+b.w*6.28, yu = abs(cos(ta)), kal = sn-z.x, gel = z.y-sn, yol = clamp(kal/(z.y-z.x), 0., 1.);',
    '  gl_Position = vec4(p.x*px/res.x*2.-1., 1.-p.y*px/res.y*2., 0., 1.); gl_PointSize = max(bo*2.*uz*px, 1.5); yn = vec3(length(v) > .4*bi ? normalize(v) : vec2(cos(b.y*6.28),sin(b.y*6.28)), max(uz, 1./(.38+.62*yu)));',
    /* bulutta ışık: güneşe bakan yan aydınlık, öbür yan loş ama kaybolmaz */
    '  float l = max(dot(normalize(P+1e-4), L)*.75+.25, disk > .5 ? .10 : .34), vp = pow(veil2(p), .72)*guc, is = exp(-kal*3.2)+.9*exp(-gel*4.5);',
    '  float k3 = smoothstep(.1,.7,kal)*smoothstep(.1,.7,gel); vec3 to = mix(k.rgb, k2.rgb, smoothstep(.3,.8,yol)); to = f > .97 ? to*(.62+.50*yu) : to*.34+vec3(.170,.195,.230)*(.25+l)*(.5+.7*yu);',
    '  c = to*min(1., vp+.1)*mix(1., 1.45, k3) + (vec3(.34,.40,.47)*(.10+.62*l)*(.22+.55*yu)*(1.+.5*k3) + vec3(.62,.70,.76)*pow(yu, 26.)*(.05+.85*l) + vec3(.36,.58,.66)*is*(.22+.65*l))*vp; op = smoothstep(0.,.14,kal)*(.55+.45*b.y)*ar;',
    '}'].join('\n');
  var TOZ_F = '#version 300 es\nprecision highp float; in vec3 c; in vec3 yn; in float op; out vec4 o; void main(){ vec2 p = gl_PointCoord*2.-1.; p = vec2(dot(p, yn.xy), dot(p, vec2(-yn.y, yn.x))*yn.z); p = abs(p); float a = smoothstep(1., .58, max(dot(p, vec2(.5,.866)), p.x))*op; o = vec4(c*a, a*.92); }';

  function yumusak(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function karis(a, b, k) { return a + (b - a) * k; }
  function ac(x, y) { var r = Math.hypot(x, y), k = (r < 1 ? Math.asin(r) : 0.5707963 + r) / Math.max(r, 1e-5); return [x * k, y * k]; }

  /** Uzay sahnesi kurulunca çağırır (js/cosmos.js). o.veil: GLSL başlığı ve metin perdesi, o.turn: gezegenin dönüşü, o.open: uydunun açıklığı. */
  CX.cosmosYenile = function (o) {
    var gl = o.gl, yuz = null, toz = null, tampon = null, K = null, F = null, kw = 0, kh = 0;
    var is = null, ilk = {}, bitti = -1e9, yuk = 1, kapali = false;

    function doku(w, h) {
      if (K && kw === w && kh === h) return;
      if (K) { gl.deleteTexture(K); gl.deleteFramebuffer(F); }
      K = gl.createTexture(); kw = w; kh = h; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, K); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (a) { gl.texParameteri(gl.TEXTURE_2D, a[0], a[1]); });
      F = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, F); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, K, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    function birak() { if (K) { gl.deleteTexture(K); gl.deleteFramebuffer(F); } K = F = null; kw = kh = 0; }

    /** Gezegenin ekranda görünen kutusu (css pikseli). */
    function kutu(a, v, pay, kat) {
      var e = a.R * (kat || (a.k === 'saturn' ? 2.36 : 1.16)) + (pay || 0);
      return [Math.max(0, a.x - e), Math.max(0, a.y - e), Math.min(v.W, a.x + e), Math.min(v.H, a.y + e)];
    }
    function alan(a, v) { var k = kutu(a, v, 0, a.k === 'saturn' ? 1.3 : 1); return Math.max(0, k[2] - k[0]) * Math.max(0, k[3] - k[1]); }

    function basla(a, v, now) {
      var k = kutu(a, v), b = [(k[0] - a.x) / a.R, (a.y - k[3]) / a.R, (k[2] - a.x) / a.R, (a.y - k[1]) / a.R], i, x, y, n = [], sinir = a.k === 'saturn' ? 2.32 : 0.985;
      var gx = (b[2] - b[0]) * 0.12, gy = (b[3] - b[1]) * 0.12; b = [Math.max(-sinir, b[0] - gx), Math.max(-sinir, b[1] - gy), Math.min(sinir, b[2] + gx), Math.min(sinir, b[3] + gy)];
      for (i = 0; i < 600; i++) { x = karis(b[0], b[2], (i % 25) / 24); y = karis(b[1], b[3], (i / 25 | 0) / 23); if (Math.hypot(x, y) < sinir) n.push([x, y]); }
      if (n.length < 12) return false;
      // dağılma aydınlık yandan başlar, kurulma karşı yandan gelir
      var yon = Math.hypot(a.l[0], a.l[1]) || 1, ux = a.l[0] / yon, uy = a.l[1] / yon, s = (Math.random() - 0.5) * 1.1, cx = ux * Math.cos(s) - uy * Math.sin(s), cy = ux * Math.sin(s) + uy * Math.cos(s);
      n.sort(function (p, q) { return (q[0] * cx + q[1] * cy) - (p[0] * cx + p[1] * cy); });
      var c0 = ac(n[n.length * 0.06 | 0][0], n[n.length * 0.06 | 0][1]), c1 = ac(n[n.length * 0.80 | 0][0], n[n.length * 0.80 | 0][1]), m0 = 0.01, m1 = 0.01;
      n.forEach(function (p) { var q = ac(p[0], p[1]); m0 = Math.max(m0, Math.hypot(q[0] - c0[0], q[1] - c0[1])); m1 = Math.max(m1, Math.hypot(q[0] - c1[0], q[1] - c1[1])); });
      // merkezi ekranda olan gezegen döner buluta dağılır; yarısından azı görünende ve dev ufukta bulut olduğu yerde kalır
      var py = a.R * 0.2, disk = a.R < Math.min(v.W, v.H) * 0.95 && a.x > -py && a.x < v.W + py && a.y > -py && a.y < v.H + py, ux0 = Math.max(0, -a.x, a.x - v.W), uy0 = Math.max(0, -a.y, a.y - v.H), r0 = disk ? 0 : Math.max(0, Math.min(0.9, Math.hypot(ux0, uy0) / a.R - 0.02));
      if (disk) b = [-sinir, -sinir, sinir, sinir];
      is = { k: a.k, t0: now, son: now, n: 0, top: 0, bb: b, disk: disk, r0: r0, C: [c0[0], c0[1], c1[0], c1[1]], sp: [m0, m1], en: Math.max(12 * v.birim, Math.min((v.small ? 18 : 25) * v.birim, a.R * 0.055)) / a.R,   // plaka eni yarıçapa bağlı: kaydırırken plakalar yüzeyde kaymaz
        adet: Math.round(Math.max(5000, Math.min(COK * (a.k === 'saturn' ? 0.41 : 0.62), (disk ? 4 * a.R * a.R : alan(a, v)) / (6 * v.birim * v.birim))) * (v.level > 1 ? 0.5 : 1) * yuk * (a.k === 'saturn' ? 2.4 : 1)) };
      return true;
    }

    return {
      get mesgul() { return !!is; },
      get k() { return is && is.k; },
      sifirla: function () { yuz = toz = tampon = K = F = null; kw = kh = 0; is = null; },
      /** Her karede, çizim bitince: süresi gelen gezegeni seçer. uygun: kaydırma, ölçüm ya da film yok. */
      sira: function (now, gez, v, uygun) {
        if (kapali) return;
        if (is) { if (!gez.some(function (a) { return a.k === is.k; })) { bitti = now; ilk[is.k] = now; is = null; } return; }
        var en = null, ea = 0;
        gez.forEach(function (a) { if (!ilk[a.k]) ilk[a.k] = now - (ARA - ILK) * 1000; var s = alan(a, v); if (s > ea) { ea = s; en = a; } });
        if (!en || !uygun || ea < v.W * v.H * 0.035 || now - bitti < BOSLUK * 1000 || now - ilk[en.k] < (v.calm ? ARA_SAKIN : ARA) * 1000) return;
        basla(en, v, now);
      },
      /** Ekranda en çok yer kaplayan gezegeni hemen yeniler. */
      hemen: function (gez, v) { if (is || kapali || !gez.length) return false; return basla(gez.slice().sort(function (p, q) { return alan(q, v) - alan(p, v); })[0], v, performance.now()); },
      /** Gezegen bu çağrıdan sonra ayrı dokuya çizilir. */
      once: function (a, v) {
        doku(gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.bindFramebuffer(gl.FRAMEBUFFER, F); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      },
      /** Dokudaki gezegeni plakalar ve parçacıklarla sahneye işler. */
      sonra: function (a, v, now, guc, perde) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        var gap = now - is.son; if (gap > 400) is.t0 += gap - 16; else if (gap > 0) { is.n++; is.top += gap; } is.son = now;
        var sn = (now - is.t0) / 1000;
        if (!yuz) { yuz = o.build(gl, KAT_V, kat(o.veil)); toz = o.build(gl, TOZ_V, TOZ_F); }
        if (!tampon) { var d = new Float32Array(COK * 4), i; for (i = 0; i < d.length; i++) d[i] = Math.random(); tampon = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tampon); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); }
        var w = kw, h = kh, M = o.turn(a.lat, a.roll), W = [M[1], M[4], M[7]], hal = a.k === 'saturn' ? 1 : 0, b = kutu(a, v, 4);
        if (hal) { var op = o.acik * Math.PI / 180, ro = a.roll * Math.PI / 180; W = [-Math.cos(op) * Math.sin(ro), Math.cos(op) * Math.cos(ro), Math.sin(op)]; }
        function ortak(u) {
          gl.uniform1i(u.K, 0); gl.uniform3f(u.at, a.x, a.y, a.R); gl.uniform3f(u.L, a.l[0], a.l[1], a.l[2]); if (u.W) gl.uniform3f(u.W, W[0], W[1], W[2]);
          gl.uniform2f(u.res, w, h); gl.uniform2f(u.sp, is.sp[0], is.sp[1]); gl.uniform1f(u.px, v.dpr); gl.uniform1f(u.en, is.en * a.R); gl.uniform1f(u.sn, sn); gl.uniform1f(u.halka, hal);
          gl.uniform1f(u.r0, is.r0); gl.uniform4f(u.C, is.C[0], is.C[1], is.C[2], is.C[3]); gl.uniform1f(u.guc, guc); gl.uniform4f(u.scr, perde[0], perde[1], perde[2], perde[3]); gl.uniform1f(u.yan, perde[4]);
        }
        var y = o.ready(gl, yuz), t = o.ready(gl, toz);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, K);
        // katmanların o anki yarıçapı: her katman bir alttakinin üstünden büyüyerek yerine oturur
        var kb = [], dolu = 0;
        KAT.forEach(function (f, i) {
          var son = is.r0 + (1 - is.r0) * f, alt = i < 4 ? is.r0 + (1 - is.r0) * KAT[i + 1] : is.r0 + (son - is.r0) * 0.25, g = sn < TB - 0.5 ? 1 : yumusak((sn - (i ? TB + f * RK : TY)) / (i ? 1.3 : 1.5)), ro = karis(alt, son, g);
          kb.push(ro, son, f, 1 - 0.10 * i); if (sn > (i ? TB + f * RK + 0.5 : TY + 0.5)) dolu = Math.max(dolu, ro);
        });
        if (sn < TB - 0.5) dolu = 1 - yumusak((sn - DT * 0.35) / (DT * 0.65 + DK + 0.4));
        o.useQuad(); gl.useProgram(y.p); ortak(y.u); gl.uniform4fv(y.u['kb[0]'] || y.u.kb, kb);
        gl.uniform1f(y.u.cy, Math.min(0.20, 62 * v.birim / a.R)); gl.uniform1f(y.u.cek, (is.disk || is.r0 ? 1 : 0.55) * yumusak((sn - TB + 1.6) / 1.6) * (1 - yumusak((sn - TB - RK * 0.55) / (TY - TB)))); gl.enable(gl.SCISSOR_TEST);
        gl.scissor(Math.floor(b[0] * v.dpr), Math.floor(h - b[3] * v.dpr), Math.max(0, Math.ceil((b[2] - b[0]) * v.dpr)), Math.max(0, Math.ceil((b[3] - b[1]) * v.dpr)));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.SCISSOR_TEST);
        gl.useProgram(t.p); ortak(t.u); gl.uniform1f(t.u.disk, is.disk ? 1 : 0); gl.uniform1f(t.u.rs, dolu); gl.uniform4f(t.u.bb, is.bb[0], is.bb[1], is.bb[2], is.bb[3]);
        // yükselme ve yörünge payı piksel cinsinden sabit: dev ufukta da küçük gezegende de aynı ölçekte görünür
        var R = a.R; gl.uniform3f(t.u.hr, Math.min(0.55, 170 * v.birim / R), Math.min(1.7, 260 * v.birim / R), Math.min(0.20, 34 * v.birim / R)); gl.uniform1f(t.u.bi, v.birim);
        gl.bindBuffer(gl.ARRAY_BUFFER, tampon); gl.enableVertexAttribArray(0); gl.disableVertexAttribArray(1); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
        gl.drawArrays(gl.POINTS, 0, is.adet); o.useQuad();
        if (sn > SON) {
          var ort = is.n ? is.top / is.n : 0; ilk[is.k] = bitti = now; is = null; birak();
          if (ort > 34) { if (yuk < 1) kapali = true; yuk = 0.45; }          // bu cihazda ağır geldi: önce seyrelt, yine ağırsa bırak
        }
      },
      iptal: function () { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.SCISSOR_TEST); is = null; }
    };
  };
})();
