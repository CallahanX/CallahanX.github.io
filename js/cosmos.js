/* ==========================================================
   CALLAHAN // cosmos.js — Uzay arka planı
   Bulutsu, renk değiştiren yıldızlar ve arkada bekleyen Ultron.
   Ağır hesap (hacimsel bulutsu, Ultron'un 3B modeli ve ışığı) önceden
   yapılıp img/cosmos/ içine kaydedildi; burada yalnızca birkaç doku
   okunup birleştirilir. Bu yüzden görüntü zengin, yük hafiftir.
   - Sayfa yüklendikten sonra başlar, açılışı geciktirmez
   - Kare hızını ölçer: cihaz zorlanırsa çözünürlüğü kademeli düşürür
   - Hareketsizken 30 kare/sn; sekme gizliyken ve film açıkken durur
   - Hareket azaltma tercihinde tek kare; WebGL yoksa düz görsel
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.register) return;
  var VER = '?v=20261228k', DIR = 'img/cosmos/';

  /* ---------- Gölgelendiriciler ---------- */
  var HEAD = 'precision highp float;\n';
  var QUAD_V = 'attribute vec2 a; varying vec2 v; void main(){ v = a*.5+.5; gl_Position = vec4(a,0.,1.); }';
  // 1) Gaz: ara tuvale, saniyede yaklaşık 20 kez. Akış çok yavaş olduğu için fark edilmez, yük üçte bire iner
  var GAS_F = HEAD + [
    'varying vec2 v; uniform sampler2D neb; uniform vec4 fit; uniform float t, rich; uniform mat3 hue;',
    'void main(){',
    '  vec2 uv = v*fit.xy + fit.zw;',
    // akış yönü dokunun kendi renk farkından türer; iki evreli geçişle kesintisiz sürer
    '  vec3 lo = texture2D(neb, uv, 5.).rgb;',
    '  vec2 f = vec2(lo.r-lo.g, lo.b-lo.r) + .35*vec2(sin(uv.y*9.+t*.10), cos(uv.x*8.-t*.08));',
    '  float a = fract(t*.028), b = fract(a+.5), w = abs(a*2.-1.);',
    '  vec3 c = mix(texture2D(neb, uv + f*(a-.5)*.050).rgb, texture2D(neb, uv + f*(b-.5)*.050).rgb, w);',
    '  c *= c;',
    // öndeki ince tül: daha büyük ölçekli, ters yönde kayar; derinlik verir
    '  if (rich > .5) { vec3 g = texture2D(neb, vec2(1.-uv.x, uv.y)*.52 + vec2(.20 - t*.0011, .26), 1.5).rgb; g *= g; c = c*(.72 + g.r*1.5) + g.brg*.16; }',
    '  c *= 1. + .28*sin(t*.23 + lo.r*7. + uv.x*5.);',
    '  c = max(hue*c, 0.);',
    '  float lm = dot(c, vec3(.35,.45,.20)); c *= .16 + 1.5*smoothstep(.0, .62, lm);',   // karşıtlık: boşluklar kararır, ışık kalır
    '  gl_FragColor = vec4(sqrt(c*.5), 1.);',
    '}'].join('\n');
  // 2) Ekrana basma: tek doku okuması, ışık halesi, metin perdesi
  var SKY_F = HEAD + [
    'varying vec2 v; uniform sampler2D gas; uniform vec4 map; uniform vec2 res; uniform float expo; uniform vec4 scrim; uniform vec4 aura;',
    'float n(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }',
    'void main(){',
    '  vec2 s = vec2(v.x, 1.-v.y); vec3 c = texture2D(gas, s*map.xy + map.zw).rgb; c *= c*2.;',
    '  vec2 q = (s - aura.xy)*vec2(res.x/res.y, 1.); float r = length(q);',
    '  c += vec3(.55,.035,.10)*aura.w*exp(-r*r/(aura.z*aura.z));',
    // metin sütununun arkası koyulaşır ve parlak uçları yumuşakça sınırlanır (okunabilirlik)
    '  float m = smoothstep(scrim.y+.16, scrim.y-.10, abs(s.x-scrim.x));',
    '  c *= expo*(1. - scrim.z*m); c /= 1. + max(c.r, max(c.g, c.b))*m*scrim.w*9.;',
    '  c *= 1. - .35*smoothstep(.45, 1.05, length(s-.5)*1.25);',
    '  c = c/(1.+c*.55);',
    '  gl_FragColor = vec4(sqrt(c) + (n(gl_FragCoord.xy)-.5)/200., 1.);',
    '}'].join('\n');
  // Ultron'un dört gri kanalı (anahtar ışık, kenar ışığı, kızıl ışıma, derinlik) açılışta tek RGBA dokuda toplanır
  var PACK_F = HEAD + 'varying vec2 v; uniform sampler2D tex; float g(vec2 o){ return texture2D(tex, (clamp(v, .002, .998) + o)*.5).r; } void main(){ gl_FragColor = vec4(g(vec2(0.)), g(vec2(1.,0.)), g(vec2(0.,1.)), g(vec2(1.))); }';

  var STAR_V = [
    'attribute vec4 a; attribute vec4 b; uniform vec2 off, res; uniform float t, px, gain; uniform vec4 scrim; varying vec3 c; varying float k; varying float sz;',
    // garip renkler: her yıldız iki renk arasında gidip gelir
    'vec3 tint(float i){ return i<1.?vec3(1.,.28,.80): i<2.?vec3(.32,.95,1.): i<3.?vec3(1.,.72,.25): i<4.?vec3(.62,.42,1.): i<5.?vec3(.35,1.,.66): i<6.?vec3(1.,.36,.33): i<7.?vec3(.40,.60,1.): vec3(.95,.97,1.); }',
    'void main(){',
    '  vec2 p = fract(a.xy + off*a.z);',
    '  gl_Position = vec4(p.x*2.2-1.1, 1.1-p.y*2.2, 0., 1.);',
    '  float tw = .62 + .38*sin(t*(.5+b.w*2.2) + b.w*40.);',
    '  c = mix(tint(b.x), tint(b.y), .5+.5*sin(t*.35 + b.w*31.));',
    '  float m = smoothstep(scrim.y+.16, scrim.y-.10, abs(p.x*1.1-.05-scrim.x));',
    '  k = b.z*tw*gain*(1. - .55*scrim.w*m); sz = a.w; gl_PointSize = a.w*px;',
    '}'].join('\n');
  var STAR_F = HEAD + [
    'varying vec3 c; varying float k; varying float sz;',
    'void main(){',
    '  vec2 p = gl_PointCoord*2.-1.; float r = dot(p,p); if (r > 1.) discard;',
    '  float e = 1.-r, h = exp(-r*26.), g = exp(-r*6.)*.30;',
    '  float sp = sz > 13. ? (exp(-abs(p.x)*46.)*exp(-abs(p.y)*4.2) + exp(-abs(p.y)*46.)*exp(-abs(p.x)*4.2))*.75 : 0.;',
    '  vec3 o = c*(g*1.5+sp) + mix(c, vec3(1.), .42)*h;',
    '  gl_FragColor = vec4(o*k*e, 0.);',
    '}'].join('\n');

  var ULT_V = 'attribute vec2 a; uniform vec4 box; uniform vec2 res; varying vec2 v; varying vec2 s; void main(){ v = a*.5+.5; vec2 p = (box.xy + v*box.zw)/res; s = p; gl_Position = vec4(p.x*2.-1., 1.-p.y*2., 0., 1.); }';
  var ULT_F = HEAD + [
    'varying vec2 v; varying vec2 s; uniform sampler2D tex, gas; uniform vec4 map; uniform vec2 look; uniform float eye, fade, fog; uniform vec3 key, rim; uniform vec4 scrim; uniform float veil;',
    'void main(){',
    // derinlik haritasıyla paralaks: baş, imlece doğru gerçekten dönüyormuş gibi
    '  float d = texture2D(tex, v).a; vec2 p = v - look*(d-.55); d = texture2D(tex, p).a; p = v - look*(d-.55);',
    '  vec4 T = texture2D(tex, p); d = T.a; float K = T.r*T.r, R = T.g*T.g, E = T.b*T.b;',
    '  float al = smoothstep(.03, .16, d);',
    '  vec3 g = texture2D(gas, s*map.xy + map.zw).rgb; g *= g*2.; float gl = dot(g, vec3(.4,.35,.35));',
    // omuzlar bulutsunun içinde dağılır
    '  float m = smoothstep(.99, .60, p.y + gl*.35) * smoothstep(0., .10, v.x) * smoothstep(1., .92, v.x);',
    '  float mist = clamp(fog + (1.-m)*.60 + gl*(.10 + .5*smoothstep(.62,.9,p.y)), 0., 1.);',
    '  vec3 c = (K*key*1.0 + R*rim*1.35) * al * (1.-mist*.85) + g*al*mist*.22;',
    '  vec3 e = (vec3(1.,.040,.030)*E*2.9 + vec3(1.,.52,.34)*pow(E, 3.)*2.2) * eye;',
    '  float x = smoothstep(scrim.y+.16, scrim.y-.10, abs(s.x-scrim.x)); float q = 1. - veil*x;',
    '  float mc = max(c.r, max(c.g, c.b)); c = c/(1.+c*.45+mc*veil*x*8.); e = e/(1.+e*(.25+veil*x*1.5));',
    '  float A = al*m*fade;',
    '  gl_FragColor = vec4((sqrt(c)*al*m + sqrt(e)*smoothstep(0., .03, E)*mix(m, 1., .4))*fade*q, A*.97);',
    '}'].join('\n');

  var MET_V = 'attribute vec2 a; uniform vec4 seg; uniform vec2 res; uniform float w; varying vec2 v; void main(){ v = a*.5+.5; vec2 d = normalize(seg.zw-seg.xy), n = vec2(-d.y, d.x); vec2 p = mix(seg.xy, seg.zw, v.x) + n*a.y*w; gl_Position = vec4(p.x/res.x*2.-1., 1.-p.y/res.y*2., 0., 1.); }';
  var MET_F = HEAD + 'varying vec2 v; uniform vec3 col; uniform float k; void main(){ float y = abs(v.y*2.-1.), x = v.x; float b = exp(-y*y*14.)*pow(x, 3.); vec3 c = mix(col, vec3(1.), pow(x, 14.)); gl_FragColor = vec4(c*b*k, 0.); }';

  function build(gl, vs, fs) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (d) {
      var s = gl.createShader(d[0]); gl.shaderSource(s, d[1]); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (var i = 0; i < n; i++) { var nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); }
    return { p: p, u: u, a: gl.getAttribLocation(p, 'a'), b: gl.getAttribLocation(p, 'b') };
  }

  /** Görseli ana iş parçacığını bekletmeden çözer. */
  function image(src) {
    return new Promise(function (ok, no) {
      var im = new Image(); im.decoding = 'async';
      im.onload = function () {
        if (!window.createImageBitmap) { ok(im); return; }
        createImageBitmap(im).then(ok, function () { ok(im); });
      };
      im.onerror = function () { no(new Error(src)); };
      im.src = DIR + src + VER;
    });
  }

  function rng(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mix(a, b, k) { return a + (b - a) * k; }
  function ease(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }

  /** Gri eksen etrafında renk döndürme (gl için sütun sıralı). */
  function hueMat(a) {
    var c = Math.cos(a), s = Math.sin(a), k = (1 - c) / 3, q = s * 0.57735;
    return new Float32Array([c + k, k + q, k - q, k - q, c + k, k + q, k + q, k - q, c + k]);
  }

  CX.register('cosmos', function () {
    var cv = CX.$('#cosmos');
    if (!cv || !cv.getContext) return;
    var calm = document.body.getAttribute('data-cosmos') === 'calm';   // okuma sayfaları: daha sönük
    var coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
    var small = Math.min(window.innerWidth, window.innerHeight) < 700;
    var conn = navigator.connection || {};
    function plain() { cv.classList.add('plain', 'on'); }

    if (conn.saveData) { plain(); return; }

    function boot() {
      var opt = { alpha: false, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: false };
      var gl = null;
      try { gl = cv.getContext('webgl2', opt) || cv.getContext('webgl', opt); } catch (e) { gl = null; }
      if (!gl) { plain(); return; }
      var size = small ? '-s' : '';
      Promise.all([image('nebula' + size + '.webp'), image('ultron' + size + '.webp')]).then(function (im) {
        CX.safe('cosmos', function () { run(gl, im[0], im[1]); })();
      }).catch(function (e) { if (window.console) console.warn('[CX:cosmos]', e); plain(); });
    }

    function run(gl, nebImg, ultImg) {
      var gl2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
      var gas, sky, star, ult, met, tex = [], fbo, gasT, gw = 0, gh = 0, quad, stars, NS = small ? 260 : 620, lost = false;
      var nebAsp = nebImg.width / nebImg.height;

      function texture(img, fmt) {
        var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, fmt, fmt, gl.UNSIGNED_BYTE, img);
        if (gl2) gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl2 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return t;
      }
      function blank(w, h, mip) {
        var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return t;
      }
      function target(t, w, h) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, t ? fbo : null);
        if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        gl.viewport(0, 0, w, h);
      }
      function pack(src, w, h) {
        var p = build(gl, QUAD_V, PACK_F), t = blank(w, h, gl2);
        target(t, w, h); gl.disable(gl.BLEND); gl.useProgram(p.p); bind(p, quad, 8);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src); gl.uniform1i(p.u.tex, 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); target(null, cv.width, cv.height);
        if (gl2) { gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); }
        gl.deleteTexture(src); gl.deleteProgram(p.p);
        return t;
      }
      function setup() {
        gas = build(gl, QUAD_V, GAS_F); sky = build(gl, QUAD_V, SKY_F); star = build(gl, STAR_V, STAR_F); ult = build(gl, ULT_V, ULT_F); met = build(gl, MET_V, MET_F);
        quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        var r = rng(90210), d = new Float32Array(NS * 8);
        for (var i = 0; i < NS; i++) {
          var z = r(), big = i < NS * 0.022, mid = !big && i < NS * 0.12;
          d[i * 8] = r(); d[i * 8 + 1] = r();
          d[i * 8 + 2] = big ? 0.9 + r() * 0.4 : 0.15 + z * z * 0.8;                       // derinlik → paralaks
          d[i * 8 + 3] = big ? 26 + r() * 30 : mid ? 8 + r() * 5 : 3 + z * 3.5;             // boyut (css px)
          d[i * 8 + 4] = (r() * 8) | 0; d[i * 8 + 5] = (r() * 8) | 0;                       // iki renk
          d[i * 8 + 6] = big ? 0.75 + r() * 0.25 : mid ? 0.7 : 0.35 + r() * 0.5; d[i * 8 + 7] = r();
        }
        stars = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, stars); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
        fbo = gl.createFramebuffer();
        tex = [texture(nebImg, gl.RGB), pack(texture(ultImg, gl.LUMINANCE), ultImg.width >> 1, ultImg.height >> 1)];
        gasT = blank(4, 4); gw = 0;
      }
      setup();

      /* ---------- Kalite kademeleri ---------- */
      var LV = [1, 0.8, 0.62, 0.48], level = 0, KEY = 'cx_cosmos';
      try { level = clamp(parseInt(sessionStorage.getItem(KEY), 10) || 0, 0, LV.length); } catch (e) { level = 0; }
      if (!level && navigator.deviceMemory && navigator.deviceMemory <= 2) level = 2;
      var W = 0, H = 0, dpr = 1, gasAt = -1, G = [1, 1, 0, 0], frozen = level >= LV.length;
      function resize() {
        W = window.innerWidth; H = cv.clientHeight || window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, 1.5) * LV[Math.min(level, LV.length - 1)];
        // çok büyük ekranlarda piksel sayısını sınırla (yaklaşık 3,2 milyon)
        dpr = Math.min(dpr, Math.sqrt(3.2e6 / (W * H)));
        cv.width = Math.max(2, Math.round(W * dpr)); cv.height = Math.max(2, Math.round(H * dpr));
        gl.viewport(0, 0, cv.width, cv.height);
        var k = Math.min(0.8, 1440 / Math.max(cv.width, cv.height));
        gw = Math.max(2, Math.round(cv.width * k)); gh = Math.max(2, Math.round(cv.height * k));
        gl.deleteTexture(gasT); gasT = blank(gw, gh); gasAt = -1;
      }

      /* ---------- Durum ---------- */
      var anchor = CX.$('#sensor-anchor'), T = 40, last = 0, born = 0, raf = 0, active = 0;
      var mx = 0, my = 0, lx = 0, ly = 0, sy = window.scrollY, ssy = sy, scrollMax = 1, vel = 0;
      var meteor = null, nextMet = 5, flick = 0, nextFlick = 9;
      function measure() { scrollMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight); }

      /** Ultron'un yeri: girişte sensörün arkasında, aşağı indikçe bölümlerin gerisinde büyür. */
      function place() {
        var k = ease(ssy / (H * 0.9)), wide = W >= 1100, h, x, y;
        var end = ease((ssy - (scrollMax - H * 1.1)) / (H * 0.9));
        if (wide) {
          var r = anchor && anchor.offsetWidth ? anchor.getBoundingClientRect().right : W * 0.80;
          // sensörün sağında kalan boşluğa göre ölçeklenir: iki göz de görünsün
          h = clamp((W - r + 70) / 0.36, H * 0.62, Math.min(H * 0.98, 1120));
          x = anchor ? r - 46 + h * 0.8 * 0.21 : W * 0.84; y = H * 0.47;
          h = mix(h, H * 1.22, k); x = mix(x, W * 0.80, k); y = mix(y, H * 0.52, k);
          x = mix(x, W * 0.76, end);
        } else {
          h = Math.max(H * 0.86, W * 1.25); x = W * 0.70; y = H * 0.40;
          h = mix(h, H * 1.0, k); x = mix(x, W * 0.62, k); y = mix(y, H * 0.46, k);
        }
        var w = h * 0.8;
        return { x: x - w * 0.42, y: y - h * 0.47, w: w, h: h, k: k, end: end, wide: wide };
      }

      function draw(now, dt) {
        var e = CX.reduced ? 1 : ease((now - born) / 2600), f = CX.reduced ? 1 : clamp((now - born - 1500) / 1500, 0, 1);
        var prog = clamp(ssy / scrollMax, 0, 1), asp = W / H;
        // bulutsu ekranı kaplar, kenarda paralaks payı bırakır
        var zoom = 0.86, fx = asp > nebAsp ? zoom : zoom * asp / nebAsp, fy = asp > nebAsp ? zoom * nebAsp / asp : zoom;
        var ox = (1 - fx) * (W < 1100 ? 0.70 : 0.5) + lx * 0.010, oy = (1 - fy) * (0.25 + 0.5 * prog) + ly * 0.010;
        var P = place(), wide = P.wide, hero = 1 - P.k;
        var sc = wide ? [0.33, 0.20, mix(0.42, 0.62, hero), 1] : [0.5, 0.75, 0.40, 1];
        if (wide) { sc[0] = mix(0.5, (W * 0.5 - Math.min(W, 1200) * 0.24) / W, hero); sc[1] = mix(Math.min(W, 1200) * 0.40, Math.min(W, 1200) * 0.27, hero) / W; }
        var expo = (calm ? 0.34 : mix(0.50, 0.62, hero)) * e * (small ? 0.85 : 1);
        // bölümden bölüme renk iklimi değişir: magenta → turkuaz → altın → mor
        var hue = 0.16 * Math.sin(T * 0.05) + 0.95 * Math.sin(prog * 6.2);

        gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0);
        if (gasAt < 0 || T < gasAt || T - gasAt > 0.048 || dt === 0) {
          gasAt = T; G = [fx * 1.05, fy * 1.05, ox - fx * 0.025, oy - fy * 0.025];   // kenarda pay: aradaki karelerde paralaks kayabilsin
          target(gasT, gw, gh); gl.useProgram(gas.p); bind(gas, quad, 8);
          gl.bindTexture(gl.TEXTURE_2D, tex[0]); gl.uniform1i(gas.u.neb, 0);
          gl.uniform4f(gas.u.fit, G[0], G[1], G[2], G[3]); gl.uniform1f(gas.u.t, T); gl.uniform1f(gas.u.rich, level < 2 ? 1 : 0);
          gl.uniformMatrix3fv(gas.u.hue, false, hueMat(hue));
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); target(null, cv.width, cv.height);
        }
        var M = [fx / G[0], fy / G[1], (ox - G[2]) / G[0], (oy - G[3]) / G[1]];
        gl.useProgram(sky.p); bind(sky, quad, 8);
        gl.bindTexture(gl.TEXTURE_2D, gasT); gl.uniform1i(sky.u.gas, 0);
        gl.uniform4f(sky.u.map, M[0], M[1], M[2], M[3]); gl.uniform2f(sky.u.res, W, H);
        gl.uniform1f(sky.u.expo, expo);
        gl.uniform4f(sky.u.scrim, sc[0], sc[1], sc[2], sc[3]);
        gl.uniform4f(sky.u.aura, (P.x + P.w * 0.42) / W, (P.y + P.h * 0.45) / H, P.h / H * 0.42, 0.16 * f);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(star.p); gl.bindBuffer(gl.ARRAY_BUFFER, stars);
        gl.enableVertexAttribArray(star.a); gl.vertexAttribPointer(star.a, 4, gl.FLOAT, false, 32, 0);
        gl.enableVertexAttribArray(star.b); gl.vertexAttribPointer(star.b, 4, gl.FLOAT, false, 32, 16);
        gl.uniform2f(star.u.off, lx * 0.022 + T * 0.0010, -ssy / H * 0.16 + ly * 0.022); gl.uniform1f(star.u.t, T);
        gl.uniform1f(star.u.px, dpr); gl.uniform1f(star.u.gain, (calm ? 0.6 : 1) * e); gl.uniform4f(star.u.scrim, sc[0], sc[1], sc[2], sc[3]);
        gl.drawArrays(gl.POINTS, 0, NS);

        if (meteor) {
          meteor.t += dt; var a = meteor.t / meteor.d;
          if (a >= 1) meteor = null;
          else {
            var hx = meteor.x + meteor.vx * a, hy = meteor.y + meteor.vy * a, tl = 0.34;
            gl.useProgram(met.p); bind(met, quad, 8);
            gl.uniform4f(met.u.seg, hx - meteor.vx * tl, hy - meteor.vy * tl, hx, hy); gl.uniform2f(met.u.res, W, H);
            gl.uniform1f(met.u.w, 5); gl.uniform3f(met.u.col, meteor.c[0], meteor.c[1], meteor.c[2]); gl.uniform1f(met.u.k, Math.sin(a * Math.PI) * 0.9);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          }
        }

        // gözler kıvılcımlanarak açılır, sonra ağır ağır soluk alır; arada enerji dalgalanır
        var on = f < 1 ? (f > 0.75 || (f > 0.08 && Math.sin(f * 61) > 0.1) ? f : f * 0.15) : 1;
        var pulse = on * (0.86 + 0.14 * Math.sin(T * 0.9)) * (1 + 0.55 * flick * flick) * (1 + Math.min(0.35, Math.abs(vel) * 0.02));
        var dim = wide ? mix(0.50, 1, hero) : mix(0.60, 0.72, hero);
        if (calm) dim *= 0.6;
        var br = 1 + 0.16 * Math.sin(T * 0.31), br2 = 1 + 0.16 * Math.sin(T * 0.27 + 2);
        var hm = hueMat(hue * 0.8), kc = tintBy(hm, [0.80, 0.13, 0.74]), rc = tintBy(hm, [0.05, 0.60, 0.86]);
        gl.useProgram(ult.p); bind(ult, quad, 8);
        gl.uniform1i(ult.u.gas, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[1]); gl.uniform1i(ult.u.tex, 1);
        gl.uniform4f(ult.u.box, P.x - lx * 10, P.y - ly * 8 + Math.sin(T * 0.4) * 5, P.w, P.h); gl.uniform2f(ult.u.res, W, H);
        gl.uniform4f(ult.u.map, M[0], M[1], M[2], M[3]); gl.uniform2f(ult.u.look, lx * 0.055 + Math.sin(T * 0.21) * 0.010, ly * 0.040);
        gl.uniform1f(ult.u.eye, pulse); gl.uniform1f(ult.u.fade, dim * e); gl.uniform1f(ult.u.fog, 0.10);
        gl.uniform3f(ult.u.key, kc[0] * br * (1 - lx * 0.35), kc[1] * br, kc[2] * br * (1 - lx * 0.35));
        gl.uniform3f(ult.u.rim, rc[0] * br2, rc[1] * br2 * (1 + lx * 0.3), rc[2] * br2 * (1 + lx * 0.3));
        gl.uniform4f(ult.u.scrim, sc[0], sc[1], sc[2], sc[3]); gl.uniform1f(ult.u.veil, calm ? 0.78 : wide ? mix(0.30 + 0.45 * P.end, 0.72, hero) : 0.42);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      function tintBy(m, c) { return [0, 1, 2].map(function (i) { return Math.max(0, m[i] * c[0] + m[i + 3] * c[1] + m[i + 6] * c[2]); }); }
      function bind(p, buf, stride) {
        gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(p.a); gl.vertexAttribPointer(p.a, 2, gl.FLOAT, false, stride, 0);
        if (star && star.b >= 0 && star.b !== p.a) gl.disableVertexAttribArray(star.b);
      }

      /* ---------- Döngü ---------- */
      var sum = 0, seen = 0, prev = 0, avg0 = 0, settled = false;
      function judge(gap) { // gap: iki tarayıcı karesi arası (ms). 90 karelik ortalama yavaşsa bir kademe düş
        if (settled) return;
        if (gap > 400) { seen = sum = 0; return; }             // sekme değişimi gibi kesintiler sayılmaz
        seen++; sum += gap;
        if (seen < 90) return;
        var avg = sum / seen; seen = sum = 0;
        if (avg < 23) { avg0 = 0; return; }
        // düşük güç kipinde tarayıcı 30 kareye kilitlenir: kademe düşmek işe yaramadıysa geri al ve bırak
        if (avg0 && avg > avg0 * 0.88 && avg < 38) { settled = true; go(level - 1); return; }
        if (level === LV.length - 1 && avg < 45) { settled = true; return; }
        avg0 = avg; go(level + 1);
      }
      function go(n) {
        level = n; try { sessionStorage.setItem(KEY, String(level)); } catch (e) { /* yoksay */ }
        frozen = level >= LV.length; resize();
        if (frozen) still();
      }
      function step(now, dt) {
        T += dt;
        var k = 1 - Math.exp(-dt * 3.2), k2 = 1 - Math.exp(-dt * 9);
        lx += (mx - lx) * k; ly += (my - ly) * k;
        var o = ssy; ssy += (sy - ssy) * k2; vel = (ssy - o) / Math.max(dt, 0.001) / 60;
        flick = Math.max(0, flick - dt * 1.4);
        if ((nextFlick -= dt) < 0) { flick = 1; nextFlick = 9 + Math.random() * 9; }
        if (!meteor && (nextMet -= dt) < 0) {
          var c = [[1, 0.3, 0.8], [0.3, 0.95, 1], [1, 0.7, 0.3], [0.5, 1, 0.7]][(Math.random() * 4) | 0], dir = Math.random() < 0.5 ? -1 : 1;
          meteor = { t: 0, d: 0.9 + Math.random() * 0.5, x: W * (dir > 0 ? Math.random() * 0.4 : 0.6 + Math.random() * 0.4), y: H * Math.random() * 0.35, vx: dir * W * 0.42, vy: H * (0.22 + Math.random() * 0.2), c: c };
          nextMet = 8 + Math.random() * 9;
        }
      }
      function loop(now) {
        raf = 0;
        if (!CX.pageVisible || lost || frozen || paused) return;
        raf = requestAnimationFrame(loop);
        if (prev) judge(now - prev);
        prev = now;
        var busy = now - active < 1300 || now - born < 3200 || meteor;
        if (now - last < (busy ? 15 : 31)) return;             // etkinken 60, dinlenirken 30 kare/sn
        var dt = Math.min(0.05, (now - last) / 1000); last = now;
        step(now, dt); draw(now, dt);
      }
      var paused = false;
      function start() { if (!raf && CX.pageVisible && !paused && !lost && !frozen && !CX.reduced) { prev = 0; last = performance.now() - 16; raf = requestAnimationFrame(loop); } }
      function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
      function still() { if (CX.reduced || frozen) { ssy = sy; draw(born + 1e5, 0); } }

      window.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        mx = clamp(e.clientX / W * 2 - 1, -1, 1); my = clamp(e.clientY / H * 2 - 1, -1, 1); active = performance.now();
      }, { passive: true });
      window.addEventListener('scroll', function () { sy = Math.max(0, window.scrollY); active = performance.now(); if (frozen || CX.reduced) requestAnimationFrame(still); }, { passive: true });
      var rt = 0, rw = window.innerWidth;
      window.addEventListener('resize', function () {
        clearTimeout(rt);
        rt = setTimeout(CX.safe('cosmos-resize', function () {
          measure();
          // telefonda adres çubuğu açılıp kapanınca yalnızca yükseklik oynar: tuval yüksekliği sabit kalır
          if (coarse && window.innerWidth === rw) return;
          rw = window.innerWidth; resize(); still();
        }), 150);
      });
      document.addEventListener('cx:visibility', function (e) { paused = !e.detail && !document.hidden; e.detail ? start() : stop(); });
      cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; stop(); });
      cv.addEventListener('webglcontextrestored', CX.safe('cosmos-restore', function () { lost = false; setup(); resize(); start(); still(); }));

      resize(); measure(); setInterval(measure, 4000);
      born = performance.now(); active = born;
      cv.classList.add('on');
      if (CX.reduced || frozen) still(); else start();
      CX.cosmos = { level: function () { return level; }, draw: function (t, s, x, y, dt) { T = t; ssy = sy = s; lx = mx = x || 0; ly = my = y || 0; draw(born + 1e5, dt || 0); }, stop: function () { frozen = true; stop(); } };
    }

    function later() { (window.requestIdleCallback || function (f) { setTimeout(f, 120); })(CX.safe('cosmos', boot), { timeout: 900 }); }
    if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
  });
})();
