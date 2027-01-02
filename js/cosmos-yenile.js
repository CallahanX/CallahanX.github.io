/* ==========================================================
   CALLAHAN // cosmos-yenile.js — Gezegen baştan oluşur
   Ekrandaki gezegen belirli aralıklarla kendini yeniler:
     1. Yüzey altıgen plakalara ayrılır, plakalar parçacıklara dağılır
     2. Altından gezegenin iskeleti (koyu metal kafes) çıkar
     3. Parçacıklar yörüngeden geri dönüp plakaları yeniden kurar;
        yüzey önce iri, sonra ince mozaik olarak netleşir
   - Gezegen önce ayrı bir dokuya çizilir: parçacıklar rengini oradan,
     kalktıkları noktadan alır. Gezegen kodları (js/cosmos.js) değişmez
   - Aynı anda tek gezegen yenilenir; kaydırırken ve kalite
     ölçülürken başlamaz
   - Efekt yokken hiçbir şey çizilmez, hareket azaltmada kurulmaz
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX) return;
  var ILK = 9, ARA = 40, ARA_SAKIN = 90, BOSLUK = 14;      // sn: gezegen görününce ilk bekleme, tekrar aralığı, okuma sayfalarında aralık, iki yenilenme arası en az
  var DT = 2.3, T1 = 2.9, RT = 2.7, D1 = 1.0, D2 = 1.7;    // dağılma cephesi, kurulmanın başı, kurulma cephesi; plakanın dağılma ve kurulma süresi (sn)
  var SON = T1 + RT + 0.35 + D2 + 0.1, COK = 48000;

  var ORTAK = [
    'uniform vec3 at, L, W; uniform vec2 sp; uniform float px, en, sn, halka; uniform vec4 C;',
    'float h1(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }',
    /* altıgen ızgara: xy hücre içi konum, zw hücre kimliği */
    'vec4 hx(vec2 p){ const vec2 s = vec2(1.,1.7320508); vec4 c = floor(vec4(p, p-vec2(.5,.8660254))/s.xyxy)+.5; vec4 h = vec4(p-c.xy*s, p-(c.zw+.5)*s); return dot(h.xy,h.xy) < dot(h.zw,h.zw) ? vec4(h.xy, c.xy) : vec4(h.zw, c.zw+.5); }',
    /* diskten küre yüzeyine açılım ve geri dönüş: plakalar kenara doğru daralır */
    'vec2 ac(vec2 d){ float r = length(d); return d*((r < 1. ? asin(r) : .5707963+r)/max(r,1e-5)); }',
    'vec2 kapa(vec2 m){ float s = length(m); return m*((s < 1.5707963 ? sin(s) : s-.5707963)/max(s,1e-5)); }',
    /* plakanın dağılmaya ve kurulmaya başladığı an */
    'vec2 zaman(vec2 id, vec2 m){ float a = h1(id+.5), b = h1(id*1.7+9.), w = .05*sin(m.x*9.+m.y*5.)+.04*sin(m.y*13.-m.x*4.);',
    '  float z = (length(m-C.xy)/sp.x+w)*' + DT.toFixed(2) + '+a*.30; return vec2(z, max(' + T1.toFixed(2) + '+(length(m-C.zw)/sp.y+w)*' + RT.toFixed(2) + '+b*.35, z+' + (D1 + 0.25).toFixed(2) + ')); }'
  ].join('\n');

  var KAT_V = '#version 300 es\nin vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }';
  function kat(veil) {
    return veil + ORTAK + [
      'uniform sampler2D K; uniform float guc; out vec4 o;',
      'vec4 al(vec2 q){ vec2 d = kapa(q*en/at.z); return texture(K, vec2((at.x+d.x*at.z)*px/res.x, 1.-(at.y-d.y*at.z)*px/res.y)); }',
      'float kn(vec2 u){ u = abs(u); return max(dot(u, vec2(.5,.8660254)), u.x)*2.; }',
      'void main(){',
      '  vec4 k = texelFetch(K, ivec2(gl_FragCoord.xy), 0); vec2 p = vec2(gl_FragCoord.x, res.y-gl_FragCoord.y)/px, d = vec2(p.x-at.x, at.y-p.y)/at.z; float r = length(d);',
      '  if (k.a+k.r+k.g+k.b < .003 && r > 1.) discard;',
      '  vec2 q = ac(d)*at.z/en; vec4 h = hx(q); vec2 z = zaman(h.zw, (q-h.xy)*en/at.z); float s1 = (sn-z.x)/' + D1.toFixed(2) + ', s2 = (sn-z.y)/' + D2.toFixed(2) + ';',
      '  if (r > 1. && halka < .5) { vec2 y = zaman(vec2(0.), ac(d)); float g = smoothstep(0., 1.3, sn-y.x+.2)*(1.-smoothstep(.1, 1.7, sn-y.y)); o = k*(1.-.85*g); return; }',   // hava: yüzeyle birlikte sönüp yanar
      '  if (s1 <= 0. || s2 >= 1.) { o = k; return; }',
      '  s1 = min(s1, 1.); float ge = max(s2, 0.);',
      '  float w = 2./(en*px), t = kn(h.xy), rn = h1(h.zw+3.), v = pow(veil(), .46)*guc; vec4 a = hx(q*4.); float rs = h1(a.zw+h.zw*.37);',
      '  vec3 N = vec3(d, sqrt(max(1.-r*r, 0.))); float l = pow(max(dot(N,L), 0.), .75);',
      /* iskelet: koyu metal kafes, kurulma cephesi yaklaşınca kafesten ışık geçer */
      '  float c1 = smoothstep(.93-w*1.5, .985, t), c2 = smoothstep(.80, .98, kn(a.xy))*smoothstep(.9, .35, w*4.), ce = exp(-pow((sn-z.y+.16)/.20, 2.))*(.30+.70*veil());',
      '  vec3 isk = k.rgb*.10 + (vec3(.030,.035,.044) + vec3(.085,.098,.118)*l*(.72+.28*rn) + vec3(.27,.33,.39)*(c1*.85+c2*.20)*(.16+l) + vec3(.20,.56,.70)*(c1*.95+c2*.34+.07)*ce*(.45+.55*rn))*v;',
      '  float var = 0.; vec3 y = k.rgb;',
      '  if (ge <= 0.) {',
      /* dağılma: plaka kalkar, kenarı parlar, küçük gözeler birer birer kopar */
      '    float bo = 1.-.20*smoothstep(0.,.35,s1), pl = smoothstep(bo+w, bo-w, t), ko = rs*.62+.34-s1; var = pl*smoothstep(0., .08, ko);',
      '    float kop = exp(-pow(ko/.09, 2.)), eg = dot(h.xy, vec2(-.6,.8))*(.4+1.2*rn)*smoothstep(0.,.4,s1);',
      '    y = y*(1.+eg*1.5) + (vec3(.34,.50,.58)*smoothstep(bo-.15, bo-.02, t)*.85*smoothstep(0.,.25,s1) + vec3(.36,.56,.64)*kop*.55)*v*(.22+.78*l);',
      '  } else {',
      /* kurulma: gözeler dolar; renk iri mozaikten ince mozaiğe, oradan gerçek yüzeye netleşir */
      '    float gel = s2*2.5-rs*.95; var = smoothstep(0., .05, gel); vec4 b = hx(q*9.+2.);',
      '    vec3 A = al(q-a.xy/4.).rgb*k.a, B = al(q-b.xy/9.).rgb*k.a; y = mix(mix(A, B, smoothstep(.36,.50,s2+rn*.06)), k.rgb, smoothstep(.56,.76,s2+rn*.06));',
      '    y += (vec3(.38,.60,.68)*exp(-max(gel,0.)*4.5)*.80*(.22+.78*l) + vec3(.28,.46,.54)*c1*(1.-smoothstep(.50,1.,s2))*(.14+.60*l))*v;',
      '  }',
      '  if (r > 1.) { o = k*var + vec4(vec3(.10,.125,.15)*c1*.5*v*k.a*(1.-var), 0.); o.rgb += (y-k.rgb)*var*k.a; return; }',   // Satürn\'ün halkaları
      '  o = vec4(mix(isk*k.a, y, var), k.a);',
      '}'].join('\n');
  }

  var TOZ_V = '#version 300 es\nprecision highp float; precision highp sampler2D;\n' + ORTAK + [
    'layout(location=0) in vec4 a; uniform sampler2D K; uniform vec2 res; uniform vec4 bb; uniform vec3 hr; uniform vec4 scr; uniform float guc, yan; out vec3 c; out vec3 yn; out float op;',
    'float veil2(vec2 p){ float y = scr.w > 0. ? smoothstep(scr.w+.05, scr.w-.20, 1.-p.y*px/res.y) : 1.; return 1.-scr.z*y*smoothstep(scr.y+.14-.025*yan, scr.y-.08*(1.-yan), abs(p.x*px/res.x-scr.x)); }',
    'vec3 don(vec3 p, float u){ float s = sin(u), k = cos(u); return p*k + cross(W,p)*s + W*dot(W,p)*(1.-k); }',
    'vec4 b; vec2 z;',
    'float dal(vec3 n){ return .5+.28*sin(n.x*5.1+n.y*7.3+n.z*3.1+C.x*9.)+.22*sin(n.y*15.7-n.x*11.9+n.z*6.+C.y*7.); }',
    /* parçacığın t anındaki yeri (gezegen yarıçapı cinsinden, z bize doğru) */
    'vec3 konum(vec3 n, float t){',
    '  float u = max(t-z.x-a.z*.55, 0.), g = clamp(1.+(t-z.y-a.w*.50)/1.55, 0., 1.), k = (1.-exp(-u*1.5))*(1.-g*g*(2.6-1.6*g));',
    '  float e = dal(n), f = dal(n.zxy*1.3+.7); vec3 p = don(n*(1.+k*hr.x*(.05+.85*b.x*b.x*(.25+1.1*e)+.22*e)), (k*hr.y+k*u*hr.z)*(.12+.38*b.y+.85*f));',
    '  return p + k*hr.x*.10*vec3(sin(b.z*6.28+t*1.3), sin(b.w*6.28+t*1.1), cos(b.x*6.28+t));',
    '}',
    'void main(){',
    '  gl_Position = vec4(2.,2.,0.,1.); gl_PointSize = 1.; c = vec3(0.); yn = vec3(1.,0.,1.); op = 0.;',
    '  vec2 d = mix(bb.xy, bb.zw, a.xy); float r = length(d); if (r > .997 && halka < .5) return;',
    '  vec2 q = ac(d)*at.z/en; vec4 h = hx(q); z = zaman(h.zw, (q-h.xy)*en/at.z); b = fract(a.zwxy*vec4(97.3,61.7,83.1,71.9)+a.yxwz*13.);',
    '  if (sn < z.x+a.z*.55 || sn > z.y+a.w*.50) return;',
    '  vec2 ev = vec2(at.x+d.x*at.z, at.y-d.y*at.z); vec4 k = textureLod(K, vec2(ev.x*px/res.x, 1.-ev.y*px/res.y), 0.); if (k.a < .06) return;',
    '  vec3 n = r < 1. ? vec3(d, sqrt(1.-r*r)) : vec3(d, -dot(d, W.xy)/max(W.z, .05)), P = konum(n, sn), O = konum(n, sn-.035);',
    '  if (P.z < 0. && dot(P.xy,P.xy) < 1.) return;',
    '  vec2 p = vec2(at.x+P.x*at.z, at.y-P.y*at.z), v = vec2(P.x-O.x, O.y-P.y)*at.z;',
    '  float bo = (.70+1.5*b.z*b.z*b.z)*(at.z < 170. ? .85 : 1.1), uz = clamp(length(v)/(bo*2.4), 1., 3.2), ta = sn*(1.5+3.5*b.x)+b.w*6.28, yu = abs(cos(ta)), kal = (sn-z.x-a.z*.55), gel = z.y+a.w*.50-sn;',
    '  gl_Position = vec4(p.x*px/res.x*2.-1., 1.-p.y*px/res.y*2., 0., 1.); gl_PointSize = max(bo*2.*uz*px, 1.5); yn = vec3(length(v) > .4 ? normalize(v) : vec2(cos(b.y*6.28),sin(b.y*6.28)), max(uz, 1./(.38+.62*yu)));',
    '  float l = max(dot(normalize(P), L), 0.), vp = pow(veil2(p), .46)*guc, ve = max(pow(veil2(ev), .46), .2), is = exp(-kal*3.2)+.9*exp(-gel*4.5);',
    /* kalktığı yerin rengi + yükselince ışık alan metal + kopuş ve yerine oturma parıltısı */
    '  c = k.rgb/k.a*min(1., vp/(ve*max(guc,.01)))*(.62+.50*yu) + (vec3(.34,.40,.47)*(.14+.80*l)*(.25+.55*yu) + vec3(.62,.70,.76)*pow(yu, 26.)*(.05+.85*l) + vec3(.36,.58,.66)*is*(.22+.65*l))*vp; op = smoothstep(0.,.14,kal)*(.55+.45*b.y);',
    '}'].join('\n');
  var TOZ_F = '#version 300 es\nprecision highp float; in vec3 c; in vec3 yn; in float op; out vec4 o; void main(){ vec2 p = gl_PointCoord*2.-1.; p = vec2(dot(p, yn.xy), dot(p, vec2(-yn.y, yn.x))*yn.z); p = abs(p); float a = smoothstep(1., .58, max(dot(p, vec2(.5,.866)), p.x))*op; o = vec4(c*a, a*.92); }';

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
      is = { k: a.k, t0: now, son: now, n: 0, top: 0, bb: b, C: [c0[0], c0[1], c1[0], c1[1]], sp: [m0, m1], en: Math.max(12, Math.min(v.small ? 18 : 25, a.R * 0.055)) / a.R,   // plaka eni yarıçapa bağlı: kaydırırken plakalar yüzeyde kaymaz
       
        adet: Math.round(Math.max(3000, Math.min(COK * 0.58, alan(a, v) / (v.small ? 9 : 9))) * (v.level > 1 ? 0.5 : 1) * yuk * (a.k === 'saturn' ? 1.7 : 1)) };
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
          gl.uniform4f(u.C, is.C[0], is.C[1], is.C[2], is.C[3]); gl.uniform1f(u.guc, guc); gl.uniform4f(u.scr, perde[0], perde[1], perde[2], perde[3]); gl.uniform1f(u.yan, perde[4]);
        }
        var y = o.ready(gl, yuz), t = o.ready(gl, toz);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, K);
        o.useQuad(); gl.useProgram(y.p); ortak(y.u); gl.enable(gl.SCISSOR_TEST);
        gl.scissor(Math.floor(b[0] * v.dpr), Math.floor(h - b[3] * v.dpr), Math.max(0, Math.ceil((b[2] - b[0]) * v.dpr)), Math.max(0, Math.ceil((b[3] - b[1]) * v.dpr)));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.SCISSOR_TEST);
        gl.useProgram(t.p); ortak(t.u); gl.uniform4f(t.u.bb, is.bb[0], is.bb[1], is.bb[2], is.bb[3]);
        // yükselme ve yörünge payı piksel cinsinden sabit: dev ufukta da küçük gezegende de aynı ölçekte görünür
        var R = a.R; gl.uniform3f(t.u.hr, Math.min(0.55, 170 / R), Math.min(1.7, 260 / R), Math.min(0.20, 34 / R));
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
