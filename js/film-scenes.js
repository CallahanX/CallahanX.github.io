/* ==========================================================
   CALLAHAN // film-scenes.js — CAL vs ULTRON: sahneler
   - Her kare yalnızca zamana (t) bağlı çizilir: ileri/geri sarılabilir,
     atlanan kare görüntüyü bozmaz.
   - Sahne 2D canvas'a çizilir; WebGL varsa parlama, renk kayması, şok
     dalgası ve film greni eklenir. WebGL yoksa 2D görüntü aynen kalır.
   - Dış kütüphane, resim ve model dosyası yok; her şey kodla üretilir.
   Yalnızca film başlatılınca yüklenir (js/film.js).
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX = window.CX || {};
  var CY = '34,211,238', RD = '229,35,58', AM = '255,138,36', WH = '235,244,255', CU = '232,140,80';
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

  /* ---------- ULTRON'un başı: kodla şekillendirilen yüzey ---------- */
  var WID = [[-1.32, 0.02], [-1.22, 0.36], [-1.02, 0.6], [-0.7, 0.76], [-0.3, 0.82], [0, 0.78], [0.28, 0.74], [0.55, 0.62], [0.8, 0.5], [1.05, 0.34], [1.24, 0.2], [1.32, 0.04]];
  var DEP = [[-1.32, 0.02], [-1.2, 0.4], [-1, 0.66], [-0.6, 0.88], [-0.2, 0.9], [0.2, 0.82], [0.6, 0.76], [1, 0.66], [1.24, 0.46], [1.32, 0.3]];
  function gs(v, w) { v /= w; return Math.exp(-v * v); }
  function relief(x, y) {
    var ax = Math.abs(x);
    return 0.17 * gs(y + 0.2 + 0.34 * ax, 0.085) * ss(0.72, 0.5, ax)            // öfkeli kaş çıkıntısı
      - 0.24 * gs(ax - 0.31, 0.17) * gs(y + 0.08, 0.13)                          // göz çukuru
      + 0.2 * gs(x, 0.075) * ss(-0.22, 0.24, y) * (1 - ss(0.26, 0.34, y))        // burun sırtı
      + 0.12 * gs(ax - 0.55, 0.13) * gs(y - 0.16, 0.12)                          // elmacık
      - 0.15 * gs(ax - 0.42, 0.13) * gs(y - 0.5, 0.17)                           // yanak oyuğu
      - 0.09 * gs(y - 0.6, 0.055) * ss(0.4, 0.2, ax)                             // ağız yarığı
      + 0.13 * gs(x, 0.2) * gs(y - 0.98, 0.14)                                   // çene
      + 0.06 * gs(x, 0.05) * ss(-1.2, -0.9, y) * (1 - ss(-0.45, -0.3, y));       // alın sırtı
  }
  function surfZ(x, y) {
    var w = table(WID, y), s = clamp(x / w, -1, 1), c = Math.sqrt(1 - s * s);
    return table(DEP, y) * c + relief(x, y) * c;
  }
  var NU = 40, NV = 50, HV = [], HF = [], HN = [];
  /** Plakalar arası koyu derz: 0 = derz, 1 = düz yüzey */
  function groove(x, y) {
    var ax = Math.abs(x), d = Math.min(Math.abs(y + 0.47 + 0.16 * ax), Math.abs(ax - 0.13 - 0.1 * (y + 1.1)) + (y > -0.5 ? 9 : 0), Math.abs(ax - 0.6 + 0.24 * y) + (y < -0.42 || y > 0.55 ? 9 : 0), Math.abs(y - 0.5 + 0.18 * ax) + (ax < 0.34 ? 9 : 0), Math.abs(ax - 0.17) + (y < 0.74 ? 9 : 0));
    return 0.3 + 0.7 * ss(0.012, 0.04, d);
  }
  (function build() {
    var i, j;
    for (j = 0; j <= NV; j++) for (i = 0; i <= NU; i++) {
      var y = -1.32 + 2.64 * j / NV, th = (i / NU * 2 - 1) * 1.8, w = table(WID, y);
      var x = w * Math.sin(th), c = Math.cos(th);
      HV.push([x, y < -0.45 ? -0.45 + (y + 0.45) * 0.8 : y, table(DEP, y) * c + (c > 0 ? relief(x, y) * c : 0)]);
    }
    for (j = 0; j <= NV; j++) for (i = 0; i <= NU; i++) { // yumuşak yüzey normalleri
      var l = HV[j * (NU + 1) + Math.max(0, i - 1)], r = HV[j * (NU + 1) + Math.min(NU, i + 1)], u = HV[Math.max(0, j - 1) * (NU + 1) + i], d = HV[Math.min(NV, j + 1) * (NU + 1) + i];
      var ax_ = r[0] - l[0], ay = r[1] - l[1], az = r[2] - l[2], bx = d[0] - u[0], by = d[1] - u[1], bz = d[2] - u[2], n = [ay * bz - az * by, az * bx - ax_ * bz, ax_ * by - ay * bx], m = Math.hypot(n[0], n[1], n[2]) || 1;
      HN.push([n[0] / m, n[1] / m, n[2] / m]);
    }
    for (j = 0; j < NV; j++) for (i = 0; i < NU; i++) {
      var a = j * (NU + 1) + i, q = [a, a + 1, a + NU + 2, a + NU + 1], cx = 0, cy = 0, cz = 0;
      q.forEach(function (k) { cx += HV[k][0] / 4; cy += HV[k][1] / 4; cz += HV[k][2] / 4; });
      var ax = Math.abs(cx);
      HF.push({
        q: q, c: [cx, cy, cz], h: rnd(HF.length + 7),
        // plaka tonu: çene ve alın ayrı parçalar gibi dursun
        tone: groove(cx, cy) * (cy > 0.52 ? 0.74 : 1) * (cy < -0.5 && ax < 0.2 ? 1.12 : 1) * (0.96 + rnd(HF.length * 3) * 0.08),
        mouth: ax < 0.3 && Math.abs(cy - 0.62) < 0.07,
        dir: [rnd(HF.length + 1) * 2 - 1, rnd(HF.length + 2) * 2 - 1, rnd(HF.length + 3) * 2 - 1]
      });
    }
  })();
  /* Aynı yüzeyin ince ağı: WebGL'de piksel başına aydınlatılır (yoksa plakalı 2D çizim kullanılır) */
  function headMesh(nu, nv) {
    var P = [], N = [], I = [], i, j;
    function at(i, j) { var y = -1.32 + 2.64 * j / nv, th = (i / nu * 2 - 1) * 1.8, w = table(WID, y), x = w * Math.sin(th), c = Math.cos(th); return [x, y < -0.45 ? -0.45 + (y + 0.45) * 0.8 : y, table(DEP, y) * c + (c > 0 ? relief(x, y) * c : 0)]; }
    for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) {
      var p = at(i, j), l = at(i - 1, j), r = at(i + 1, j), u = at(i, Math.max(0, j - 1)), d = at(i, Math.min(nv, j + 1));
      var a = [r[0] - l[0], r[1] - l[1], r[2] - l[2]], b = [d[0] - u[0], d[1] - u[1], d[2] - u[2]];
      P.push(p[0], p[1], p[2]); N.push(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]);
      if (i < nu && j < nv) { var k = j * (nu + 1) + i; I.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1); }
    }
    return { p: new Float32Array(P), n: new Float32Array(N), i: new Uint16Array(I) };
  }
  var HVS = 'attribute vec3 p,n;uniform vec4 r;uniform vec2 k;varying vec3 o,m;void main(){vec3 q=p;if(q.y>.6)q.y+=k.x*.07;o=p;' +
    'vec3 a=vec3(q.x*r.x+q.z*r.y,q.y,-q.x*r.y+q.z*r.x);a=vec3(a.x,a.y*r.z-a.z*r.w,a.y*r.w+a.z*r.z);vec3 b=vec3(n.x*r.x+n.z*r.y,n.y,-n.x*r.y+n.z*r.x);m=vec3(b.x,b.y*r.z-b.z*r.w,b.y*r.w+b.z*r.z);' +
    'float f=4./(4.-a.z);gl_Position=vec4(a.x*f/1.5,-a.y*f/1.5,-a.z*.4,1.);}';
  var HFS = 'precision highp float;varying vec3 o,m;uniform vec3 u;' + // u: güç, çatlak, zaman
    'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
    'float gv(vec2 q){float a=abs(q.x),y=q.y,d=abs(y+.45+.15*a);if(y<-.5)d=min(d,abs(a-.15-.08*(y+.9)));if(y>-.42&&y<.55)d=min(d,abs(a-.62+.24*y));if(a>.33)d=min(d,abs(y-.5+.18*a));if(y>.74)d=min(d,abs(a-.17));if(y>.2&&y<.48)d=min(d,abs(a-.24-.3*(y-.2))+.004);return d;}' +
    'void main(){vec3 n=normalize(m);float d=gv(o.xy),g=smoothstep(.004,.016,d),ed=smoothstep(.034,.016,d)*g;' +
    'n.xy+=(ns(o.xy*vec2(9.,90.))-.5)*.10+(ns(o.xy*7.)-.5)*.10;n=normalize(n);float z=clamp(n.z,0.,1.);' +
    'float df=max(0.,dot(n,vec3(-.55,-.55,.5))),sp=pow(max(0.,dot(n,vec3(-.42,-.42,.805))),42.),s2=pow(max(0.,dot(n,vec3(.5,-.62,.6))),20.),rm=pow(1.-z,2.4),un=max(0.,n.y*.7+n.x*.45);' +
    'float ao=1.;vec2 e=vec2(abs(o.x)-.31,o.y+.07);ao*=1.-.75*exp(-dot(e*vec2(4.,7.),e*vec2(4.,7.)));e=vec2(abs(o.x)-.42,o.y-.5);ao*=1.-.4*exp(-dot(e*6.,e*6.));' +
    'float t=ao*(o.y>.52?.72:1.)*(.82+.36*ns(o.xy*3.+4.));vec3 c=(vec3(.030,.038,.052)+vec3(.20,.245,.31)*df*df*1.25+vec3(.50,.56,.64)*(sp+s2*.35))*t;' +
    'c+=vec3(.25,.29,.35)*ed*(df+.25)*t;c+=(vec3(.70,.28,.06)*rm+vec3(.26,.095,.02)*un*un)*u.x*(.35+.65*ao);' +
    'c+=vec3(.55,.2,.03)*exp(-pow(length(vec2(abs(o.x)-.32,o.y+.08))*4.2,2.))*u.x*.55;' +
    'if(abs(o.x)<.3&&abs(o.y-.62)<.065)c*=.12;c*=mix(.10,1.,g);' +
    'float k=abs(ns(o.xy*5.5+2.)-.5)+abs(ns(o.xy*13.)-.5)*.35,cr=u.y*smoothstep(.085*u.y+.004,0.,k)*smoothstep(1.3,.3,length(o.xy-vec2(-.2,.0))*(1.35-u.y));c+=vec3(1.,.5,.14)*cr*3.2;' +
    'gl_FragColor=vec4(c,1.);}';
  function headGL(mk) {
    try {
      var c = mk(512, 512), x = c.getContext('webgl', { alpha: true, antialias: true, depth: true }); if (!x) return null;
      var pr = x.createProgram(); [[x.VERTEX_SHADER, HVS], [x.FRAGMENT_SHADER, HFS]].forEach(function (d) { var o = x.createShader(d[0]); x.shaderSource(o, d[1]); x.compileShader(o); if (!x.getShaderParameter(o, x.COMPILE_STATUS)) throw new Error(x.getShaderInfoLog(o)); x.attachShader(pr, o); });
      x.linkProgram(pr); if (!x.getProgramParameter(pr, x.LINK_STATUS)) throw new Error('link'); x.useProgram(pr);
      var M = headMesh(110, 150); [['p', M.p], ['n', M.n]].forEach(function (d) { x.bindBuffer(x.ARRAY_BUFFER, x.createBuffer()); x.bufferData(x.ARRAY_BUFFER, d[1], x.STATIC_DRAW); var a = x.getAttribLocation(pr, d[0]); x.enableVertexAttribArray(a); x.vertexAttribPointer(a, 3, x.FLOAT, false, 0, 0); });
      x.bindBuffer(x.ELEMENT_ARRAY_BUFFER, x.createBuffer()); x.bufferData(x.ELEMENT_ARRAY_BUFFER, M.i, x.STATIC_DRAW); x.enable(x.DEPTH_TEST); x.clearColor(0, 0, 0, 0);
      var ur = x.getUniformLocation(pr, 'r'), uk = x.getUniformLocation(pr, 'k'), uu = x.getUniformLocation(pr, 'u');
      return {
        draw: function (px, cy, sy, cp, sp, tk, pw, cr, t) { px = clamp(Math.round(px / 64) * 64, 128, 1280); if (c.width !== px) { c.width = c.height = px; } x.viewport(0, 0, px, px); x.clear(x.COLOR_BUFFER_BIT | x.DEPTH_BUFFER_BIT); x.uniform4f(ur, cy, sy, cp, sp); x.uniform2f(uk, tk, 0); x.uniform3f(uu, pw, cr, t); x.drawElements(x.TRIANGLES, M.i.length, x.UNSIGNED_SHORT, 0); return x.isContextLost() ? null : c; },
        kill: function () { var e = x.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); }
      };
    } catch (e) { if (window.console) console.warn('[CX:film-head]', e); return null; }
  }
  var EYE = [[0.12, 0.0], [0.27, -0.125], [0.53, -0.235], [0.5, -0.1], [0.3, 0.015]];
  var SEAMS = [
    [[0.13, -0.86], [0.19, -0.5], [0.6, -0.42]], [[0.64, -0.3], [0.6, 0.06], [0.45, 0.34], [0.4, 0.56]],
    [[0.13, 0.76], [0.1, 1.12]], [[0.3, 0.74], [0.24, 1.05]], [[0.36, -0.86], [0.5, -0.62]]
  ];

  CX.createFilmStage = function (cv, glcv, opts) {
    var g = cv.getContext('2d');
    var W = 0, H = 0, U = 1, VW = 1280, VH = 720, tall = false;
    var calm = !!opts.calm, L = opts.pick, lines = opts.data.lines, env = opts.data.env;
    var fx = {}, shake = 0, head = headGL(mk);
    var gl = null, prog = null, uni = {}, tex = [], b1 = mk(4, 4), b2 = mk(4, 4);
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

    /* ---------- Dünya: sunucu kuleleri, zemin, toz ---------- */
    var FL = 660;
    function world(t, o) {
      var a = o.a === undefined ? 1 : o.a; if (a <= 0.01) return;
      var c = o.c, cz = o.z || 0, cx = o.x || 0, cy = o.y || 0, gy = 210, hor = -cy * 0.12, i, k;
      var sky = g.createLinearGradient(0, -VH / 2, 0, VH / 2);
      sky.addColorStop(0, 'rgba(2,3,6,1)'); sky.addColorStop(0.5, 'rgba(6,9,14,1)'); sky.addColorStop(1, 'rgba(3,4,7,1)');
      g.fillStyle = sky; g.fillRect(-VW, -VH, VW * 2, VH * 2);
      glow(-cx * 0.1, hor, VW * 0.62, c, 0.3 * a);
      g.globalAlpha = a;
      // zemin ızgarası
      for (i = -14; i <= 14; i++) {
        var gx = i * 170 - (cx % 170);
        line([[gx * FL / 2600, hor + (gy - cy) * FL / 2600], [gx * FL / 120, hor + (gy - cy) * FL / 120]], c, 0.8, 0.13 * a);
      }
      for (i = 0; i < 22; i++) {
        var gz = 2600 - ((i * 118 + cz) % 2600); if (gz < 100) continue;
        line([[-VW, hor + (gy - cy) * FL / gz], [VW, hor + (gy - cy) * FL / gz]], c, 0.8, 0.22 * a * (1 - gz / 2600));
      }
      // kuleler: uzaktan yakına
      var N = 34, span = 2700, list = [];
      for (i = 0; i < N; i++) list.push([span - ((i * span / N + cz) % span) + 130, i]);
      list.sort(function (p, q) { return q[0] - p[0]; });
      for (k = 0; k < N; k++) {
        var z = list[k][0]; i = list[k][1];
        var side = i % 2 ? 1 : -1, hh = 360 + rnd(i) * 760, ww = 120 + rnd(i + 50) * 130, x0 = side * (430 + rnd(i + 90) * 620) - cx;
        var f = FL / z, f2 = FL / (z + 200), al = a * ss(2800, 1500, z) * ss(130, 300, z);
        if (al < 0.02) continue;
        var xa = (x0 - ww / 2) * f, xb = (x0 + ww / 2) * f, yt = hor + (gy - hh - cy) * f, yb = hor + (gy - cy) * f;
        if (xb < -VW * 0.8 || xa > VW * 0.8) continue;
        var ix = side < 0 ? xb : xa, ix2 = (x0 - side * ww / 2) * f2, yt2 = hor + (gy - hh - cy) * f2, yb2 = hor + (gy - cy) * f2;
        g.globalAlpha = al;
        g.fillStyle = '#0c131b'; g.beginPath(); g.moveTo(ix, yt); g.lineTo(ix2, yt2); g.lineTo(ix2, yb2); g.lineTo(ix, yb); g.fill();
        g.fillStyle = '#070b10'; g.fillRect(xa, yt, xb - xa, yb - yt);
        line([[ix, yt], [ix, yb]], c, Math.max(0.6, 1.6 * f), 0.75);
        line([[xa, yt], [xb, yt]], c, 0.8, 0.35);
        // LED sıraları
        var rows = Math.min(22, Math.floor(hh / 40)), lw = (xb - xa) / 8;
        for (var r = 0; r < rows; r++) {
          var ly = lerp(yt, yb, (r + 0.5) / rows); if (ly < -VH / 2 || ly > VH / 2) continue;
          for (var m = 0; m < 5; m++) {
            var on = rnd(i * 91 + r * 17 + m * 5 + Math.floor(t * 1.6 + rnd(i + r + m) * 9));
            if (on < 0.45) continue;
            g.fillStyle = rgba(on > 0.93 ? WH : c, (on - 0.3) * (o.led === undefined ? 1 : o.led)); g.fillRect(xa + lw * (1.2 + m * 1.25), ly, lw * 0.7, Math.max(0.8, 5 * f));
          }
        }
        g.globalAlpha = al * 0.3; // zemindeki yansıma
        var ref = g.createLinearGradient(0, yb, 0, yb + (yb - yt) * 0.35); ref.addColorStop(0, rgba(c, 0.35)); ref.addColorStop(1, rgba(c, 0));
        g.fillStyle = ref; g.fillRect(xa, yb, xb - xa, (yb - yt) * 0.35);
      }
      g.globalAlpha = 1;
      // zemin sisi
      var fog = g.createLinearGradient(0, hor - 60, 0, VH / 2);
      fog.addColorStop(0, rgba(c, 0)); fog.addColorStop(0.3, rgba(c, 0.07 * a)); fog.addColorStop(1, 'rgba(2,3,6,0.72)');
      g.fillStyle = fog; g.fillRect(-VW, hor - 60, VW * 2, VH);
    }
    function dust(t, c, a, n, sp) {
      g.globalCompositeOperation = 'lighter';
      for (var i = 0; i < n; i++) {
        var z = 0.3 + rnd(i) * 1.2, x = ((rnd(i + 11) * 1.4 + t * 0.012 * sp * z + noise(t * 0.2 + i) * 0.03) % 1.4 - 0.7) * VW;
        var y = ((rnd(i + 23) * 1.3 - t * 0.02 * sp * z) % 1.3 + 1.3) % 1.3 - 0.65, s = z * 1.7;
        g.fillStyle = rgba(rnd(i + 5) > 0.8 ? WH : c, a * (0.2 + 0.5 * rnd(i + 31)) * (0.6 + 0.4 * Math.sin(t * 1.5 + i)));
        g.fillRect(x, y * VH, s, s);
      }
      g.globalCompositeOperation = 'source-over';
    }

    /* ---------- Sitenin enkazı: boşlukta süzülen parçalar ---------- */
    var FR = null;
    function frags() {
      if (FR) return FR;
      FR = [
        ['Doğukan Özkan', '// callahan.exe', 1], [L({ tr: 'Projeler', en: 'Projects' }), 'Amiral Defence'], ['UDEA', 'cobot · PCB · AOI'], ['CS SAVUNMA', 'IPC/WHMA-A-620'],
        ['CallahanOS', 'callahan@callahanos:~$'], [L({ tr: 'Kablodan Koda', en: 'From Cable to Code' }), '01 02 03 04'], ['Siber Vatan', '2027'], ['TÜBİTAK 2209-A', L({ tr: 'Akıllı Baston', en: 'Smart Cane' })],
        [L({ tr: 'İletişim', en: 'Contact' }), '[ ............ ]'], ['AWS', 'EC2 · S3']
      ].map(function (d) {
        var c = mk(260, 150), x = c.getContext('2d');
        x.fillStyle = '#0e1218'; x.fillRect(0, 0, 260, 150); x.strokeStyle = '#3a4554'; x.lineWidth = 2; x.strokeRect(1, 1, 258, 148);
        x.fillStyle = d[2] ? '#e5233a' : '#22d3ee'; x.fillRect(16, 18, 42, 4);
        x.fillStyle = '#e8edf4'; x.font = '700 26px ' + SANS; x.fillText(d[0], 16, 58);
        x.fillStyle = '#94a3b8'; x.font = '15px ' + MONO; x.fillText(d[1], 16, 84);
        x.fillStyle = '#27303c'; for (var i = 0; i < 3; i++) x.fillRect(16, 100 + i * 13, 200 - i * 46, 6);
        // kırık kenar
        x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(260, 0);
        for (i = 0; i <= 7; i++) x.lineTo(260 - rnd(d[0].length * 9 + i) * 46, i * 22); x.lineTo(260, 150); x.fill();
        return c;
      });
      return FR;
    }
    function debris(t, a, n, spread) {
      var F = frags();
      for (var i = 0; i < n; i++) {
        var z = 0.35 + rnd(i + 3) * 0.95, x = (rnd(i + 13) * 2 - 1) * VW * 0.62 * spread + Math.sin(t * 0.1 + i) * 20, y = (rnd(i + 29) * 2 - 1) * VH * 0.5 * spread + Math.cos(t * 0.13 + i * 2) * 16;
        var an = rnd(i + 7) * TAU + t * (rnd(i + 17) - 0.5) * 0.3, tl = Math.cos(t * (0.2 + rnd(i) * 0.3) + i), s = z * 0.95;
        g.save(); g.translate(x, y); g.rotate(an * 0.35); g.transform(s * (0.35 + 0.65 * Math.abs(tl)), 0.12 * tl * s, 0, s, 0, 0);
        g.globalAlpha = a * z * 0.85; g.drawImage(F[i % F.length], -130, -75); g.restore();
      }
      g.globalAlpha = 1;
    }

    /* ---------- ULTRON ---------- */
    var pj = new Array(HV.length);
    function ultron(t, x, y, S, o) {
      var yaw = o.yaw || 0, pit = o.pitch || 0, asm = o.asm === undefined ? 1 : o.asm, sh = o.shatter || 0, pw = o.pow === undefined ? 1 : o.pow, tk = o.talk || 0;
      var cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit), crack = o.crack || 0, i, k;
      function rot(p) {
        var X = p[0] * cyw + p[2] * syw, Z = -p[0] * syw + p[2] * cyw, Y = p[1] * cp - Z * sp; Z = p[1] * sp + Z * cp;
        var f = 4 / (4 - Z); return [x + X * S * f, y + Y * S * f, Z, X, Y];
      }
      function jaw(p) { return p[1] > 0.6 ? [p[0], p[1] + tk * 0.07, p[2]] : p; }
      glow(x, y, S * 2.7, AM, 0.32 * pw * asm);
      // gövde silueti, omuz zırhı ve kablolar
      if (o.body !== 0 && asm > 0.3) {
        var ba = ss(0.35, 0.95, asm) * (1 - ss(0, 0.25, sh));
        g.globalAlpha = ba;
        [-1, 1].forEach(function (s) {
          var px = x + syw * -0.2 * S, G = g.createLinearGradient(px, y + S, px + s * 2.3 * S, y + 2.2 * S);
          G.addColorStop(0, '#1b222b'); G.addColorStop(0.55, '#0d1218'); G.addColorStop(1, '#05070a');
          [[[-0.004, 1.2], [0.75, 1.22], [1.5, 1.5], [1.95, 2.2], [2.05, 8], [-0.004, 8]], [[1.0, 1.28], [1.85, 1.34], [2.35, 1.95], [2.3, 2.8], [1.75, 2.1]]].forEach(function (P, n) {
            g.fillStyle = G; g.beginPath(); P.forEach(function (p, j) { g[j ? 'lineTo' : 'moveTo'](px + s * p[0] * S, y + p[1] * S); }); g.closePath(); g.fill();
            line(P.slice(n ? 0 : 1, 4).map(function (p) { return [px + s * p[0] * S, y + p[1] * S]; }), AM, S * 0.012, (n ? 0.75 : 0.35) * pw);
          });
          for (var c = 0; c < 5; c++) { // boyun kabloları
            g.strokeStyle = c % 2 ? '#232c37' : '#141a22'; g.lineWidth = S * 0.075; g.beginPath(); g.moveTo(x + s * (0.1 + c * 0.11) * S, y + 0.85 * S);
            g.quadraticCurveTo(x + s * (0.12 + c * 0.08) * S, y + 1.35 * S, px + s * (0.2 + c * 0.2) * S, y + 1.75 * S); g.stroke();
            var q = (t * 0.7 + c * 0.21) % 1; glow(lerp(x + s * (0.1 + c * 0.11) * S, px + s * (0.2 + c * 0.2) * S, q), y + (0.9 + q * 0.85) * S, S * 0.07, AM, 0.8 * pw * ba);
          }
        });
        g.globalAlpha = 1;
      }
      // taç kanatları
      if (asm > 0.55) [-1, 1].forEach(function (s) {
        for (var b = 3; b >= 0; b--) {
          var fo = ss(0.55 + b * 0.08, 0.8 + b * 0.05, asm) * (1 - ss(0.02, 0.3, sh)), y0 = -0.78 + b * 0.27;
          var A = rot([s * 0.62, y0, 0.1]), B = rot([s * 0.76, y0 + 0.24, 0]), T = rot([s * lerp(0.7, 1.32 - b * 0.09, fo), lerp(y0, y0 - 0.82 + b * 0.2, fo), -0.55]);
          g.globalAlpha = fo; g.fillStyle = b % 2 ? '#1a212a' : '#28323e'; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(T[0], T[1]); g.lineTo(B[0], B[1]); g.fill();
          line([B, T], AM, S * 0.012, 0.85 * pw * fo); line([A, T], WH, S * 0.006, 0.35 * fo); g.globalAlpha = 1;
        }
      });
      // yüz plakaları
      var hi = head && sh < 0.001 ? ss(0.86, 1, asm) : 0, dl = [];   // hi: pürüzsüz baş, 1-hi: uçuşan plakalar
      if (hi < 1) for (i = 0; i < HV.length; i++) pj[i] = rot(jaw(HV[i]));
      if (hi < 1) for (i = 0; i < HF.length; i++) {
        var F = HF[i], a = pj[F.q[0]], b2_ = pj[F.q[1]], c = pj[F.q[2]], d = pj[F.q[3]];
        var N0 = HN[F.q[0]], N1 = HN[F.q[1]], N2 = HN[F.q[2]], N3 = HN[F.q[3]], ax = (N0[0] + N1[0] + N2[0] + N3[0]) / 4, ay = (N0[1] + N1[1] + N2[1] + N3[1]) / 4, az = (N0[2] + N1[2] + N2[2] + N3[2]) / 4;
        var nx = ax * cyw + az * syw, nq = -ax * syw + az * cyw, ny = ay * cp - nq * sp, nz = ay * sp + nq * cp;
        if (nz < -0.12 && asm > 0.98 && sh < 0.01) continue;
        dl.push([(a[2] + c[2]) / 2, F, nx, ny, nz]);
      }
      dl.sort(function (p, q) { return p[0] - q[0]; });
      for (k = 0; k < dl.length; k++) {
        var D = dl[k], F2 = D[1], e = out3((asm * 1.7 - F2.h * 0.7)), ox = 0, oy = 0, sc = 1, fa = 1, sn = 0;
        if (e <= 0.001) continue;
        if (e < 1) { var far = 1 - e; ox = F2.dir[0] * far * 5 * S + Math.sin(far * 5 + F2.h * 6) * far * S * 1.4; oy = F2.dir[1] * far * 3.6 * S; sn = far * 7 * F2.dir[2]; fa = sat(e * 2.2); sc = 1 + far * 0.8; }
        if (sh > 0) { var v = sh * (0.5 + F2.h * 1.8); ox += (F2.c[0] * 2 + F2.dir[0] * 0.9) * v * S; oy += (F2.c[1] * 1.3 + F2.dir[1] * 0.9 + sh * 0.25) * v * S; sn += v * 5 * F2.dir[2]; sc *= 1 - sat(sh * 0.32); fa *= 1 - ss(0.9, 2.2, sh * (0.7 + F2.h * 0.6)); }
        if (fa <= 0.01) continue;
        var nX = D[2], nY = D[3], nZ = D[4];
        if (nZ < 0) { nX = -nX; nY = -nY; nZ = -nZ; }
        // ana ışık sol üstten soğuk, kenar ışığı alttan/arkadan sıcak
        var dif = Math.max(0, -nX * 0.55 - nY * 0.55 + nZ * 0.5), spc = Math.pow(Math.max(0, -nX * 0.42 - nY * 0.42 + nZ * 0.8), 34), rim = Math.pow(1 - nZ, 2.6), und = Math.max(0, nY * 0.7 + nX * 0.45);
        var hot = crack * ss(0.62, 1, noise(F2.c[0] * 5 + 3) * 0.5 + noise(F2.c[1] * 6) * 0.5 + 0.5 + F2.h * 0.25);
        var T0 = F2.tone * (0.55 + 0.45 * pw), R_ = (9 + 62 * dif * dif + 135 * spc) * T0 + (rim * 165 + und * 62) * F2.tone * pw + hot * 255, G_ = (12 + 72 * dif * dif + 146 * spc) * T0 + (rim * 68 + und * 23) * F2.tone * pw + hot * 120, B_ = (17 + 90 * dif * dif + 160 * spc) * T0 + (rim * 15 + und * 5) * F2.tone * pw + hot * 30;
        if (F2.mouth) { R_ *= 0.25; G_ *= 0.22; B_ *= 0.22; }
        var col = 'rgb(' + (R_ | 0) + ',' + (G_ | 0) + ',' + (B_ | 0) + ')';
        g.globalAlpha = fa; g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 0.7;
        var q0 = F2.q, p0 = pj[q0[0]], p1 = pj[q0[1]], p2 = pj[q0[2]], p3 = pj[q0[3]];
        g.beginPath();
        if (ox || oy || sn) {
          var mx = (p0[0] + p2[0]) / 2, my = (p0[1] + p2[1]) / 2, cs = Math.cos(sn) * sc, si = Math.sin(sn) * sc;
          [p0, p1, p2, p3].forEach(function (p, j) { var dx = p[0] - mx, dy = p[1] - my; g[j ? 'lineTo' : 'moveTo'](mx + ox + dx * cs - dy * si, my + oy + dx * si + dy * cs); });
        } else { g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.lineTo(p3[0], p3[1]); }
        g.closePath(); g.fill(); g.stroke();
      }
      if (hi > 0) {
        var mt = g.getTransform(), im = head.draw(3 * S * Math.hypot(mt.a, mt.b), cyw, syw, cp, sp, tk, pw, crack, t);
        if (im) { g.globalAlpha = hi; g.drawImage(im, x - 1.5 * S, y - 1.5 * S, 3 * S, 3 * S); } else head = null;
      }
      g.globalAlpha = 1;
      var fin = ss(0.8, 1, asm) * (1 - ss(0, 0.18, sh));
      if (fin > 0.01) {
        g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
        [-1, 1].forEach(function (s) {
          SEAMS.forEach(function (P, n) {
            var pts = [];
            for (var j = 0; j < P.length - 1; j++) for (var m = 0; m <= 4; m++) { var X = lerp(P[j][0], P[j + 1][0], m / 4), Y = lerp(P[j][1], P[j + 1][1], m / 4), w = rot(jaw([s * X, Y, surfZ(X, Y) + 0.012])); if (w[2] > 0.02) pts.push(w); }
            var pu = 0.35 + 0.3 * Math.sin(t * 2 + n) + tk * 0.5;
            line(pts, AM, S * 0.026, 0.22 * pu * pw * fin); line(pts, '255,205,140', S * 0.008, 0.9 * pu * pw * fin);
          });
        });
        // ağız ızgarası
        for (i = -5; i <= 5; i++) {
          var mx2 = i * 0.052, hgt = 0.018 + tk * 0.075 * (1 - Math.abs(i) / 8), m1 = rot([mx2, 0.61 - hgt, surfZ(mx2, 0.61) + 0.02]), m2 = rot([mx2, 0.61 + hgt + tk * 0.03, surfZ(mx2, 0.61) + 0.02]);
          line([m1, m2], AM, S * 0.034, (0.25 + tk * 0.5) * pw * fin); line([m1, m2], '255,226,180', S * 0.012, (0.35 + tk) * pw * fin);
        }
        g.globalCompositeOperation = 'source-over';
      }
      var ep = o.eyes === undefined ? fin * pw : o.eyes;
      if (ep > 0.01 && sh < 0.35) [-1, 1].forEach(function (s) {
        var P = EYE.map(function (p) { return rot([s * p[0], p[1], surfZ(p[0], p[1]) + 0.03]); }), mx = 0, my = 0, mz = 0;
        P.forEach(function (p) { mx += p[0] / 5; my += p[1] / 5; mz += p[2] / 5; });
        if (mz < 0.08) return;
        g.globalAlpha = sat(ep); g.fillStyle = 'rgb(255,120,24)'; poly(P); g.fill();
        g.fillStyle = 'rgb(255,236,205)'; poly(P.map(function (p) { return [lerp(mx, p[0], 0.62), lerp(my, p[1], 0.5)]; })); g.fill(); g.globalAlpha = 1;
        glow(mx, my, S * (0.42 + tk * 0.1), AM, 0.85 * ep); flare(mx, my, S * 1.25 * (0.7 + 0.3 * ep), AM, 0.55 * ep);
      });
    }
    function poly(P) { g.beginPath(); P.forEach(function (p, j) { g[j ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.closePath(); }

    /* ---------- CAL: sitedeki gözün savaş hali ---------- */
    function cal(t, x, y, R, o) {
      var op = o.open === undefined ? 1 : o.open, pw = o.pow === undefined ? 1 : o.pow, as = o.asm === undefined ? 1 : o.asm, tk = o.talk || 0, lk = o.look || [0, 0], dm = o.dmg || 0, ch = o.charge || 0, spd = o.spin || 1, i;
      glow(x, y, R * 2.7, CY, (0.2 + tk * 0.12 + ch * 0.4) * pw * as);
      g.lineCap = 'butt';
      // jiroskop halkaları
      for (i = 0; i < 3; i++) {
        var rr = R * (1.22 + i * 0.17) * (2 - out3(as * 1.5 - i * 0.2)), sq = 0.16 + 0.84 * Math.abs(Math.cos(t * 0.35 * spd + i * 1.1));
        g.save(); g.translate(x, y); g.rotate(t * 0.22 * (i % 2 ? -1 : 1) * spd + i);
        g.strokeStyle = rgba(i === 1 ? RD : CY, (0.55 - i * 0.1) * pw * as); g.lineWidth = R * 0.014; g.setLineDash([R * 0.7, R * 0.12, R * 0.05, R * 0.12]);
        g.beginPath(); g.ellipse(0, 0, rr, rr * sq, 0, 0, TAU); g.stroke(); g.setLineDash([]);
        var ga = t * (1.1 + i * 0.4) * spd; glow(Math.cos(ga) * rr, Math.sin(ga) * rr * sq, R * 0.11, i === 1 ? RD : CY, 0.9 * pw * as); g.restore();
      }
      // gövde
      var ba = ss(0.2, 0.7, as); g.globalAlpha = ba;
      var G = g.createRadialGradient(x - R * 0.35, y - R * 0.45, R * 0.1, x, y, R);
      G.addColorStop(0, '#2b3643'); G.addColorStop(0.7, '#121922'); G.addColorStop(1, '#070a0e'); g.fillStyle = G; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
      g.strokeStyle = '#4b5a6b'; g.lineWidth = R * 0.012; g.stroke();
      for (i = 0; i < 60; i++) {
        var an = i / 60 * TAU, big = i % 5 === 0;
        line([[x + Math.cos(an) * R * 0.93, y + Math.sin(an) * R * 0.93], [x + Math.cos(an) * R * (big ? 0.85 : 0.89), y + Math.sin(an) * R * (big ? 0.85 : 0.89)]], i % 15 === 0 ? RD : '110,130,150', R * (big ? 0.013 : 0.007), big ? 0.95 : 0.6);
      }
      for (i = 0; i < 6; i++) { line([[x + Math.cos(i * TAU / 6 + 0.3) * R, y + Math.sin(i * TAU / 6 + 0.3) * R], [x + Math.cos(i * TAU / 6 + 0.3) * R * 0.8, y + Math.sin(i * TAU / 6 + 0.3) * R * 0.8]], '0,0,0', R * 0.03, 0.8); }
      g.globalCompositeOperation = 'lighter';
      for (i = 0; i < 6; i++) {
        var s0 = i * TAU / 6 + t * 0.4 * spd; g.strokeStyle = rgba(CY, (0.75 + ch * 0.25) * pw); g.lineWidth = R * (0.022 + ch * 0.02 + tk * 0.012);
        g.beginPath(); g.arc(x, y, R * 0.755, s0, s0 + 0.62 + ch * 0.35); g.stroke();
        g.strokeStyle = rgba(CY, 0.3 * pw); g.lineWidth = R * 0.01; g.beginPath(); g.arc(x, y, R * 0.7, -s0 * 1.6, -s0 * 1.6 + 0.3); g.stroke();
      }
      g.globalCompositeOperation = 'source-over';
      // cam ve iris
      var r1 = R * 0.65; g.save(); g.beginPath(); g.arc(x, y, r1, 0, TAU); g.clip();
      g.fillStyle = '#010203'; g.fillRect(x - r1, y - r1, r1 * 2, r1 * 2);
      var ix = x + lk[0] * R * 0.2, iy = y + lk[1] * R * 0.2, ir = R * 0.36, pr = R * (0.13 + tk * 0.035 - ch * 0.03);
      glow(ix, iy, R * 0.95, RD, 0.8 * pw); glow(ix, iy, R * 0.6, CY, ch * 0.7);
      g.globalCompositeOperation = 'lighter';
      for (i = 0; i < 64; i++) { var fa = i / 64 * TAU + Math.sin(t * 0.3) * 0.1, l1 = 0.5 + rnd(i) * 0.48; line([[ix + Math.cos(fa) * pr * 1.25, iy + Math.sin(fa) * pr * 1.25], [ix + Math.cos(fa) * ir * l1, iy + Math.sin(fa) * ir * l1]], i % 7 === 0 ? CY : RD, R * 0.009, (0.4 + 0.4 * rnd(i + 9)) * pw); }
      g.strokeStyle = rgba('255,60,80', 0.95 * pw); g.lineWidth = R * 0.016; g.beginPath(); g.arc(ix, iy, ir, 0, TAU); g.stroke();
      g.globalCompositeOperation = 'source-over';
      var PG = g.createRadialGradient(ix, iy, 0, ix, iy, pr); PG.addColorStop(0, rgba(WH, pw)); PG.addColorStop(0.28, rgba(ch > 0.5 ? '150,240,255' : '255,120,135', pw)); PG.addColorStop(1, rgba('150,8,28', pw * 0.95));
      g.fillStyle = PG; g.beginPath(); g.arc(ix, iy, pr, 0, TAU); g.fill();
      var bk = R * 0.25; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { line([[ix + c[0] * bk, iy + c[1] * bk * 0.62], [ix + c[0] * bk, iy + c[1] * bk], [ix + c[0] * bk * 0.62, iy + c[1] * bk]], '255,90,105', R * 0.016, 0.9 * pw); });
      // yansıma
      g.globalAlpha = 0.13 * ba; g.fillStyle = '#cfe8ff'; g.beginPath(); g.ellipse(x - R * 0.2, y - R * 0.38, R * 0.32, R * 0.13, -0.45, 0, TAU); g.fill(); g.globalAlpha = 1;
      // kapaklar
      if (op < 0.995) {
        var h = r1 * op; [-1, 1].forEach(function (s) {
          g.fillStyle = s < 0 ? '#121a23' : '#0c1219'; g.beginPath(); g.moveTo(x - r1 * 1.1, y + s * r1 * 1.1); g.lineTo(x - r1 * 1.1, y); g.quadraticCurveTo(x, y + s * h * 2, x + r1 * 1.1, y); g.lineTo(x + r1 * 1.1, y + s * r1 * 1.1); g.fill();
          g.strokeStyle = rgba(CY, 0.9 * pw * as); g.lineWidth = R * 0.014; g.beginPath(); g.moveTo(x - r1 * 1.1, y); g.quadraticCurveTo(x, y + s * h * 2, x + r1 * 1.1, y); g.stroke();
        });
      }
      g.restore(); g.globalAlpha = 1;
      if (dm > 0) for (i = 0; i < 9; i++) { // camdaki çatlaklar
        var ca = i * 0.72 + rnd(i) * 0.5, P = [[x + R * 0.18, y - R * 0.2]]; for (var j = 1; j < 6; j++) { ca += (rnd(i * 7 + j) - 0.5) * 0.9; P.push([P[j - 1][0] + Math.cos(ca) * R * 0.2 * dm, P[j - 1][1] + Math.sin(ca) * R * 0.2 * dm]); }
        line(P, WH, R * 0.009, 0.75 * dm); line(P, AM, R * 0.02, 0.2 * dm);
      }
      if (op > 0.3) flare(ix, iy, R * (1.3 + ch * 1.5), ch > 0.5 ? CY : '255,50,70', (0.5 + tk * 0.3) * pw * op);
      if (ch > 0.05) for (i = 0; i < 5; i++) { var b = rnd(i + Math.floor(t * 12)) * TAU; bolt(x + Math.cos(b) * R * 0.95, y + Math.sin(b) * R * 0.95, x + Math.cos(b + 0.5) * R * 1.55, y + Math.sin(b + 0.5) * R * 1.55, R * 0.16, i + Math.floor(t * 12) * 9, R * 0.014, CY, ch); }
    }

    /* ---------- Silahlar ve etkiler ---------- */
    function bolt(x1, y1, x2, y2, amp, seed, w, c, a) {
      if (a <= 0.01) return;
      var P = [[x1, y1], [x2, y2]], n = 0;
      for (var l = 0; l < 5; l++) { var Q = [P[0]]; for (var i = 1; i < P.length; i++) { var p = P[i - 1], q = P[i]; n++; Q.push([(p[0] + q[0]) / 2 + (rnd(seed * 13 + n) - 0.5) * amp, (p[1] + q[1]) / 2 + (rnd(seed * 17 + n * 3) - 0.5) * amp], q); } P = Q; amp *= 0.55; }
      g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; line(P, c, w * 6, 0.13 * a); line(P, c, w * 2.4, 0.5 * a); line(P, WH, w, 0.95 * a); g.globalCompositeOperation = 'source-over';
    }
    function beam(x1, y1, x2, y2, w, c, a, t) {
      if (a <= 0.01) return;
      var dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      [[3.4, 0.1, c], [1.9, 0.2, c], [1.05, 0.55, c], [0.42, 0.95, WH]].forEach(function (k, n) {
        var P = []; for (var i = 0; i <= 14; i++) { var f = i / 14, wb = Math.sin(f * 16 - t * 26 + n) * w * 0.14 * (1 - n * 0.2); P.push([x1 + dx * f + nx * wb, y1 + dy * f + ny * wb]); }
        line(P, k[2], w * k[0], k[1] * a);
      });
      for (var i = 0; i < 36; i++) { var f = (rnd(i) + t * (1.3 + rnd(i + 4))) % 1, off = (rnd(i + 8) - 0.5) * w * 3.6 * (0.4 + f); g.fillStyle = rgba(i % 3 ? c : WH, a * 0.9); g.fillRect(x1 + dx * f + nx * off, y1 + dy * f + ny * off, 2.4, 2.4); }
      g.globalCompositeOperation = 'source-over'; g.lineCap = 'butt';
      bolt(x1, y1, x2, y2, w * 5, Math.floor(t * 14), w * 0.09, c, a * 0.9);
    }
    function boom(x, y, r, age, dur, c, seed) {
      var k = age / dur; if (k < 0 || k > 1) return;
      glow(x, y, r * (0.7 + k * 1.3), c, (1 - k) * 1.1); glow(x, y, r * 0.6 * (1 - k), WH, 1 - k);
      g.globalCompositeOperation = 'lighter'; g.strokeStyle = rgba(c, (1 - k) * 0.8); g.lineWidth = r * 0.06 * (1 - k) + 0.4; g.beginPath(); g.arc(x, y, r * out3(k) * 1.25, 0, TAU); g.stroke();
      for (var i = 0; i < 12; i++) { var a = rnd(seed + i) * TAU, d = r * (0.6 + rnd(seed + i * 3) * 1.7) * out3(k), d2 = d * (0.72 + k * 0.2); line([[x + Math.cos(a) * d2, y + Math.sin(a) * d2 + k * k * r * 0.4], [x + Math.cos(a) * d, y + Math.sin(a) * d + k * k * r * 0.5]], i % 3 ? c : WH, r * 0.03, 1 - k); }
      g.globalCompositeOperation = 'source-over';
    }
    function hexPath(x, y, r) { g.beginPath(); for (var i = 0; i < 6; i++) g[i ? 'lineTo' : 'moveTo'](x + Math.cos(i * TAU / 6) * r, y + Math.sin(i * TAU / 6) * r); g.closePath(); }
    /** Altıgen güvenlik duvarı. up: 0-1 kuruluş, brk: kırılma süresi, hits: [x, y, yaş] */
    function shield(t, x, y, R, up, brk, hits, hurt) {
      if (up <= 0.01) return;
      var s = R * 0.13, i, j, n = 0; g.globalCompositeOperation = 'lighter';
      for (i = -9; i <= 9; i++) for (j = -9; j <= 9; j++) {
        n++; var hx = i * s * 1.55, hy = (j + (i % 2 ? 0.5 : 0)) * s * 1.79, d = Math.hypot(hx, hy) / R; if (d > 1) continue;
        var ap = sat(up * 2.2 - d * 1.2), al = (0.07 + 0.6 * Math.pow(d, 5)) * ap + 0.06 * sat(Math.sin(t * 3 - d * 9)), px = x + hx * (1 - 0.1 * d * d), py = y + hy, red = 0;
        for (var k = 0; k < hits.length; k++) { var hd = Math.hypot(px - hits[k][0], py - hits[k][1]) / R, w = Math.exp(-Math.pow((hd - hits[k][2] * 1.5) * 6, 2)) * (1 - hits[k][2] / 0.5); if (w > 0) al += w * 0.95; }
        if (hurt && rnd(n) < hurt * 0.55) red = 1;
        if (brk > 0) { var v = brk * (0.6 + rnd(n) * 1.8); px += (hx * 1.7 - R * 0.9) * v; py += (hy * 1.5 + (rnd(n + 3) - 0.5) * R) * v; al = Math.max(al, 0.75) * (1 - ss(0.5, 2, brk * (0.7 + rnd(n + 5)))); if (al < 0.01) continue; }
        hexPath(px, py, s * 0.94 * (brk > 0 ? 1 - brk * 0.2 : 1)); g.fillStyle = rgba(red ? AM : CY, al * 0.28); g.fill(); g.strokeStyle = rgba(red ? AM : CY, al); g.lineWidth = Math.max(0.7, R * 0.006); g.stroke();
      }
      g.globalCompositeOperation = 'source-over';
    }
    /** İHA sürüsü: ULTRON'dan CAL'a. Bir kısmını CAL yolda vurur, kalanı duvara çarpar. */
    function swarm(t, t0, t1, rate, fr, to, R, S) {
      var hits = [], fly = 2.1, dx = to[0] - fr[0], dy = to[1] - fr[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
      for (var n = Math.max(0, Math.floor((t - fly - 0.6 - t0) * rate)); n <= (Math.min(t, t1) - t0) * rate; n++) {
        var tl = t0 + n / rate, p = (t - tl) / fly; if (p < 0) continue;
        var h = rnd(n + 77), an = rnd(n + 5) * TAU, spr = (260 + rnd(n + 9) * 330), shot = h < 0.5, pd = 0.5 + rnd(n + 21) * 0.34, ea = (rnd(n + 31) - 0.5) * 2;
        var ex = to[0] - ux * R * Math.cos(ea) - uy * R * Math.sin(ea), ey = to[1] - uy * R * Math.cos(ea) + ux * R * Math.sin(ea);
        var pos = function (k) { var i = 1 - k, cx1 = fr[0] + Math.cos(an) * spr, cy1 = fr[1] + Math.sin(an) * spr * 0.75, cx2 = (fr[0] + to[0]) / 2 + Math.cos(an + 1.4) * spr * 0.8, cy2 = (fr[1] + to[1]) / 2 + Math.sin(an + 1.4) * spr * 0.65; return [i * i * i * fr[0] + 3 * i * i * k * cx1 + 3 * i * k * k * cx2 + k * k * k * ex, i * i * i * fr[1] + 3 * i * i * k * cy1 + 3 * i * k * k * cy2 + k * k * k * ey]; };
        var end = shot ? pd : 1;
        if (p >= end) {
          var age = (p - end) * fly, q = pos(end); boom(q[0], q[1], S * (shot ? 0.5 : 0.36), age, 0.55, AM, n);
          if (shot && age < 0.16) beam(to[0], to[1], q[0], q[1], S * 0.045, CY, 1 - age / 0.16, t);
          if (!shot && age < 0.5) hits.push([q[0], q[1], age]);
          continue;
        }
        var A = pos(p), B = pos(Math.max(0, p - 0.05)), a2 = Math.atan2(A[1] - B[1], A[0] - B[0]), z = S * 0.085 * (0.7 + 0.8 * Math.sin(p * Math.PI) * rnd(n + 41) + 0.3);
        g.globalCompositeOperation = 'lighter'; for (var m = 1; m <= 4; m++) { var C0 = pos(Math.max(0, p - 0.022 * (m - 1))), C1 = pos(Math.max(0, p - 0.022 * m)); line([C0, C1], AM, z * 0.5 * (1 - m / 5), 0.75 * (1 - m / 5)); } g.globalCompositeOperation = 'source-over';
        g.save(); g.translate(A[0], A[1]); g.rotate(a2);
        g.fillStyle = '#3a4653'; g.beginPath(); g.moveTo(z * 1.7, 0); g.lineTo(-z, -z * 0.95); g.lineTo(-z * 0.35, 0); g.lineTo(-z, z * 0.95); g.fill(); g.fillStyle = '#10151b'; g.beginPath(); g.moveTo(z * 1.7, 0); g.lineTo(-z, z * 0.95); g.lineTo(-z * 0.35, 0); g.fill(); g.restore();
        glow(A[0], A[1], z * 1.5, AM, 0.9);
      }
      return hits;
    }
    function hud(t, x, y, R, label, a) { // hedef kilidi
      g.save(); g.translate(x, y); g.rotate(t * 0.8); g.strokeStyle = rgba(CY, 0.9 * a); g.lineWidth = 1.6; for (var i = 0; i < 4; i++) { g.beginPath(); g.arc(0, 0, R, i * TAU / 4, i * TAU / 4 + 0.9); g.stroke(); } g.restore();
      line([[x + R * 0.8, y - R * 0.8], [x + R * 1.3, y - R * 1.3], [x + R * 1.3 + 90, y - R * 1.3]], CY, 1.2, 0.8 * a); text(label, x + R * 1.3 + 4, y - R * 1.3 - 9, 12, CY, a, MONO, 'left');
    }
    /** Veri tüneli: kameranın içinden geçtiği paket akışı */
    var PK = ['SYN', 'ACK', 'RST', '0x07BE', 'FF A3', 'TCP', 'TLS', ':443', 'DROP', '1011', 'ARP', 'seq=', 'EXEC', 'ROOT'];
    function tunnel(t, c, a, sp) {
      g.globalCompositeOperation = 'lighter';
      for (var i = 0; i < 420; i++) {
        var z = 1 - ((rnd(i) + t * sp * (0.6 + rnd(i + 2) * 0.5)) % 1), f = 0.1 / (z + 0.03), an = rnd(i + 3) * TAU + t * 0.12, r = 260 + rnd(i + 6) * 120, x = Math.cos(an) * r * f, y = Math.sin(an) * r * f;
        if (Math.abs(x) > VW * 0.6 || Math.abs(y) > VH * 0.6) continue;
        var f2 = 0.1 / (z + 0.03 + 0.05), al = a * sat((1 - z) * 1.5); line([[Math.cos(an) * r * f2, Math.sin(an) * r * f2], [x, y]], i % 6 ? c : WH, 0.5 + f * 1.5, al * 0.7);
        if (i % 4 === 0) text(PK[i % PK.length], x, y, clamp(8 * f + 5, 6, 40), i % 8 ? c : WH, al * 0.9);
      }
      for (i = 0; i < 9; i++) { var zz = 1 - ((i / 9 + t * sp * 0.8) % 1), q = 300 * 0.1 / (zz + 0.03); g.strokeStyle = rgba(c, a * 0.5 * (1 - zz)); g.lineWidth = 1 + q * 0.006; g.save(); g.rotate(i + t * 0.15); hexPath(0, 0, q); g.restore(); g.stroke(); }
      g.globalCompositeOperation = 'source-over'; glow(0, 0, 210, c, a * 0.8);
    }

    /* ---------- Çöküş: gerçek sayfanın üstüne çizilenler ---------- */
    var CR = [];
    (function () { for (var i = 0; i < 17; i++) { var a = i / 17 * TAU + rnd(i) * 0.3, P = [[0, 0]], q = null; for (var j = 1; j < 13; j++) { a += (rnd(i * 31 + j) - 0.5) * 0.62; P.push([P[j - 1][0] + Math.cos(a) * 80, P[j - 1][1] + Math.sin(a) * 80]); } q = P[3 + i % 4]; var b = a + (i % 2 ? 1 : -1) * 0.9, B = [q]; for (j = 1; j < 7; j++) { b += (rnd(i * 13 + j) - 0.5) * 0.7; B.push([B[j - 1][0] + Math.cos(b) * 58, B[j - 1][1] + Math.sin(b) * 58]); } CR.push(P, B); } })();
    function part(P, k) { var n = k * (P.length - 1), i = Math.floor(n), R = P.slice(0, i + 1); if (i < P.length - 1) R.push([lerp(P[i][0], P[i + 1][0], n - i), lerp(P[i][1], P[i + 1][1], n - i)]); return R; }
    function collapse(t) {
      var al = ss(1, 9, t), i;
      g.fillStyle = 'rgba(3,4,6,' + (0.55 * ss(4, 10, t)).toFixed(3) + ')'; g.fillRect(-VW, -VH, VW * 2, VH * 2);
      glow(0, 0, VW * 0.75, AM, 0.34 * al * (0.7 + 0.3 * Math.sin(t * 5)));
      // çatlaklardan bakan ULTRON
      var ey = win(t, 6.2, 10.4, 0.8, 0.2); if (ey > 0) ultron(t, 0, 10, Math.min(VH * 0.34, VW * 0.3), { body: 0, pow: ey, eyes: ey, talk: talk('ULTRON', t), asm: 1 - 0.32 * (1 - ey), pitch: 0.05 });
      if (!calm) for (i = 0; i < 16; i++) { // yırtılma şeritleri
        var st = Math.floor(t * 9), h = rnd(i * 7 + st); if (h > al * 0.55) continue;
        var y = (rnd(i + st * 3) - 0.5) * VH; g.fillStyle = rgba([CY, RD, AM][i % 3], 0.14 + 0.2 * rnd(i + st)); g.fillRect((rnd(st + i * 5) - 0.6) * VW, y, VW * (0.2 + rnd(i) * 0.6), 2 + rnd(i + 2) * 16);
      }
      var M = L({
        tr: ['callahan.exe yanıt vermiyor', 'ÇEKİRDEK PANİĞİ 0x07BE', 'index.html okunamadı', 'S3: erişim reddedildi', 'Yetkisiz süreç: ultron', 'css/style.css bozuldu', 'BELLEK TAŞTI', 'CAL bağlantısı kesiliyor', 'Yedekler siliniyor...', 'root erişimi alındı'],
        en: ['callahan.exe is not responding', 'KERNEL PANIC 0x07BE', 'index.html unreadable', 'S3: access denied', 'Unauthorised process: ultron', 'css/style.css corrupted', 'OUT OF MEMORY', 'CAL link dropping', 'Deleting backups...', 'root access granted']
      });
      for (i = 0; i < 24; i++) {
        var ta = 2.4 + 6.4 * Math.pow(i / 24, 0.6), k = t - ta; if (k < 0) continue;
        var w = Math.min(300, VW * 0.46), x0 = (rnd(i + 60) - 0.5) * (VW - w), y0 = (rnd(i + 80) - 0.5) * (VH - 130), dr = Math.max(0, t - 8.4 - rnd(i) * 1.2); y0 += dr * dr * 420; var sc = 0.85 + 0.15 * out3(k * 6);
        g.save(); g.translate(x0, y0); g.scale(sc, sc); g.rotate(dr * (rnd(i + 2) - 0.5) * 1.6); g.fillStyle = 'rgba(12,14,19,.96)'; g.fillRect(-w / 2, -44, w, 88); g.strokeStyle = rgba(i % 3 ? RD : AM, 0.95); g.lineWidth = 1.4; g.strokeRect(-w / 2, -44, w, 88); g.fillStyle = rgba(i % 3 ? RD : AM, 0.9); g.fillRect(-w / 2, -44, w, 20);
        text(L({ tr: 'KRİTİK HATA', en: 'CRITICAL ERROR' }), -w / 2 + 9, -33, 11, '10,10,12', 1, MONO, 'left', 700); text('×', w / 2 - 12, -33, 14, '10,10,12', 1, MONO, 'center', 700); text(M[i % M.length], -w / 2 + 14, 2, Math.min(14, w / 20), WH, 1, MONO, 'left'); text('pid 1982 · ' + (0xA000 + i * 733).toString(16), -w / 2 + 14, 25, 11, '130,142,160', 1, MONO, 'left'); g.restore();
      }
      var ck = ss(5, 10.2, t); if (ck > 0) { g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; for (i = 0; i < CR.length; i++) { var P = part(CR[i], sat(ck * 1.3 - (i % 2) * 0.25)); line(P, AM, 9, 0.2 * ck); line(P, AM, 3.4, 0.7 * ck); line(P, '255,232,200', 1.3, ck); } g.globalCompositeOperation = 'source-over'; glow(0, 0, 240 * ck, AM, ck); }
    }
    function burst(t, t0, x, y, c, n, big) { // büyük patlama
      var a = t - t0; if (a < 0 || a > 6) return;
      glow(x, y, big * (0.4 + out3(a / 1.6) * 1.8), c, 1.3 * (1 - ss(0, 2.4, a))); glow(x, y, big * 0.9 * (1 - ss(0, 1.3, a)), WH, 1.2 * (1 - ss(0, 1.1, a)));
      g.globalCompositeOperation = 'lighter';
      for (var i = 0; i < n; i++) { var an = rnd(i + 1) * TAU, v = (0.15 + Math.pow(rnd(i + 2), 1.8) * 1.5) * big, d = v * (1 - Math.exp(-a * 1.7)), d2 = v * (1 - Math.exp(-Math.max(0, a - 0.07) * 1.7)), f = (1 - ss(1 + rnd(i) * 2.4, 2.4 + rnd(i) * 3.4, a)); if (f <= 0) continue; line([[x + Math.cos(an) * d2, y + Math.sin(an) * d2 + a * a * 6], [x + Math.cos(an) * d + 0.5, y + Math.sin(an) * d + a * a * 6]], i % 5 ? c : WH, 0.8 + rnd(i + 7) * 2.6, f); }
      for (i = 0; i < 3; i++) { var r = big * (0.5 + i * 0.35) * out3(a / 1.4) * 1.8; g.strokeStyle = rgba(i ? c : WH, 0.6 * (1 - ss(0.2, 1.4, a))); g.lineWidth = 5 - i; g.beginPath(); g.ellipse(x, y, r, r * (i === 1 ? 0.16 : 1), 0.1, 0, TAU); g.stroke(); }
      g.globalCompositeOperation = 'source-over';
    }

    /* ---------- Kablolar: "kablodan koda" ---------- */
    function cables(t, x, y, R, k, chg) {
      for (var i = 0; i < 18; i++) {
        var kk = out3(k * 1.7 - (i % 6) * 0.11); if (kk <= 0) continue;
        var s = i % 2 ? 1 : -1, sx = s * (60 + (i >> 1) * VW * 0.066) + (rnd(i) - 0.5) * 30, sy = VH * 0.62, an = Math.PI / 2 - s * (0.18 + (i >> 1) * 0.3), ex = x + Math.cos(an) * R * 0.99, ey = y + Math.sin(an) * R * 0.99, c1 = [sx + noise(t * 0.4 + i) * 26, lerp(sy, ey, 0.55)], c2 = [ex + Math.cos(an) * R * (0.8 + rnd(i) * 0.6), ey + Math.sin(an) * R * 0.8], P = [];
        for (var j = 0; j <= 26; j++) { var q = j / 26 * kk, m = 1 - q; P.push([m * m * m * sx + 3 * m * m * q * c1[0] + 3 * m * q * q * c2[0] + q * q * q * ex, m * m * m * sy + 3 * m * m * q * c1[1] + 3 * m * q * q * c2[1] + q * q * q * ey]); }
        g.lineCap = 'round'; g.lineJoin = 'round'; line(P, '0,0,0', R * 0.075, 0.9); line(P, i % 3 ? '58,34,22' : '30,40,52', R * 0.058, 1); line(P, i % 3 ? CU : '150,170,190', R * 0.018, 0.85);
        for (j = 0; j < 3; j++) { var pk = (t * (0.5 + chg) + rnd(i + j * 7)) % 1; if (kk > 0.95) { var pp = P[Math.floor(pk * 26)]; glow(pp[0], pp[1], R * (0.13 + chg * 0.1), CY, 1); } }
        var tp = P[P.length - 1]; if (kk < 0.98) glow(tp[0], tp[1], R * 0.2, CU, 1); else glow(ex, ey, R * 0.14, CY, 0.9);
        if (chg > 0.1 && i % 3 === 0) bolt(ex, ey, P[17][0], P[17][1], R * 0.2, i + Math.floor(t * 11), 1.2, CY, chg * 0.8);
      }
    }

    /* ---------- Parçacıklardan yazı ---------- */
    var TXT = null;
    function namePts() {
      if (TXT) return TXT;
      var c = mk(900, 240), x = c.getContext('2d'), P = []; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 104px ' + SANS; x.fillText('Doğukan Özkan', 450, 90, 880); x.font = '700 40px ' + MONO; x.fillText('// callahan.exe', 450, 190);
      var d = x.getImageData(0, 0, 900, 240).data; for (var yy = 0; yy < 240; yy += 4) for (var xx = 0; xx < 900; xx += 4) if (d[(yy * 900 + xx) * 4 + 3] > 120) P.push([xx - 450, yy - 100, yy > 155 ? 1 : 0]);
      return (TXT = P);
    }
    function nameForm(t, k, a) {
      var P = namePts(), s = Math.min(1, VW * 0.86 / 900); g.globalCompositeOperation = 'lighter';
      for (var i = 0; i < P.length; i++) { var e = out3(k * 1.5 - rnd(i) * 0.5), an = rnd(i + 3) * TAU + (1 - e) * 3, d = (1 - e) * (240 + rnd(i + 4) * VW * 0.6); g.fillStyle = rgba(P[i][2] ? '255,70,90' : i % 4 ? CY : WH, a * (0.25 + 0.75 * e)); g.fillRect(P[i][0] * s + Math.cos(an) * d, P[i][1] * s + Math.sin(an) * d * 0.7, 2.5, 2.5); }
      g.globalCompositeOperation = 'source-over'; var f = ss(0.86, 1, k) * a;
      g.save(); g.scale(s, s); text('Doğukan Özkan', 0, -10, 104, WH, f, SANS, 'center', 700); text('// callahan.exe', 0, 90, 40, RD, f, MONO, 'center', 700); g.restore();
    }

    /* ---------- Sahneler ---------- */
    function black(c) { g.fillStyle = c || '#020306'; g.fillRect(-VW, -VH, VW * 2, VH * 2); }
    function duo() { return tall ? { u: [0, -VH * 0.21], c: [0, VH * 0.2], S: VW * 0.21, R: VW * 0.15 } : { u: [VW * 0.265, -36], c: [-VW * 0.27, 6], S: 138, R: 92 }; }
    function push(z, x, y, rot) { g.translate(x || 0, y || 0); g.scale(z, z); if (rot) g.rotate(rot); }

    function draw(t) {
      var D = duo(), uT = talk('ULTRON', t), cT = talk('CAL', t), big = tall ? VW * 0.4 : 215, p, h;
      fx = { ab: 0.0016, bl: 0.75, gl: 0, fl: 0, fd: 1, sh: [0.5, 0.5, 0, 0], bar: tall ? 0 : 0.075, gr: 0.05 }; shake = 0;
      function shock(t0, x, y, dur, str) { var a = (t - t0) / dur; if (a > 0 && a < 1) fx.sh = [0.5 + x / VW, 0.5 - y / VH, a * 1.25, str * (1 - a)]; }
      g.save();

      if (t < 10.5) { fx.bar = 0; collapse(t); }
      else if (t < 22) {                                                          // patlama ve yokluk
        black(); burst(t, 10.5, 0, 0, AM, 420, Math.max(VW, VH) * 0.62); fx.fl = 1 - ss(10.5, 11.5, t); shock(10.5, 0, 0, 1.6, 0.11); shake = 26 * (1 - ss(10.5, 12.6, t)); fx.ab = 0.0016 + 0.013 * (1 - ss(10.5, 12.5, t));
        var da = win(t, 14.8, 22.4, 3, 0.8); push(1 + (t - 14) * 0.012); debris(t, da * 0.55, 15, 1);
        var m1 = L({ tr: 'BAĞLANTI KOPTU', en: 'CONNECTION LOST' }), nn = Math.floor(sat((t - 13.3) / 1.1) * m1.length), ta = 1 - ss(16.6, 17.6, t);
        if (t > 12.6) text(m1.slice(0, nn) + ((t * 1.6) % 1 < 0.55 ? '▌' : ' '), 0, 0, 20, '150,162,180', ta);
        var sp = ss(17, 21.8, t); glow(0, 0, 14 + sp * 160 + uT * 60, AM, sp * 0.95); flare(0, 0, 60 + sp * VW * 0.4, AM, sp * 0.7); dust(t, AM, sp * 0.6, 70, 1);
      }
      else if (t < 42.6) {                                                        // ULTRON uyanır
        var wa = ss(27.5, 32, t), cu = ss(34.2, 34.35, t); world(t, { c: AM, a: wa * (cu ? 0.75 : 1), z: t * 34, x: Math.sin(t * 0.12) * 60, y: -10 }); if (wa < 1) { g.globalAlpha = 1 - wa; black(); g.globalAlpha = 1; }
        debris(t, 0.6 * (1 - cu * 0.5) * (1 - ss(40.5, 42.5, t)), cu ? 7 : 14, 1.08);
        p = ss(22, 30, t); fx.fl = 0.35 * (1 - ss(22, 22.6, t));
        if (!cu) { push(1 + (t - 22) * 0.012); ultron(t, 0, tall ? -40 : -34, big * 0.86, { asm: p, yaw: 0.5 * Math.cos((t - 22) * 0.26), pitch: 0.06, talk: uT, pow: 0.55 + 0.45 * p, eyes: ss(23.4, 24, t) * (0.8 + uT * 0.4) }); }
        else { push(1.55 + (t - 34) * 0.03, 0, tall ? 0 : 30, 0.03 * Math.sin(t * 0.4)); ultron(t, 0, tall ? 0 : -8, big, { yaw: -0.42 + (t - 34.3) * 0.045, pitch: 0.1, talk: uT }); shake = 3 * uT; }
        dust(t, AM, 0.8, 90, 2); shock(34.6, 0, 0, 1.2, 0.03); fx.fd = 1 - ss(41, 42.4, t) * 0.75;
      }
      else if (t < 57.2) {                                                        // CAL geri döner
        var k = t - 42.6; black(); world(t, { c: CY, a: ss(49.2, 51.5, t), z: t * 22, x: Math.sin(t * 0.1) * 50, y: 10 });
        if (t < 47) { var lw = out3(k / 1.1) * VW * 0.75, la = 1 - ss(45.6, 47, t); glow(0, 0, lw, CY, 0.2 * la); flare(0, 0, lw, CY, la); g.fillStyle = rgba(WH, la); g.fillRect(-lw / 2, -0.8, lw, 1.6); }
        p = ss(44, 48.8, t); var op = ss(48.9, 49.4, t) * (1 - 0.9 * win(t, 53.6, 53.9, 0.12, 0.12));
        push(1 + ss(49, 57, t) * 0.2); cal(t, 0, tall ? 0 : -18, (tall ? VW * 0.29 : 168), { asm: p, open: 0.02 + 0.98 * op, pow: 0.3 * p + 0.7 * op, talk: cT, spin: 1 + 4 * win(t, 44, 49.4, 1, 0.6), look: [Math.sin(t * 0.7) * 0.35 * op, Math.sin(t * 0.43) * 0.2 * op] });
        if (t > 44 && t < 49) for (h = 0; h < 40; h++) { var q = (rnd(h) + (t - 44) * 0.55) % 1, aa = rnd(h + 9) * TAU, rr = (1 - q) * VW * 0.55 + 90; line([[Math.cos(aa) * rr, Math.sin(aa) * rr], [Math.cos(aa) * (rr + 34), Math.sin(aa) * (rr + 34)]], CY, 1.2, q * 0.8); }
        dust(t, CY, 0.7 * ss(46, 50, t), 90, 1.4); shock(49.1, 0, 0, 1.3, 0.055); fx.fl = 0.4 * win(t, 49.05, 49.9, 0.08, 0.7); fx.fd = 1 - ss(56.8, 57.2, t) * 0.6;
      }
      else if (t < 72) {                                                          // yüzleşme
        if (t < 61.8) { world(t, { c: AM, z: t * 30, x: -60, y: 0 }); for (h = 0; h < 110; h++) { var oa = rnd(h) * TAU + t * (0.2 + rnd(h + 1) * 0.4), or = 230 + rnd(h + 2) * VW * 0.4, ap = ss(58.6 + rnd(h + 3) * 1.6, 60.4 + rnd(h + 3), t); glow(Math.cos(oa) * or, Math.sin(oa) * or * 0.5 - 60, 11 * ap, AM, ap); g.fillStyle = 'rgba(70,84,98,' + ap + ')'; g.fillRect(Math.cos(oa) * or - 3, Math.sin(oa) * or * 0.5 - 61.5, 6, 3); } push(1.12 + (t - 57) * 0.02); ultron(t, 0, tall ? 0 : -30, big * 0.92, { yaw: 0.34 - (t - 57) * 0.05, pitch: 0.12, talk: uT }); dust(t, AM, 0.8, 80, 3); }
        else if (t < 67.6) { world(t, { c: CY, z: t * 16, x: 80, y: 20 }); push(1.1 + (t - 62) * 0.03, tall ? 0 : -40, 0, -0.02); cal(t, 0, -12, tall ? VW * 0.32 : 190, { talk: cT, look: [0.55 + 0.1 * noise(t), -0.12] }); dust(t, CY, 0.8, 80, 1); }
        else if (t < 70.4) { black(); push(2.5 + (t - 67.6) * 0.12, 0, tall ? 60 : 50); ultron(t, 0, 0, big, { yaw: 0.06, pitch: 0.14, talk: uT, body: 0 }); dust(t, AM, 0.6, 40, 3); fx.ab = 0.004; }
        else { p = ss(70.4, 72, t); world(t, { c: AM, z: t * 30 }); glow(-VW * 0.5, 0, VW * 0.5, CY, 0.3); push(1 + p * 0.05); ultron(t, D.u[0], D.u[1], D.S, { yaw: tall ? 0 : -0.62, pitch: 0.08 }); cal(t, D.c[0], D.c[1], D.R, { look: tall ? [0, -0.8] : [0.85, -0.1], spin: 1 + p * 4 }); }
        fx.fl = 0.18 * (1 - ss(57.2, 57.7, t));
      }
      else if (t < 96) battle1(t, D, uT, cT, big, shock);
      else if (t < 112) {                                                         // yenilgi
        var bk = t - 96;
        if (t < 100.6) { world(t, { c: AM, z: 2200 + bk * 40, a: 0.8 }); var fallK = out3(bk / 4); push(1 + bk * 0.03); ultron(t, D.u[0], D.u[1], D.S * 1.05, { yaw: tall ? 0 : -0.6, pitch: 0.1 }); cal(t, D.c[0] - fallK * 40, D.c[1] + fallK * (tall ? 60 : 105), D.R, { dmg: ss(0, 0.6, bk), pow: 1 - 0.72 * fallK, open: 1 - 0.55 * fallK, look: [-0.3, 0.5] }); shield(t, D.c[0], D.c[1], D.R * 1.75, 1, bk * 0.42, [], 1); boom(D.c[0] + 60, D.c[1], 250, bk, 1.6, AM, 5); fx.fl = 0.8 * (1 - ss(96, 96.8, t)); shock(96, D.c[0], D.c[1], 1.8, 0.1); shake = 24 * (1 - ss(96, 98.6, t)); }
        else { var pz = t - 100.6; world(t, { c: AM, z: 2400 + pz * 14, a: 0.6, y: 60, led: 0.6 }); push(1 + pz * 0.012); ultron(t, tall ? 0 : VW * 0.1, tall ? -VH * 0.16 : -58, big * 0.98, { yaw: -0.3 + 0.1 * Math.sin(t * 0.5), pitch: 0.24, talk: uT }); cal(t, tall ? -VW * 0.12 : -VW * 0.29, tall ? VH * 0.27 : 150, tall ? VW * 0.12 : 62, { dmg: 1, pow: 0.24 + 0.12 * noise(t * 5), open: 0.42 + 0.06 * noise(t * 2), spin: 0.25, look: [0.6, -0.5] }); text(L({ tr: 'CAL ÇEKİRDEK: %3', en: 'CAL CORE: 3%' }), tall ? -VW * 0.12 : -VW * 0.29, tall ? VH * 0.27 + VW * 0.17 : 246, 13, RD, 0.5 + 0.4 * Math.sin(t * 4)); dust(t, AM, 0.9, 80, 2); shake = uT * 3; }
      }
      else if (t < 126) {                                                         // kablodan koda
        p = ss(116.4, 121.4, t); var cg = ss(121.6, 125.8, t), R2 = tall ? VW * 0.26 : 142, ey = tall ? -VH * 0.08 : -52, pwr = 0.28 + 0.3 * ss(112.6, 115, t) + 0.42 * p;
        black(); world(t, { c: CY, a: 0.25 + 0.75 * p, z: 900 + t * 10 * (1 + p), y: 20, led: p }); push(1 + ss(112, 126, t) * 0.16); cables(t, 0, ey, R2, p, cg); cal(t, 0, ey, R2, { dmg: 1 - ss(118.5, 122, t), pow: pwr, open: 0.45 + 0.55 * ss(112.6, 114, t) * (0.7 + 0.3 * p), talk: cT, charge: cg, spin: 1 + p * 2 + cg * 3, look: [0, 0.1 - p * 0.1] });
        [['CONTINUITY', 'OK'], ['ESD', 'OK'], ['IPC/WHMA-A-620', 'PASS'], ['DMC CRIMP', 'PASS']].forEach(function (r, n) { var a3 = win(t, 118 + n * 0.75, 125.6, 0.3, 0.4), lx = tall ? -VW * 0.44 : -VW * 0.44, ly = (tall ? -VH * 0.34 : -170) + n * 24; text('› ' + r[0], lx, ly, 14, '170,190,205', a3, MONO, 'left'); text(r[1], lx + 170, ly, 14, CY, a3, MONO, 'left', 700); });
        if (cg > 0) { var vx = tall ? VW * 0.1 : VW * 0.27, vy = tall ? -VH * 0.33 : -160; text('HIPOT', vx, vy, 13, '170,190,205', 1, MONO, 'left'); text(Math.round(cg * 5000) + ' V', vx, vy + 30, 34, CY, 1, MONO, 'left', 700); for (h = 0; h < 16; h++) { g.fillStyle = rgba(h > 12 ? RD : CY, h / 16 < cg ? 0.95 : 0.15); g.fillRect(vx + h * 10, vy + 56, 7, 9); } }
        dust(t, CY, 0.9 * p, 90, 2 + cg * 6); fx.ab = 0.0016 + cg * 0.004; shake = cg * 6; shock(121.5, 0, ey, 1.1, 0.05); fx.fd = 0.35 + 0.65 * ss(112, 113.4, t);
      }
      else if (t < 138) battle2(t, D, uT, cT, big, shock);
      else if (t < 148) {                                                         // son
        black(); var sk = t - 138; burst(t, 138, 0, -10, CY, 420, Math.max(VW, VH) * 0.62); push(1 + sk * 0.018);
        ultron(t, 0, -20, big * 0.95, { shatter: 0.05 + (1 - Math.exp(-sk * 0.55)) * 1.75, body: 0, yaw: 0.1 + sk * 0.02, pow: 1 - ss(0, 5, sk) * 0.8, eyes: 0 });
        var le = win(t, 141.4, 146.6, 0.6, 1.4) * (0.75 + 0.25 * noise(t * 7) + uT * 0.4); glow(34, -30, 46, AM, le); flare(34, -30, 170, AM, le); dust(t, CY, 0.7 * ss(141, 145, t), 100, 1);
        fx.fl = 1 - ss(138, 139.3, t); shock(138, 0, 0, 2, 0.12); shake = 26 * (1 - ss(138, 140.4, t)); fx.ab = 0.0016 + 0.012 * (1 - ss(138, 140.5, t)); fx.fd = 1 - 0.7 * ss(146.4, 148, t);
      }
      else if (t < 157.6) {                                                       // yeniden kuruluş
        black(); world(t, { c: CY, a: 0.55 * ss(148, 152, t), z: 400 + t * 8, y: 30 }); var ny = tall ? VH * 0.06 : 96;
        cal(t, 0, tall ? -VH * 0.16 : -128, tall ? VW * 0.17 : 92, { asm: ss(148, 149, t), open: ss(148.2, 149, t) * (1 - 0.92 * win(t, 154.3, 154.6, 0.12, 0.12)), talk: cT, look: [0.2 * noise(t * 0.4), ss(154, 155, t) * -0.1 + 0.25 * (1 - ss(154, 155, t))] });
        g.save(); g.translate(0, ny); nameForm(t, ss(148.4, 153.4, t), 1); g.restore(); dust(t, CY, 0.8, 90, 1.2); fx.fd = ss(148, 149, t) * (1 - ss(157, 157.6, t));
      }
      else {                                                                      // jenerik
        black(); p = out3((t - 157.8) / 1.2); var za = win(t, 157.7, 164.2, 0.3, 0.8), zs = Math.min(1, VW / 1000), ls = lerp(90, 0, p); glow(-VW * 0.2, 0, VW * 0.36, CY, 0.26 * za); glow(VW * 0.2, 0, VW * 0.36, AM, 0.26 * za); push(zs * (1 + (t - 158) * 0.012), -34 * zs);
        text('CAL', -150 - ls, -12, 128, WH, za, SANS, 'right', 700);
        g.globalAlpha = 1; text('vs', -96, 14, 40, RD, za, MONO, 'center', 700); text('ULTRON', -42 + ls, -12, 128, AM, za, SANS, 'left', 700); flare(0, 62, 520 * p, CY, za); text(L({ tr: 'kablodan koda · callahan.exe', en: 'from cable to code · callahan.exe' }), 34, 100, 19, '160,174,192', za * ss(159, 160, t)); fx.fl = 0.3 * (1 - ss(157.7, 158.3, t)); shock(157.8, 0, 0, 1.1, 0.04);
        var lb = win(t, 164.3, 166, 0.25, 0.6); glow(0, 0, 36, AM, lb); flare(0, 0, 160, AM, lb); // hâlâ orada
      }
      g.restore();
      if (calm) { shake = 0; fx.fl *= 0.25; fx.sh[3] *= 0.2; fx.ab = 0.001; }
    }

    function battle1(t, D, uT, cT, big, shock) {
      var bt = (t * 2) % 1, kick = Math.exp(-bt * 5), h, hits; fx.ab = 0.002 + kick * 0.002;
      if (t < 74.6) { var k = t - 72; world(t, { c: AM, z: t * 90, a: 1 }); push(1.25 + k * 0.05); ultron(t, 0, tall ? 0 : -20, big * 0.9, { yaw: 0.25 - k * 0.16, pitch: 0.12, eyes: 1.25 }); for (h = 0; h < 90; h++) { var q = (k * (0.45 + rnd(h) * 0.5) + rnd(h + 1) * 0.4) - 0.25; if (q < 0) continue; var an = rnd(h + 2) * TAU, d = 90 + q * q * VW * 1.3, z = 2 + q * q * 26; var dx = Math.cos(an) * d, dy = Math.sin(an) * d * 0.7 - 20; glow(dx, dy, z * 2.4, AM, 0.9); g.fillStyle = '#28323d'; g.save(); g.translate(dx, dy); g.rotate(an); g.beginPath(); g.moveTo(z * 1.6, 0); g.lineTo(-z, -z); g.lineTo(-z * 0.3, 0); g.lineTo(-z, z); g.fill(); g.restore(); } shake = 7; fx.fl = 0.45 * (1 - ss(72, 72.5, t)); shock(72, 0, 0, 1.1, 0.05); }
      else if (t < 79.4 || t >= 90.8) {
        var late = t >= 90.8, up = late ? 1 : ss(77.2, 78.4, t); world(t, { c: late ? AM : CY, z: t * 60, x: Math.sin(t * 0.5) * 70 });
        push(late ? 1.04 + (t - 90.8) * 0.02 : 1.02, 0, 0, Math.sin(t * 0.6) * 0.014);
        ultron(t, D.u[0], D.u[1], D.S, { yaw: tall ? 0 : -0.62, pitch: 0.08, talk: uT, crack: 0 }); hits = swarm(t, 74, 95.4, late ? 34 : 24, D.u, D.c, D.R * 1.75, 74);
        if (late) { var wb = ss(91.4, 92.2, t), uy = D.u[1] - D.S * 0.07; beam(D.u[0] - (tall ? 0 : D.S * 0.55), uy, D.c[0] + (tall ? 0 : D.R * 1.7), D.c[1] - (tall ? D.R * 1.7 : 0), 13 + wb * 15, AM, wb, t); hits.push([D.c[0] + (tall ? 0 : D.R * 1.7), D.c[1] - (tall ? D.R * 1.7 : 0), (t * 2.2 % 1) * 0.45]); glow(D.c[0] + (tall ? 0 : D.R * 1.7), D.c[1] - (tall ? D.R * 1.7 : 0), 150, AM, wb); shake = 5 + wb * 9; }
        cal(t, D.c[0], D.c[1], D.R, { talk: cT, look: tall ? [0, -0.8] : [0.85, -0.1], spin: 3 }); shield(t, D.c[0], D.c[1], D.R * 1.75, up, 0, hits, late ? ss(91.5, 96, t) : 0); shake = Math.max(shake, 3 + kick * 3); shock(77.6, D.c[0], D.c[1], 1, 0.04);
      }
      else if (t < 83.6) { black(); push(1, 0, 0, (t - 79.4) * 0.09); tunnel(t, t < 81.5 ? CY : AM, 1, 0.55); if (t >= 81.2) glow(0, 0, 260 * ss(81.2, 83.6, t), AM, 1); shake = 6; fx.ab = 0.006; fx.fl = 0.3 * (1 - ss(79.4, 79.9, t)); g.rotate(-(t - 79.4) * 0.09); for (h = 0; h < 4; h++) { var ta = 79.8 + h * 0.85, a = win(t, ta, ta + 0.8, 0.12, 0.2); hud(t, (rnd(h + 3) - 0.5) * VW * 0.5, (rnd(h + 5) - 0.5) * VH * 0.4, 34, ['SYN FLOOD', 'SPOOF', 'ROOTKIT', 'PID 0x07BE'][h], a); } }
      else if (t < 87.4) { world(t, { c: AM, z: t * 80, x: -90 }); push(1.5 + (t - 83.6) * 0.05, 0, tall ? 0 : 24, -0.03); ultron(t, 0, tall ? 0 : -10, big * 0.98, { yaw: 0.5 - (t - 83.6) * 0.09, pitch: 0.1, talk: uT, eyes: 1.15 }); hitsRain(t, AM); shake = 4 + kick * 4; }
      else { world(t, { c: CY, z: t * 70, x: 60 }); push(1.12 + (t - 87.4) * 0.03, tall ? 0 : -60, 0, 0.02); var fake = swarm(t, 86, 95, 20, [VW * 0.75, -160], [0, 0], tall ? VW * 0.44 : 290, 105); cal(t, 0, 0, tall ? VW * 0.27 : 160, { talk: cT, look: [0.8 + 0.15 * noise(t * 5), -0.25 + 0.3 * noise(t * 4 + 9)], spin: 4 }); shield(t, 0, 0, tall ? VW * 0.44 : 290, 1, 0, fake, 0.12); for (h = 0; h < 4; h++) { var tb = 87.7 + h * 0.72, b = win(t, tb, tb + 1, 0.1, 0.25); hud(t, VW * (0.2 + 0.07 * h) * (tall ? 0.6 : 1), -150 + rnd(h + 14) * 230, 26, ['DROP', 'RST', 'QUARANTINE', 'READ 100%'][h], b); } shake = 4 + kick * 4; }
      if (t > 74.6) fx.fl = Math.max(fx.fl, 0.22 * (1 - Math.min(1, Math.min.apply(null, [74.6, 83.6, 87.4, 90.8].map(function (x) { return t >= x ? (t - x) / 0.35 : 1; })))));
    }
    function hitsRain(t, c) { for (var i = 0; i < 6; i++) { var k = (t * 0.9 + rnd(i)) % 1, n = Math.floor(t * 0.9 + rnd(i)); boom((rnd(n * 7 + i) - 0.5) * VW * 0.8, (rnd(n * 5 + i + 2) - 0.5) * VH * 0.7, 60, k, 0.6, i % 2 ? CY : c, n + i); } }

    function battle2(t, D, uT, cT, big, shock) {
      var k = t - 126, bt = (t * 2) % 1, kick = Math.exp(-bt * 5), h;
      // çarpışma noktası: önce ULTRON iter, sonra CAL bastırır
      var m = lerp(0.5, 0.36, ss(126.5, 128.6, t)); m = lerp(m, 0.6, ss(131.6, 133.6, t)); m = lerp(m, 0.93, ss(135.8, 137.8, t));
      if ((t >= 128.8 && t < 131.6)) { world(t, { c: AM, z: t * 60 }); push(1.6 + (t - 128.8) * 0.08, 0, tall ? 0 : 24, 0.04); glow(-VW * 0.4, 60, VW * 0.5, CY, 0.8); ultron(t, 0, tall ? 0 : -10, big, { yaw: -0.4 + 0.03 * noise(t * 9), pitch: 0.02, talk: uT, crack: ss(129, 131.6, t) * 0.9, eyes: 1.2 }); hitsRain(t, CY); shake = 9; fx.ab = 0.005; return; }
      if (t >= 132.8 && t < 135.6) { black(); world(t, { c: CY, z: t * 60 }); push(1.25 + (t - 132.8) * 0.12); cal(t, 0, 0, tall ? VW * 0.33 : 200, { charge: 1, talk: cT, look: [0.3, 0], spin: 5 }); var ra = win(t, 133.2, 135.5, 0.3, 0.2); g.strokeStyle = rgba(CY, ra); g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 330 - ss(133, 134.6, t) * 90, 0, TAU); g.stroke(); text('ROOT CAUSE: PID 0x07BE · ultron', 0, tall ? -VW * 0.5 : -238, 17, CY, ra, MONO, 'center', 700); text('kill -9', 0, tall ? VW * 0.5 : 236, 21, RD, win(t, 134.4, 135.6, 0.15, 0.1), MONO, 'center', 700); shake = 6; fx.ab = 0.004; return; }
      world(t, { c: m > 0.5 ? CY : AM, z: t * 60, x: Math.sin(t * 0.4) * 50 }); push(1.03 + ss(135.6, 138, t) * 0.2, 0, 0, Math.sin(t * 0.7) * 0.016);
      var ux = D.u[0] - (tall ? 0 : D.S * 0.5), uy = D.u[1] + (tall ? D.S * 0.9 : -D.S * 0.07), cx = D.c[0], cy = D.c[1], mx = lerp(cx, ux, m), my = lerp(cy, uy, m), on = ss(126, 126.35, t);
      ultron(t, D.u[0], D.u[1], D.S, { yaw: tall ? 0 : -0.62, pitch: 0.04, talk: uT, crack: ss(135, 138, t), eyes: 1.2 }); cal(t, cx, cy, D.R, { charge: 1, talk: cT, look: tall ? [0, -0.6] : [0.7, 0], spin: 5 });
      beam(ux, uy, mx, my, 22, AM, on, t); beam(cx, cy, mx, my, 26, CY, on, t); glow(mx, my, 230 + 40 * noise(t * 8), WH, 0.55 * on); glow(mx, my, 330, CY, 0.5 * on); glow(mx, my, 260, AM, 0.5 * on);
      for (h = 0; h < 7; h++) { var a = rnd(h + Math.floor(t * 12)) * TAU; bolt(mx, my, mx + Math.cos(a) * 210, my + Math.sin(a) * 190, 90, h + Math.floor(t * 12) * 5, 1.5, h % 2 ? CY : AM, on); }
      g.globalCompositeOperation = 'lighter'; for (h = 0; h < 90; h++) { var q = (t * (0.8 + rnd(h)) + rnd(h + 1)) % 1, an = rnd(h + 2) * TAU, r = q * 330; g.fillStyle = rgba(h % 2 ? CY : AM, (1 - q) * on); g.fillRect(mx + Math.cos(an) * r, my + Math.sin(an) * r * 0.8 + q * q * 60, 3, 3); } g.globalCompositeOperation = 'source-over';
      shake = 8 + kick * 5; fx.ab = 0.004; fx.fl = Math.max(0.5 * (1 - ss(126, 126.7, t)), 0.5 * ss(137.4, 138, t)); shock(126, 0, 0, 1.1, 0.07);
    }

    /* ---------- WebGL son işlem ---------- */
    var VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
    var FS = 'precision highp float;varying vec2 v;uniform sampler2D s,b,c;uniform float t,ab,bl,gl,fl,fd,ba,gr,as;uniform vec4 sh;' +
      'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
      'void main(){vec2 u=v,q=u-sh.xy;q.x*=as;float d=length(q),w=d-sh.z;u-=normalize(q+1e-5)*sh.w*exp(-w*w*90.)*vec2(1./as,1.);' +
      'vec2 e=u-.5;float r2=dot(e,e);u=.5+e*(1.-.018*r2);vec2 k=e*(ab+ab*6.*r2);' +
      'vec3 o=vec3(texture2D(s,u+k).r,texture2D(s,u).g,texture2D(s,u-k).b);' +
      'o+=texture2D(b,u).rgb*bl*.55+texture2D(c,u).rgb*bl*.6;o=1.-exp(-o*1.32);o=mix(o,o*o*(3.-2.*o),.35);' +
      'o*=1.-.62*smoothstep(.16,.72,r2*1.35);o+=(h(v*vec2(913.,517.)+fract(t)*7.)-.5)*gr;' +
      'o=mix(o,vec3(1.,.97,.93),clamp(fl,0.,1.))*fd;if(v.y<ba||v.y>1.-ba)o=vec3(0.);gl_FragColor=vec4(o,1.);}';
    function initGL() {
      try {
        gl = glcv.getContext('webgl', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); if (!gl) return;
        var sh = function (ty, src) { var o = gl.createShader(ty); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
        prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
        gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); var a = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
        ['s', 'b', 'c', 't', 'ab', 'bl', 'fl', 'fd', 'ba', 'gr', 'as', 'sh'].forEach(function (n) { uni[n] = gl.getUniformLocation(prog, n); });
        for (var i = 0; i < 3; i++) { tex[i] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]);[[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k[0], k[1]); }); }
        gl.uniform1i(uni.s, 0); gl.uniform1i(uni.b, 1); gl.uniform1i(uni.c, 2); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        glcv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); gl = null; });
      } catch (err) { gl = null; if (window.console) console.warn('[CX:film-gl]', err); }
    }
    function down(c, src, k) { var w = Math.max(2, Math.round(W / k)), h = Math.max(2, Math.round(H / k)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } var x = c.getContext('2d'); x.imageSmoothingQuality = 'medium'; x.drawImage(src, 0, 0, w, h); }
    function post(t) {
      down(b1, cv, 8); down(b2, b1, 32);
      [cv, b1, b2].forEach(function (c, i) { gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c); });
      gl.viewport(0, 0, W, H); gl.uniform1f(uni.t, t % 10); gl.uniform1f(uni.ab, fx.ab); gl.uniform1f(uni.bl, fx.bl); gl.uniform1f(uni.fl, fx.fl); gl.uniform1f(uni.fd, fx.fd); gl.uniform1f(uni.ba, fx.bar); gl.uniform1f(uni.gr, fx.gr); gl.uniform1f(uni.as, W / H); gl.uniform4f(uni.sh, fx.sh[0], fx.sh[1], fx.sh[2], fx.sh[3]); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    initGL();

    return {
      size: function (w, h) { W = w; H = h; cv.width = w; cv.height = h; glcv.width = w; glcv.height = h; tall = w / h < 1; U = tall ? w / 620 : Math.min(h / 720, w / 1080); VW = w / U; VH = h / U; },
      /** t anındaki kareyi çizer. true dönerse WebGL katmanı, false ise saydam 2D katman gösterilir. */
      frame: function (t) {
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
        g.setTransform(U, 0, 0, U, W / 2 + noise(t * 13) * shake * U * 0.6, H / 2 + noise(t * 13 + 50) * shake * U * 0.6);
        draw(t); g.setTransform(1, 0, 0, 1, 0, 0);
        if (t < 10.5) return false;
        if (gl) { post(t); return true; }
        if (fx.fl > 0) { g.fillStyle = 'rgba(255,248,238,' + Math.min(1, fx.fl) + ')'; g.fillRect(0, 0, W, H); }
        if (fx.fd < 1) { g.fillStyle = 'rgba(0,0,0,' + (1 - fx.fd) + ')'; g.fillRect(0, 0, W, H); }
        g.fillStyle = '#000'; g.fillRect(0, 0, W, H * fx.bar); g.fillRect(0, H - H * fx.bar, W, H * fx.bar);
        return false;
      },
      destroy: function () { try { if (head) head.kill(); var e = gl && gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } catch (x) { /* yoksay */ } gl = null; }
    };
  };
})();
