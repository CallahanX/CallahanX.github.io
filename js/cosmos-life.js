/* ==========================================================
   CALLAHAN // cosmos-life.js — Uzay sahnesinin canlı ayrıntıları
   Arka plan kendi halinde yaşar: göktaşı bir gezegene düşer,
   Dünya'da göktaşları yanar ve bulutların içinde şimşek çakar,
   asteroitler, bir kuyruklu yıldız ve uzay istasyonu geçer.
   - Olaylar seyrek ve rastgeledir; yazının arkasında kısılır,
     yer seçerken kartların örtmediği noktalar öne alınır
   - Çarpmanın ışığı, çukuru ve izi gezegenin kendi gölgelendiricisinde
     hesaplanır (cosmos.js: H, K, Z); burada yalnızca havadaki
     parçalar, kuyruklar ve cisimler çizilir
   - Gizli sürpriz: gezegenin görünen yerine tıklayınca oraya göktaşı düşer
   - Programlar boş anda derlenir; sahne donarsa veya hareket
     azaltma açıksa hiçbiri çalışmaz
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX) return;

  CX.cosmosLife = function (o) {
    var gl = o.gl, clamp = o.clamp, mix = o.mix, ease = o.ease, norm = o.norm;
    var TAU = Math.PI * 2;

    /* ---------- Gölgelendiriciler ---------- */
    // box: merkez ve yarı ölçü (px), dir: yerel x ekseninin ekrandaki yönü
    var SPR_V = '#version 300 es\nin vec2 a; uniform vec4 box; uniform vec2 dir, res2; out vec2 q; void main(){ q = a*box.zw; vec2 p = box.xy + vec2(q.x*dir.x-q.y*dir.y, q.x*dir.y+q.y*dir.x); gl_Position = vec4(p.x/res2.x*2.-1., 1.-p.y/res2.y*2., 0., 1.); }';
    var F = o.HEAD + 'in vec2 q; out vec4 o; uniform vec4 box; uniform sampler2D noi; uniform float k, t; float nz(vec2 p){ return textureLod(noi, p, 0.).r; }\n';

    // Yanan göktaşı: w = (ışıma yarıçapı, çekirdek kalınlığı, iz boyu) px
    var STREAK_F = F + [
      'uniform vec3 w, c0, c1, c2; uniform float head;',
      'void main(){',
      '  float hx = q.x-(box.z-w.x), u = clamp(1.+hx/max(w.z,1.), 0., 1.), y = abs(q.y), f = nz(vec2(q.x*.011+t*.35, .37));',
      '  float wd = w.y*(.30+.70*u), b = pow(u, 2.1)*exp(-y*y/(wd*wd))*step(hx, 0.)*(.72+.45*f), s = pow(u, 3.2)*exp(-y/(w.y*2.6))*step(hx,0.)*.20;',
      '  float h = length(vec2(hx*(hx > 0. ? 1.25 : .8), q.y)), g = exp(-h*h/(w.y*w.y*1.7)) + exp(-h/(w.x*.16))*.42*max(1.-h/w.x, 0.);',
      '  o = vec4(dit((mix(c0, c1, u*u)*(b+s) + c2*g*head)*k*veil()), 0.);',
      '}'].join('\n');

    // Patlama ışıması: yüzey ışığını tamamlayan yumuşak hale
    var GLOW_F = F + 'uniform vec3 c0; void main(){ float r = length(q)/box.z, m = max(1.-r, 0.); vec3 c = c0*(exp(-r*r*26.)*.85 + exp(-r*7.)*.42)*m*m + vec3(1.,.97,.92)*exp(-r*r*240.); o = vec4(dit(c*k*veil()), 0.); }';

    // Savrulan parçalar: iri kıymıklar (kor) ve toz bulutu. V: gezegen düzleminden ekrana
    var DUST_V = '#version 300 es\n' + [
      'layout(location=0) in vec4 a; uniform vec3 at, N0, Ta, Tb, L, dust; uniform mat2 V; uniform vec2 res2; uniform vec4 pk, pq; uniform float gain; out vec4 c; out float soft;',
      'void main(){',
      '  bool chip = a.w > .58; float t = max(pq.x-a.w*.09, 0.), ph = a.x*6.2831853; ph += .42*sin(ph*3.+pk.z)+.25*sin(ph*7.+2.);',
      '  float sp = pk.z*(chip ? .25+.95*pow(a.y,1.7) : .10+.72*pow(a.y,2.)), el = mix(pk.w, 1.35, a.z*a.z), q = pk.y > 0. ? (1.-exp(-pk.y*t))/pk.y : t;',
      '  float h = sin(el)*sp*q - .5*pk.x*t*t/(1.+pk.y*t);',
      '  vec3 P = N0 + pq.y*((cos(ph)*Ta+sin(ph)*Tb)*cos(el)*sp*q + N0*h); float al = length(P)-1., k = chip ? smoothstep(-.35*pq.y, .05*pq.y, al) : 1.;',
      '  if (al < 0.) P /= 1.+al;',
      '  if (P.z < 0. && dot(P.xy,P.xy) < 1.) k = 0.;',                                               // gezegenin arkasında kalan görünmez
      '  float life = chip ? 1.-smoothstep(pq.w*.30, pq.w*.75, t*(.7+.6*a.z)) : (1.-smoothstep(.55, 1., t/(pq.w*(.22+.78*fract(a.z*17.3)))))*smoothstep(0.,.12,t);',
      '  float heat = exp(-t*(chip ? 1.5+2.4*a.z : 2.8)), lit = .05+.95*smoothstep(-.10,.32,dot(normalize(P),L));',
      '  vec3 ho = vec3(1., .34+.56*heat, .12+.68*heat*heat);',
      '  if (chip) { float A = k*life*mix(.42, 1., heat); c = vec4(mix(dust*lit*.9, ho*1.15, heat)*A, .5*A*(1.-heat)); }',
      '  else { float A = .13*k*life/(1.+t*.28); c = vec4((dust*lit*(1.-heat) + ho*heat*heat*1.1)*A, A*.88*(1.-heat)); }',
      '  c *= gain; soft = chip ? 0. : 1.; vec2 s = at.xy + vec2(1.,-1.)*(V*P.xy)*at.z;',
      '  gl_Position = k <= 0. ? vec4(3.,3.,0.,1.) : vec4(s.x/res2.x*2.-1., 1.-s.y/res2.y*2., 0., 1.);',
      '  gl_PointSize = pq.z*(chip ? 1.5+1.1*a.z*a.z : pq.y*at.z*(.9+1.5*a.z)*(1.+t*.55));',
      '}'].join('\n');
    var DUST_F = o.HEAD + 'in vec4 c; in float soft; out vec4 o; void main(){ vec2 p = gl_PointCoord*2.-1.; float r = dot(p,p); if (r > 1.) discard; o = c*mix(exp(-r*2.2), exp(-r*3.2)*(1.-r), soft)*veil(); o = max(o + (n1(gl_FragCoord.xy+c.rg*917.)-.5)/255., 0.); }';

    // Asteroit: ışın yürütmeyle çizilen gerçek hacim, yavaşça yuvarlanır
    var ROCK_F = F + [
      'uniform mat3 Q; uniform vec3 L, ax; uniform float seed, far;',
      'float hs(float n){ return fract(sin(n*127.1+seed)*43758.545); }',
      'float map(vec3 p){',
      '  float d = (length(p/ax)-1.)*min(ax.x,min(ax.y,ax.z));',
      '  d += .085*sin(p.x*3.1+seed)*sin(p.y*3.7+seed*1.7)*sin(p.z*3.3+seed*.6) + .030*sin(p.x*7.3+seed*2.)*sin(p.y*8.1)*sin(p.z*7.7+seed);',
      '  for (int i = 0; i < 5; i++) { float j = float(i); vec3 c = normalize(vec3(hs(j)-.5, hs(j+9.)-.5, hs(j+17.)-.5))*ax*1.06; float r = .16+.26*hs(j+31.), h = clamp(.5-.5*(d-(r-length(p-c)))/.07, 0., 1.); d = mix(d, r-length(p-c), h)+.07*h*(1.-h); }',
      '  return d;',
      '}',
      'float tx(vec3 p, float s){ vec3 b = p*s; return (nz(b.xy+.13)+nz(b.yz+.51)+nz(b.zx+.77))/3.; }',
      'void main(){',
      '  vec2 e = vec2(q.x, -q.y)/box.z*1.18; float px = 1.18/box.z; vec3 ro = Q*vec3(e, 1.6), rd = Q*vec3(0.,0.,-1.); float s = 0., d = 1., mn = 1.;',
      '  for (int i = 0; i < 30; i++) { d = map(ro+rd*s); mn = min(mn, d); if (d < .004 || s > 3.) break; s += d*.86; }',
      '  float a = d < .02 ? 1. : clamp(.5-mn/px*.5+.25, 0., 1.)*step(mn, px*1.5); if (a <= 0.) { o = vec4(0.); return; }',
      '  vec3 p = ro+rd*min(s, 2.2); vec2 h = vec2(.012,0.);',
      '  vec3 n = normalize(vec3(map(p+h.xyy)-map(p-h.xyy), map(p+h.yxy)-map(p-h.yxy), map(p+h.yyx)-map(p-h.yyx)));',
      '  float g = tx(p, .045), g2 = tx(p, .13); n = normalize(n + (vec3(nz(p.xy*.09), nz(p.yz*.09), nz(p.zx*.09))-.5)*.42);',
      '  vec3 l = Q*L; float m = max(dot(n,l), 0.), sh = 1.; for (float i = .06; i < .7; i += .13) sh = min(sh, clamp(map(p+n*.02+l*i)*9./i+.35, 0., 1.));',
      '  vec3 c = mix(vec3(.105,.094,.084), vec3(.23,.205,.18), clamp(g*1.7-.35+.4*(g2-.5), 0., 1.))*(m*sh*2.1*vec3(1.,.96,.90) + vec3(.010,.013,.020));',
      '  c = 1.-exp(-c*1.5*veil()); o = vec4(dit(pow(c, vec3(1./2.2))), 1.)*a*k; o.rgb *= far;',
      '}'].join('\n');

    // Kuyruklu yıldız: çekirdek, kıvrık toz kuyruğu ve ince mavi iyon kuyruğu
    var COMET_F = F + [
      'void main(){',
      '  float x = (q.x+box.z*.94)/(box.z*1.94), y = q.y/box.w, r = length(vec2((q.x+box.z*.94)*(q.x < -box.z*.94 ? 1. : .55), q.y));',
      '  float cy = -.62*x*x, wd = .035+.40*x, u = (y-cy)/wd, st = .72+.56*nz(vec2(u*.045+.2, x*.012+.4));',
      '  float du = x > 0. ? exp(-u*u*(u < 0. ? 2.6 : 1.5))*pow(max(1.-x,0.), 1.9)*.36/(.35+2.4*x)*st : 0.;',
      '  float iw = .020+.075*x, v = (y-.10*x)/iw, io = x > 0. ? exp(-v*v*1.4)*pow(max(1.-x,0.),1.25)*.20*(.55+.9*nz(vec2(x*.10-t*.004, v*.02+.7))) : 0.;',
      '  float rr = r/box.w, co = exp(-rr*rr*420.)*.95 + exp(-rr*17.)*.42;',
      '  vec3 c = vec3(1.,.93,.80)*du + vec3(.46,.66,1.)*io + vec3(.86,.96,1.)*co; float ed = smoothstep(1.,.75,abs(y))*smoothstep(box.z,box.z*.9,abs(q.x));',
      '  o = vec4(dit(c*k*ed*veil()), 0.);',
      '}'].join('\n');

    // Uzay istasyonu: kafes, dört çift güneş paneli, modüller
    var ISS_F = F + [
      'uniform mat2 G; uniform vec3 c0;',
      'float bx(vec2 p, vec2 c, vec2 h, float s){ vec2 d = abs(p-c)-h; return clamp(.5-max(d.x,d.y)*s, 0., 1.); }',
      'void main(){',
      '  vec2 p = G*(q/box.z)*1.12; float s = box.z/1.12*length(G[0]); vec2 m = abs(p); vec4 c = vec4(0.);',
      '  float pa = max(bx(m, vec2(.86,.34), vec2(.085,.25), s), bx(m, vec2(.62,.34), vec2(.085,.25), s)), ra = bx(m, vec2(.27,.20), vec2(.05,.15), s);',
      '  float tr = bx(p, vec2(0.), vec2(.95,.026), s), mo = max(bx(p, vec2(0.,-.04), vec2(.052,.36), s), bx(p, vec2(0.,.16), vec2(.17,.045), s));',
      '  float gr = .82+.18*step(.5, fract(p.y*14.));',
      '  c = mix(c, vec4(vec3(.62,.40,.20)*gr, 1.), pa); c = mix(c, vec4(.80,.80,.78,1.), ra); c = mix(c, vec4(.60,.60,.60,1.), tr); c = mix(c, vec4(.96,.95,.92,1.), mo);',
      '  o = vec4(c.rgb*c0*veil(), c.a)*k;',
      '}'].join('\n');

    // Satürn halkasında güneşi yakalayan buz parçaları
    var ICE_V = '#version 300 es\n' + [
      'layout(location=0) in vec4 a; uniform vec3 at, L; uniform vec4 S; uniform mat2 V; uniform vec2 res2; uniform float t, px, k; out vec4 c; out float soft;',
      'void main(){',
      '  float r = mix(1.54, 2.24, a.x); if (abs(r-1.99) < .05) r += .09; float g = a.y*6.2831853 + t*.045/pow(r,1.5);',
      '  vec3 P = vec3(r*cos(g), r*sin(g)*S.x, -r*sin(g)*S.y); float b = dot(P,L), v = k*pow(max(sin(t*(.22+.30*a.z)+a.w*40.), 0.), 160.);',
      '  if (P.z < 0. && length(vec2(P.x, P.y/.915)) < 1.02) v = 0.; if (b < 0. && r*r-b*b < 1.05) v = 0.;',
      '  c = vec4(vec3(.90,.96,1.)*v, 0.); soft = 1.; vec2 s = at.xy + vec2(1.,-1.)*(V*vec2(P.x, P.y/.915))*at.z;',
      '  gl_Position = v < .01 ? vec4(3.,3.,0.,1.) : vec4(s.x/res2.x*2.-1., 1.-s.y/res2.y*2., 0., 1.); gl_PointSize = px*(4.+5.*a.w);',
      '}'].join('\n');

    /* ---------- Programlar: her biri boş anda, ilk olaydan önce derlenir ---------- */
    var SRC = { streak: [SPR_V, STREAK_F], glow: [SPR_V, GLOW_F], dust: [DUST_V, DUST_F], rock: [SPR_V, ROCK_F], comet: [SPR_V, COMET_F], iss: [SPR_V, ISS_F], ice: [ICE_V, DUST_F] };
    var NAMES = Object.keys(SRC), PR = {}, par = null, nextBuild = 0, seedBuf = null, ND = 0;
    function compile() {
      var n = NAMES.filter(function (k) { return !PR[k]; })[0];
      if (!n) return;
      if (n === 'streak') par = gl.getExtension('KHR_parallel_shader_compile');
      PR[n] = o.build(gl, SRC[n][0], SRC[n][1]);
    }
    /** Derlemesi bitmemiş programı bekletir: ilk kullanım kareyi takmasın. */
    function able(n) {
      var p = PR[n]; if (!p) return false;
      return !!p.u || !par || gl.getProgramParameter(p.p, par.COMPLETION_STATUS_KHR);
    }
    function reset() {
      PR = {}; seedBuf = null;
    }
    function seeds() {
      if (seedBuf) return;
      ND = v.small ? 420 : 760;
      var d = new Float32Array(ND * 4); for (var i = 0; i < d.length; i++) d[i] = Math.random();
      seedBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    }

    /* ---------- Durum ---------- */
    var v = null, clock = 0, R = Math.random, seen = {};
    function rand(a, b) { return a + (b - a) * R(); }
    var hits = [], meteors = [], bolts = [], rocks = [], comet = null, iss = null;
    var self = { busy: false };

    /* ---------- Gezegen üzerinde konum ----------
       Yer, gezegenin kendi enlem-boylamında saklanır: gezegen dönünce ve sayfa kayınca yerinde kalır. */
    function rows(a) { return a.M || (a.M = o.turn(a.lat, a.roll)); }
    function toView(a, p) {
      var m = rows(a), g = (p.u - 0.5 - a.spin) * TAU, s = Math.sqrt(Math.max(0, 1 - p.y * p.y)), q = [s * Math.sin(g), p.y, s * Math.cos(g)];
      return [m[0] * q[0] + m[1] * q[1] + m[2] * q[2], m[3] * q[0] + m[4] * q[1] + m[5] * q[2], m[6] * q[0] + m[7] * q[1] + m[8] * q[2]];
    }
    function toPlace(a, n) {
      var m = rows(a), q = [0, 1, 2].map(function (i) { return m[i] * n[0] + m[3 + i] * n[1] + m[6 + i] * n[2]; });
      return { u: Math.atan2(q[0], q[2]) / TAU + 0.5 + a.spin, y: clamp(q[1], -1, 1) };
    }
    function plane(a) { var c = a.c === undefined ? 1 : a.c, s = a.s || 0, b = a.ob || 1; return [c, s, -b * s, b * c]; }
    function toScreen(a, p) { var m = plane(a); return [a.x + (m[0] * p[0] + m[2] * p[1]) * a.R, a.y - (m[1] * p[0] + m[3] * p[1]) * a.R]; }
    function fromScreen(a, x, y) {
      var c = a.c === undefined ? 1 : a.c, s = a.s || 0, dx = (x - a.x) / a.R, dy = (a.y - y) / a.R, px = dx * c + dy * s, py = (-dx * s + dy * c) / (a.ob || 1), r = px * px + py * py;
      return r < 1 ? [px, py, Math.sqrt(1 - r)] : null;
    }
    function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
    function add(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }

    /** Noktada arka plan gerçekten görünüyor mu? 1: boşluk, 0.4: yazı üstü, 0: kart ya da görsel örtüyor. */
    function clear(x, y) {
      var n = document.elementFromPoint(x, y), k = 1;
      if (!n) return 0;
      if (/^(IMG|VIDEO|CANVAS|IFRAME|INPUT|TEXTAREA|BUTTON|A|svg|path|circle)$/.test(n.tagName)) return 0;
      for (var i = 0; i < n.childNodes.length; i++) if (n.childNodes[i].nodeType === 3 && n.childNodes[i].nodeValue.trim()) { k = 0.4; break; }
      while (n && n !== document.body && n !== document.documentElement) {
        var c = getComputedStyle(n), m = /rgba?\(([^)]+)\)/.exec(c.backgroundColor), p = m ? m[1].split(',') : [];
        if (c.backgroundImage !== 'none' || (p.length === 3 || (p.length === 4 && parseFloat(p[3]) > 0.3))) return 0;
        n = n.parentElement;
      }
      return k;
    }
    /** Gezegenin görünen yüzünde uygun yer arar; kartların tamamen örttüğü yeri seçmez. want: 0'ın altı istenmez. */
    function site(a, want, tries) {
      var best = null, top = 0, x0 = Math.max(12, a.x - a.R), x1 = Math.min(v.W - 12, a.x + a.R), y0 = Math.max(70, a.y - a.R), y1 = Math.min(window.innerHeight - 12, a.y + a.R);
      if (x1 - x0 < 30 || y1 - y0 < 30) return null;
      for (var i = 0; i < (tries || 26); i++) {
        var x = rand(x0, x1), y = rand(y0, y1), n = fromScreen(a, x, y);
        if (!n || n[2] < 0.22) continue;
        var w = want(dot(n, a.l)), c = w > 0 ? clear(x, y) : 0;
        if (!c) continue;
        w += c * 1.6 + R() * 0.5 - (Math.abs(x / v.W - v.sc[0]) < v.sc[1] ? 0.35 : 0);
        if (w > top) { top = w; best = n; }
      }
      return best && { n: best, score: top };
    }

    /* ---------- Çarpma ---------- */
    var KIND = {
      //        yerçekimi, sürtünme, hız, en yatık açı | ömür | toz rengi | çukur boyu | iz ömrü
      moon:    { pk: [2.1, 0, 6.2, 0.62], life: 7, dust: [0.66, 0.63, 0.59], s: 1, fade: [34, 58], fly: 1.9, k: 1 },
      mars:    { pk: [0.7, 0.95, 9.5, 0.36], life: 12, dust: [0.84, 0.60, 0.43], s: 1.05, fade: [40, 66], fly: 1.6, k: 1 },
      earth:   { life: 0, s: 0.8, fade: [2, 3], fly: 1.15, k: 0.5, air: 1 },
      jupiter: { pk: [1.7, 0.35, 3.4, 0.95], life: 8, dust: [0.22, 0.185, 0.16], s: 2.7, fade: [55, 85], fly: 1.7, k: 0.27, gas: 1 },
      saturn:  { pk: [1.7, 0.35, 3.4, 0.95], life: 8, dust: [0.27, 0.235, 0.19], s: 1.6, fade: [45, 75], fly: 1.7, k: 0.27, gas: 1 },
      neptune: { pk: [1.7, 0.35, 3.4, 0.95], life: 8, dust: [0.14, 0.20, 0.28], s: 1.7, fade: [45, 75], fly: 1.7, k: 0.5, gas: 1 }
    };
    /** n: çarpma noktası (gezegenin görünüm ekseninde). size: 1 olağan. */
    function impact(a, n, size, wait) {
      var own = hits.filter(function (h) { return h.k === a.k; });
      if (own.length >= 3) hits.splice(hits.indexOf(own[0]), 1);
      // yukarıdan, az çok gezegenin dışından gelir; yüzeye teğet geçmez
      var g = rand(-2.5, -0.65), d = norm([Math.cos(g), Math.sin(g), -rand(0.25, 0.6)]);
      if (dot(d, n) > -0.34) d = norm(add(d, n, -0.34 - dot(d, n) - 0.12));
      var kd = KIND[a.k], base = clamp(Math.min(v.W * 1.2, v.H) * 0.0060, 3.6, 7.2) * kd.s * size;
      var h = { k: a.k, kd: kd, p: toPlace(a, n), d: d, px: base, R0: a.R, len: rand(0.42, 0.58) * Math.min(v.W * 1.1, v.H) / a.R, t: -kd.fly - (wait || 0), size: size, seed: R() * 9 };
      hits.push(h); return h;
    }

    /** Parlama: bir anda patlar, ateş topu olarak söner. */
    function burst(t) { return t < 0 ? 0 : (30 * Math.exp(-t * 7.5) + 3.4 * Math.exp(-t * 1.25)) * Math.min(1, t * 24 + 0.35); }

    /* ---------- Zamanlama ---------- */
    var due = { hit: rand(8, 15), met: rand(2.4, 4), bolt: rand(0.6, 2), rock: rand(9, 16), iss: rand(10, 18), comet: rand(4, 14) }, quiet = 0, done = {};
    function every(k, a, b) { due[k] = clock + rand(a, b) * (v.calm ? 1.9 : 1); }
    function here(k) { var s = seen[k]; return s && clock - s.at < 0.25 ? s : null; }

    function autoHit() {
      if (clock < due.hit || clock < quiet || v.rush > 0.05) return;
      var c = ['earth', 'moon', 'mars', 'jupiter', 'neptune'].map(here).filter(function (s) { return s && clock - s.since > s.wait && s.e > 0.8; });
      // her gezegenin ilk çarpması ziyaretçi oradayken olur; sonrakiler seyrektir
      var fresh = c.filter(function (s) { return !done[s.a.k]; });
      if (!fresh.length && clock < quiet + 34) return;
      c = fresh.length ? fresh : c;
      var best = null;
      c.forEach(function (s) {
        var a = s.a, r = site(a, function (mu) { return a.k === 'earth' ? (mu < 0 ? 0.6 : 0.1) : a.k === 'moon' || a.k === 'mars' ? Math.max(0.05, 0.7 - Math.abs(mu - 0.16) * 1.3) : mu > 0.12 ? 0.6 : 0; });
        if (r && (!best || r.score > best.score)) { best = r; best.a = a; }
      });
      if (!best) { due.hit = clock + 1.6; return; }                 // görünen boş yer yok: biraz sonra yeniden bak
      strike(best.a, best.n, 1);
      done[best.a.k] = 1; quiet = clock + (best.a.k === 'earth' ? 14 : 26); every('hit', 6, 16);
    }
    /** Jüpiter'de parçalanmış kuyruklu yıldız: üç parça art arda, aynı enleme. */
    function strike(a, n, size) {
      if (a.k !== 'jupiter') { impact(a, n, size); return; }
      var ax = rows(a), up = [ax[1], ax[4], ax[7]], e = norm(cross(up, n)), first = impact(a, n, size, 0);
      [[0.150, 0.68, 0.62], [0.262, 0.52, 1.12]].forEach(function (f) { var h = impact(a, norm(add(n, e, -f[0])), size * f[1], f[2]); h.d = first.d; h.len = first.len; });
    }

    function meteor(a, r) {
      var n = r.n, g = R() * TAU, t = norm(cross(n, [Math.cos(g), Math.sin(g), 0.3])), L = clamp(rand(0.07, 0.17) * v.H / a.R, 0.03, 0.5);
      meteors.push({ k: a.k, a: toPlace(a, n), b: toPlace(a, norm(add(n, t, L))), t: 0, d: rand(0.55, 1.05), w: rand(0.75, 1.15), g: rand(0.45, 0.95) * (a.k === 'earth' ? 1 : 0.8) });
    }
    function storm(a, r) { bolts.push({ p: toPlace(a, r.n), t: 0, d: rand(0.5, 1.5), f: [R() * 9, rand(17, 30), rand(6, 11)], g: rand(0.5, 1.15) }); }

    function rock() {
      var side = R() < 0.5 ? -1 : 1, far = rand(0.35, 1), n = R() < 0.55 ? 1 + (R() * 3 | 0) : 1, px = clamp(Math.min(v.W, v.H) * 0.034, 13, 32) * mix(0.55, 1.15, far);
      var y = rand(0.14, 0.80) * v.H, vx = -side * rand(13, 24) * mix(0.7, 1.2, far) * clamp(v.W / 1200, 0.5, 1.2), vy = rand(-3, 3), i;
      for (i = 0; i < n; i++) {
        var r = i ? px * rand(0.14, 0.34) : px;
        rocks.push({ x: side > 0 ? v.W + px * 2 + i * rand(26, 60) : -px * 2 - i * rand(26, 60), y: y + (i ? rand(-46, 46) : 0), vx: vx * (i ? rand(0.96, 1.04) : 1), vy: vy, u: v.u, r: r, far: far,
          seed: R() * 50, ax: [1, rand(0.62, 0.86), rand(0.58, 0.82)], s: norm([rand(-1, 1), rand(-1, 1), rand(-1, 1)]), w: rand(0.10, 0.24) * (i ? 2 : 1), g: R() * TAU });
      }
    }
    function newComet() {
      // yıldızların arasında durur: gökyüzü dönünce onlarla birlikte kayar
      var x = rand(0.12, 0.88) * v.W, y = rand(0.16, 0.5) * v.H, nx = (x / v.W * 2 - 1) * v.ax, ny = (1 - y / v.H * 2) * v.tf;
      comet = { d: norm([0, 1, 2].map(function (i) { return v.F[i] + v.X[i] * nx + v.Y[i] * ny; })), g: rand(-0.9, 0.5) + (R() < 0.5 ? Math.PI : 0), t: 0, life: rand(55, 85), s: rand(0.8, 1.15), mv: [rand(-1, 1) * 0.0007, rand(-1, 1) * 0.0007, rand(-1, 1) * 0.0004] };
    }
    function newIss(a) {
      // ekranda görünen yayın ortasından geçen bir yörünge
      // girişte gece ufkunun hemen üstünden geçer: orada güneş görür
      var hero = a.R > v.H * 0.6, n = fromScreen(a, hero ? v.W * rand(0.5, 0.66) : a.x + rand(-0.2, 0.2) * a.R, hero ? a.y - a.R + v.H * rand(0.05, 0.10) : a.y + rand(-0.45, 0.1) * a.R);
      if (!n) return;
      var b = norm(add([1, rand(-0.22, 0.22), 0], n, -n[0])), dir = R() < 0.5 ? 1 : -1;
      iss = { a: n, b: [b[0] * dir, b[1] * dir, b[2] * dir], g: hero ? -Math.min(1.1, v.W / a.R * 0.72) : -1.75, w: hero ? 0.020 : 0.042, end: hero ? 1.1 : 1.8, t: 0 };
    }

    /* ---------- Kare başı ---------- */
    function begin(view, dt) {
      v = view; clock += dt; var i, a, r, s;
      if (v.age > 2 && clock > nextBuild) { nextBuild = clock + 0.3; compile(); }
      function run(list, f) { for (i = list.length - 1; i >= 0; i--) { list[i].t += dt; if (f(list[i])) list.splice(i, 1); } }
      run(hits, function (h) { return h.t > h.kd.fade[1]; });
      run(meteors, function (m) { return m.t > m.d + 1.1; });
      run(bolts, function (b) { return b.t > b.d; });
      rocks = rocks.filter(function (k) { k.x += k.vx * dt; k.y += k.vy * dt; k.g += k.w * dt; var y = rockY(k); return (k.vx > 0 ? k.x < v.W + 90 : k.x > -90) && y > -v.H * 0.8 && y < v.H * 1.8; });
      if (comet) { comet.t += dt; if (comet.t > comet.life) { comet = null; every('comet', 45, 90); } else comet.d = norm(add(comet.d, comet.mv, dt)); }
      if (iss) { iss.t += dt; iss.g += iss.w * dt; if (iss.g > iss.end) { iss = null; every('iss', 35, 70); } }

      if (able('streak') && able('glow') && able('dust')) {
        autoHit();
        s = here('earth');
        if (s && clock > due.met) {
          a = s.a; r = site(a, function (mu) { return mu < 0.02 ? 0.9 : 0; }, 14);
          if (r && meteors.length < 3) { meteor(a, r); if (R() < 0.18) meteor(a, r); }
          every('met', 4.5, 12);
        }
        if (s && clock > due.bolt) {
          a = s.a; r = bolts.length < 3 && site(a, function (mu) { return mu < -0.08 ? 1 : 0; }, 14);
          if (r) { storm(a, r); if (R() < 0.5 && bolts.length < 3) storm(a, { n: norm(add(r.n, [rand(-1, 1), rand(-1, 1), 0], 50 / a.R)) }); }
          every('bolt', 2.6, 8);
        }
      }
      if (clock > due.rock && !rocks.length && v.level < 3 && able('rock')) { rock(); every('rock', 55, 95); }
      if (clock > due.iss && !iss && able('iss')) { s = here('earth'); if (s && !v.calm) newIss(s.a); every('iss', 6, 12); }
      if (clock > due.comet && !comet && v.prog > 0.42 && able('comet')) newComet();

      self.busy = meteors.length > 0 || hits.some(function (h) { return h.t < 5; });
      if (comet) drawComet();
      if (rocks.length) rocks.forEach(function (k) { if (k.far < 0.62) drawRock(k); });
    }

    /** Gezegen çizilirken çağrılır: çarpma ve şimşek değerlerini gölgelendiriciye verir. */
    var HU = new Float32Array(12), KU = new Float32Array(12), ZU = new Float32Array(12);
    function mark(a, u, e) {
      var s = seen[a.k];
      if (!s || clock - s.at > 0.25) s = seen[a.k] = { since: clock, wait: rand(2.5, 9) };
      s.a = a; s.at = clock; s.e = e;
      HU.fill(0); KU.fill(0);
      hits.filter(function (h) { return h.k === a.k; }).slice(0, 3).forEach(function (h, i) {
        h.n = toView(a, h.p); h.s = h.px / h.R0;
        if (h.t < 0 || h.n[2] < -0.2) return;
        var t = h.t, dim = v.calm ? 0.5 : 1, kd = h.kd;
        HU.set([h.n[0], h.n[1], h.n[2], h.s], i * 4);
        KU.set([burst(t) * kd.k * dim , kd.air ? 0 : Math.exp(-t / (kd.gas ? 0.8 : 2.3)) * dim, kd.air ? 0 : ease(t / 0.5) * (1 - ease((t - kd.fade[0]) / (kd.fade[1] - kd.fade[0]))), t], i * 4);
      });
      gl.uniform4fv(u['H[0]'], HU); gl.uniform4fv(u['K[0]'], KU);
      if (u['Z[0]']) {
        ZU.fill(0);
        bolts.slice(0, 3).forEach(function (b, i) {
          // art arda kısa çakışlar: iki dalganın üst üste geldiği anlar
          var n = toView(a, b.p), f = Math.max(0, Math.sin(b.t * b.f[1] + b.f[0])) * Math.max(0, Math.sin(b.t * b.f[2] + b.f[0] * 2));
          ZU.set([n[0], n[1], n[2], Math.pow(f, 1.6) * b.g * Math.sin(Math.PI * Math.min(1, b.t / b.d)) * 6 * (v.calm ? 0.6 : 1)], i * 4);
        });
        gl.uniform4fv(u['Z[0]'], ZU); gl.uniform1f(u.zs, clamp(Math.min(v.W, v.H) * 0.030, 12, 30) / a.R);
      }
    }

    /* ---------- Çizim ---------- */
    function use(n) {
      var p = o.ready(gl, PR[n]), u = p.u;
      gl.useProgram(p.p); o.sampler(p, 'noi', 4, o.noise());
      gl.uniform2f(u.res2, v.W, v.H); if (u.res) gl.uniform2f(u.res, gl.drawingBufferWidth, gl.drawingBufferHeight);
      if (u.scr) gl.uniform4f(u.scr, v.sc[0], v.sc[1], v.sc[2], v.sc[3] || 0);
      if (u.t) gl.uniform1f(u.t, clock);
      return u;
    }
    function sprite(u, x, y, w, h, dx, dy, k) { gl.uniform4f(u.box, x, y, w, h); gl.uniform2f(u.dir, dx, dy); gl.uniform1f(u.k, k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

    /** p0 (iz sonu) ile p1 (baş) arasında yanan çizgi. */
    function streak(p0, p1, w, glow, k, head, c0, c1, c2) {
      var dx = p1[0] - p0[0], dy = p1[1] - p0[1], len = Math.hypot(dx, dy); if (len < 0.5) { dx = 1; dy = 0; len = 1; } else { dx /= len; dy /= len; }
      var hl = len / 2 + glow, u = use('streak');
      gl.uniform3f(u.w, glow, w, len); gl.uniform3fv(u.c0, c0); gl.uniform3fv(u.c1, c1); gl.uniform3fv(u.c2, c2); gl.uniform1f(u.head, head);
      sprite(u, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, hl, glow, dx, dy, k * v.e * (v.calm ? 0.55 : 1));
    }

    /** Gezegenin üstünde olup bitenler. */
    function over(a) {
      var dim = v.calm ? 0.55 : 1;
      hits.forEach(function (h) {
        if (h.k !== a.k || !h.n || !able('dust')) return;
        var kd = h.kd, t = h.t, s = toScreen(a, h.n), comets = kd.gas;
        if (t > -kd.fly && t < 0.45) {                              // geliş: yaklaştıkça parlar
          var f = Math.min(1, 1 + t / kd.fly), tail = clamp(f - (comets ? 0.42 : 0.30) * (0.4 + 0.6 * f), 0, 1), hot = kd.air || kd === KIND.mars ? ease((f - 0.35) / 0.6) : ease(f) * 0.8;
          var A = toScreen(a, add(h.n, h.d, -h.len * (1 - tail))), B = toScreen(a, add(h.n, h.d, -h.len * (1 - f)));
          var k = ease((t + kd.fly) / 0.7) * (t > 0 ? 1 - t / 0.45 : 1), w = h.px * (comets ? 0.16 : 0.20) + 0.35;
          if (comets) streak(A, B, w * 1.25, 13 + h.px * 0.6, k * 0.62, t > 0 ? 0 : 0.8, [0.28, 0.40, 0.58], [0.80, 0.86, 0.95], [0.92, 0.97, 1]);
          else if (kd.air) streak(A, B, w + 0.3, 12 + h.px * hot, k * (0.35 + 0.65 * hot), t > 0 ? 0 : 0.5 + 0.5 * hot, [0.66, 0.32, 0.16], [0.80, 0.98, 0.86], [0.90, 1, 0.96]);
          else streak(A, B, w, 11 + h.px * (1 + hot), k * (0.42 + 0.58 * hot), t > 0 ? 0 : 0.55 + 0.45 * hot, [mix(0.40, 0.75, hot), mix(0.38, 0.28, hot), mix(0.36, 0.10, hot)], [1, mix(0.86, 0.72, hot), mix(0.74, 0.42, hot)], [1, 0.93, 0.80]);
        }
        if (t < 0) return;
        if (t < kd.life) debris(a, h);
        if (h.n[2] > -0.05 && t < 4.5) {
          var b = 1.15 * Math.exp(-t * 5.2) + 0.34 * Math.exp(-t * 1.1), g = h.px * (kd.gas ? 6 : 15) * (0.8 + 0.5 * Math.min(1, t * 2.2)), c = Math.exp(-t * 1.5), u = use('glow');
          if (kd.air) gl.uniform3f(u.c0, 0.74, 0.96, 0.90); else gl.uniform3f(u.c0, 1, 0.42 + 0.44 * c, 0.16 + 0.52 * c * c);
          var up = toScreen(a, add(h.n, h.n, h.s * (kd.gas ? 1.2 : 0.7) * Math.min(1.6, t * 1.4)));
          sprite(u, up[0], up[1], g, g, 1, 0, b * kd.k * Math.min(1, t * 24 + 0.35) * v.e * dim);
        }
      });

      if (a.k === 'earth') {
        meteors.forEach(function (m) {
          if (m.k !== a.k || !able('streak')) return;
          var A = toView(a, m.a), B = toView(a, m.b), f = Math.min(1, m.t / m.d), tl = clamp((m.t - m.d * 0.42) / (m.d * 1.5), 0, 1), up = 1 + 6 / a.R;
          var P = function (q) { return toScreen(a, [mix(A[0], B[0], q) * up, mix(A[1], B[1], q) * up, 0]); };
          var k = m.g * Math.min(1, m.t * 9) * (m.t > m.d ? Math.exp(-(m.t - m.d) * 3.4) * 0.55 : 0.55 + 0.45 * Math.sin(Math.PI * Math.pow(f, 1.6)) + 0.9 * Math.exp(-Math.pow((f - 0.86) / 0.06, 2)));
          if (A[2] > 0.02) streak(P(tl), P(f), m.w, 8, k, m.t > m.d ? 0 : 1, [0.62, 0.30, 0.16], [0.72, 0.95, 0.80], [0.86, 1, 0.93]);
        });
        if (iss && able('iss')) drawIss(a);
      }
      if (a.k === 'saturn' && able('ice') && v.level < 3) ice(a);
      o.useQuad();
    }

    function debris(a, h) {
      seeds(); var u = use('dust'), kd = h.kd, n = h.n, ta = norm(cross(n, [0.31, 0.94, 0.12])), m = plane(a);
      gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
      gl.uniform3f(u.at, a.x, a.y, a.R); gl.uniform3fv(u.N0, n); gl.uniform3fv(u.Ta, ta); gl.uniform3fv(u.Tb, cross(n, ta)); gl.uniform3fv(u.L, a.l); gl.uniform3fv(u.dust, kd.dust);
      gl.uniformMatrix2fv(u.V, false, m); gl.uniform4f(u.pk, kd.pk[0], kd.pk[1], kd.pk[2], kd.pk[3]); gl.uniform4f(u.pq, h.t, h.s, v.dpr, kd.life);
      gl.uniform1f(u.gain, v.e * (v.calm ? 0.55 : 1) * (kd.gas ? 0.5 : 1));
      gl.drawArrays(gl.POINTS, 0, Math.round(ND * (h.size < 0.8 ? 0.5 : 1) * (v.level > 1 ? 0.6 : 1)));
      o.useQuad();
    }
    function ice(a) {
      seeds(); var u = use('ice');
      gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
      gl.uniform3f(u.at, a.x, a.y, a.R); gl.uniform3fv(u.L, a.l); gl.uniform4f(u.S, a.open[0], a.open[1], 0, 0); gl.uniformMatrix2fv(u.V, false, plane(a));
      gl.uniform1f(u.px, v.dpr); gl.uniform1f(u.k, v.e * (v.calm ? 0.4 : 0.85)); gl.drawArrays(gl.POINTS, 0, 90);
    }
    function drawIss(a) {
      var c = Math.cos(iss.g), s = Math.sin(iss.g), P = [0, 1, 2].map(function (i) { return (iss.a[i] * c + iss.b[i] * s) * 1.045; });
      if (P[2] < 0 && P[0] * P[0] + P[1] * P[1] < 1) return;
      var q = toScreen(a, P); if (q[0] < -40 || q[0] > v.W + 40 || q[1] < -40 || q[1] > v.H + 40) return;
      var b = dot(P, a.l), sh = b < 0 ? ease((Math.sqrt(Math.max(0, dot(P, P) - b * b)) - 0.985) / 0.03) : 1;       // Dünya'nın gölgesine girince kararır
      var dx = -iss.a[0] * s + iss.b[0] * c, dy = iss.a[1] * s - iss.b[1] * c, l = Math.hypot(dx, dy) || 1, r = clamp(Math.min(v.W, v.H) * 0.0145, 9, 14);
      var gleam = 1 + 1.1 * Math.exp(-Math.pow((iss.g + 0.12) / 0.035, 2)), u = use('iss');
      gl.uniformMatrix2fv(u.G, false, [1, 0.10, 0.25, 1.45]); gl.uniform3f(u.c0, 0.92 * (0.07 + 0.93 * sh) * gleam, 0.88 * (0.08 + 0.92 * sh) * gleam, 0.82 * (0.10 + 0.90 * sh) * gleam);
      // kafes uçuş yönüne dik durur
      sprite(u, q[0], q[1], r, r, -dy / l, dx / l, ease(iss.t / 2) * v.e);
    }
    function rockY(k) { return k.y - (v.u - k.u) * v.H * mix(0.30, 0.62, k.far); }
    function drawRock(k) {
      var y = rockY(k); if (y < -60 || y > v.H + 60) return;
      var u = use('rock'), c = Math.cos(k.g), s = Math.sin(k.g), i = 1 - c, x = k.s, L = light();
      gl.uniformMatrix3fv(u.Q, false, [c + x[0] * x[0] * i, x[1] * x[0] * i + x[2] * s, x[2] * x[0] * i - x[1] * s, x[0] * x[1] * i - x[2] * s, c + x[1] * x[1] * i, x[2] * x[1] * i + x[0] * s, x[0] * x[2] * i + x[1] * s, x[1] * x[2] * i - x[0] * s, c + x[2] * x[2] * i]);
      gl.uniform3fv(u.L, L); gl.uniform3fv(u.ax, k.ax); gl.uniform1f(u.seed, k.seed); gl.uniform1f(u.far, mix(0.62, 1, k.far) * (v.calm ? 0.6 : 1));
      sprite(u, k.x, y, k.r, k.r, 1, 0, v.e);
    }
    /** Ekrandaki en yakın gezegenin güneşi: taşlar da aynı yönden aydınlanır. */
    var sun = [0.7, 0.4, 0.45];
    function light() {
      var best = null; Object.keys(seen).forEach(function (k) { var s = here(k); if (s && (!best || s.a.R > best.R)) best = s.a; });
      if (best) sun = norm(add(sun, [best.l[0], best.l[1], Math.max(best.l[2], 0.12)], 0.03));
      return sun;
    }
    function drawComet() {
      var z = dot(comet.d, v.F); if (z < 0.1) { comet.t = Math.max(comet.t, comet.life - 0.1); return; }
      // v.X ve v.Y görüş açısıyla ölçekli: birim eksene bölünür
      var x = dot(comet.d, v.X) / (v.ax * v.ax) / z, y = dot(comet.d, v.Y) / (v.tf * v.tf) / z, w = clamp(Math.min(v.W, v.H) * 0.20, 80, 190) * comet.s;
      if (Math.abs(x) > 1.6 || Math.abs(y) > 1.8) { comet.t += 0.05; return; }
      var c = Math.cos(comet.g), s = Math.sin(comet.g), u = use('comet');
      sprite(u, (x * 0.5 + 0.5) * v.W + c * w * 0.94, (0.5 - y * 0.5) * v.H + s * w * 0.94, w, w * 0.5, c, s, ease(comet.t / 6) * ease((comet.life - comet.t) / 6) * v.e * (v.calm ? 0.35 : 0.62));
    }
    function front() { rocks.forEach(function (k) { if (k.far >= 0.62 && able('rock')) drawRock(k); }); }

    /* ---------- Gizli sürpriz: tıklanan yere göktaşı ---------- */
    var down = null, lastTap = -9;
    function tap(x, y, force) {
      if (!v || !able('dust') || (!force && (!o.open() || clock - lastTap < 0.35))) return false;
      var hit = null;
      Object.keys(seen).forEach(function (k) { var s = here(k), n = s && fromScreen(s.a, x, y); if (n && n[2] > 0.1 && (!hit || s.a.R < hit.a.R)) hit = { a: s.a, n: n }; });
      if (!hit || (!force && clear(x, y) < 0.3)) return false;
      lastTap = clock; done[hit.a.k] = 1; quiet = clock + 26;
      strike(hit.a, hit.n, 1); return true;
    }
    window.addEventListener('pointerdown', function (e) { down = e.isPrimary && !e.button ? [e.clientX, e.clientY, e.timeStamp] : null; }, { passive: true });
    window.addEventListener('pointerup', CX.safe('cosmos-tap', function (e) {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 9 || e.timeStamp - down[2] > 450) return;
      if (e.target.closest && e.target.closest('a,button,input,textarea,select,label,summary,[role="button"],[role="dialog"],[contenteditable]')) return;
      var s = window.getSelection && getSelection(); if (s && !s.isCollapsed) return;
      tap(e.clientX, e.clientY);
    }), { passive: true });

    self.reset = reset; self.begin = begin; self.mark = mark; self.over = over; self.front = front; self.tap = tap;
    // deneme ve ekran görüntüsü için: istenen olayı hemen başlatır
    self.state = function () { return { hits: hits.map(function (h) { return h.k + ':' + h.t.toFixed(1); }), meteors: meteors.length, bolts: bolts.length, rocks: rocks.length, comet: !!comet, iss: !!iss, clock: clock }; };
    self.play = function (what, x, y) {
      while (NAMES.some(function (n) { return !PR[n]; })) compile();
      NAMES.forEach(function (n) { o.ready(gl, PR[n]); });
      if (what === 'hit') return tap(x, y, true);
      if (what === 'rock') { rock(); rocks.forEach(function (k, i) { k.x = x + (i ? rand(-90, 90) : 0); k.y = y + (i ? rand(-50, 50) : 0); }); }
      if (what === 'comet') newComet();
      var s = here('earth'); if (!s) return;
      if (what === 'iss') { newIss(s.a); if (iss) { iss.g = x || 0; iss.t = 3; } }
      if (what === 'met') meteor(s.a, { n: fromScreen(s.a, x, y) });
      if (what === 'bolt') storm(s.a, { n: fromScreen(s.a, x, y) });
    };
    return self;
  };
})();
