/* ==========================================================
   CALLAHAN // nano-zemin.js — Dokununca levhadan geçen dalga
   Levhalar düz ve sadedir. Bir yere tıklanınca ya da dokunulunca
   altındaki altıgen plakalar o noktadan başlayan kısa bir dalgayla
   ışık alır ve yeniden kaybolur.
   - Tek tuval, yazıların altında ve levhaların üstünde durur
   - Dalga bitince tuval gizlenir: sayfa dururken hiçbir şey çizilmez
   - Kaydırmak için dokunmak sayılmaz, yalnızca tıklama
   - WebGL 2 yoksa, cihaz zayıfsa ya da hareket azaltma tercihi
     açıksa kurulmaz; sayfa aynı görünür, yalnızca dalga olmaz
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.register || !CX.nanoEnv) return;
  var EN = 18, MAX = 4, SURE = .8, YOL = 260;      // plaka eni (px), ekrandaki en çok levha, dalganın süresi (sn) ve gittiği yol (px)

  var VS = '#version 300 es\nlayout(location=0) in vec2 q;void main(){gl_Position=vec4(q*2.-1.,0,1);}';
  function fs() {
    return ['#version 300 es', 'precision highp float;out vec4 o;uniform vec2 uV;uniform float uPx,uY;uniform vec4 uD;uniform vec2 uL[' + MAX + '];',
      CX.nanoEnv,
      'float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}',
      'vec4 hx(vec2 p){const vec2 s=vec2(1.,1.7320508);vec4 c=floor(vec4(p,p-vec2(.5,.8660254))/s.xyxy)+.5;vec4 h=vec4(p-c.xy*s,p-(c.zw+.5)*s);return dot(h.xy,h.xy)<dot(h.zw,h.zw)?vec4(h.xy,c.xy):vec4(h.zw,c.zw+.5);}',
      'vec3 ton(vec3 m){m=clamp(m*(2.51*m+.03)/(m*(2.43*m+.59)+.14),0.,1.);return pow(m,vec3(.4545));}',
      'void main(){vec2 p=vec2(gl_FragCoord.x,uV.y*uPx-gl_FragCoord.y)/uPx;',
      '  float lv=0.;for(int i=0;i<' + MAX + ';i++)lv=max(lv,step(uL[i].x,p.y)*clamp((uL[i].y-p.y)/90.,0.,1.));if(lv<=0.){o=vec4(0);return;}',
      // ızgara belgeye bağlıdır: sayfayla birlikte kayar
      '  vec4 g=hx(vec2(p.x-uV.x*.5,p.y+uY)/' + EN.toFixed(1) + ');vec2 mer=p-g.xy*' + EN.toFixed(1) + ';float rn=h1(g.zw),rn2=h1(g.zw*1.7+9.);',
      '  vec2 dv=mer-uD.xy;float dl=length(dv),dt=(dl-uD.z)/34.,dal=exp(-dt*dt)+.45*exp(-dl*dl/(uD.z*uD.z*.5+400.)),guc=clamp(dal*uD.w,0.,1.);if(guc<.004){o=vec4(0);return;}',
      '  vec2 a=abs(g.xy);float d=max(dot(a,vec2(.5,.8660254)),a.x)*2.,px=2./(' + EN.toFixed(1) + '*uPx),b=.94-.05*dal,pl=smoothstep(b+px*.6,b-px*.6,d),pah=smoothstep(b-.20,b-.02,d);',
      '  vec2 yon=a.x>dot(a,vec2(.5,.8660254))?vec2(sign(g.x),0.):vec2(sign(g.x)*.5,sign(g.y)*.8660254);',
      '  vec3 N=normalize(vec3((vec2(rn,rn2)-.5)*.16+dv/max(dl,1.)*dal*.45+yon*pah*.55,1.));N.y=-N.y;',
      '  vec2 sv=(p-uV*.5)/uV.y;vec3 V=normalize(vec3(-sv.x*.5,sv.y*.7,1.)),r=reflect(-V,N);',
      '  vec3 m=ortam(r)*mix(.11,.17,pah)+vec3(.006,.007,.009);m=mix(vec3(.0015,.0018,.0024),m,pl)+vec3(.55,.75,.85)*(1.-pl)*.10*dal;',
      '  float A=guc*lv*.92;o=vec4(ton(m)*A,A);}'].join('\n');
  }

  var cv = null, gl = null, prog = null, U = {}, bozuk = false, acik = false, raf = 0, son = 0, W = 0, H = 0, dpr = 1;
  var dalga = null, levha = [];

  function lvl() { return CX.kalite ? CX.kalite() : 0; }
  function film() { return /\b(film-on|uz-on)\b/.test(document.documentElement.className); }
  function kur() {
    if (gl) return true; if (bozuk) return false;
    cv = CX.el('canvas', { class: 'nano-kat', 'aria-hidden': 'true' }); cv.style.display = 'none';
    try { gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false }); } catch (e) { gl = null; }
    if (gl) {
      prog = gl.createProgram();
      [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs()]].forEach(function (d) { var s = gl.createShader(d[0]); gl.shaderSource(s, d[1]); gl.compileShader(s); gl.attachShader(prog, s); });
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { if (window.console) console.warn('[CX:zemin]', gl.getProgramInfoLog(prog), gl.getAttachedShaders(prog).map(function (s) { return gl.getShaderInfoLog(s); }).join('|')); gl = null; }
    }
    if (!gl) { bozuk = true; return false; }
    ['uV', 'uPx', 'uY', 'uD', 'uL'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    cv.addEventListener('webglcontextlost', function () { bozuk = true; gl = null; ayar(); });
    document.body.appendChild(cv);
    return true;
  }

  function kare(now) {
    raf = 0; if (!acik || !gl) return;
    var L = new Float32Array(MAX * 2), n = 0, i;
    if (dalga) { dalga.t += Math.min(.05, (now - son) / 1000 || .016); son = now; if (dalga.t >= SURE) dalga = null; }
    if (!dalga) { cv.style.display = 'none'; return; }
    cv.style.display = '';
    var w = window.innerWidth, h = cv.clientHeight || window.innerHeight; dpr = Math.min(window.devicePixelRatio || 1, lvl() ? 1.25 : 1.75);
    if (w !== W || h !== H || cv.width !== Math.round(w * dpr)) { W = w; H = h; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    for (i = 0; i < levha.length && n < MAX; i++) { var r = levha[i].getBoundingClientRect(); if (r.bottom > 0 && r.top < H) { L[n * 2] = r.top; L[n * 2 + 1] = r.bottom; n++; } }
    for (; n < MAX; n++) { L[n * 2] = 1e6; L[n * 2 + 1] = -1e6; }
    var u = dalga.t / SURE, yol = YOL * (1 - (1 - u) * (1 - u)), R = yol + 90, mx = dalga.x, my = dalga.y - window.scrollY;
    gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    // yalnızca dalganın çevresi çizilir
    var x0 = Math.max(0, mx - R), x1 = Math.min(W, mx + R), y0 = Math.max(0, my - R), y1 = Math.min(H, my + R);
    if (x1 > x0 && y1 > y0) {
      gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(x0 * dpr), Math.floor((H - y1) * dpr), Math.ceil((x1 - x0) * dpr), Math.ceil((y1 - y0) * dpr));
      gl.useProgram(prog); gl.uniform2f(U.uV, W, H); gl.uniform1f(U.uPx, dpr); gl.uniform1f(U.uY, window.scrollY); gl.uniform2fv(U.uL, L);
      gl.uniform4f(U.uD, mx, my, yol, (1 - u) * (1 - u) * Math.min(1, dalga.t * 20) * .8);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (!raf) raf = requestAnimationFrame(kare);
  }
  function ayar() {
    acik = !bozuk && lvl() < 3 && !film() && kur();
    if (document.documentElement.classList.contains('nano-isik') !== acik) document.documentElement.classList.toggle('nano-isik', acik);
    if (!acik && cv) cv.style.display = 'none';
  }

  CX.register('zemin', function () {
    levha = CX.$$('.levha'); if (!levha.length || CX.reduced) return;
    document.addEventListener('click', function (e) {
      if (!acik || !e.detail || !e.target.closest('.levha')) return;      // klavyeyle çalıştırılan düğmede dalga yok
      dalga = { x: e.clientX, y: e.clientY + window.scrollY, t: 0 }; son = performance.now(); if (!raf) raf = requestAnimationFrame(kare);
    });
    new MutationObserver(ayar).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('cx:kalite', ayar);
    if (CX.kalite && document.documentElement.hasAttribute('data-kalite')) ayar();
  });
})();
