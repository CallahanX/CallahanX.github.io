/* ==========================================================
   CALLAHAN // yilbasi-sahne.js — Yılbaşı sahnesi
   js/yilbasi.js tarih uygunsa bu dosyayı indirir.
   Parçalar (her biri kendi bloğunda, biri hata verirse öteki sürer):
     01 Ortak araçlar          05 Birikmiş kar (yazı ve kart üstleri)
     02 Kar + havai fişek (GL) 06 Geri sayım
     03 Işıklı kablo           07 Ses (WebAudio, dosya yok)
     04 Ön kar ve savrulan toz 08 Gece yarısı gösterisi  · 09 Kurulum
   - Kar kartların ARKASINDAN yağar; önde yalnızca birkaç iri, bulanık tane var
   - Havai fişekler Dünya'nın gece yüzünden yükselir, ışıkları buluta vurur
     (cosmos.js: CX.cosmos.sahne.isik)
   - Hareket azaltma tercihinde: kar ve patlama yok, süsler sabit durur
   - Sekme gizliyken ve film açıkken durur; cihaz zorlanırsa seyrelir
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX, Y = CX && CX.yilbasi;
  if (!Y || !Y.mevsim || Y.sahne) return;

  /* ---------- 01 · ORTAK ARAÇLAR ---------- */
  var TAU = Math.PI * 2, IMG = 'img/yilbasi/', NS = 'http://www.w3.org/2000/svg';
  var coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  var L = function (tr, en) { return CX.pick({ tr: tr, en: en }); };
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mix(a, b, k) { return a + (b - a) * k; }
  function ease(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.random() * a.length | 0]; }
  function rng(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function canvas(id, cls) { var c = CX.el('canvas', { id: id, class: cls || '', 'aria-hidden': 'true' }); return c; }
  /** Yumuşak, tekrarlanabilir gürültü (0..1): kar yığınlarının biçimi */
  function wave(seed) {
    var r = rng(seed * 7919 + 13), k = [], i;
    for (i = 0; i < 6; i++) k.push([0.018 * Math.pow(1.9, i) * (0.8 + r() * 0.4), r() * TAU, 1 / Math.pow(1.55, i)]);
    return function (x) { var s = 0, n = 0; for (i = 0; i < 6; i++) { s += Math.sin(x * k[i][0] * TAU * 0.5 + k[i][1]) * k[i][2]; n += k[i][2]; } return 0.5 + 0.5 * s / n; };
  }

  var W = 0, H = 0, sy = 0, scrollV = 0, mx = -1e4, my = -1e4, mvx = 0, mvy = 0, moved = 0;
  var on = false, paused = false, raf = 0, last = 0, T = 0, small = false, yuk = 0;   // yuk: 0 tam, 1 seyrek, 2 en az
  var parts = {};      // kurulu parçalar
  var show = null;     // süren gösteri

  /* ---------- 02 · KAR + HAVAİ FİŞEK (WebGL2) ---------- */
  var GLSL = '#version 300 es\nprecision highp float;\n';
  var SNOW_V = GLSL + [
    'layout(location=0) in vec4 a; layout(location=1) in vec4 b; uniform vec2 res; uniform vec4 w; uniform vec4 m; uniform vec3 v; uniform float px, sc, top; out vec4 c; out float f, sd;',
    // a: x, y, derinlik, faz  ·  w: rüzgâr, düşüş, kaydırma, zaman  ·  m: imleç xy, itme  ·  v: metin sütunu
    'void main(){',
    '  float z = a.z, big = step(.90, z), s = mix(2.2, 8.4, z*sqrt(z)) + big*mix(4., 15., b.x);',
    '  vec2 p = vec2(a.x + w.x*(.25+z) + sin(w.w*(.35+b.y*.5)+a.w)*.010*(.5+z) + sin(w.w*.9+a.w*3.)*.003, a.y + w.y*(.30+.85*z)*(.8+.4*b.z) - w.z*(.10+.55*z));',
    '  p = fract(p)*1.12-.06; vec2 q = p*res; vec2 d = q-m.xy; float l = length(d)+1e-3; q += d/l*m.z*exp(-l*l/12100.)*(.4+z);',
    '  gl_Position = vec4(q.x/res.x*2.-1., 1.-q.y/res.y*2., 0., 1.); gl_PointSize = max(s*sc*px, 1.6);',
    '  float veil = 1.-v.z*smoothstep(v.y+.12, v.y-.06, abs(q.x/res.x-v.x));',
    '  float al = mix(.45, 1., b.w)*mix(.60, 1., z)*mix(1., .26, big)*veil;',
    '  vec3 warm = vec3(1., .74, .46); float k = top*exp(-max(q.y-60., 0.)/130.);',
    '  c = vec4(mix(vec3(.84,.90,1.), warm, k*.75)*(1.+k*.5), 1.)*al; f = big; sd = a.w;',
    '}'].join('\n');
  var SNOW_F = GLSL + [
    'in vec4 c; in float f, sd; out vec4 o; void main(){ vec2 p = gl_PointCoord*2.-1.; float an = atan(p.y,p.x), r = length(p)*(1.+(1.-f*.75)*(.12*sin(an*3.+sd*5.)+.06*sin(an*7.-sd*9.))+.03);',
    '  float s = mix(exp(-r*r*2.7)*smoothstep(1.,.70,r), exp(-r*r*1.7)*smoothstep(1.,.35,r)*1.25, f); o = c*s; }'].join('\n');

  // Fişek kıvılcımı: geçmişte bıraktığı yol boyunca uzanan ince şerit. Konum yalnızca zamana bağlıdır.
  var FIRE_V = GLSL + [
    'layout(location=0) in vec2 a; layout(location=1) in vec4 d; layout(location=2) in vec4 e;',
    'uniform vec2 res; uniform vec4 P, K, M; uniform vec3 c0, c1; uniform vec4 A; out vec3 c; out float s;',
    // P: merkez xy, yarıçap, yaş · K: sürtünme, çekim, iz (sn), ömür · M: tür, kalınlık, titreme, tohum · A: roketin çıkışı / yazının bekleme süresi
    'vec2 at(float t){',
    '  t = max(t, 0.);',
    '  if (M.x < .5) { float q = (1.-exp(-K.x*t))/K.x; vec3 p = d.xyz*(.80+.34*d.w)*P.z*(1.-exp(-K.x*t)); return P.xy + p.xy*(1.+p.z/(P.z*4.)) + vec2(0., K.y*(t-q)/K.x); }',
    '  if (M.x < 1.5) { float w = 1.-exp(-2.5*t), f = max(t-A.x-e.z*.9, 0.); vec2 g = e.xy*P.z; return P.xy + mix(d.xy*P.z*.55*(1.-exp(-5.*t)), g, w*w) + vec2(sin(t*2.1+e.w*40.)*.8 + (e.w-.5)*46.*f/(1.+f*.6), .5*K.y*f*f/(1.+f*.9)); }',
    // roket: baş (e.x < .03) ve yolda dökülen kıvılcımlar
    '  float D = K.w, b = e.x < .03 ? 0. : e.x*D; float u = clamp((e.x < .03 ? t : b)/D, 0., 1.); u = 1.-pow(1.-u, 1.9); vec2 p = mix(A.xy, P.xy, u); p.x += sin(u*3.1416)*A.z;',
    '  float g = e.x < .03 ? 0. : max(t-b, 0.); return p + (vec2(e.y, e.z)-.5)*44.*g*A.w + vec2(0., 60.*A.w)*g*g;',
    '}',
    'void main(){',
    '  float t = P.w, hd = a.x, tr = K.z, l = K.w, u, b, gen = 1.; bool roket = M.x > 1.5;',
    '  if (roket) { bool bas = e.x < .03; float g = t-e.x*K.w; u = bas ? 0. : g/.55; b = bas ? 2.6*step(t,K.w) : (g < 0. ? 0. : 1.1*(1.-u)); tr = bas ? .34 : .07; }',
    '  else if (M.x > .5) { u = (t-A.x-e.z*.9)/2.2; b = 1.12*(.07+.93*smoothstep(.75,2.1,t))*(u > 0. ? 1.-u : 1.); b *= .72+.5*sin(t*(5.+9.*e.w)+e.w*90.); tr = mix(.20, .16, step(0.,u)); }',
    '  else { l *= .72+.5*e.x; u = t/l; b = smoothstep(1., .45, u)*(1.+.9*exp(-t*3.)); gen = min((1.-exp(-K.x*t))/.88, 1.); gen = .012+.988*gen*gen*gen; b *= gen; float tw = step(.55, fract(e.y*91.7+floor(t*15.+e.z*9.)*.381)); b *= mix(1., tw*2.3, M.z*smoothstep(.30,.62,u)); }',
    '  if (u >= 1. || b <= .002 || t < 0.) { gl_Position = vec4(3.,3.,0.,1.); c = vec3(0.); s = 0.; return; }',
    '  float back = hd*tr; vec2 p = at(t-back), q = at(t-back-.012), n = p-q; float ln = length(n); n = ln > 1e-3 ? n/ln : vec2(0.,-1.);',
    '  float wd = M.y*(1.-.72*hd)*(roket && e.x > .03 ? .6 : 1.); p += vec2(-n.y, n.x)*a.y*wd + n*(hd < .01 ? wd : 0.);',
    '  gl_Position = vec4(p.x/res.x*2.-1., 1.-p.y/res.y*2., 0., 1.);',
    '  vec3 col = mix(c0, c1, smoothstep(.12,.62,u)); c = (col*b + vec3(1.,.93,.82)*exp(-t*4.5)*step(M.x,.5)*.7*gen + vec3(1.,.9,.75)*(roket && e.x < .03 ? 1.2 : 0.))*pow(1.-hd, 1.55); s = a.y;',
    '}'].join('\n');
  var FIRE_F = GLSL + 'in vec3 c; in float s; uniform float direct; out vec4 o; void main(){ float k = max(1.-s*s, 0.); vec3 h = c*k*k; o = vec4(direct > 0. ? (1.-exp(-h*1.6))*direct : h, 0.); }';
  // parlama: patlama anındaki ışıma
  var GLOW_V = GLSL + 'layout(location=0) in vec2 a; uniform vec2 res; uniform vec3 P; out vec2 q; void main(){ q = a; vec2 p = P.xy+a*P.z; gl_Position = vec4(p.x/res.x*2.-1., 1.-p.y/res.y*2., 0., 1.); }';
  var GLOW_F = GLSL + 'in vec2 q; uniform vec3 c0; uniform float direct; out vec4 o; void main(){ float r = dot(q,q); if (r > 1.) discard; float m = 1.-r; vec3 h = c0*(exp(-r*9.)+.25*exp(-r*2.5))*m*m; o = vec4(direct > 0. ? (1.-exp(-h))*direct : h, 0.); }';
  var FS_V = GLSL + 'layout(location=0) in vec2 a; out vec2 v; void main(){ v = a*.5+.5; gl_Position = vec4(a,0.,1.); }';
  var DOWN_F = GLSL + 'in vec2 v; uniform sampler2D s; uniform vec2 h; out vec4 o; void main(){ vec3 c = texture(s,v).rgb*4.; c += texture(s,v+h*vec2(1.,1.)).rgb+texture(s,v+h*vec2(-1.,1.)).rgb+texture(s,v+h*vec2(1.,-1.)).rgb+texture(s,v-h).rgb; o = vec4(min(c*.125, vec3(24.)), 1.); }';
  var UP_F = GLSL + 'in vec2 v; uniform sampler2D s; uniform vec2 h; uniform float k; out vec4 o; void main(){ vec3 c = vec3(0.); for (int y=-1;y<2;y++) for (int x=-1;x<2;x++) c += texture(s,v+h*vec2(float(x),float(y))).rgb*float((2-abs(x))*(2-abs(y))); o = vec4(c/16.*k, 1.); }';
  var OUT_F = GLSL + 'in vec2 v; uniform sampler2D s, b; uniform float gain; out vec4 o; float n(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } void main(){ vec3 c = texture(s,v).rgb*1.25 + texture(b,v).rgb*.95; c = 1.-exp(-c*1.15); o = vec4(max(c + (n(gl_FragCoord.xy)-.5)/255., 0.)*gain, 0.); }';

  function Gok() {
    var cv = canvas('yb-gok'), gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (!gl) return null;
    var cos = CX.$('#cosmos');
    if (cos && cos.parentNode) cos.parentNode.insertBefore(cv, cos.nextSibling); else document.body.insertBefore(cv, document.body.firstChild);

    var pr = {}, buf = {}, fb = null, hdr = false, lost = false, dpr = 1, nSnow = 0, shells = [], nText = 0;
    var SEG = 11, wx = 0, wy = 0, gust = 0, push = 0, NB = 760;

    function prog(k, vs, fs) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (d) { var s = gl.createShader(d[0]); gl.shaderSource(s, d[1]); gl.compileShader(s); gl.attachShader(p, s); });
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(k + ': ' + gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(function (s) { return gl.getShaderInfoLog(s) || ''; }).join('\n'));
      var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
      for (var i = 0; i < n; i++) { var nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); }
      pr[k] = { p: p, u: u };
    }
    function data(k, arr) { buf[k] = buf[k] || gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf[k]); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); }

    function setup() {
      pr = {}; buf = {}; fb = null;
      hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
      prog('snow', SNOW_V, SNOW_F);
      var r = rng(2027), i, N = 640, d = new Float32Array(N * 8);
      for (i = 0; i < N * 8; i++) d[i] = r();
      for (i = 0; i < N; i++) { d[i * 8 + 2] = Math.pow(d[i * 8 + 2], 1.5); d[i * 8 + 3] *= TAU; }
      data('snow', d);
      data('quad', new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
      var s = new Float32Array((SEG + 1) * 4);
      for (i = 0; i <= SEG; i++) { var k = Math.pow(i / SEG, 1.35); s.set([k, -1, k, 1], i * 4); }
      data('strip', s);
      // küre üstüne düzgün dağılmış yönler (0..NB), ardından halka (NB..NB+120)
      var b = new Float32Array((NB + 120) * 8), g = Math.PI * (3 - Math.sqrt(5)), ord = [];
      for (i = 0; i < NB; i++) ord.push(i);
      for (i = NB - 1; i > 0; i--) { var j = r() * (i + 1) | 0, t = ord[i]; ord[i] = ord[j]; ord[j] = t; }
      for (i = 0; i < NB + 120; i++) {
        var o = i * 8;
        if (i < NB) { var q = ord[i], y = 1 - 2 * (q + 0.5) / NB, m = Math.sqrt(1 - y * y), a = q * g + r() * 0.12; b.set([Math.cos(a) * m, y, Math.sin(a) * m, r()], o); }
        else { var c = (i - NB) / 120 * TAU; b.set([Math.cos(c), Math.sin(c) * 0.36 + Math.cos(c) * 0.22, Math.sin(c) * 0.9, 0.55 + r() * 0.06], o); }
        b.set([r(), r(), r(), r()], o + 4);
      }
      data('stars', b);
    }
    var lazy = false;
    function fire() { if (lazy) return; lazy = true; prog('fire', FIRE_V, FIRE_F); prog('glow', GLOW_V, GLOW_F); }
    function bloom() { if (pr.down) return; prog('down', FS_V, DOWN_F); prog('up', FS_V, UP_F); prog('out', FS_V, OUT_F); }

    function target(w, h) {
      var t = gl.createTexture(), f = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, hdr ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      return { t: t, f: f, w: w, h: h };
    }
    function drop() { if (fb) fb.forEach(function (x) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); }); fb = null; }
    function chain() {
      if (fb) return;
      fb = [target(cv.width, cv.height)];
      for (var i = 1, w = cv.width, h = cv.height; i < 7 && Math.min(w, h) > 12; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); fb.push(target(w, h)); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, small ? 2 : 1.5) * (yuk ? 0.75 : 1);
      dpr = Math.min(dpr, Math.sqrt(3.2e6 / (W * H)));
      var h = cv.clientHeight || H;
      cv.width = Math.max(2, Math.round(W * dpr)); cv.height = Math.max(2, Math.round(h * dpr));
      api.h = h; drop();
      nSnow = Math.round(clamp(W * h / 2200, 160, 640) * (yuk ? 0.5 : 1));
    }

    function attr(b, i, n, stride, off, div) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(i, div || 0); }
    function clearAttr() { for (var i = 0; i < 3; i++) { gl.disableVertexAttribArray(i); gl.vertexAttribDivisor(i, 0); } }

    function drawShells(direct) {
      var F = pr.fire, G = pr.glow, h = api.h; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(F.p); gl.uniform2f(F.u.res, W, h); gl.uniform1f(F.u.direct, direct);
      attr(buf.strip, 0, 2, 8, 0, 0);
      shells.forEach(function (s) {
        var t = T - s.t0; if (t < 0) return;
        var off = s.tur === 'yazi' ? 0 : (s.halka ? NB : 0) * 32, b = s.tur === 'yazi' ? buf.text : buf.stars;
        attr(b, 1, 4, 32, off, 1); attr(b, 2, 4, 32, off + 16, 1);
        gl.uniform4f(F.u.P, s.x, s.y, s.R, t); gl.uniform4f(F.u.K, s.k, s.g, s.iz, s.omur);
        gl.uniform4f(F.u.M, s.tur === 'yazi' ? 1 : s.tur === 'roket' ? 2 : 0, Math.max(s.en, 0.75 / dpr), s.titre || 0, 0);
        gl.uniform4f(F.u.A, s.a ? s.a[0] : 0, s.a ? s.a[1] : 0, s.a ? s.a[2] : 0, s.a ? s.a[3] : 0);
        gl.uniform3fv(F.u.c0, s.c0); gl.uniform3fv(F.u.c1, s.c1);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, s.n);
      });
      clearAttr();
      gl.useProgram(G.p); gl.uniform2f(G.u.res, W, h); gl.uniform1f(G.u.direct, direct); attr(buf.quad, 0, 2, 8, 0, 0);
      shells.forEach(function (s) {
        var t = T - s.t0; if (t < 0 || t > 0.9 || !s.isik) return;
        var i = s.isik * 0.20 * Math.exp(-t * 5) * Math.min(1, t * 40); gl.uniform3f(G.u.P, s.x, s.y, s.R * 0.62); gl.uniform3f(G.u.c0, (s.c0[0] + 0.5) * i, (s.c0[1] + 0.4) * i, (s.c0[2] + 0.3) * i);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });
      clearAttr();
    }
    function pass(k, src, dst, w, h, extra) {
      var p = pr[k]; gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.w : cv.width, dst ? dst.h : cv.height);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform1i(p.u.s, 0); if (p.u.h) gl.uniform2f(p.u.h, 1 / src.w, 1 / src.h);
      if (extra) extra(p.u); attr(buf.quad, 0, 2, 8, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); clearAttr();
    }

    var api = {
      h: 0, cv: cv,
      size: size,
      tane: function () { return nSnow; },
      dolu: function () { return shells.length; },
      /** Patlama ekler; özellikler: x, y, R, tur, renk... */
      ekle: function (o) {
        fire();
        var s = { x: 0, y: 0, R: 100, t0: T, tur: 'patlama', k: 2.6, g: 42, iz: 0.24, omur: 1.7, en: 1.5, n: 300, c0: [1, 0.8, 0.5], c1: [1, 0.5, 0.2], isik: 1, titre: 0 };
        Object.keys(o).forEach(function (k) { s[k] = o[k]; });
        s.son = s.t0 + (s.tur === 'yazi' ? s.a[0] + 3.4 : s.tur === 'roket' ? s.omur + 0.6 : s.omur * 1.25);
        shells.push(s); return s;
      },
      bosalt: function () { shells = []; },
      /** "2027" yazısının hedef noktaları: birim, yazı boyu */
      yazi: function (txt, n) {
        var c = document.createElement('canvas'), S = 220; c.width = S * txt.length * 0.72 | 0; c.height = S;
        var x = c.getContext('2d', { willReadFrequently: true }); x.font = '700 ' + S + 'px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(txt, c.width / 2, S * 0.53);
        var im = x.getImageData(0, 0, c.width, S).data, ic = [], ke = [], r = rng(31), i, j, A = function (i, j) { return i < 0 || j < 0 || i >= c.width || j >= S ? 0 : im[(j * c.width + i) * 4 + 3]; };
        for (j = 0; j < S; j += 2) for (i = 0; i < c.width; i += 2) if (A(i, j) > 128) (A(i - 3, j) < 128 || A(i + 3, j) < 128 || A(i, j - 3) < 128 || A(i, j + 3) < 128 ? ke : ic).push([i, j]);
        var d = new Float32Array(n * 8), st = [0, 0];
        for (i = 0; i < n; i++) {
          var src = i < n * 0.60 ? ke : ic, w = i < n * 0.60 ? 0 : 1; st[w] = (st[w] + src.length * 0.61803) % src.length;
          var p = src[st[w] | 0], a = r() * TAU, m = Math.sqrt(r());
          d.set([Math.cos(a) * m, Math.sin(a) * m, 0, r(), (p[0] + r() * 2 - c.width / 2) / S, (p[1] + r() * 2 - S / 2) / S, r(), r()], i * 8);
        }
        data('text', d); nText = n; return c.width / S;
      },
      yaziSayisi: function () { return nText; },
      gucu: function (v) { push = Math.max(push, v); },
      ciz: function (dt) {
        if (lost) return;
        gust = mix(gust, Math.sin(T * 0.11) * 0.5 + Math.sin(T * 0.037 + 2) * 0.6, 1 - Math.exp(-dt)); wx += dt * (0.008 + gust * 0.016); wy += dt * 0.062; push *= Math.exp(-dt * 3.2);
        if (shells.length) shells = shells.filter(function (s) { return T < s.son; });
        var h = api.h, big = !!show && hdr && yuk < 2;
        if (shells.length && big) {
          bloom(); chain();
          gl.bindFramebuffer(gl.FRAMEBUFFER, fb[0].f); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
          drawShells(0); gl.disable(gl.BLEND);
          for (var i = 1; i < fb.length; i++) pass('down', fb[i - 1], fb[i]);
          gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
          for (i = fb.length - 1; i > 1; i--) pass('up', fb[i], fb[i - 1], 0, 0, function (u) { gl.uniform1f(u.k, 0.86); });
          gl.disable(gl.BLEND);
          pass('out', fb[0], null, 0, 0, function (u) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fb[1].t); gl.uniform1i(u.b, 1); gl.uniform1f(u.gain, 1); });
        } else {
          gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
          if (fb && !show) drop();
          if (shells.length) drawShells(1);
        }
        // kar
        var S = pr.snow, wide = W >= 1100, calm = document.body.getAttribute('data-cosmos') === 'calm', box = Math.min(W, 1200);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(S.p); attr(buf.snow, 0, 4, 32, 0, 0); attr(buf.snow, 1, 4, 32, 16, 0);
        gl.uniform2f(S.u.res, W, h); gl.uniform4f(S.u.w, wx, wy, sy / h, T); gl.uniform4f(S.u.m, mx, my, push, 0);
        var ust = 1 - ease(sy / (H * 0.8)), v = wide ? [mix(0.5, 0.5 - box * 0.24 / W, ust), mix(box * 0.42, box * 0.30, ust) / W, 0.40] : [0.5, 0.8, 0.30];
        if (show) v[2] = 0;
        gl.uniform3f(S.u.v, v[0], v[1], v[2]); gl.uniform1f(S.u.px, dpr); gl.uniform1f(S.u.sc, small ? 0.86 : 1); gl.uniform1f(S.u.top, parts.isik ? parts.isik.parlak() : 0);
        gl.drawArrays(gl.POINTS, 0, calm ? nSnow * 0.55 | 0 : nSnow); clearAttr();
        // Dünya'ya vuran ışıklar: o anki en parlak dört patlama
        if (CX.cosmos && CX.cosmos.sahne) {
          var li = [];
          shells.forEach(function (s) { var t = T - s.t0; if (s.tur !== 'patlama' || t < 0 || t > 1.6) return; li.push([s.isik * s.R * Math.exp(-t * 2.4) * Math.min(1, t * 25), s]); });
          CX.cosmos.sahne.isik = li.sort(function (a, b) { return b[0] - a[0]; }).slice(0, 4).map(function (q) {
            var s = q[1], g = Math.min(2.4, 0.5 + q[0] / 60); return { x: s.x, y: s.y, r: s.R * (s.R < 60 ? 1.5 : 1.9), h: s.R < 60 ? 0.012 : 0.10, c: [(s.c0[0] * 0.7 + 0.3) * g, (s.c0[1] * 0.7 + 0.25) * g, (s.c0[2] * 0.7 + 0.2) * g] };
          });
        }
      },
      sok: function () { cv.remove(); if (CX.cosmos && CX.cosmos.sahne) { CX.cosmos.sahne.isik = []; CX.cosmos.sahne.perde = 1; } var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
    };
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; });
    cv.addEventListener('webglcontextrestored', CX.safe('yilbasi-gl', function () { lost = false; lazy = false; shells = []; setup(); size(); }));
    setup(); size();
    return api;
  }

  /* Renkler: sitenin paleti (kırmızı, buz mavisi) ile altın ve beyaz; gökkuşağı yok */
  var GOLD = [[1.35, 0.86, 0.36], [1.1, 0.42, 0.10]], WHITE = [[1.05, 1.02, 0.95], [0.95, 0.62, 0.32]], RED = [[1.5, 0.16, 0.18], [0.95, 0.07, 0.10]], ICE = [[0.42, 0.95, 1.25], [0.12, 0.45, 0.85]];

  /** Dünya'nın gece yüzünde, ufkun hemen altındaki şehirlerin üstünde minik patlama */
  function sehir(t0, buyuk) {
    var g = parts.gok, e = CX.cosmos && CX.cosmos.yer && CX.cosmos.yer();
    if (!g || !e || e.v < 0.6 || e.R < H * 0.7) return false;
    var a = rnd(-0.62, 0.60), d = rnd(0.012, 0.16), x = e.x + Math.sin(a) * e.R * (1 - d), y = e.y - Math.cos(a) * e.R * (1 - d);
    if (x < W * 0.04 || x > W * 0.96 || y > H * 0.97 || y < 80) return false;
    var c = pick([GOLD, GOLD, WHITE, RED, ICE]), R = mix(8, 21, d / 0.16) * rnd(0.8, 1.25) * (buyuk || 1) * (small ? 0.8 : 1);
    g.ekle({ x: x, y: y, R: R, t0: t0, c0: c[0], c1: c[1], n: 54, k: 3.4, g: 7, iz: 0.16, omur: rnd(0.9, 1.35), en: 0.75, isik: 0.75, titre: Math.random() < 0.4 ? 1 : 0 });
    return true;
  }

  /* ---------- 03 · IŞIKLI KABLO ---------- */
  function Isik() {
    var cv = canvas('yb-isik'), g = cv.getContext('2d'), HH = 0, dpr = 1, dy = 0, img = new Image(), ok = false, k = 0, glow = {};
    img.onload = function () { ok = true; ciz(0); }; img.src = IMG + 'ampul.webp' + Y.ver;
    document.body.appendChild(cv);
    var P = [], B = [], pins = [], seg = 0, bozuk = null, hover = null, kivilcim = [], tamir = 0, yay = 0;

    function sprite(r, a, b) { // yumuşak hale
      var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'), q = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      q.addColorStop(0, 'rgba(' + a + ',.95)'); q.addColorStop(0.10, 'rgba(' + a + ',.55)'); q.addColorStop(0.28, 'rgba(' + b + ',.20)'); q.addColorStop(0.6, 'rgba(' + b + ',.05)'); q.addColorStop(1, 'rgba(' + b + ',0)');
      x.fillStyle = q; x.fillRect(0, 0, 128, 128); return c;
    }
    glow.s = sprite(0, '255,226,110', '255,186,10'); glow.k = sprite(0, '52,74,206', '20,40,200'); // sarı ve lacivert

    function kurulum() {
      var hd = CX.$('.site-header'); dy = hd ? hd.offsetHeight : 0;
      HH = small ? 74 : 128; dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.style.top = dy + 'px'; cv.style.height = HH + 'px'; cv.width = Math.round(W * dpr); cv.height = Math.round(HH * dpr);
      var n = Math.max(small ? 2 : 3, Math.round(W / (small ? 190 : 360))), span = (W + 40) / n, r = rng(5), sag = small ? 20 : 34, i, j;
      P = []; B = []; pins = []; seg = 0;
      var per = small ? 12 : 18;
      for (i = 0; i < n; i++) {
        var x0 = -20 + span * i, x1 = x0 + span, s = sag * (0.82 + r() * 0.4);
        for (j = (i ? 1 : 0); j <= per; j++) {
          var u = j / per, x = mix(x0, x1, u), y = 4 * s * u * (1 - u) - 1;
          if (j === 0 || j === per) pins.push(P.length);
          P.push({ x: x, y: y, px: x, py: y, sx: x, pin: j === 0 || j === per });
        }
        seg = Math.hypot(span, 0) / per;
      }
      // komşu düğümlerin dinlenme boyu: başlangıç eğrisinden
      for (i = 0; i < P.length - 1; i++) P[i].l = Math.hypot(P[i + 1].x - P[i].x, P[i + 1].y - P[i].y);
      var adim = small ? 3 : 3, no = 0;
      for (i = 2; i < P.length - 1; i += adim) {
        if (P[i].pin) continue;
        var kir = no % 2 === 1, b = { i: i, x: P[i].x, y: P[i].y + 16, px: P[i].x, py: P[i].y + 16, kir: kir, on: true, v: 0, hedef: 1, dogum: 0.25 + no * 0.045, faz: r() * 9 }; B.push(b); no++;
      }
      bozuk = B.length > 4 && !tamir ? B[Math.round(B.length * (small ? 0.72 : 0.42))] : null;
      if (bozuk) bozuk.ariza = true;
    }
    var BL = function () { return small ? 13 : 17; }, BH = function () { return small ? 27 : 38; };

    function fizik(dt) {
      var h = dt * dt, i, it, p, q, L2 = BL();
      var ruz = Math.sin(T * 0.7) * 5 + Math.sin(T * 1.9 + 1) * 3;
      P.forEach(function (p) {
        if (p.pin) return;
        var vx = (p.x - p.px) * 0.985, vy = (p.y - p.py) * 0.985; p.px = p.x; p.py = p.y; p.x += vx + ruz * h * 1.6; p.y += vy + 620 * h + scrollV * 0.010;
      });
      B.forEach(function (b) {
        var vx = (b.x - b.px) * 0.988, vy = (b.y - b.py) * 0.988; b.px = b.x; b.py = b.y; b.x += vx + ruz * h * 3; b.y += vy + 900 * h;
        var dx = b.x - mx, d2 = dx * dx + Math.pow(b.y + 12 - (my - dy), 2);   // imleç rüzgârı
        if (d2 < 2600 && moved > T - 0.12) { var f = (1 - d2 / 2600); b.x += clamp(mvx, -30, 30) * 0.055 * f; b.y += clamp(mvy, -30, 30) * 0.03 * f; }
      });
      for (it = 0; it < 14; it++) {
        for (i = 0; i < P.length - 1; i++) {
          p = P[i]; q = P[i + 1]; var ex = q.x - p.x, ey = q.y - p.y, d = Math.hypot(ex, ey) || 1, m = (d - p.l) / d * 0.5, a = p.pin ? 0 : q.pin ? 2 : 1, c = q.pin ? 0 : p.pin ? 2 : 1;
          p.x += ex * m * a; p.y += ey * m * a; q.x -= ex * m * c; q.y -= ey * m * c;
        }
        B.forEach(function (b) { var p = P[b.i], ex = b.x - p.x, ey = b.y - p.y, d = Math.hypot(ex, ey) || 1, m = (d - L2) / d; b.x -= ex * m * 0.94; b.y -= ey * m * 0.94; p.x += ex * m * 0.06; p.y += ey * m * 0.06; });
      }
    }
    var fl = 0, fv = 0;
    function parlaklik(b, dt) {
      var h = b.on ? 1 : 0;
      if (T - baslangic < b.dogum) h = 0;
      if (b.ariza) { // gevşek temas: düzensiz, çoğunlukla sönük
        fl -= dt; if (fl < 0) { fv = fv > 0.1 ? 0 : (Math.random() < 0.55 ? rnd(0.25, 0.9) : 0); fl = fv > 0.1 ? rnd(0.03, 0.14) : rnd(0.06, 1.5); } h *= fv; b.v = mix(b.v, h, 1 - Math.exp(-dt * 38)); return;
      }
      if (h) { h = 0.93 + 0.07 * Math.sin(T * 0.8 + b.faz); if (yay && T - yay < 2.6) { var u = (T - yay) * 900 - Math.abs(b.x - tamir); h += 0.9 * Math.exp(-u * u / 9000); } }
      b.v = mix(b.v, h, 1 - Math.exp(-dt * (h > b.v ? 14 : 9)));
    }
    var baslangic = T;

    function ciz(dt) {
      k = 1 - ease((sy - H * 0.10) / (H * 0.32)); if (show) k = 0;
      var gor = k > 0.004; cv.style.visibility = gor ? 'visible' : 'hidden'; if (!gor) return;
      if (dt && !CX.reduced) { fizik(Math.min(dt, 0.02)); if (dt > 0.02) fizik(Math.min(dt - 0.02, 0.02)); }
      B.forEach(function (b) { if (CX.reduced) b.v = b.on ? 1 : 0; else parlaklik(b, dt); });
      var S = dpr, yk = -(1 - k) * HH, i;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(S, 0, 0, S, 0, yk * S);
      // kablo: birbirine sarılmış iki damar
      g.lineCap = 'round';
      [['rgba(0,0,0,.55)', 4.2, 1.3, 0], ['#1a1d22', 2.5, 0, 0], ['#3a4048', 0.9, -0.5, 0]].forEach(function (s) {
        g.strokeStyle = s[0]; g.lineWidth = s[1] * (small ? 0.8 : 1); g.beginPath(); g.moveTo(P[0].x, P[0].y + s[2]);
        for (i = 1; i < P.length - 1; i++) g.quadraticCurveTo(P[i].x, P[i].y + s[2], (P[i].x + P[i + 1].x) / 2, (P[i].y + P[i + 1].y) / 2 + s[2]);
        g.lineTo(P[P.length - 1].x, P[P.length - 1].y + s[2]); g.stroke();
      });
      g.lineWidth = 0.8; g.strokeStyle = 'rgba(150,162,178,.34)'; g.beginPath();
      for (i = 0; i < P.length - 1; i++) { var p = P[i], q = P[i + 1], d = Math.hypot(q.x - p.x, q.y - p.y) || 1, nx = -(q.y - p.y) / d, ny = (q.x - p.x) / d, n = Math.max(1, Math.round(d / 5)), j; for (j = 0; j < n; j++) { var u = (j + 0.2) / n, v = (j + 0.75) / n; g.moveTo(mix(p.x, q.x, u) + nx * 1.1, mix(p.y, q.y, u) + ny * 1.1); g.lineTo(mix(p.x, q.x, v) - nx * 1.1, mix(p.y, q.y, v) - ny * 1.1); } }
      g.stroke();
      if (!ok) return;
      var bh = BH(), bw = bh / 2;
      g.globalCompositeOperation = 'lighter';
      B.forEach(function (b) { if (b.v < 0.01) return; var R = (small ? 34 : 54) * (0.75 + 0.35 * b.v), c = merkez(b); g.globalAlpha = Math.min(1, 0.62 * b.v); g.drawImage(b.kir ? glow.k : glow.s, c[0] - R, c[1] - R, R * 2, R * 2); });
      g.globalCompositeOperation = 'source-over';
      B.forEach(function (b) {
        var p = P[b.i], a = Math.atan2(-(b.x - p.x), b.y - p.y); g.save(); g.translate(p.x, p.y); g.rotate(a);
        var sx = b.kir ? 192 : 0, x = -bw / 2, y = -bh * 0.05; g.globalAlpha = 1; g.drawImage(img, sx + 96, 0, 96, 192, x, y, bw, bh);
        if (b.v > 0.01) { g.globalAlpha = Math.min(1, b.v); g.drawImage(img, sx, 0, 96, 192, x, y, bw, bh); }
        g.restore();
      });
      g.globalCompositeOperation = 'lighter';
      B.forEach(function (b) { if (b.v < 0.01) return; var c = merkez(b), r = (small ? 15 : 22); g.globalAlpha = Math.min(1, (b.kir ? 0.6 : 0.95) * b.v); g.drawImage(b.kir ? glow.k : glow.s, c[0] - r, c[1] - r, r * 2, r * 2); });
      if (kivilcim.length) {
        kivilcim = kivilcim.filter(function (s) { s.t += dt; s.vy += 700 * dt; s.x += s.vx * dt; s.y += s.vy * dt; return s.t < s.o; });
        g.lineWidth = 1.1; kivilcim.forEach(function (s) { g.globalAlpha = 1 - s.t / s.o; g.strokeStyle = s.t < 0.12 ? '#fff' : '#ffc46b'; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * 0.022, s.y - s.vy * 0.022); g.stroke(); });
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    function merkez(b) { var p = P[b.i], d = Math.hypot(b.x - p.x, b.y - p.y) || 1, l = BH() * 0.63; return [p.x + (b.x - p.x) / d * l, p.y + (b.y - p.y) / d * l]; }
    function bul(x, y) {
      if (k < 0.6) return null; var r = small ? 20 : 17, en = null, dd = r * r;
      B.forEach(function (b) { var c = merkez(b), d = Math.pow(c[0] - x, 2) + Math.pow(c[1] + dy - y - (1 - k) * HH, 2); if (d < dd) { dd = d; en = b; } }); return en;
    }
    function bas(b) {
      if (b.ariza) {
        b.ariza = false; b.on = true; bozuk = null; tamir = b.x || 1; yay = T; b.v = 1.6;
        var c = merkez(b); for (var i = 0; i < 26; i++) kivilcim.push({ x: c[0], y: c[1] - BH() * 0.3, vx: rnd(-150, 150), vy: rnd(-210, 40), t: 0, o: rnd(0.25, 0.6) });
        CX.toast(L('Arıza giderildi: gevşek temas. Hat tam.', 'Fault cleared: loose contact. Line complete.'));
      } else b.on = !b.on;
      b.px -= rnd(-1, 1) * 2; if (CX.reduced) ciz(0);
    }
    kurulum();
    return {
      size: kurulum, ciz: ciz, bul: bul, bas: bas,
      parlak: function () { return CX.reduced ? 0 : k * 0.8; },
      imlec: function (b) { if (b === hover) return; hover = b; document.documentElement.classList.toggle('yb-el', !!b); },
      bilgi: function () { return { n: B.length, bozuk: bozuk && merkez(bozuk).map(function (v, i) { return v + (i ? dy : 0); }) }; },
      sok: function () { cv.remove(); document.documentElement.classList.remove('yb-el'); }
    };
  }

  /* ---------- 04 · ÖN KAR VE SAVRULAN TOZ ---------- */
  function On() {
    var cv = canvas('yb-on'), g = cv.getContext('2d'), F = [], D = [], dpr = 1, bos = true, sp = document.createElement('canvas');
    document.body.appendChild(cv);
    sp.width = sp.height = 64; (function () { var x = sp.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(226,235,250,.75)'); q.addColorStop(0.35, 'rgba(226,235,250,.52)'); q.addColorStop(0.7, 'rgba(226,235,250,.14)'); q.addColorStop(1, 'rgba(226,235,250,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); })();
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      var n = yuk ? 0 : small ? 4 : 9; F = []; for (var i = 0; i < n; i++) F.push({ x: Math.random() * W, y: Math.random() * H, r: rnd(5, small ? 11 : 16), v: rnd(46, 92), a: rnd(0.10, 0.22), f: rnd(0, 9) });
    }
    size();
    return {
      size: size,
      toz: function (x, y, n, vx, vy) { if (CX.reduced) return; for (var i = 0; i < n && D.length < 420; i++) D.push({ x: x + rnd(-6, 6), y: y + rnd(-3, 2), vx: vx * rnd(0.1, 0.7) + rnd(-34, 34), vy: vy * rnd(0, 0.4) - rnd(6, 70), r: rnd(0.6, 2.1), t: 0, o: rnd(0.6, 1.5) }); },
      ciz: function (dt) {
        if (!F.length && !D.length && bos) return;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); bos = true; g.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (show) { D = []; return; }
        F.forEach(function (f) {
          f.y += f.v * dt - scrollV * 0.9; f.x += (10 + Math.sin(T * 0.6 + f.f) * 16) * dt; if (f.y > H + 30) { f.y = -30; f.x = Math.random() * W; } if (f.y < -40) f.y = H + 20; if (f.x > W + 30) f.x = -30;
          g.globalAlpha = f.a; g.drawImage(sp, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); bos = false;
        });
        if (D.length) {
          bos = false; g.fillStyle = '#eef4ff';
          D = D.filter(function (d) { d.t += dt; d.vx *= 1 - 1.6 * dt; d.vy += (150 - d.vy * 1.4) * dt; d.x += d.vx * dt; d.y += d.vy * dt - scrollV; return d.t < d.o; });
          D.forEach(function (d) { g.globalAlpha = 0.95 * (1 - Math.pow(d.t / d.o, 2)); g.beginPath(); g.arc(d.x, d.y, d.r, 0, TAU); g.fill(); });
        }
        g.globalAlpha = 1;
      },
      sok: function () { cv.remove(); }
    };
  }

  /* ---------- 05 · BİRİKMİŞ KAR ---------- */
  // [seçici, kalınlık px]
  var KAT = [['.hero-status', 4], ['.hero-new', 4.5], ['.badge', 5], ['.hero-cta .btn', 5.5], ['.pf-bag > li', 5], ['.hero-cta .icon-link', 5], ['.upd-film', 11], ['.upd-list', 10], ['.brief-strip', 9], ['.exp-card', 10], ['.method-steps', 9],
    ['.article-card', 8], ['.showcase', 11], ['.proj-card', 9], ['.matrix-col', 9], ['.terminal', 11], ['.li-cta', 8], ['main .card:not(.exp-card):not(.proj-card)', 8]];
  function Kar() {
    var kat = CX.el('div', { id: 'yb-kar', 'aria-hidden': 'true' }), S = [], dpr = Math.min(window.devicePixelRatio || 1, 2), t0 = T, ro = null, tm = 0, sayac = 0;
    document.body.appendChild(kat);

    function sayfa(el) { // dönüşümlerden etkilenmeyen sayfa konumu
      var x = 0, y = 0, e = el; while (e) { x += e.offsetLeft + (e !== el ? e.clientLeft : 0); y += e.offsetTop + (e !== el ? e.clientTop : 0); e = e.offsetParent; } return [x, y];
    }
    function kutu(el, kal, no) {
      var w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) return null;
      var rr = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, h / 2, w / 2), n = Math.ceil(w), t = wave(no + 3), d = wave(no + 71), y = new Float32Array(n), q = new Float32Array(n), a = new Float32Array(n), i;
      var pad = Math.max(rr * 0.42, 1.5), uc = Math.min(w * 0.16, kal * 3.2);
      for (i = 0; i < n; i++) {
        var e = Math.min(i, n - 1 - i); y[i] = e < rr ? rr - Math.sqrt(Math.max(0, rr * rr - (rr - e) * (rr - e))) : 0;
        var k = clamp((e - pad) / uc, 0, 1); k = Math.sqrt(1 - (1 - k) * (1 - k));
        q[i] = kal * k * (0.66 + 0.92 * t(i / Math.max(1, kal / 7)));
        a[i] = k * Math.max(0, d(i * 1.3) - 0.42) * kal * 0.85;                                     // kenardan sarkan pay
      }
      return { kosu: [{ x0: 0, y: y, q: q, a: a, c: new Float32Array(n) }], w: w, h: h, ust: Math.ceil(kal * 1.7) + 3, alt: Math.ceil(kal) + rr * 0.6 + 3 };
    }
    /** Harflerin üstü: yazı bir kez çizilir, her sütunda gökyüzünü gören ilk nokta bulunur. */
    function harf(el, no) {
      var cs = getComputedStyle(el), px = parseFloat(cs.fontSize), kal = clamp(px * 0.105, 3, 8.5), w = el.offsetWidth, h = el.offsetHeight, r0 = el.getBoundingClientRect(); if (!w || !h) return null;
      var ol = r0.width / w || 1, Q = 2, c = document.createElement('canvas'); c.width = Math.ceil(w * Q); c.height = Math.ceil(h * Q);
      var x = c.getContext('2d', { willReadFrequently: true }); x.scale(Q, Q); x.font = cs.fontWeight + ' ' + px + 'px ' + cs.fontFamily; x.textBaseline = 'alphabetic'; x.fillStyle = '#000';
      var m = x.measureText('Hğ'), as = m.fontBoundingBoxAscent, wk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nd, rg = document.createRange(), satir = {};
      if (!as) return null;
      while ((nd = wk.nextNode())) for (var i = 0; i < nd.data.length; i++) {
        if (/\s/.test(nd.data[i])) continue; rg.setStart(nd, i); rg.setEnd(nd, i + 1); var b = rg.getBoundingClientRect(); if (!b.width) continue;
        var lx = (b.left - r0.left) / ol, ly = (b.top - r0.top) / ol, cx = cs.textTransform === 'uppercase' ? nd.data[i].toLocaleUpperCase('tr') : nd.data[i]; x.fillText(cx, lx, ly + as); satir[Math.round(ly)] = [ly, b.height / ol];
      }
      var im = x.getImageData(0, 0, c.width, c.height).data, kosu = [], n = Math.floor(w), t = wave(no + 9);
      Object.keys(satir).forEach(function (s) {
        var y0 = clamp(Math.floor(satir[s][0] * Q), 0, c.height - 1), y1 = Math.min(c.height, Math.ceil((satir[s][0] + satir[s][1] * 0.80) * Q)), top = [], i, j;
        for (i = 0; i < n; i++) { top[i] = -1; for (j = y0; j < y1; j++) if (im[(j * c.width + i * Q) * 4 + 3] > 110) { top[i] = j / Q; break; } }
        for (i = 0; i < n; i++) {
          if (top[i] < 0) continue; var s0 = i; while (i + 1 < n && top[i + 1] >= 0 && Math.abs(top[i + 1] - top[i]) < 2.6) i++;
          var len = i - s0 + 1; if (len < 4) continue;
          var y = new Float32Array(len), q = new Float32Array(len), a = new Float32Array(len), uc = Math.min(len * 0.5, kal * 1.5);
          for (j = 0; j < len; j++) {
            y[j] = top[s0 + j]; var e = Math.min(j, len - 1 - j) + 0.6, k = clamp(e / uc, 0, 1); k = Math.sqrt(1 - (1 - k) * (1 - k));
            var eg = Math.abs(top[Math.min(n - 1, s0 + j + 2)] - top[Math.max(0, s0 + j - 2)]) / 4 || 0; if (eg > 3) eg = 0;     // dik yüzeyde kar tutunmaz
            q[j] = kal * k * (0.55 + 0.75 * t((s0 + j) * 1.6)) * clamp(1.15 - eg * 0.75, 0.12, 1); a[j] = k * 0.7;
          }
          for (j = 1; j < len; j++) q[j] = Math.min(q[j], q[j - 1] + 0.55); for (j = len - 2; j >= 0; j--) q[j] = Math.min(q[j], q[j + 1] + 0.55);
          kosu.push({ x0: s0, y: y, q: q, a: a, c: new Float32Array(len) });
        }
      });
      return { kosu: kosu, w: w, h: h, ust: Math.ceil(kal * 1.6) + 3, alt: h };
    }

    function boya(s) {
      var g = s.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, s.cv.width, s.cv.height); g.setTransform(dpr, 0, 0, dpr, 2 * dpr, s.ust * dpr);
      s.kosu.forEach(function (r) {
        var n = r.c.length, i, st = n > 300 ? 2 : 1, mn = 1e9, mxh = 0; for (i = 0; i < n; i += st) { if (r.c[i] > mxh) mxh = r.c[i]; if (r.y[i] - r.c[i] < mn) mn = r.y[i] - r.c[i]; } if (mxh < 0.25) return;
        var P = new Path2D(); P.moveTo(r.x0, r.y[0] + 0.6);
        for (i = 0; i < n; i += st) P.lineTo(r.x0 + i, r.y[i] - r.c[i]);
        P.lineTo(r.x0 + n - 1, r.y[n - 1] + 0.6);
        for (i = n - 1; i >= 0; i -= st) P.lineTo(r.x0 + i, r.y[i] + 0.7 + r.a[i] * Math.min(1, r.c[i] / (r.q[i] * 0.6 + 0.01)));
        P.closePath();
        g.save(); g.shadowColor = 'rgba(2,5,12,.55)'; g.shadowBlur = 3 * dpr; g.shadowOffsetY = 1.4 * dpr;
        g.fillStyle = '#c3d0e6'; g.fill(P); g.restore();
        // hacim: üst yüz aydınlık, alta doğru soğuk gölge
        g.save(); g.clip(P);
        for (i = 0; i < n; i += st) {
          var hh = r.c[i]; if (hh < 0.2) continue; var y0 = r.y[i] - hh, eg = (r.c[Math.min(n - 1, i + 3)] - r.y[Math.min(n - 1, i + 3)]) - (r.c[Math.max(0, i - 3)] - r.y[Math.max(0, i - 3)]), is = clamp(0.93 + eg * 0.05, 0.72, 1);
          g.fillStyle = 'rgba(255,255,255,' + is.toFixed(3) + ')'; g.fillRect(r.x0 + i, y0 - 0.5, st + 0.3, hh * 0.52 + 0.8);
          g.fillStyle = 'rgba(244,248,255,' + (is * 0.55).toFixed(3) + ')'; g.fillRect(r.x0 + i, y0 + hh * 0.52, st + 0.3, hh * 0.30);
        }
        var R = rng(n * 31 + 7), m = Math.min(420, n * mxh * 0.16 | 0);                       // tane dokusu
        for (i = 0; i < m; i++) { var j = R() * n | 0, u = R(); g.fillStyle = R() < 0.5 ? 'rgba(120,142,180,.28)' : 'rgba(255,255,255,.95)'; g.fillRect(r.x0 + j, r.y[j] - r.c[j] * u + 0.4, 0.8, 0.8); }
        g.restore();
      });
    }
    function yerlestir(s) {
      var p = sayfa(s.el); s.x = p[0]; s.y = p[1]; s.cv.style.transform = 'translate(' + (s.x - 2) + 'px,' + (s.y - s.ust) + 'px)';
    }
    function kur(el, kal, no) {
      var k = kal ? kutu(el, kal, no) : harf(el, no); if (!k) return;
      var s = S.filter(function (q) { return q.el === el; })[0], eski = s && s.oran;
      if (!s) { s = { el: el, kal: kal, no: no, cv: canvas(''), rev: el.closest('.reveal') }; s.g = s.cv.getContext('2d'); kat.appendChild(s.cv); S.push(s); if (ro) ro.observe(el); }
      s.kosu = k.kosu; s.w = k.w; s.h = k.h; s.ust = k.ust; s.metin = el.textContent; var hh = k.ust + (kal ? k.alt : k.h);
      s.cv.width = Math.ceil((k.w + 4) * dpr); s.cv.height = Math.ceil(hh * dpr); s.cv.style.width = Math.ceil(k.w + 4) + 'px'; s.cv.style.height = Math.ceil(hh) + 'px';
      s.kosu.forEach(function (r) { for (var i = 0; i < r.c.length; i++) r.c[i] = r.q[i] * (CX.reduced ? 1 : eski || 0.45); }); s.oran = eski || 0.45; s.dolu = CX.reduced;
      yerlestir(s); boya(s);
    }
    function tara() {
      var no = 1; CX.$$('main h1').forEach(function (e) { kur(e, 0, no++); });
      KAT.forEach(function (k) { CX.$$(k[0]).forEach(function (e) { if (!S.some(function (s) { return s.el === e && s.w === e.offsetWidth && s.h === e.offsetHeight; })) kur(e, k[1], no); no++; }); });
    }
    function tazele() {
      clearTimeout(tm); tm = setTimeout(CX.safe('yilbasi-kar', function () {
        if (!on) return;
        S.forEach(function (s) { if (s.el.offsetWidth !== s.w || s.el.offsetHeight !== s.h || (!s.kal && s.el.textContent !== s.metin)) kur(s.el, s.kal, s.no); else yerlestir(s); });
      }), 140);
    }
    if (window.ResizeObserver) { ro = new ResizeObserver(tazele); ro.observe(document.body); }
    tara();
    return {
      tazele: tazele, tara: tara, liste: function () { return S; },
      /** Yavaş tur (saniyede 4): biriktirir, görünürlüğü eşler */
      adim: function (dt) {
        sayac++;
        S.forEach(function (s, no) {
          var gor = (!s.rev || s.rev.classList.contains('in')) && !s.el.classList.contains('drop-out') && !s.el.hidden; if (gor && !s.gor) s.acil = performance.now(); s.gor = gor;
          s.cv.classList.toggle('var', gor && performance.now() - s.acil > (s.rev ? 700 : 100));
          if (s.dolu || !gor || s.y + 40 < sy || s.y > sy + H + 40) return;
          var full = true; s.kosu.forEach(function (r) { for (var i = 0; i < r.c.length; i++) { var f = r.q[i] - r.c[i]; if (f > 0.06) { full = false; r.c[i] += Math.min(f, r.q[i] * dt * 0.035 + 0.004); } } });
          s.oran = Math.min(1, s.oran + dt * 0.035); if (full) s.dolu = true; if ((sayac + no) % 2 === 0 || full) boya(s);
        });
      },
      /** İmleç kara sürtününce kar savrulur */
      supur: function (x, y, vx, vy) {
        var Yp = y + sy, r = 15;
        S.forEach(function (s) {
          if (!s.gor || Yp < s.y - 18 || Yp > s.y + (s.kal ? 12 : s.h) || x < s.x - r || x > s.x + s.w + r) return;
          var at = 0, lx = x - s.x, ly = Yp - s.y, px = 0;
          s.kosu.forEach(function (q) {
            var a = Math.max(0, Math.floor(lx - r - q.x0)), b = Math.min(q.c.length - 1, Math.ceil(lx + r - q.x0)); if (b < a) return; var o = clamp(Math.round(lx - q.x0), a, b); if (Math.abs(q.y[o] - q.c[o] / 2 - ly) > 14) return;
            for (var i = a; i <= b; i++) { var u = (i + q.x0 - lx) / r, k = 1 - u * u; if (k <= 0) continue; var al = q.c[i] * k * 0.75; q.c[i] -= al; at += al; px = q.y[o]; }
          });
          if (at > 1.2) { s.dolu = false; boya(s); if (parts.on) parts.on.toz(x, s.y - sy + px - 2, Math.min(26, at * 0.5 | 0), vx * 9, vy * 9); }
        });
      },
      /** Öğenin bütün karı dökülür (düğmeye basınca) */
      silkele: function (el) {
        S.forEach(function (s) { if (s.el !== el) return; s.kosu.forEach(function (q) { for (var i = 0; i < q.c.length; i += 5) if (q.c[i] > 0.8 && parts.on) parts.on.toz(s.x + q.x0 + i, s.y - sy + q.y[i] - 2, 2, 0, 0); q.c.fill(0); }); s.dolu = false; s.oran = 0; boya(s); });
      },
      sok: function () { if (ro) ro.disconnect(); clearTimeout(tm); kat.remove(); }
    };
  }

  /* ---------- 06 · GERİ SAYIM ---------- */
  function Sayac() {
    var kok = CX.el('div', { class: 'yb-sayac', id: 'yb-sayac' }), et = CX.el('span', { class: 'yb-etiket' }), sure = CX.el('div', { class: 'yb-sure', role: 'timer' }), h = [], i;
    for (i = 0; i < 4; i++) { var b = CX.el('b', { text: '00' }), l = CX.el('i'); sure.appendChild(CX.el('span', null, [b, l])); h.push([b, l]); }
    var yeni = CX.el('div', { class: 'yb-yeni', hidden: true }), oyna = CX.el('button', { type: 'button', class: 'btn btn-ghost btn-sm yb-oyna' }), kapa = CX.el('button', { type: 'button', class: 'yb-kapa' });
    var ic = document.createElementNS(NS, 'svg'), pt = document.createElementNS(NS, 'path'), oy = CX.el('span'); ic.setAttribute('viewBox', '0 0 24 24'); ic.setAttribute('fill', 'currentColor'); ic.setAttribute('aria-hidden', 'true'); pt.setAttribute('d', 'M8 5v14l11-7z'); ic.appendChild(pt); oyna.appendChild(ic); oyna.appendChild(oy);
    oyna.addEventListener('click', function () { gosteri({ say: 5, ses: true }); });
    kapa.addEventListener('click', function () { Y.kapat(); });
    var carpi = CX.el('span', { class: 'yb-x', text: '×', 'aria-hidden': 'true' }), kt = CX.el('span'); kapa.appendChild(kt); kapa.appendChild(carpi);
    [CX.el('div', { class: 'yb-kutu' }, [et, sure, yeni]), CX.el('div', { class: 'yb-alt' }, [oyna, kapa])].forEach(function (n) { kok.appendChild(n); });
    var dar = matchMedia('(max-width: 920px)'), sag = CX.$('.hero-sensor'), sol = CX.$('.hero-main'), once = '', hedef = new Date(Y.yil, 0, 1).getTime();
    if (!sag || !sol) return null;
    function yer() { if (dar.matches) { kok.classList.add('dar'); sol.insertBefore(kok, CX.$('h1', sol)); } else { kok.classList.remove('dar'); sag.appendChild(kok); } if (parts.kar) parts.kar.tazele(); }
    function dil() {
      [['gün', 'days'], ['saat', 'hrs'], ['dk', 'min'], ['sn', 'sec']].forEach(function (a, i) { h[i][1].textContent = L(a[0], a[1]); });
      oy.textContent = L('Kutlamayı başlat', 'Start the celebration'); kt.textContent = L('Temayı kapat', 'Turn theme off');
      oyna.setAttribute('aria-label', oy.textContent); kapa.setAttribute('aria-label', L('Yılbaşı temasını kapat', 'Turn off the New Year theme'));
      sure.setAttribute('aria-label', L('Yeni yıla kalan süre', 'Time left to the new year')); once = ''; tik();
    }
    function tik() {
      var k = hedef - Y.saat(), bitti = k <= 0, s = Math.max(0, Math.ceil(k / 1000)), v = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].map(function (n) { return (n < 10 ? '0' : '') + n; });
      if (v.join() + bitti === once) return k; once = v.join() + bitti;
      sure.hidden = bitti; yeni.hidden = !bitti; et.textContent = bitti ? L('Mutlu yıllar', 'Happy New Year') : L('Yeni yıla kalan', 'Until the new year'); yeni.textContent = String(Y.yil);
      v.forEach(function (n, i) { if (h[i][0].textContent !== n) h[i][0].textContent = n; });
      kok.classList.toggle('son', !bitti && k < 60000);
      return k;
    }
    dar.addEventListener ? dar.addEventListener('change', yer) : dar.addListener(yer);
    document.addEventListener('cx:lang', dil); yer(); dil();
    return { tik: tik, sok: function () { document.removeEventListener('cx:lang', dil); if (dar.removeEventListener) dar.removeEventListener('change', yer); kok.remove(); } };
  }

  /* ---------- 07 · SES ---------- */
  var ac = null, bus = null, gur = null, sesli = false;
  function sesHazir() {
    var A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
    if (!ac) {
      ac = new A(); var n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), i; for (i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; gur = b;
      var len = ac.sampleRate * 2.6 | 0, ir = ac.createBuffer(2, len, ac.sampleRate), c, lp; for (c = 0; c < 2; c++) { var q = ir.getChannelData(c); lp = 0; for (i = 0; i < len; i++) { var u = i / len; lp += ((Math.random() * 2 - 1) - lp) * mix(0.5, 0.06, u); q[i] = lp * Math.pow(1 - u, 2.6) * 1.5; } }
      var cp = ac.createDynamicsCompressor(), cv = ac.createConvolver(), wet = ac.createGain(); cp.threshold.value = -16; cp.ratio.value = 5; cv.buffer = ir; wet.gain.value = 0.55; bus = ac.createGain(); bus.gain.value = 0;
      bus.connect(cp); bus.connect(cv); cv.connect(wet); wet.connect(cp); cp.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume().catch(function () { /* izin yoksa sessiz sürer */ });
    return true;
  }
  function sesAyar(v, sn) { sesli = v; if (!bus) return; bus.gain.cancelScheduledValues(ac.currentTime); bus.gain.setTargetAtTime(v ? 0.7 : 0, ac.currentTime, sn || 0.08); }
  function hisirti(t, f0, f1, g, s, tip, q, pan) {
    var n = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null; n.buffer = gur; n.loop = true; f.type = tip; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + s);
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.006); a.gain.exponentialRampToValueAtTime(0.0001, t + s); n.connect(f); f.connect(a); if (p) { p.pan.value = pan; a.connect(p); p.connect(bus); } else a.connect(bus); n.start(t, Math.random()); n.stop(t + s + 0.05);
  }
  function gum(x, guc, citir) {
    if (!sesli || !ac || ac.state !== 'running') return; var t = ac.currentTime + 0.05 + (1 - guc) * 0.16, pan = clamp(x / W * 2 - 1, -1, 1) * 0.7;
    hisirti(t, 1500 * guc + 500, 60, 0.9 * guc, 0.55 + guc * 0.7, 'lowpass', 0.6, pan);
    var o = ac.createOscillator(), a = ac.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(32, t + 0.32); a.gain.setValueAtTime(0.9 * guc, t); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.55); o.connect(a); a.connect(bus); o.start(t); o.stop(t + 0.6);
    if (citir) for (var i = 0; i < 22; i++) hisirti(t + 0.55 + Math.random() * 1.1, 5200, 2600, 0.05 + Math.random() * 0.10, 0.02 + Math.random() * 0.02, 'bandpass', 1.4, clamp(pan + rnd(-0.3, 0.3), -1, 1));
  }
  function islik(x, s) { if (sesli && ac && ac.state === 'running') hisirti(ac.currentTime, 700, 2300, 0.035, s, 'bandpass', 9, clamp(x / W * 2 - 1, -1, 1) * 0.7); }
  function tik(v) { if (!sesli || !ac || ac.state !== 'running') return; var o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime; o.type = 'sine'; o.frequency.value = v; a.gain.setValueAtTime(0.16, t); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.28); o.connect(a); a.connect(bus); o.start(t); o.stop(t + 0.3); }

  /* ---------- 08 · GECE YARISI GÖSTERİSİ ---------- */
  function patlat(o) { // roket + patlama. o.t: patlama anı
    var g = parts.gok, e = CX.cosmos && CX.cosmos.yer && CX.cosmos.yer(), up = o.up || rnd(0.95, 1.35), x0 = clamp(mix(o.x, W * 0.55, 0.12) + rnd(-50, 50), W * 0.03, W * 0.97), y0 = H + 10;
    if (e && e.v > 0.5) { var dx = (x0 - e.x) / e.R; if (Math.abs(dx) < 0.95) y0 = Math.min(H + 10, e.y - Math.sqrt(1 - dx * dx) * e.R + H * rnd(0.05, 0.16)); }
    g.ekle({ tur: 'roket', x: o.x, y: o.y, R: 1, t0: o.t - up, omur: up, a: [x0, y0, rnd(-26, 26), small ? 0.7 : 1], n: 64, en: small ? 1.1 : 1.5, iz: 0.3, c0: [1.1, 0.75, 0.42], c1: [0.8, 0.35, 0.1], isik: 0, k: 1, g: 0 });
    show.is.push([o.t - up, function () { islik(o.x, up); }]);
    var tip = { sakayik: { n: 340, iz: 0.17, k: 2.9, g: 46, omur: 1.7 }, krizantem: { n: 420, iz: 0.46, k: 2.3, g: 52, omur: 2.4 }, sogut: { n: 300, iz: 0.95, k: 1.55, g: 88, omur: 3.9, titre: 0.45 }, citir: { n: 360, iz: 0.14, k: 2.8, g: 40, omur: 2.3, titre: 1 } }[o.tip || 'sakayik'];
    var c = o.renk || GOLD, sh = { x: o.x, y: o.y, R: o.R, t0: o.t, c0: c[0], c1: c[1], en: (small ? 1.25 : 1.6) * (o.en || 1), isik: o.isik || 1.6 };
    Object.keys(tip).forEach(function (k) { sh[k] = tip[k]; }); if (small) sh.n = sh.n * 0.6 | 0; g.ekle(sh);
    if (o.ic) g.ekle({ x: o.x, y: o.y, R: o.R * 0.46, t0: o.t, c0: o.ic[0], c1: o.ic[1], n: small ? 70 : 130, k: 2.9, g: 46, iz: 0.12, omur: 1.4, en: sh.en, isik: 0 });
    if (o.halka) g.ekle({ x: o.x, y: o.y, R: o.R * 1.18, t0: o.t, c0: o.halka[0], c1: o.halka[1], n: 100, halka: true, k: 2.9, g: 40, iz: 0.10, omur: 1.6, en: sh.en, isik: 0 });
    show.is.push([o.t, function () { gum(o.x, clamp(o.R / (Math.min(W, H) * 0.42), 0.3, 1), o.tip === 'citir'); }]);
  }

  function film() { return !!((CX.film && CX.film.active && CX.film.active()) || (CX.uzay && CX.uzay.active())); } // kısa filmlerden biri oynuyor mu
  function gosteri(o) {
    if (show || !on || film()) return;
    o = o || {};
    var root = document.documentElement, son = document.activeElement, eski = window.scrollY, hareketsiz = CX.reduced || !parts.gok;
    if (o.ses) { sesHazir(); sesAyar(true); }
    var halka = document.createElementNS(NS, 'svg'), say = CX.el('div', { class: 'yb-say', 'aria-hidden': 'true' }), sayi = CX.el('b'), yazi = CX.el('div', { class: 'yb-mesaj' }, [CX.el('strong', { text: L('Mutlu yıllar', 'Happy New Year') }), CX.el('span', { text: 'Doğukan Özkan // callahan.exe' })]);
    var bs = CX.el('button', { type: 'button', class: 'btn btn-ghost btn-sm' }), bk = CX.el('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: L('Kapat', 'Close') });
    var kok = CX.el('div', { class: 'yb-sahne', role: 'dialog', 'aria-modal': 'true', 'aria-label': L('Yeni yıl kutlaması', 'New Year celebration') }, [say, yazi, CX.el('div', { class: 'yb-tus' }, [bs, bk])]);
    halka.setAttribute('viewBox', '0 0 200 200');
    [['yb-h1', 94], ['yb-h2', 94], ['yb-h3', 84]].forEach(function (c) { var q = document.createElementNS(NS, 'circle'); q.setAttribute('class', c[0]); q.setAttribute('cx', 100); q.setAttribute('cy', 100); q.setAttribute('r', c[1]); halka.appendChild(q); });
    say.appendChild(halka); say.appendChild(sayi);
    function sesYaz() { bs.textContent = sesli ? L('Sesi kapat', 'Mute') : L('Sesi aç', 'Sound on'); } sesYaz();
    bs.addEventListener('click', function () { if (!sesli) sesHazir(); sesAyar(!sesli); sesYaz(); }); bk.addEventListener('click', function () { bitir(); });
    function tus(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); bitir(); } else if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === bk ? bs : bk).focus(); } }
    window.addEventListener('keydown', tus, true); if (hareketsiz) bs.hidden = true;

    document.dispatchEvent(new CustomEvent('cx:overlay')); document.body.appendChild(kok); root.classList.add('yb-gosteri');
    var n = o.say === undefined ? 5 : o.say, T0 = T + (hareketsiz ? 0.4 : n + (o.kalan !== undefined ? 0 : 1.0)); if (o.kalan !== undefined && !hareketsiz) T0 = T + o.kalan;
    show = { t0: T0, is: [], bitis: T0 + (hareketsiz ? 5 : 16.5), kok: kok, once: -1, bitir: bitir, basla: T };
    setTimeout(function () { bk.focus({ preventScroll: true }); root.style.scrollBehavior = 'auto'; window.scrollTo(0, 0); root.style.scrollBehavior = ''; }, 420);
    show.adim = function () {
      var t = T - T0, k = Math.ceil(-t);
      if (CX.cosmos && CX.cosmos.sahne) CX.cosmos.sahne.perde = mix(CX.cosmos.sahne.perde, T > show.bitis - 1 ? 1 : 0.12, 0.05);
      if (t < 0 && k <= n && k !== show.once) { show.once = k; sayi.textContent = String(k); say.classList.remove('vur'); void say.offsetWidth; say.classList.add('vur', 'ac'); tik(k > 1 ? 520 : 660); }
      if (t >= 0 && !show.sifir) { show.sifir = true; say.classList.remove('ac'); say.classList.add('git'); if (parts.sayac) parts.sayac.tik(); }
      if (t > (hareketsiz ? 0.1 : 2.6) && !show.m) { show.m = true; yazi.classList.add('ac'); } if (t > (hareketsiz ? 4.4 : 12.4)) yazi.classList.remove('ac');
      show.is = show.is.filter(function (q) { if (T < q[0]) return true; q[1](); return false; });
      if (T > show.bitis) bitir();
    };
    if (!hareketsiz) senaryo(T0);
    else { yazi.classList.add('buyuk'); yazi.insertBefore(CX.el('em', { text: String(Y.yil) }), yazi.firstChild); }

    function bitir() {
      if (!show) return; show = null; window.removeEventListener('keydown', tus, true); sesAyar(false, 0.5); if (parts.gok) parts.gok.bosalt(); if (CX.cosmos && CX.cosmos.sahne) CX.cosmos.sahne.perde = 1;
      root.style.scrollBehavior = 'auto'; window.scrollTo(0, eski); root.style.scrollBehavior = ''; kok.classList.add('son'); root.classList.remove('yb-gosteri'); setTimeout(function () { kok.remove(); }, 700);
      if (son && son.focus && document.contains(son)) son.focus({ preventScroll: true });
    }
  }

  function senaryo(T0) {
    var g = parts.gok, h = g.h, m = Math.min(W, h * 1.25), cx = W / 2, i, x, R = rng(Date.now() % 100000 + 1), r = function (a, b) { return a + R() * (b - a); };
    // şehirler: gece yarısı yaklaştıkça sıklaşır, sonra her yer patlar
    for (i = 0; i < (small ? 26 : 60); i++) { x = r(0, 1); show.is.push([T0 - 5 + 19 * x, function () { sehir(T, 1.15); sehir(T + 0.12, 1.15); }]); }
    // açılış: ortada dev altın, iki yanda kırmızı ve buz mavisi
    patlat({ t: T0 + 0.05, x: cx, y: h * 0.33, R: m * 0.40, tip: 'krizantem', renk: GOLD, ic: WHITE, isik: 2.6, up: 1.5 });
    patlat({ t: T0 + 0.35, x: W * 0.17, y: h * 0.30, R: m * 0.21, tip: 'sakayik', renk: RED, ic: WHITE });
    patlat({ t: T0 + 0.55, x: W * 0.83, y: h * 0.27, R: m * 0.21, tip: 'sakayik', renk: ICE, ic: WHITE });
    // yıl yazısı kıvılcımlardan oluşur, sonra kor olup dökülür
    var oran = g.yazi(String(Y.yil), small ? 1500 : 3400), boy = Math.min(W * 0.84 / oran, h * 0.40), yy = h * (W < h ? 0.34 : 0.35);
    show.is.push([T0 + 0.9, function () { g.ekle({ tur: 'yazi', x: cx, y: yy, R: boy, t0: T, a: [6.3, 0, 0, 0], n: g.yaziSayisi(), k: 1, g: 150, iz: 0.2, omur: 9, en: small ? 1.1 : 1.6, c0: [1.30, 1.0, 0.62], c1: [1.2, 0.42, 0.10], isik: 0 }); gum(cx, 0.8, true); }]);
    // yan ateşler: yazının çevresinde, onu örtmeden
    var yan = [[2.0, 0.10, 0.50, RED], [2.5, 0.90, 0.46, GOLD], [3.2, 0.22, 0.14, ICE], [3.7, 0.79, 0.13, RED], [4.4, 0.08, 0.26, GOLD], [4.9, 0.93, 0.24, ICE], [5.5, 0.20, 0.60, WHITE], [6.0, 0.80, 0.58, RED], [6.6, 0.14, 0.42, GOLD], [7.1, 0.87, 0.40, WHITE]];
    yan.forEach(function (a, i) { if (small && i % 2) return; patlat({ t: T0 + a[0] + r(-0.1, 0.1), x: W * a[1], y: h * a[2], R: m * r(0.12, 0.17), tip: i % 3 === 1 ? 'citir' : 'sakayik', renk: a[3], halka: i % 4 === 3 ? WHITE : null }); });
    // final: altın söğütler gökyüzünü doldurur
    var N = small ? 5 : 9; for (i = 0; i < N; i++) { x = (i + 0.5) / N; var s = i % 2 ? 1 - x / 2 : x / 2 + 0.02; patlat({ t: T0 + 9.0 + i * 0.30, x: W * clamp(s + r(-0.03, 0.03), 0.08, 0.92), y: h * r(0.16, 0.40), R: m * r(0.22, 0.30), tip: 'sogut', renk: i % 3 === 2 ? RED : GOLD, up: r(1, 1.3) }); }
    patlat({ t: T0 + 11.9, x: cx, y: h * 0.31, R: m * 0.46, tip: 'sogut', renk: GOLD, ic: WHITE, isik: 2.4, up: 1.5, en: 1.15 });
  }

  /* ---------- 09 · KURULUM VE DÖNGÜ ---------- */
  function olcu() { W = window.innerWidth; H = window.innerHeight; small = Math.min(W, H) < 700 && W < 900; }
  var slow = 0, sehirT = 0, sum = 0, seen = 0, prev = 0, sapka = null, sa = 0, sv = 0;

  function yargila(gap) { // cihaz zorlanıyorsa kar seyrelir, sonra ön kar ve ışıma kalkar
    if (gap > 300 || yuk > 1) { sum = seen = 0; return; } sum += gap; if (++seen < 100) return; var a = sum / seen; sum = seen = 0; if (a > 27) { yuk++; if (parts.gok) parts.gok.size(); if (parts.on) parts.on.size(); }
  }
  function dongu(now) {
    raf = 0; if (!on || paused || !CX.pageVisible) return; raf = requestAnimationFrame(dongu);
    if (prev) yargila(now - prev); prev = now;
    if (yuk > 1 && !show && now - last < 30) return;
    kare(Math.min(0.05, (now - last) / 1000)); last = now;
  }
  function kare(dt) {
    T += dt; var y = Math.max(0, window.scrollY); scrollV = clamp(y - sy, -160, 160); sy = y;
    if (show) CX.safe('yilbasi-gosteri', show.adim)();
    parca('gok', 'ciz', dt); parca('isik', 'ciz', dt); parca('on', 'ciz', dt);
    if (sapka) { sv += (-sa * 90 - sv * 9) * dt + clamp(scrollV, -40, 40) * 0.055 + (moved > T - 0.05 ? clamp(mvx, -20, 20) * 0.006 : 0); sa += sv * dt; sapka.style.transform = 'rotate(' + clamp(sa, -7, 7).toFixed(2) + 'deg)'; }
    slow += dt; if (slow > 0.25) { parca('kar', 'adim', slow); slow = 0; saatKontrol(); }
    // arada bir, Dünya'nın gece yüzünde küçük kutlamalar
    if (!show && parts.gok && yuk < 2 && sy < H * 0.45 && T > sehirT) { if (sehirT) { var n = 1 + (Math.random() * 3 | 0), i; for (i = 0; i < n; i++) sehir(T + i * rnd(0.25, 0.7)); } sehirT = T + rnd(3.2, 7.5); }
  }
  function parca(k, f, a) { var p = parts[k]; if (!p) return; try { p[f](a); } catch (e) { if (window.console) console.warn('[CX:yilbasi-' + k + ']', e); try { p.sok(); } catch (x) { /* yoksay */ } parts[k] = null; } }

  function saatKontrol() {
    if (!parts.sayac) return; var k = parts.sayac.tik();
    var a = document.activeElement, yaziyor = a && /^(INPUT|TEXTAREA)$/.test(a.tagName), ust = (CX.$('#palette') || {}).hidden === false;
    // gece yarısı sayfadaysa: son 10 saniyede sahne açılır (yazı yazanın önü kesilmez)
    if (k > 0 && k <= 10600 && k > 1500 && !show && !yaziyor && !ust && !parts.sayac.oldu) { parts.sayac.oldu = true; gosteri({ say: 10, kalan: k / 1000 }); }
  }
  function basla() { if (!raf && on && !paused && CX.pageVisible && !CX.reduced) { last = performance.now() - 16; prev = 0; raf = requestAnimationFrame(dongu); } }
  function dur() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  /* olaylar */
  function hareket(e) {
    if (!on) return; var x = e.clientX, y = e.clientY; if (mx > -9e3) { mvx = x - mx; mvy = y - my; } mx = x; my = y; moved = T;
    if (show || CX.reduced) return; var v = Math.hypot(mvx, mvy); if (parts.gok) parts.gok.gucu(clamp(v * 1.6, 0, 34));
    if (parts.kar && v > 0.5) parts.kar.supur(x, y, mvx, mvy); if (parts.isik && e.pointerType !== 'touch') parts.isik.imlec(parts.isik.bul(x, y));
  }
  function tikla(e) {
    if (!on || show || film()) return; var a = e.target.closest && e.target.closest('.btn, .badge, .hero-new, .icon-link'); if (a && parts.kar) parts.kar.silkele(a);
    if (parts.isik && !(e.target.closest && e.target.closest('a, button, input, textarea'))) { var b = parts.isik.bul(e.clientX, e.clientY); if (b) { e.preventDefault(); e.stopPropagation(); parts.isik.bas(b); } }
  }
  var rt = 0, rw = 0;
  function boyut() { clearTimeout(rt); rt = setTimeout(CX.safe('yilbasi-boyut', function () { if (!on) return; var w0 = rw; olcu(); if (coarse && W === w0) return; rw = W;['gok', 'isik', 'on'].forEach(function (k) { if (parts[k]) parts[k].size(); }); if (parts.kar) parts.kar.tazele(); if (CX.reduced) sabit(); }), 160); }
  function sabit() { sy = window.scrollY; parca('isik', 'ciz', 0); parca('kar', 'adim', 0.25); T += 0.25; saatKontrol(); }

  function kur() {
    if (on) return; on = true; olcu(); rw = W; sy = Math.max(0, window.scrollY); document.documentElement.classList.add('yb'); if (coarse) document.documentElement.classList.add('yb-dokun');
    var w = CX.$('#sensor-wrap'); if (w) { sapka = CX.el('img', { class: 'yb-sapka', src: IMG + 'sapka.webp' + Y.ver, alt: '', draggable: 'false' }); w.appendChild(sapka); }
    // zayıf cihaz (cosmos.js ölçer): kar seyrek başlar; düz görsele geçilmişse havada kar hiç açılmaz
    var kl = CX.kalite ? CX.kalite() : 0; yuk = Math.max(yuk, kl > 2 ? 2 : kl > 1 ? 1 : 0);
    if (!CX.reduced && kl < 4) { parts.gok = CX.safe('yilbasi-gok', Gok)() || null; parts.on = CX.safe('yilbasi-on', On)() || null; }
    parts.isik = CX.safe('yilbasi-isik', Isik)() || null; parts.sayac = CX.safe('yilbasi-sayac', Sayac)() || null;
    var kar = CX.safe('yilbasi-kar', function () { if (on) parts.kar = Kar(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(kar); else kar();
    if (CX.reduced) Y.sahne.z = setInterval(function () { if (CX.pageVisible) sabit(); }, 250); basla();
  }
  function sok() {
    if (!on) return; if (show) show.bitir(); on = false; dur(); clearInterval(Y.sahne.z); Object.keys(parts).forEach(function (k) { if (parts[k]) CX.safe('yilbasi-sok', parts[k].sok)(); }); parts = {}; if (sapka) sapka.remove(); sapka = null; document.documentElement.classList.remove('yb', 'yb-dokun');
  }
  window.addEventListener('pointermove', hareket, { passive: true }); window.addEventListener('click', tikla, true); window.addEventListener('resize', boyut);
  if (CX.reduced) window.addEventListener('scroll', function () { if (on) sabit(); }, { passive: true });
  document.addEventListener('cx:lang', function () { if (parts.kar) setTimeout(parts.kar.tazele, 60); });
  document.addEventListener('cx:kalite', function (e) {
    var y = e.detail > 2 ? 2 : e.detail > 1 ? 1 : 0; if (!on || show || (y <= yuk && e.detail < 4)) return; yuk = Math.max(y, yuk);
    ['gok', 'on'].forEach(function (k) { if (!parts[k]) return; if (e.detail < 4) parts[k].size(); else { CX.safe('yilbasi-sok', parts[k].sok)(); parts[k] = null; } });
  });
  document.addEventListener('cx:visibility', function (e) { paused = !e.detail && !document.hidden; if (e.detail) basla(); else { dur(); if (document.hidden && show) show.bitir(); } });

  Y.sahne = { kur: kur, sok: sok, z: 0, parts: function () { return parts; }, kare: kare, zaman: function () { return T; }, dur: dur, surer: function () { return !!show; } };
  Y.goster = function (o) { if (on) gosteri(o || { say: 5, ses: true }); };
  if (Y.acik) CX.safe('yilbasi', kur)();
})();
