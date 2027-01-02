/* ==========================================================
   CALLAHAN // cosmos-nano.js — Uzayın nano dokusu
   Arka plan altıgen nano plakalardan örülüdür ama dururken görünmez.
   Bir yere tıklanınca ya da dokunulunca o noktadan halka halka bir
   dalga yayılır: plakalar sırayla kalkıp döner, arkadaki yıldızları
   ve gezegeni kırar, sonra yerine oturur.
   - Dalga uzay sahnesinin son karesi üstüne, aynı tuvalde çizilir:
     yazılar ve görseller hiç etkilenmez, ikinci bir WebGL açılmaz
   - Gezegenin üstünde plakalar kürenin yüzeyini izler
   - Dalga yokken hiçbir şey çizilmez
   - Uzay düz görselse (zayıf cihaz, WebGL yok) aynı halkalar küçük
     bir 2B tuvale çizgiyle çizilir
   - Hareket azaltma tercihi açıksa kurulmaz
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.register) return;
  var EN = 15, ENK = 12;                 // plaka eni (px): geniş ekran, telefon
  var MAX = 4, SURE = 2.3, HIZ = 620;    // aynı anda en çok dalga, süre (sn), halkanın hızı (px/sn)
  var dalga = [];

  var VS = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}';
  var FS = ['#version 300 es', 'precision highp float;out vec4 o;',
    'uniform sampler2D K;uniform vec2 res;uniform float px,en;uniform vec4 D[' + MAX + '],G[2],scr;',
    'float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}',
    /* altıgen ızgara: xy hücre içi konum, zw hücre kimliği (kenardan kenara 1) */
    'vec4 hx(vec2 p){const vec2 s=vec2(1.,1.7320508);vec4 c=floor(vec4(p,p-vec2(.5,.8660254))/s.xyxy)+.5;vec4 h=vec4(p-c.xy*s,p-(c.zw+.5)*s);return dot(h.xy,h.xy)<dot(h.zw,h.zw)?vec4(h.xy,c.xy):vec4(h.zw,c.zw+.5);}',
    /* kürenin yüzeyine açılım ve geri dönüş: plakalar kenara doğru daralır */
    'vec2 ac(vec2 p,vec4 g){vec2 d=p-g.xy;float r=length(d);return g.xy+d*(asin(min(r/g.z,1.))*g.z/max(r,.001));}',
    'vec2 kapa(vec2 p,vec4 g){vec2 d=p-g.xy;float s=length(d);return g.xy+d*(sin(min(s/g.z,1.5708))*g.z/max(s,.001));}',
    'void main(){',
    '  vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/px,q=p;vec4 g=vec4(0);',
    '  for(int i=0;i<2;i++)if(G[i].z>0.&&length(p-G[i].xy)<G[i].z)g=G[i];',
    '  float e=en;if(g.z>0.){q=ac(p,g)-g.xy;e*=.8;}',
    '  vec4 h=hx(q/e);vec2 mq=q-h.xy*e,m=g.z>0.?kapa(mq+g.xy,g):mq;float rn=h1(h.zw+.5),rn2=h1(h.zw*1.7+9.);',
    /* halkalar: önde keskin ilk dalga, arkasında sönen iki üç dalga daha. y: yükseklik, eg: eğim, ka: ön cephenin ışığı */
    '  float y=0.,am=0.,ka=0.;vec2 eg=vec2(0);',
    '  for(int i=0;i<' + MAX + ';i++){if(D[i].w<=0.)continue;vec2 v=m-D[i].xy;float r=length(v),s=D[i].z-r+(rn-.5)*18.;if(s<0.)continue;',
    '    float z=D[i].w*smoothstep(0.,22.,s)*exp(-s/170.)*(.45+.55*exp(-r/700.)),f=s/118.*6.2831853;',
    '    y+=z*sin(f);eg-=z*cos(f)*v/max(r,1.);am+=z*(.30+.70*abs(sin(f*.5+.5)));ka+=D[i].w*smoothstep(0.,16.,s)*exp(-s/38.)*(.5+.5*exp(-r/700.));}',
    '  if(am<.004){discard;}am=min(am,1.);ka=min(ka,1.);',
    '  vec2 u=abs(h.xy),d3=vec2(.5,.8660254);float t=max(dot(u,d3),u.x)*2.,w=2./(e*px);',
    '  float bo=.985-(.11+.30*w)*am-.05*max(y,0.),pl=smoothstep(bo+w*.6,bo-w*.6,t),pah=smoothstep(bo-.24,bo-.03,t),ic=smoothstep(bo-.09-.6*w,bo-.01,t);',
    '  vec2 yon=u.x>dot(u,d3)?vec2(sign(h.x),0.):vec2(sign(h.x)*.5,sign(h.y)*.8660254);',
    '  vec3 N=normalize(vec3(eg*1.15+(vec2(rn,rn2)-.5)*.55*am+yon*pah*.75*am,1.));',
    /* plaka arkadaki görüntüyü kırar ve kendi parçasını hafifçe büyütür */
    '  vec2 k=p+N.xy*(e*.9+5.)+(m-p)*.34*am*(1.+.6*y);vec3 c=texture(K,vec2(k.x*px/res.x,1.-k.y*px/res.y)).rgb;',
    '  float pe=1.-scr.z*.42*smoothstep(scr.y+.14,scr.y-.08,abs(gl_FragCoord.x/res.x-scr.x)),ay=dot(c,vec3(.3,.59,.11));',
    /* ışık sol üstten: dalganın bir yamacı aydınlanır, öteki kararır */
    '  const vec3 L=vec3(-.46,-.66,.594);float is=(dot(N,L)-L.z)*1.5,pr=pow(max(dot(reflect(vec3(0,0,-1),N),vec3(-.50,-.62,.605)),0.),14.);',
    '  const vec3 ce=vec3(.60,.74,.86);vec3 b=c*(1.+clamp(is,-.62,1.1))+ce*(.028*am+.13*max(is,0.)+.50*pr*am)*pe;',
    '  b+=vec3(.46,.80,.95)*ka*(.05+.55*ic)*pe*(.55+ay);',
    '  vec3 ar=c*.10+vec3(.20,.62,.78)*ka*.55*pe;',
    '  b=mix(ar,b,pl);o=vec4(mix(texture(K,gl_FragCoord.xy/res).rgb,b,smoothstep(.004,.09,am)),1.);}'].join('\n');

  /** Dalganın o anki hali: [x, y, halka yarıçapı, güç]; biten dalga listeden çıkar. */
  function durum(simdi, geri) {
    dalga = dalga.filter(function (d) { return simdi - d.t < SURE * 1000; });
    dalga.forEach(function (d) { var t = (simdi - d.t) / 1000, u = t / SURE; geri(d, HIZ * t * (1 - u * .22), Math.min(1, t * 14) * Math.pow(1 - u, 1.4) * d.g, u); });
    return dalga.length;
  }

  /** Uzay sahnesi kurulunca çağırır (js/cosmos.js). ciz: sahnenin bitmiş karesine dalgayı işler. */
  CX.cosmosNano = function (o) {
    var gl = o.gl, prog = null, kopya = null, kw = 0, kh = 0, D = new Float32Array(MAX * 4), G = new Float32Array(8);
    return {
      get mesgul() { return dalga.length > 0; },
      sifirla: function () { prog = kopya = null; kw = kh = 0; },
      ciz: function (v, gez) {
        if (!dalga.length) return;
        var n = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; D.fill(0); G.fill(0);
        durum(performance.now(), function (d, R, guc) { if (n >= MAX) return; D.set([d.x, d.y, R, guc], n++ * 4); x0 = Math.min(x0, d.x - R); x1 = Math.max(x1, d.x + R); y0 = Math.min(y0, d.y - R); y1 = Math.max(y1, d.y + R); });
        x0 = Math.max(0, x0 - 20); y0 = Math.max(0, y0 - 20); x1 = Math.min(v.W, x1 + 20); y1 = Math.min(v.H, y1 + 20);
        if (!n || x1 <= x0 || y1 <= y0) return;
        if (!prog) prog = o.build(gl, VS, FS);
        var w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, pr = o.ready(gl, prog), u = pr.u;
        gl.activeTexture(gl.TEXTURE0);
        if (!kopya || kw !== w || kh !== h) {
          if (kopya) gl.deleteTexture(kopya);
          kopya = gl.createTexture(); kw = w; kh = h; gl.bindTexture(gl.TEXTURE_2D, kopya); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGB8, w, h);
          [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (a) { gl.texParameteri(gl.TEXTURE_2D, a[0], a[1]); });
        }
        gl.bindTexture(gl.TEXTURE_2D, kopya); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h);
        gez.slice(-2).forEach(function (a, i) { G.set([a.x, a.y, a.R, 1], i * 4); });
        o.useQuad(); gl.useProgram(pr.p); gl.disable(gl.BLEND); gl.enable(gl.SCISSOR_TEST);
        gl.scissor(Math.floor(x0 * v.dpr), Math.floor(h - y1 * v.dpr), Math.ceil((x1 - x0) * v.dpr), Math.ceil((y1 - y0) * v.dpr));
        gl.uniform1i(u.K, 0); gl.uniform2f(u.res, w, h); gl.uniform1f(u.px, v.dpr); gl.uniform1f(u.en, v.small ? ENK : EN * (v.birim || 1));
        gl.uniform4fv(u['D[0]'], D); gl.uniform4fv(u['G[0]'], G); gl.uniform4f(u.scr, v.sc[0], v.sc[1], v.sc[2], 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.SCISSOR_TEST); gl.enable(gl.BLEND);
      }
    };
  };

  /* ---------- Düz görselde: çizgiyle çizilen kısa dalga ---------- */
  var cv = null, c2 = null, raf = 0, YOL = 430;
  function cizgi(simdi) {
    raf = 0; var B = YOL * 2, n = 0;
    c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, cv.width, cv.height);
    durum(simdi, function (d, R, guc, u) {
      if (d !== dalga[dalga.length - 1] || R > YOL + 200) return; n++;
      cv.style.transform = 'translate(' + Math.round(d.x - YOL) + 'px,' + Math.round(d.y - YOL) + 'px)';
      var s = EN / 2 / .8660254, kx = EN, ky = s * 1.5, kova = [[], [], [], [], []], i, j;
      for (j = -Math.ceil(YOL / ky); j * ky < YOL; j++) for (i = -Math.ceil(YOL / kx); i * kx < YOL; i++) {
        var x = (i + (j & 1 ? .5 : 0)) * kx, y = j * ky, r = Math.hypot(x, y), a = R - r; if (a < 0 || r > YOL - 22) continue;
        var z = guc * Math.exp(-a / 110) * (1 - r * r / YOL / YOL) * (.7 + .3 * Math.cos(a / 118 * 6.283)); if (z > .02) kova[Math.min(4, z * 7 | 0)].push(x, y, r, z);
      }
      c2.setTransform(1, 0, 0, 1, YOL, YOL); c2.lineWidth = 1;
      kova.forEach(function (k, b) {
        if (!k.length) return; c2.beginPath();
        for (var q = 0; q < k.length; q += 4) for (var t = 0, e = s * (.93 - k[q + 3] * .2); t < 7; t++) { var w = (t + .5) * 1.0471976, X = k[q] + Math.cos(w) * e, Y = k[q + 1] + Math.sin(w) * e; if (t) c2.lineTo(X, Y); else c2.moveTo(X, Y); }
        c2.fillStyle = 'rgba(150,185,210,' + (.015 + b * .03) + ')'; c2.strokeStyle = 'rgba(170,215,238,' + (.08 + b * .11) + ')'; c2.fill(); c2.stroke();
      });
    });
    if (n) raf = requestAnimationFrame(cizgi); else cv.style.display = 'none';
  }
  function duz() {
    if (!cv) { cv = CX.el('canvas', { class: 'nano-kat', 'aria-hidden': 'true' }); cv.width = cv.height = YOL * 2; c2 = cv.getContext('2d'); document.body.appendChild(cv); }
    cv.style.display = ''; if (!raf) raf = requestAnimationFrame(cizgi);
  }

  function film() { return /\b(film-on|uz-on)\b/.test(document.documentElement.className); }
  /** Ekranın (x, y) noktasından bir dalga başlatır. */
  CX.dalga = function (x, y, guc) {
    if (CX.reduced || film()) return;
    dalga.push({ x: x, y: y, g: guc || 1, t: performance.now() }); if (dalga.length > MAX) dalga.shift();
    if (!CX.cosmos || CX.kalite() >= 4) duz(); else CX.cosmos.uyan();
  };

  var KUMANDA = 'a,button,input,textarea,select,label,summary,video,[role="button"],[role="dialog"],[contenteditable],.term-win,.cal-panel,.site-header';
  CX.register('cosmosNano', function () {
    if (CX.reduced) return;
    var ilk = null;
    window.addEventListener('pointerdown', function (e) { ilk = e.isPrimary && !e.button ? [e.clientX, e.clientY, e.timeStamp] : null; }, { passive: true });
    window.addEventListener('pointerup', function (e) {     // kaydırma, sürükleme ve yazı seçme dalga sayılmaz
      if (!ilk || Math.hypot(e.clientX - ilk[0], e.clientY - ilk[1]) > 9 || e.timeStamp - ilk[2] > 600) return;
      if (e.target.closest && e.target.closest(KUMANDA) && !e.target.closest('[data-drop]')) return;
      var s = window.getSelection && getSelection(); if (s && !s.isCollapsed) return;
      CX.dalga(e.clientX, e.clientY);
    }, { passive: true });
  });
})();
