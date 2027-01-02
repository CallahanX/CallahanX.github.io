/* ==========================================================
   CALLAHAN // nano.js — Nano sürü motoru
   Binlerce altıgen nano plaka bir şekilden kopar, sıvı metal gibi
   akar ve başka bir şekle kenetlenir. Plakalar yerine oturunca
   dönüp altındaki gerçek içeriği açar.
   - akis(): iki şekil arasında sürü (düğme → bölüm, göz → yeni yeri)
   - kur(): bir paneli bir noktadan çıkan parçalarla kurar
   Hareket zamana bağlı hesaplanır, çizim WebGL 2 ile yapılır; WebGL
   yoksa ya da cihaz zayıfsa aynı hareket az ve iri plakayla 2B
   çizilir. Boştayken tuval gizlidir, hiçbir döngü çalışmaz.
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.el) return;

  var F = 16;                       // plaka başına sayı: x y boy saydamlık | eksen eğim dönüş yüz | u v ışıma renk | sx sy ton tür
  var S3 = Math.sqrt(3), PI = Math.PI;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sm(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  function io(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t < .5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2; }
  function rn(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
  function lvl() { return CX.kalite ? CX.kalite() : 0; }

  /* ---------- Çizici: WebGL 2 ---------- */
  var VS = ['#version 300 es', 'precision highp float;',
    'layout(location=0) in vec2 q;layout(location=1) in vec4 a0;layout(location=2) in vec4 a1;layout(location=3) in vec4 a2;layout(location=4) in vec4 a3;',
    'uniform vec2 uV,uTx;out vec2 vQ,vU;out vec3 vN,vX,vY;out vec4 vC;out vec2 vK;',
    'void main(){',
    '  float hale=step(.5,a3.w),z=a0.z*(hale>.5?1.:1.16);vec2 w=q*1.16;',
    '  float cr=cos(a1.z),sr=sin(a1.z);vec3 X=vec3(cr,sr,0),Y=vec3(-sr,cr,0);',
    '  vec3 k=vec3(cos(a1.x),sin(a1.x),0);float ct=cos(a1.y),st=sin(a1.y);',
    '  X=X*ct+cross(k,X)*st+k*dot(k,X)*(1.-ct);Y=Y*ct+cross(k,Y)*st+k*dot(k,Y)*(1.-ct);',
    '  vec3 P=(X*q.x+Y*q.y)*z;float pr=1./(1.-P.z/900.);vec2 p=P.xy*pr;',
    '  float L=length(a3.xy);if(L>.01){vec2 d=a3.xy/L;p+=d*dot(d,p)/max(a0.z,.5)*L;}',
    '  vQ=w;vN=cross(X,Y);vX=X;vY=Y;vU=(a2.xy+vec2(q.x*cr-q.y*sr,q.x*sr+q.y*cr)*z)/uTx;vC=vec4(a0.w,a1.w,a2.z,a2.w);vK=vec2(a3.z,hale);',
    '  vec2 s=(a0.xy+p)/uV*2.-1.;gl_Position=vec4(s.x,-s.y,0,1);}'].join('\n');
  function fs() {
    return ['#version 300 es', 'precision highp float;',
      'in vec2 vQ,vU;in vec3 vN,vX,vY;in vec4 vC;in vec2 vK;uniform sampler2D uS;uniform float uF;out vec4 o;',
      CX.nanoEnv,
      'void main(){',
      '  vec3 ren=mix(vec3(.03,.62,.80),vec3(1.,.06,.10),vC.w);',
      '  if(vK.y>.5){float r=length(vQ)/1.16;float g=pow(max(1.-r,0.),2.6);o=vec4(pow(ren,vec3(.55))*g*vC.z*vC.x,0.);return;}',
      // sivri tepeli altıgen: kenarda d = 1
      '  vec2 a=abs(vQ);float d=max(a.x,dot(a,vec2(.5,.8660254)))/.8660254;float w=fwidth(d);float al=smoothstep(1.+w*.5,1.-w*.7,d)*vC.x;if(al<.004)discard;',
      '  float on=vN.z;vec3 N=on<0.?-vN:vN;vec3 kn=(vX*vQ.x+vY*vQ.y)/max(length(vQ),1e-4);',
      '  N=normalize(N+kn*smoothstep(.70,.97,d)*.75+vec3(sin(vK.x*91.),cos(vK.x*57.),0.)*.12);N.y=-N.y;',
      '  vec3 m=ortam(reflect(vec3(0,0,-1),N))*mix(vec3(.55,.61,.71),vec3(.95,.98,1.05),vK.x)+vec3(.010,.012,.016)*(.6+vK.x);',
      '  m*=1.0;float der=smoothstep(.84,.99,d);m+=ren*(der*(.018+.72*vC.z)+vC.z*.025);m+=vec3(1.)*pow(max(vC.z-.6,0.),2.)*.35;',
      '  m=clamp(m*(2.51*m+.03)/(m*(2.43*m+.59)+.14),0.,1.);m=pow(m,vec3(.4545));float A=al;',
      '  if(uF>.5&&on>0.&&vC.y>.001){vec4 t=texture(uS,vU);vec3 y=t.rgb/max(t.a,.001)+pow(ren,vec3(.5))*vC.z*der*.9;float kt=vC.y*step(0.,vU.x)*step(vU.x,1.)*step(0.,vU.y)*step(vU.y,1.);m=mix(m,y,kt);A*=mix(1.,t.a,kt);}',
      '  o=vec4(m*A,A);}'].join('\n');
  }

  var cv = null, gl = null, c2 = null, prog = null, U = {}, ib = null, bad = false, W = 0, H = 0, dpr = 1;
  var runs = [], belge = false, raf = 0, buf = new Float32Array(0), cap2 = 0;

  function kaydir() { // tuvali ilk gerektiğinde kurar
    if (cv) return true;
    cv = CX.el('canvas', { class: 'nano-tuval', 'aria-hidden': 'true' });
    if (lvl() < 3) { try { gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false }); } catch (e) { gl = null; } }
    if (gl && !kurGl()) { gl = null; cv = CX.el('canvas', { class: 'nano-tuval', 'aria-hidden': 'true' }); }
    if (!gl) c2 = cv.getContext('2d');
    if (!gl && !c2) { bad = true; return false; }
    if (gl) {
      cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); bad = true; bitir(); });
      cv.addEventListener('webglcontextrestored', function () { bad = !kurGl(); });
    }
    cv.style.display = 'none';
    document.body.appendChild(cv);
    return true;
  }
  function kurGl() {
    prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs()]].forEach(function (d) { var s = gl.createShader(d[0]); gl.shaderSource(s, d[1]); gl.compileShader(s); gl.attachShader(prog, s); });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { if (window.console) console.warn('[CX:nano]', gl.getProgramInfoLog(prog), gl.getAttachedShaders(prog).map(function (s) { return gl.getShaderInfoLog(s); }).join('|')); return false; }
    ['uV', 'uTx', 'uS', 'uF'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    ib = gl.createBuffer(); cap2 = 0;
    gl.bindBuffer(gl.ARRAY_BUFFER, ib);
    for (var i = 1; i < 5; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, F * 4, (i - 1) * 16); gl.vertexAttribDivisor(i, 1); }
    return true;
  }
  function boyut() {
    W = window.innerWidth; H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, gl ? (lvl() > 0 ? 1.5 : 2) : 1);
    var w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  }

  /* ---------- 2B yedek çizici ---------- */
  var HEX = (function () { var a = []; for (var i = 0; i < 6; i++) { var t = PI / 6 + i * PI / 3; a.push(Math.cos(t), Math.sin(t)); } return a; })();
  function ciz2(r, n) {
    var c = c2, b = buf, j, i, k;
    for (i = 0; i < n; i++) {
      j = i * F; var al = b[j + 3]; if (al < .02) continue;
      if (b[j + 15] > .5) continue;
      var ct = Math.cos(b[j + 5]), ax = b[j + 4], s = b[j + 2] * 1.02, ca = Math.cos(ax), sa = Math.sin(ax), g = b[j + 10], red = b[j + 11] > .5, L = .075 + .11 * b[j + 14] + .5 * Math.pow(Math.abs(Math.sin(b[j + 5]) * ca), 3);
      // eksene dik yönde eğim kadar basılır
      c.setTransform(dpr * (ca * ca + sa * sa * ct), dpr * (ca * sa * (1 - ct)), dpr * (ca * sa * (1 - ct)), dpr * (sa * sa + ca * ca * ct), dpr * b[j], dpr * b[j + 1]);
      c.globalAlpha = al; c.beginPath(); c.moveTo(HEX[0] * s, HEX[1] * s); for (k = 1; k < 6; k++) c.lineTo(HEX[k * 2] * s, HEX[k * 2 + 1] * s); c.closePath();
      if (r.face && b[j + 7] > .5 && ct > 0) { c.save(); c.clip(); c.drawImage(r.face.cv, -b[j + 8], -b[j + 9], r.face.w, r.face.h); c.restore(); continue; }
      var v = Math.round(255 * Math.min(1, L));
      c.fillStyle = 'rgb(' + Math.round(v * .86 + g * (red ? 26 : 0)) + ',' + Math.round(v * .92 + g * (red ? 2 : 18)) + ',' + Math.round(v + g * (red ? 4 : 22)) + ')'; c.fill();
      c.lineWidth = 1; c.strokeStyle = red ? 'rgba(255,70,90,' + (.10 + .8 * Math.min(1, g)).toFixed(2) + ')' : 'rgba(70,215,240,' + (.10 + .8 * Math.min(1, g)).toFixed(2) + ')'; c.stroke();
    }
  }

  /* ---------- Döngü ---------- */
  function kare(now) {
    raf = 0;
    if (!runs.length) { cv.style.display = 'none'; return; }
    boyut();
    // sayfadaki öğeleri kuran sürüler sayfayla birlikte kayar: tarayıcı iki kare arasında tuvali de taşır
    var bel = runs.every(function (r) { return r.belge; });
    if (bel !== belge) { belge = bel; cv.classList.toggle('belge', bel); if (!bel) cv.style.transform = ''; }
    if (bel) cv.style.transform = 'translate3d(0,' + window.scrollY.toFixed(2) + 'px,0)';
    if (gl) { gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(prog); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform2f(U.uV, W, H); gl.uniform1i(U.uS, 0); }
    else { c2.setTransform(1, 0, 0, 1, 0, 0); c2.globalAlpha = 1; c2.clearRect(0, 0, cv.width, cv.height); }
    runs.slice().forEach(function (r) {
      if (r.dead) return;
      if (!r.t0) r.t0 = now;
      var t = (now - r.t0) / 1000, dt = clamp(t - r.last, .001, .05); r.last = t;
      var n = 0;
      try { n = r.step(t, dt); } catch (e) { if (window.console) console.warn('[CX:nano]', e); n = -1; }
      if (n < 0) { sil(r); return; }
      if (!n) return;
      if (!gl) { ciz2(r, n); return; }
      if (r.face && !r.tex) {
        r.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, r.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, r.face.cv);
        [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); }); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      }
      if (r.tex) { gl.bindTexture(gl.TEXTURE_2D, r.tex); gl.uniform2f(U.uTx, r.face.w, r.face.h); } else gl.uniform2f(U.uTx, 1, 1);
      gl.uniform1f(U.uF, r.tex ? 1 : 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, ib);
      if (cap2 < buf.length) { cap2 = buf.length; gl.bufferData(gl.ARRAY_BUFFER, cap2 * 4, gl.DYNAMIC_DRAW); }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf, 0, n * F);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    });
    if (!runs.length) cv.style.display = 'none'; else if (!raf) raf = requestAnimationFrame(kare);
  }
  function sil(r) { if (r.dead) return; r.dead = true; runs.splice(runs.indexOf(r), 1); if (r.tex && gl) gl.deleteTexture(r.tex); if (r.end) CX.safe('nano-son', r.end)(); }
  function bitir() { runs.slice().forEach(sil); if (raf) cancelAnimationFrame(raf); raf = 0; if (cv) cv.style.display = 'none'; }
  function ekle(r) { r.t0 = 0; r.last = 0; runs.push(r); cv.style.display = 'block'; if (!raf) raf = requestAnimationFrame(kare); return { stop: function () { sil(r); }, run: r }; }
  document.addEventListener('cx:visibility', function (e) { if (!e.detail) bitir(); });

  /* ---------- Şekiller ---------- */
  /** w×h kutuyu (isteğe bağlı yuvarlak köşeli) altıgenle döşer; dönen: [x, y, ...] kutunun sol üstüne göre */
  function dose(w, h, s, rad, daire) {
    var a = [], dx = S3 * s, dy = 1.5 * s, rows = Math.ceil(h / dy) + 1, y, x, r, i, R = daire ? w / 2 : 0;
    for (r = 0; r < rows; r++) for (i = 0, y = r * dy + (h - (rows - 1) * dy) / 2; (x = i * dx + (r & 1 ? dx / 2 : 0) - dx * .1) < w + dx * .5; i++) {
      if (daire) { if (Math.hypot(x - R, y - R) > R - s * .3) continue; }
      else {
        if (x < -s * .5 || x > w + s * .5 || y < -s * .5 || y > h + s * .5) continue;
        if (rad > s) { var qx = Math.max(rad - x, x - (w - rad), 0), qy = Math.max(rad - y, y - (h - rad), 0); if (qx && qy && Math.hypot(qx, qy) > rad) continue; }
      }
      a.push(x, y);
    }
    return a;
  }
  /** Öğenin görüntüsü (zemin, kenarlık, yazı, çizgi simge): plakaların ön yüzü */
  function yuz(el) {
    var r = el.getBoundingClientRect(), k = Math.min(window.devicePixelRatio || 1, 2), cn = document.createElement('canvas'), g = cn.getContext('2d'), cs = getComputedStyle(el);
    cn.width = Math.max(1, Math.round(r.width * k)); cn.height = Math.max(1, Math.round(r.height * k)); g.scale(k, k);
    var rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r.height / 2), bw = parseFloat(cs.borderTopWidth) || 0;
    var yol = function (i) { g.beginPath(); if (g.roundRect) g.roundRect(i, i, r.width - 2 * i, r.height - 2 * i, Math.max(0, rad - i)); else g.rect(i, i, r.width - 2 * i, r.height - 2 * i); };
    var saydam = /,\s*0\)$|transparent/.test(cs.backgroundColor);
    yol(0); g.fillStyle = saydam ? '#12161c' : cs.backgroundColor; g.fill();
    if (bw) { yol(bw / 2); g.lineWidth = bw; g.strokeStyle = cs.borderTopColor; g.stroke(); }
    (function gez(n) {
      if (n.nodeType === 3) {
        if (!/\S/.test(n.nodeValue)) return;
        var p = getComputedStyle(n.parentNode), R = document.createRange(); R.selectNodeContents(n); var b = R.getClientRects()[0]; if (!b) return;
        g.font = p.fontStyle + ' ' + p.fontWeight + ' ' + p.fontSize + ' ' + p.fontFamily; g.fillStyle = p.color; g.textBaseline = 'middle';
        try { g.letterSpacing = p.letterSpacing === 'normal' ? '0px' : p.letterSpacing; } catch (e) { /* eski tarayıcı */ }
        g.fillText(n.nodeValue.trim().replace(/\s+/g, ' '), b.left - r.left, b.top - r.top + b.height / 2 + .5); return;
      }
      if (n.nodeType !== 1) return;
      if (n.tagName.toLowerCase() === 'svg') {
        var q = n.getBoundingClientRect(), vb = n.viewBox && n.viewBox.baseVal; if (!q.width || !vb || !vb.width) return;
        g.save(); g.translate(q.left - r.left, q.top - r.top); g.scale(q.width / vb.width, q.height / vb.height); g.strokeStyle = g.fillStyle = getComputedStyle(n).color; g.lineWidth = parseFloat(getComputedStyle(n).strokeWidth) || 2; g.lineCap = g.lineJoin = 'round';
        Array.prototype.forEach.call(n.querySelectorAll('path'), function (p) { try { var d = new Path2D(p.getAttribute('d')); if (n.getAttribute('fill') === 'none') g.stroke(d); else g.fill(d); } catch (e) { /* çizilemeyen simge atlanır */ } });
        g.restore(); return;
      }
      for (var c = n.firstChild; c; c = c.nextSibling) gez(c);
    })(el);
    return { cv: cn, w: r.width, h: r.height, rad: rad };
  }

  /** Yalnızca yazı (zeminsiz); satır satır değil sözcük sözcük çizilir, böylece alt satıra geçen başlık da doğru çıkar */
  function yazi(el) {
    var r = el.getBoundingClientRect(), k = Math.min(window.devicePixelRatio || 1, 2), cn = document.createElement('canvas'), g = cn.getContext('2d', { willReadFrequently: true }), ust = 4;
    cn.width = Math.max(1, Math.round(r.width * k)); cn.height = Math.max(1, Math.round((r.height + 2 * ust) * k)); g.scale(k, k); g.textBaseline = 'alphabetic';
    var yr = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, R = document.createRange();
    while ((n = yr.nextNode())) {
      var p = getComputedStyle(n.parentNode), re = /\S+/g, m; g.font = p.fontStyle + ' ' + p.fontWeight + ' ' + p.fontSize + ' ' + p.fontFamily; g.fillStyle = p.color;
      try { g.letterSpacing = p.letterSpacing === 'normal' ? '0px' : p.letterSpacing; } catch (e) { /* eski tarayıcı */ }
      while ((m = re.exec(n.data))) {
        R.setStart(n, m.index); R.setEnd(n, m.index + m[0].length); var b = R.getClientRects()[0]; if (!b) continue;
        var q = g.measureText(m[0]), up = q.fontBoundingBoxAscent, dn = q.fontBoundingBoxDescent;
        g.fillText(m[0], b.left - r.left, b.top - r.top + ust + (b.height - up - dn) / 2 + up);
      }
    }
    return { cv: cn, w: r.width, h: r.height + 2 * ust, ust: ust, k: k, g: g };
  }

  /** Alan başına plaka bütçesi: zayıf cihazda az ve iri */
  function butce() { return !gl ? 760 : [5200, 3600, 2200][lvl()] || 2200; }
  function boy(alan, n, en, cok) { return clamp(Math.sqrt(alan / (2.598 * n)), en, cok); }

  /**
   * Sürü. o:
   *  A { slots, s, at() → [x,y], face, from:[x,y] (kopuşun başladığı nokta) }
   *  B { slots, s, at() → [x,y], hit:[x,y] (ilk değen nokta), yuz (oturunca A'nın yüzüne dönsün) }
   *  ta, taD: kopuşun başı ve süresi · tb, tbD: oturmanın başı ve süresi · fl: son uçuş · hold: metal olarak bekleme
   *  yol(t, u, out): akışın orta çizgisi (u: 0 baş, 1 kuyruk) · R: sarmalın yarıçapı · tint: 0 cyan, 1 kırmızı
   *  kare(t, dt): her karede, çizimden önce · end()
   */
  function akis(o) {
    if (bad || !kaydir()) return null;
    var A = o.A, B = o.B, nA = A.slots.length / 2, nB = B.slots.length / 2, N = Math.max(nA, nB), i;
    if (!nA || !nB) return null;
    if (buf.length < (N + 2) * F) buf = new Float32Array((N + 2) * F);
    var sirala = function (sl, p) { var a = [], m = 1; for (var i = 0; i < sl.length; i += 2) { var d = Math.hypot(sl[i] - p[0], sl[i + 1] - p[1]); a.push([d, i]); m = Math.max(m, d); } a.sort(function (x, y) { return x[0] - y[0]; }); a.max = m; return a; };
    var oa = sirala(A.slots, A.from), ob = sirala(B.slots, B.hit), ai = new Float32Array(N * 3), bi = new Float32Array(N * 3), px = new Float32Array(N * 2), rs = new Float32Array(N * 3), ilk = new Uint8Array(N), q, son = -1;
    for (i = 0; i < N; i++) {
      var ka = Math.min(nA - 1, Math.floor(i * nA / N)), kb = nB === N ? i : Math.min(nB - 1, Math.floor(i * nB / N));
      q = oa[ka]; ai[i * 3] = A.slots[q[1]]; ai[i * 3 + 1] = A.slots[q[1] + 1]; ai[i * 3 + 2] = q[0] / oa.max;
      q = ob[kb]; bi[i * 3] = B.slots[q[1]]; bi[i * 3 + 1] = B.slots[q[1] + 1]; bi[i * 3 + 2] = Math.pow(q[0] / ob.max, .86);
      ilk[i] = ka !== son ? 1 : 0; son = ka; px[i * 2] = 1e9;
      rs[i * 3] = rn(i, 1); rs[i * 3 + 1] = rn(i, 2); rs[i * 3 + 2] = rn(i, 3);
    }
    var hold = o.hold === undefined ? .13 : o.hold, don = o.don || .2, top = o.tb + o.tbD + (B.yuz ? .16 : hold + don) + .06, ray = o.R || 26, pt = [0, 0], tint = o.tint || 0;
    var run = {
      face: A.face || null,
      /** Kapanan şeklin yarıçapı (px): bu mesafenin içi kurulmuş ve açılmıştır */
      acik: function (t) { var x = (t - o.tb - hold - .05) / o.tbD; return x <= 0 ? 0 : x >= 1.02 ? Infinity : ob.max * Math.pow(Math.min(1, x), 1 / .86); },
      fade: 1, sonu: top, belge: !!o.belge,
      step: function (t, dt) {
        if (o.kare && o.kare(t, dt) === false) return -1;
        if (t > top || run.fade <= 0) return -1;
        var a0 = A.at(t), b0 = B.at(t), n = 0, b = buf, mxV = gl ? 9 : 0;
        for (var i = 0; i < N; i++) {
          var r1 = rs[i * 3], r2 = rs[i * 3 + 1], r3 = rs[i * 3 + 2], u = i / N, ta = o.ta + o.taD * ai[i * 3 + 2] + r1 * .05, tb = o.tb + o.tbD * bi[i * 3 + 2] + (r2 - .5) * .05 * Math.min(1, o.tbD * 2);
          var ax = a0[0] + ai[i * 3], ay = a0[1] + ai[i * 3 + 1], x, y, s, tilt = 0, al = 1, glow = 0, face = 0, ton = r3 * r3, axis = r1 * PI * 2, roll = 0;
          if (t < ta) {
            if (!ilk[i]) continue;
            x = ax; y = ay; s = A.s; face = A.face ? 1 : 0; glow = sm((t - ta + .14) / .14) * .9;
            if (o.gizliA) continue;
          } else {
            var pe = (t - ta) / (o.peel || .34), a = sm(pe), bb = io((t - tb + o.fl) / o.fl), z = 0;
            if (bb < 1) {
              o.yol(t, u, pt);
              var th = u * 11 - t * 7.5 + (i % 3) * 2.094, rr = ray * (.55 + .75 * r2) * (1 + .35 * Math.sin(u * 9 + t * 4));
              z = Math.sin(th);
              var sx = pt[0] + Math.cos(th) * rr + (r3 - .5) * 16, sy = pt[1] + z * rr * .42 + (r1 - .5) * 22;
              // kopuş: önce yüzeyden kabarır, sonra akıma kapılır
              var w = a * (1 - bb), nx = Math.sin(ay * .021 + t * 2.3 + r1 * 2) * 15 * w, ny = Math.cos(ax * .017 - t * 2.1 + r2 * 2) * 15 * w;
              x = ax + (sx - ax) * a + nx; y = ay + (sy - ay) * a + ny;
              x += (b0[0] + bi[i * 3] - x) * bb; y += (b0[1] + bi[i * 3 + 1] - y) * bb;
              tilt = (1 - bb) * (pe < .5 ? pe * PI * 1.6 : PI * .8 + (t - ta - (o.peel || .34) * .5) * (5 + 7 * r1)); roll = (1 - bb) * a * r3 * 6.28;
              axis += a * 2 * (1 - bb); face = A.face && pe < .36 ? 1 : 0; glow = .9 * (1 - sm(pe * 1.6)) + .10 + .25 * Math.max(0, z) * w + (bb > .75 ? (bb - .75) * 3 : 0); ton = Math.min(1, ton + .35 * Math.max(0, z));
              var sf = o.sf || 3; s = A.s + (sf * (1 + .3 * z) - A.s) * a; if (!ilk[i]) s *= sm(pe * 1.3 - r2 * .3); s += (B.s - s) * bb; s *= 1 + .5 * Math.sin(Math.PI * bb) * (B.s > 6 ? .5 : 1);
              if (bb > 0 && nB < N && i % 2 && bb > .9) al = (1 - bb) * 10;
            } else {
              x = b0[0] + bi[i * 3]; y = b0[1] + bi[i * 3 + 1]; s = B.s; var g = t - tb; glow = Math.exp(-g * 14) * .9 + .02; tilt = .5 * Math.exp(-g * 9) * Math.sin(g * 34);
              if (B.yuz) { face = g > .06 ? 1 : 0; glow *= 1 - sm(g / .2); }
              else if (o.eri && g > hold) { var ce = (g - hold) / don; if (ce >= 1) continue; al = 1 - ce * ce; glow = .55 * (1 - ce) * (1 - ce); }
              else if (g > hold) { var c = (g - hold) / don; if (c >= 1) continue; axis = Math.atan2(bi[i * 3 + 1] - B.hit[1], bi[i * 3] - B.hit[0]) + PI / 2; tilt = c * c * PI * .5; al = 1 - c * c * c; glow = .75 * (1 - c); s *= 1 - .25 * c; }
            }
          }
          if (x < -60 || x > W + 60 || y < -60 || y > H + 60) { px[i * 2] = 1e9; continue; }
          var j = n * F, vx = 0, vy = 0;
          if (px[i * 2] < 1e8 && mxV) { vx = (x - px[i * 2]) / dt * .008; vy = (y - px[i * 2 + 1]) / dt * .008; var vl = Math.hypot(vx, vy), vm = Math.min(mxV, s * 1.1); if (vl > vm) { vx *= vm / vl; vy *= vm / vl; } else if (vl < .6) vx = vy = 0; }
          px[i * 2] = x; px[i * 2 + 1] = y;
          b[j] = x; b[j + 1] = y; b[j + 2] = s; b[j + 3] = al * run.fade; b[j + 4] = axis; b[j + 5] = tilt; b[j + 6] = roll; b[j + 7] = face;
          b[j + 8] = B.yuz ? bi[i * 3] : ai[i * 3]; b[j + 9] = B.yuz ? bi[i * 3 + 1] : ai[i * 3 + 1]; b[j + 10] = glow; b[j + 11] = r2 < .05 + .85 * tint ? 1 : 0; b[j + 12] = vx; b[j + 13] = vy; b[j + 14] = ton; b[j + 15] = 0;
          n++;
        }
        // akımın ortasındaki yumuşak ışık
        if (gl && o.hale !== 0) {
          var gk = sm((t - o.ta - .05) / .25) * (1 - sm((t - o.tb - o.tbD * .1) / .3));
          if (gk > .01) { o.yol(t, .08, pt); var h = n * F; b.fill(0, h, h + F); b[h] = pt[0]; b[h + 1] = pt[1]; b[h + 2] = ray * 6; b[h + 3] = run.fade; b[h + 10] = .30 * gk; b[h + 11] = tint; b[h + 15] = 1; n++; }
        }
        return n;
      },
      end: o.end
    };
    return ekle(run);
  }

  /** Basılan düğmenin kenar plakaları yerinden oynar ve geri kenetlenir */
  function sicra(el, x, y, tint) {
    if (bad || !kaydir()) return null;
    var r = el.getBoundingClientRect(), s = 3, P = [], adim = S3 * s * 1.02, i, L = 2 * (r.width + r.height); if (!r.width || runs.length > 6) return null;
    if (!isFinite(x) || x < r.left - 2 || x > r.right + 2) { x = r.left + r.width / 2; y = r.top + r.height / 2; }
    for (i = 0; i < L && P.length < 220; i += adim) {
      var q = i < r.width ? [i, 0] : i < r.width + r.height ? [r.width, i - r.width] : i < 2 * r.width + r.height ? [2 * r.width + r.height - i, r.height] : [0, L - i], d = Math.hypot(q[0] + r.left - x, q[1] + r.top - y);
      if (d < 190) P.push([q[0], q[1], d, rn(P.length, 4), rn(P.length, 5)]);
    }
    if (buf.length < (P.length + 2) * F) buf = new Float32Array((P.length + 2) * F);
    var top = .62, x0 = x - r.left, y0 = y - r.top;
    return ekle({ face: null, fade: 1, belge: false, step: function (t) {
      if (t > top) return -1;
      var k = el.getBoundingClientRect(), n = 0;
      P.forEach(function (p) {
        var g = (t - p[2] / 1500) / .46; if (g <= 0 || g >= 1) return;
        var a = Math.sin(PI * Math.pow(g, .62)), m = (9 + 20 * p[3]) * a * (1 - p[2] / 260), vx = p[0] - x0, vy = (p[1] - y0) * 1.8, l = Math.max(1, Math.hypot(vx, vy)), j = n * F;
        buf[j] = k.left + p[0] + vx / l * m; buf[j + 1] = k.top + p[1] + vy / l * m; buf[j + 2] = s * (.7 + .8 * a * p[4]); buf[j + 3] = Math.min(1, a * 2.2); buf[j + 4] = p[3] * 6.28; buf[j + 5] = a * 2.6 * p[4]; buf[j + 6] = a * p[3] * 2; buf[j + 7] = 0;
        buf[j + 8] = buf[j + 9] = 0; buf[j + 10] = .5 * (1 - g) + .1; buf[j + 11] = tint ? 1 : 0; buf[j + 12] = buf[j + 13] = 0; buf[j + 14] = p[4]; buf[j + 15] = 0; n++;
      });
      return n;
    } });
  }

  /** Bir öğeyi görünen alanıyla döşenecek kutuya çevirir (öğe koordinatında) */
  function kutu(el, ust, alt) {
    var r = el.getBoundingClientRect(), T = Math.max(0, (ust || 0) - r.top), Bm = Math.min(r.height, (alt || H || window.innerHeight) - r.top), L = Math.max(0, -r.left), Rt = Math.min(r.width, window.innerWidth - r.left);
    return { x: L, y: T, w: Rt - L, h: Bm - T };
  }

  /**
   * Paneli kurar: parçalar bir noktadan çıkar, paneli döşer, açar. o: { from:[x,y] ekran, sure, tint, end }
   * Panel hemen kullanılabilir; yalnızca görüntüsü dairesel bir kırpmayla açılır.
   */
  function kur(el, o) {
    if (CX.reduced || bad || !kaydir() || !el) return null;
    var k = kutu(el), r = el.getBoundingClientRect(); if (k.w < 40 || k.h < 40) return null;
    var D = o.sure || .34, s = boy(k.w * k.h, butce() * .62, 7, 30), hit = [clamp(o.from[0] - r.left, k.x, k.x + k.w), clamp(o.from[1] - r.top, k.y, k.y + k.h)];
    var sl = dose(k.w, k.h, s, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0), i; for (i = 0; i < sl.length; i += 2) { sl[i] += k.x; sl[i + 1] += k.y; }
    var A = dose(26, 26, 3.4, 0, true), P = [r.left + hit[0], r.top + hit[1]], h = null;
    el.style.clipPath = 'circle(0px at ' + hit[0].toFixed(0) + 'px ' + hit[1].toFixed(0) + 'px)';
    h = akis({
      A: { slots: A, s: 3.2, at: function () { return [o.from[0] - 13, o.from[1] - 13]; }, from: [13, 13] },
      B: { slots: sl, s: s * 1.01, at: function () { var q = el.getBoundingClientRect(); return [q.left, q.top]; }, hit: hit },
      ta: 0, taD: .04, tb: .17, tbD: D, fl: .22, hold: .05, peel: .2, R: 20, sf: 3.6, tint: o.tint, hale: 0,
      yol: function (t, u, out) { var m = sm(t / .22 - u * .3); out[0] = o.from[0] + (P[0] - o.from[0]) * m; out[1] = o.from[1] + (P[1] - o.from[1]) * m; },
      kare: function (t) { var R = h ? h.run.acik(t) : 0; el.style.clipPath = R === Infinity ? '' : 'circle(' + R.toFixed(0) + 'px at ' + hit[0].toFixed(0) + 'px ' + hit[1].toFixed(0) + 'px)'; },
      end: function () { el.style.clipPath = ''; if (o.end) o.end(); }
    });
    if (!h) el.style.clipPath = '';
    return h;
  }

  CX.nano = {
    akis: akis, kur: kur, sicra: sicra, yazi: yazi, say: function () { return runs.length; }, dose: dose, yuz: yuz, kutu: kutu, boy: boy, butce: function () { return kaydir() ? butce() : 0; }, sm: sm, io: io, bitir: bitir,
    hazir: function () { return !CX.reduced && !bad && kaydir(); }, gl: function () { return !!gl; }
  };
  // Gölgelendirici boş bir anda derlenir; ilk tıklama takılmaz
  window.addEventListener('load', function () { setTimeout(function () { if (!CX.reduced && document.querySelector('[data-drop], #sensor-wrap, .reveal, .btn')) CX.safe('nano-isin', kaydir)(); }, 1800); });
})();
