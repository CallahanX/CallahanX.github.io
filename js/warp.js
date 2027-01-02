/* ==========================================================
   CALLAHAN // warp.js — Nano plakalı sayfa geçişleri
   - Site içi bağlantılar: metal plakalar basılan yerden başlayıp ekranı kapatır
   - Amiral Defence ve GRID canlı inceleme: aynı duvar, kırmızı ışıkla ve biraz uzun
   - Varılan sayfada duvar ortadan açılır (sessionStorage işareti)
   Bu dosya <head> içinde ertelenmeden yüklenir: varış perdesi
   sayfa görünmeden önce kurulur. Hareket azaltma tercihinde kapalı.
   Bir hata olursa CSS'teki yedek animasyon perdeyi 2.5 sn'de kaldırır.
   ========================================================== */
(function () {
  'use strict';
  var KEY = 'cx_warp';
  var reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var root = document.documentElement;
  var arrive = null;
  try { arrive = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch (e) { arrive = null; }
  if (arrive && !reduced) root.classList.add('warp-arrive', 'warp-var');
  if (!reduced && /(\/|index\.html)$/.test(location.pathname)) root.classList.add('nano-ilk');   // ana sayfada fotoğraf, parçaları kurulana kadar saklı (css/tasarim.css, js/nano-site.js)

  var canvas, gl, ctx, W, H, dpr, U, raf = 0, busy = false;

  /* ---------- Plaka duvarı ----------
     Ekran altıgenlere bölünür; her plaka basılan noktaya uzaklığına göre
     sırası gelince dönerek yerine oturur (çıkış) ya da açılır (varış). */
  var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FS = [
    'precision highp float;uniform vec2 R,O;uniform float T,S,K,G,X;',
    'float h1(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}',
    'float hx(vec2 p){p=abs(p);return max(p.x,p.x*.5+p.y*.8660254);}',
    'vec3 env(vec3 d){float y=d.y;vec3 c=mix(vec3(.010,.012,.017),vec3(.16,.19,.24),smoothstep(-.2,.95,y));',
    ' c+=vec3(1.,1.02,1.08)*1.5*smoothstep(.80,.97,dot(d,normalize(vec3(-.42,.72,.55))));',
    ' c+=mix(vec3(.10,.50,.60),vec3(.75,.08,.15),G)*smoothstep(.55,.98,dot(d,normalize(vec3(.85,-.15,.5))));return c;}',
    'void main(){',
    ' vec2 f=vec2(gl_FragCoord.x,R.y*X-gl_FragCoord.y)/X,q=f/S;',
    ' vec2 s=vec2(1.,1.7320508),a=mod(q,s)-s*.5,b=mod(q-s*.5,s)-s*.5,l=dot(a,a)<dot(b,b)?a:b,c=(q-l)*S;',
    ' float far=length(max(O,R-O)),d=distance(c,O)/far,r=h1(floor(c*.37+.5)),bant=.34;',
    ' float z=T*(1.+bant+.14)-d-r*r*.14,u=clamp(z/bant,0.,1.);if(K<0.)u=1.-u;',
    ' float e=1.-pow(1.-u,3.);if(u<=0.)discard;',
    ' vec2 y=normalize(c-O+vec2(.01,.02)),m=vec2(dot(l,y),dot(l,vec2(-y.y,y.x)));',
    ' float w=(1.-e)*(K>0.?2.5:-2.1),cw=cos(w),bo=mix(.35,1.,smoothstep(0.,.8,u));',
    ' m.x/=max(abs(cw),.03);m/=bo;vec2 o=y*m.x+vec2(-y.y,y.x)*m.y;',
    ' float k=hx(o),px=1.2/(S*bo);if(k>.5+px*.5)discard;',
    ' float ke=smoothstep(.5-.075,.5-.045,k),ic=1.-smoothstep(.40,.44,k);',
    ' vec3 n=normalize(vec3(y*sin(w)*sign(cw)+(r-.5)*.10+o*.10,max(.15,abs(cw))));n.y=-n.y;',
    ' vec2 kn=normalize(o+1e-4);n=normalize(n+vec3(kn.x,-kn.y,0.)*ke*.75);',
    ' vec3 v=reflect(vec3(0.,0.,-1.),n);float on=exp(-pow((z-bant*.5)*5.5,2.)),dur=(1.-on)*smoothstep(.6,1.,u);',
    ' vec3 C=vec3(.030,.034,.042)*(.75+.5*r)+env(v)*(.34+.5*ke)*(1.-.72*dur);',
    ' C*=.62+.38*ic+.55*ke;C*=1.-smoothstep(.46,.5,k)*.75;',
    ' C+=mix(vec3(.04,.30,.38),vec3(.70,.06,.12),G)*on*(ke*.85+.10);',
    ' C+=mix(vec3(.03,.18,.22),vec3(.35,.03,.06),G)*exp(-d*far/230.)*.35*(1.-.6*dur);',
    ' C=C/(1.+C*.35);float al=1.-smoothstep(.5-px*.5,.5+px*.5,k);if(u>=1.)al=1.;',
    ' gl_FragColor=vec4(pow(C,vec3(.86)),1.)*al;}'
  ].join('\n');

  function agir() { var k = ''; try { k = localStorage.getItem('cx_kalite') || ''; } catch (e) { /* yoksay */ } return +(root.getAttribute('data-kalite') || k.charAt(0) || 0) > 2; }
  function golge(t, s) { var q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); return q; }
  function setup() {
    if (canvas) return !!(gl || ctx);
    canvas = document.createElement('canvas');
    canvas.className = 'warp-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    W = window.innerWidth; H = window.innerHeight; dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if (!agir()) {
      try {
        gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
        if (gl) {
          var p = gl.createProgram(); gl.attachShader(p, golge(gl.VERTEX_SHADER, VS)); gl.attachShader(p, golge(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
          if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
          gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
          var q = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0);
          U = {}; ['R', 'O', 'T', 'S', 'K', 'G', 'X'].forEach(function (n) { U[n] = gl.getUniformLocation(p, n); });
          return true;
        }
      } catch (e) { if (window.console) console.warn('[CX:warp]', e); gl = null; var y = canvas.cloneNode(); canvas.replaceWith(y); canvas = y; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    }
    ctx = canvas.getContext('2d');
    return !!ctx;
  }
  /** t: 0..1, yon: 1 kapanır, -1 açılır, o: [x, y] başlangıç noktası, g: kırmızı ışık */
  function ciz(t, yon, o, g) {
    var S = W < 700 ? 30 : 42;
    if (gl) {
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.R, W, H); gl.uniform2f(U.O, o[0], o[1]); gl.uniform1f(U.T, t); gl.uniform1f(U.S, S); gl.uniform1f(U.K, yon); gl.uniform1f(U.G, g); gl.uniform1f(U.X, canvas.height / H);
      gl.drawArrays(gl.TRIANGLES, 0, 3); return;
    }
    // zayıf cihaz: aynı duvar, iri ve düz plakalarla
    S *= 1.7; var dy = S * .8660254, far = Math.hypot(Math.max(o[0], W - o[0]), Math.max(o[1], H - o[1])), j, i, k;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    for (j = 0; j * dy < H + S; j++) for (i = 0; i * S < W + S; i++) {
      var x = (i + (j & 1 ? .5 : 0)) * S, y = j * dy, u = Math.max(0, Math.min(1, (t * 1.34 - Math.hypot(x - o[0], y - o[1]) / far) / .34)); if (yon < 0) u = 1 - u; if (u <= 0) continue;
      var e = 1 - Math.pow(1 - u, 3), r = S / 1.7320508 * e * 1.03, v = 10 + ((i * 7 + j * 13) % 5) + (1 - u) * 34;
      ctx.fillStyle = 'rgb(' + (v * .86 | 0) + ',' + (v * .95 | 0) + ',' + (v * 1.15 | 0) + ')'; ctx.beginPath();
      for (k = 0; k < 6; k++) ctx.lineTo(x + Math.cos(.5236 + k * 1.0472) * r, y + Math.sin(.5236 + k * 1.0472) * r);
      ctx.fill();
    }
  }
  function play(o, done) {
    if (!setup()) { done(); return; }
    var t0 = 0; canvas.classList.add('on');
    (function frame(now) {
      if (!t0 && now) t0 = now;
      var t = now ? Math.min(1, (now - t0) / o.dur) : 0;
      ciz(t, o.yon, o.o, o.g); if (o.kare) o.kare(t);
      if (t < 1) raf = requestAnimationFrame(frame); else done();
    })(0);
  }

  /* ---------- Çıkış: bağlantıya tıklanınca plakalar basılan yerden kapanır ---------- */
  function leave(href, strong, x, y) {
    if (busy) return;
    busy = true;
    try { sessionStorage.setItem(KEY, strong ? 'strong' : 'soft'); } catch (e) { /* yoksay */ }
    var go = function () { location.href = href; };
    var guard = setTimeout(go, strong ? 1400 : 1000);   // ne olursa olsun gidilir
    play({ dur: strong ? 760 : 520, yon: 1, o: [x, y], g: strong ? 1 : 0 }, function () { clearTimeout(guard); go(); });
  }

  /* ---------- Varış: duvar ortadan açılır ---------- */
  function vardi() { if (root.classList.contains('warp-var')) { root.classList.remove('warp-var'); document.dispatchEvent(new CustomEvent('cx:vardi')); } }
  function land() {
    var strong = arrive === 'strong', bir = false;
    var bit = function () { vardi(); canvas.classList.remove('on'); if (gl) { var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } canvas.remove(); canvas = gl = ctx = null; busy = false; };
    play({ dur: strong ? 820 : 620, yon: -1, o: [window.innerWidth / 2, window.innerHeight * .42], g: strong ? 1 : 0, kare: function (t) {
      if (!bir) { bir = true; requestAnimationFrame(function () { root.classList.remove('warp-arrive'); }); }   // perde artık tuvalde
      if (t > .22) vardi();
    } }, bit);
    if (!canvas || !(gl || ctx)) { root.classList.remove('warp-arrive'); vardi(); }
  }

  function internal(a) {
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return false;
    var url;
    try { url = new URL(a.getAttribute('href'), location.href); } catch (e) { return false; }
    if (url.origin !== location.origin) return false;
    if (!/\.html$|\/$/.test(url.pathname)) return false;
    var norm = function (x) { return x.replace(/\/index\.html$/, '/'); };
    if (norm(url.pathname) === norm(location.pathname)) return false;   // aynı sayfa içi çapa
    return url.href;
  }

  function init() {
    if (reduced) return;
    if (arrive) land();
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]');
      var href = internal(a);
      if (!href) return;
      e.preventDefault();
      var r = a.getBoundingClientRect(), fare = !!e.detail;
      leave(href, /(amiral|grid|robot-kol|akilli-ev)\.html/.test(href), fare ? e.clientX : r.left + r.width / 2, fare ? e.clientY : r.top + r.height / 2);
    });
    // Geri tuşuyla önbellekten dönülürse perde açık kalmasın
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) { cancelAnimationFrame(raf); if (canvas) canvas.remove(); canvas = gl = ctx = null; busy = false; root.classList.remove('warp-arrive', 'warp-var'); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
