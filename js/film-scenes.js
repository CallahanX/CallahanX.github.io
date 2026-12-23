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
  var CY = '34,211,238', RD = '229,35,58', AM = '255,102,30', WH = '235,244,255', CU = '232,140,80';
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

  /* ---------- ULTRON: üçgenin içindeki göz ----------
     Ne olduğu bilerek belirsiz: duman, yanan kenar, üçgen göz bebeği.
     Piksel başına WebGL'de çizilir; WebGL yoksa sade 2D hali kullanılır.
     u: güç, çatlak, zaman, gövde · k: yatay sıkışma, konuşma, kapak, kenar ilerlemesi · l: bakış */
  var EXT = 2.1;
  var UVS = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
  var UFS = 'precision highp float;varying vec2 v;uniform vec4 u,k;uniform vec2 l;' +
    'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
    'float fb(vec2 p){return n(p)*.52+n(p*2.03+7.1)*.27+n(p*4.1+3.7)*.14+n(p*8.3)*.07;}' +
    'float tr(vec2 p,float r){p.x=abs(p.x)-r;p.y+=r*.57735;if(p.x+1.73205*p.y>0.)p=vec2(p.x-1.73205*p.y,-1.73205*p.x-p.y)/2.;p.x-=clamp(p.x,-2.*r,0.);return -length(p)*sign(p.y);}' +
    'vec2 ro(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}' +
    'void main(){float t=u.z;vec2 p=v*' + EXT.toFixed(1) + ';float g=floor(t*8.),b=floor(p.y*8.+g*.37);p.x+=(h(vec2(b,g))-.5)*.34*step(.94-k.y*.10-u.y*.25,h(vec2(g,b+3.)));p.x/=k.x;' +
    'vec2 w=vec2(fb(p*1.7+vec2(0.,-t*.32)),fb(p*1.7+vec2(5.2,-t*.27)))-.5;float d=tr(p+w*.07,1.08),ds=tr(p+w*1.25,1.02);vec3 H=vec3(1.,.30,.05),W=vec3(1.,.74,.40);' +
    // duman ve gövde
    'float sm=smoothstep(.60,-.10,ds)*smoothstep(.12,.62,fb(p*2.4+w*2.6-vec2(0.,t*.45))+.22)*u.w*smoothstep(2.05,1.3,length(v*' + EXT.toFixed(1) + '));float so=smoothstep(.014,-.014,d)*u.w;float a=max(sm*.93,so*.985);' +
    'vec3 c=H*sm*(1.-so)*(.02+.11*exp(-max(ds,0.)*7.)*fb(p*5.+w*3.));' +
    'float vn=pow(1.-abs(2.*fb(p*2.6+w*1.8)-1.),9.);c+=so*(vec3(.006,.005,.008)+H*vn*(.07+.12*sin(t*1.7)*sin(t*1.7)+k.y*.5)*smoothstep(.0,-.5,d));' +
    // yanan kenar ve hayalet üçgenler
    'float an=fract(atan(p.x,p.y)/6.28318+.5),rv=smoothstep(k.w,k.w-.04,an);float fr=fb(p*3.6+vec2(0.,-t*1.1));' +
    'c+=rv*(W*exp(-abs(d)*120.)*2.1*smoothstep(.30,.72,fr)+H*exp(-abs(d)*24.)*.85*fr*fr);' +
    'float g1=tr(ro(p,.09*sin(t*.5)+.03*k.y)*(1.13),1.08),g2=tr(ro(p,-.13*sin(t*.37+1.)),.86),g3=tr(ro(p,3.14159+.1*sin(t*.6))+vec2(0.,.02),.50);' +
    'c+=H*u.w*rv*(exp(-abs(g1)*70.)*.42*fr+exp(-abs(g2)*95.)*.30+exp(-abs(g3)*110.)*.13);' +
    // göz
    'vec2 q=v*' + EXT.toFixed(1) + '/vec2(k.x*.35+.65,1.)-vec2(0.,-.02);float ax=min(abs(q.x)/.64,1.),hh=k.z*(q.y>0.?.30*(1.-pow(ax,1.25))+.05*exp(-ax*ax*9.):.25*(1.-pow(ax,1.5)))+w.y*.02*k.z,ed=abs(q.y)-hh,on=smoothstep(.0,.06,k.z)*step(abs(q.x),.66);' +
    'float in_=smoothstep(.008,-.008,ed)*on;vec2 e=q-l*vec2(.17,.09);float R=length(e),A=atan(e.y,e.x),ir=.275;' +
    'float vv=pow(1.-abs(2.*n(vec2(A*5.+w.x*3.,R*5.-1.))-1.),7.);vec3 sc=vec3(.035,.010,.008)+vec3(.80,.05,.02)*vv*smoothstep(.2,.6,R)*1.1;' +
    'float fi=n(vec2(A*9.,R*7.-t*.7))*.55+n(vec2(A*26.,R*12.+t*.3))*.45;vec3 ic=mix(W*.95,vec3(.85,.12,.02),smoothstep(.09,.24,R))*(.03+1.25*fi*fi*fi)*(1.+k.y*.9);ic*=1.-.9*smoothstep(ir-.045,ir,R);' +
    'vec3 ey=mix(ic,sc,smoothstep(ir-.006,ir+.012,R));float pu=tr(e*vec2(1.6,.74)+vec2(0.,-.005),.135+.035*k.y);ey*=smoothstep(.0,.035,pu);ey+=vec3(1.,.42,.12)*exp(-abs(pu-.004)*120.)*.55;' +
    'ey+=vec3(.9,.8,.7)*smoothstep(.035,.0,length(e-vec2(-.085,.10)))*.55;ey*=.22+.78*smoothstep(.0,-.10,ed);' +
    'c=mix(c,ey,in_);a=max(a,in_);c+=on*(W*exp(-abs(ed)*110.)*1.1*smoothstep(.2,.65,fr)+H*exp(-max(ed,0.)*20.)*.16*(.5+fr))*smoothstep(.70,.55,abs(q.x))*(1.-in_*.5);' +
    // çatlak
    'float cr=abs(n(p*4.2+2.)-.5)+abs(n(p*11.)-.5)*.3;c+=vec3(.45,.95,1.)*u.y*so*smoothstep(.09*u.y+.003,0.,cr)*2.6;' +
    'c*=u.x;c=c/(1.+c*.12);a=max(a,min(1.,max(c.r,max(c.g,c.b))));gl_FragColor=vec4(min(c,vec3(a)),a);}';
  function entityGL(mk) {
    try {
      var c = mk(512, 512), x = c.getContext('webgl', { alpha: true, antialias: false, depth: false }); if (!x) return null;
      var pr = x.createProgram(); [[x.VERTEX_SHADER, UVS], [x.FRAGMENT_SHADER, UFS]].forEach(function (d) { var o = x.createShader(d[0]); x.shaderSource(o, d[1]); x.compileShader(o); if (!x.getShaderParameter(o, x.COMPILE_STATUS)) throw new Error(x.getShaderInfoLog(o)); x.attachShader(pr, o); });
      x.linkProgram(pr); if (!x.getProgramParameter(pr, x.LINK_STATUS)) throw new Error('link'); x.useProgram(pr);
      x.bindBuffer(x.ARRAY_BUFFER, x.createBuffer()); x.bufferData(x.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), x.STATIC_DRAW); var a = x.getAttribLocation(pr, 'p'); x.enableVertexAttribArray(a); x.vertexAttribPointer(a, 2, x.FLOAT, false, 0, 0);
      var U = x.getUniformLocation(pr, 'u'), K = x.getUniformLocation(pr, 'k'), Lk = x.getUniformLocation(pr, 'l');
      return {
        draw: function (px, u, k, l) { px = clamp(Math.round(px / 64) * 64, 128, 960); if (c.width !== px) { c.width = c.height = px; } x.viewport(0, 0, px, px); x.uniform4f(U, u[0], u[1], u[2], u[3]); x.uniform4f(K, k[0], k[1], k[2], k[3]); x.uniform2f(Lk, l[0], l[1]); x.drawArrays(x.TRIANGLES, 0, 3); return x.isContextLost() ? null : c; },
        kill: function () { var e = x.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); }
      };
    } catch (e) { if (window.console) console.warn('[CX:film-ultron]', e); return null; }
  }
  // Üçgenin kopan parçaları
  var SH = []; (function () {
    var T = [[0, -1.25], [1.08, 0.625], [-1.08, 0.625]];
    for (var i = 0; i < 260; i++) { var a = rnd(i + 1), b = rnd(i + 2.5); if (a + b > 1) { a = 1 - a; b = 1 - b; } SH.push({ x: T[0][0] + a * (T[1][0] - T[0][0]) + b * (T[2][0] - T[0][0]), y: T[0][1] + a * (T[1][1] - T[0][1]) + b * (T[2][1] - T[0][1]), r: 0.03 + Math.pow(rnd(i + 9), 2.5) * 0.17, h: rnd(i + 5), dx: rnd(i + 6) * 2 - 1, dy: rnd(i + 7) * 2 - 1, a: rnd(i + 8) * TAU }); }
  })();

  CX.createFilmStage = function (cv, glcv, opts) {
    var g = cv.getContext('2d');
    var W = 0, H = 0, U = 1, VW = 1280, VH = 720, tall = false;
    var calm = !!opts.calm, L = opts.pick, lines = opts.data.lines, env = opts.data.env;
    var fx = {}, shake = 0, head = entityGL(mk);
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
    function ultron(t, x, y, S, o) {
      var yaw = o.yaw || 0, asm = o.asm === undefined ? 1 : o.asm, sh = o.shatter || 0, pw = o.pow === undefined ? 1 : o.pow, tk = o.talk || 0, crack = o.crack || 0, i;
      var body = ss(0.35, 0.95, asm) * (1 - ss(0, 0.12, sh)), open = (o.eyes === undefined ? ss(0.8, 1, asm) : Math.min(1.12, o.eyes)) * (1 - ss(0, 0.1, sh)), sq = 0.55 + 0.45 * Math.cos(yaw * 1.1);
      if (!o.wide) open *= 1 - 0.96 * win(t % 6.7, 5.9, 6.12, 0.09, 0.09);      // tek, ağır göz kırpma
      y += Math.sin(t * 0.9) * S * 0.025;
      glow(x, y, S * 3, AM, 0.17 * pw * Math.max(body, open * 0.6));
      // dipten sarkan ince uzantılar
      if (o.body !== 0 && body > 0.02) {
        g.lineCap = 'round';
        for (i = 0; i < 22; i++) {
          var u0 = (i + 0.5) / 22 * 2 - 1, L1 = S * (1.5 + rnd(i + 3) * 2.2) * body, P = [], px = x + u0 * S * 1.0 * sq, py = y + S * 0.56, st = Math.floor(t * 9 + i) * 0.11;
          for (var j = 0; j <= 14; j++) { var f = j / 14; P.push([px + u0 * f * S * 0.9 + noise(f * 3.2 + i * 7 - t * 0.5) * f * S * 0.55 + noise(st * 9 + i + f * 9) * f * S * 0.05, py + f * L1]); }
          for (j = 0; j < 14; j++) { var tw = (1 - j / 14), sg = [P[j], P[j + 1]]; line(sg, '3,3,5', S * (0.012 + 0.075 * tw * tw), 0.92 * body); }
          line(P.slice(0, 11), AM, S * 0.006, (0.16 + 0.2 * rnd(i) + tk * 0.3) * pw * body);
        }
      }
      if (body > 0.01 || open > 0.01) {
        var mt = g.getTransform(), im = head && head.draw(2 * EXT * S * Math.hypot(mt.a, mt.b), [pw, crack, t, body], [sq, tk, open, ss(0.25, 0.9, asm) * 1.08], [clamp(Math.sin(yaw) * 1.7 + 0.12 * noise(t * 1.3), -1, 1), clamp(-(o.pitch || 0) * 3 + 0.12 * noise(t * 1.1 + 9), -1, 1)]);
        if (im) g.drawImage(im, x - EXT * S, y - EXT * S, 2 * EXT * S, 2 * EXT * S);
        else { // WebGL yok: sade hali
          head = null; var V = [[x, y - 1.25 * S], [x + 1.08 * S * sq, y + 0.625 * S], [x - 1.08 * S * sq, y + 0.625 * S]];
          g.globalAlpha = body; g.fillStyle = '#030305'; poly(V); g.fill(); g.strokeStyle = rgba(AM, pw); g.lineWidth = S * 0.02; g.stroke(); g.globalAlpha = 1;
          g.save(); g.beginPath(); g.moveTo(x - 0.62 * S, y); g.quadraticCurveTo(x, y - 0.7 * S * open, x + 0.62 * S, y); g.quadraticCurveTo(x, y + 0.55 * S * open, x - 0.62 * S, y); g.clip(); g.fillStyle = '#1a0604'; g.fillRect(x - S, y - S, 2 * S, 2 * S); g.fillStyle = rgba(AM, pw); g.beginPath(); g.arc(x, y, S * 0.27, 0, TAU); g.fill(); g.fillStyle = '#000'; poly([[x, y - 0.2 * S], [x + 0.09 * S, y + 0.12 * S], [x - 0.09 * S, y + 0.12 * S]]); g.fill(); g.restore();
        }
        glow(x, y, S * (0.7 + tk * 0.3), AM, (0.05 + tk * 0.16) * open * pw); flare(x, y, S * (1.5 + tk * 0.8), AM, (0.14 + tk * 0.3) * open * pw);
      }
      // kopan / toplanan üçgen kıymıklar
      if (asm < 1 || sh > 0) for (i = 0; i < SH.length; i++) {
        var K = SH[i], e = out3(asm * 1.7 - K.h * 0.7), d = sh > 0 ? sh * (0.5 + K.h * 1.8) : (1 - e) * 4.5; if (sh <= 0 && (e <= 0.01 || e >= 0.999)) continue;
        var kx = x + (K.x * sq + (K.x * 0.9 + K.dx) * d) * S, ky = y + (K.y + (K.y * 0.8 + K.dy) * d + (sh > 0 ? sh * sh * 0.12 : 0)) * S, ka = K.a + d * 3 * K.dx, kr = K.r * S * (sh > 0 ? 1.25 : 1) * (sh > 0 ? 1 - sat(sh * 0.25) : 1), fa = sh > 0 ? 1 - ss(1, 2.4, sh * (0.7 + K.h * 0.6)) : sat(e * 2); if (fa <= 0.01) continue;
        g.globalAlpha = fa; g.beginPath(); for (var v = 0; v < 3; v++) g[v ? 'lineTo' : 'moveTo'](kx + Math.cos(ka + v * 2.09 + (v === 1 ? 0.5 : 0)) * kr * (v ? 1 : 1.9), ky + Math.sin(ka + v * 2.09 + (v === 1 ? 0.5 : 0)) * kr * (v ? 1 : 1.9)); g.closePath();
        g.fillStyle = K.h > 0.8 ? '#1b0b06' : '#060608'; g.fill(); g.strokeStyle = rgba(K.h > 0.92 ? WH : AM, (0.25 + 0.6 * K.h) * Math.max(0.25, pw)); g.lineWidth = Math.max(0.7, S * 0.006); g.stroke(); g.globalAlpha = 1;
      }
    }

    /* ---------- Ordusu: uzun, ince, üçgen kafalı gölgeler ----------
       Hiç netleşmezler: önceden bulandırılmış pozlar arasında kesik kesik atlarlar. */
    var WR = null, WW = 200, WHh = 460;
    function wraiths() {
      if (WR) return WR; WR = [];
      for (var k = 0; k < 16; k++) {
        var c = mk(WW, WHh), x = c.getContext('2d'), R = function (n) { return rnd(k * 17 + n); }, cx = 100, lean = (R(1) - 0.5) * 26, hy = 92 + R(2) * 14;
        var limb = function (P, w0, w1) { for (var i = 0; i < P.length - 1; i++) { x.lineWidth = lerp(w0, w1, i / (P.length - 1)); x.beginPath(); x.moveTo(P[i][0], P[i][1]); x.lineTo(P[i + 1][0], P[i + 1][1]); x.stroke(); } };
        x.strokeStyle = x.fillStyle = '#000'; x.lineCap = 'round'; x.lineJoin = 'round';
        var hx = cx + lean, sy = hy + 34, hip = 232 + R(3) * 16;
        limb([[hx, hy - 6], [cx + lean * 0.6, sy]], 5, 4);                                   // boyun
        limb([[cx + lean * 0.6, sy], [cx + lean * 0.3, 170], [cx, hip]], 15, 7);             // gövde
        [-1, 1].forEach(function (s, n) {
          var sw = 17, el = 175 + R(5 + n) * 26, ha = 300 + R(7 + n) * 60, ex = cx + s * (26 + R(9 + n) * 26), hnx = cx + s * (18 + R(11 + n) * 42);
          limb([[cx + lean * 0.6, sy + 3], [cx + lean * 0.5 + s * sw, sy + 8], [ex, el], [hnx, ha]], 7, 3.4);
          for (var f = -1; f <= 1; f++) limb([[hnx, ha], [hnx + f * 6 + s * 2, ha + 24 + R(13 + f) * 14]], 2, 1.2);
          limb([[cx + s * 4, hip], [cx + s * (10 + R(15 + n) * 14), 332], [cx + s * (7 + R(17 + n) * 22), 446]], 8, 3.6);
        });
        var up = k % 4 !== 3, hw = 23 + R(21) * 9, hh = 52 + R(22) * 26; x.save(); x.translate(hx, hy); x.rotate((R(23) - 0.5) * 0.9); x.beginPath(); if (up) { x.moveTo(0, -hh); x.lineTo(hw, 4); x.lineTo(-hw, 4); } else { x.moveTo(0, 8); x.lineTo(hw, -hh * 0.8); x.lineTo(-hw, -hh * 0.8); } x.fill(); x.restore();
        // arkadan vuran köz rengi hale + bulanık gölge
        var tint = mk(WW, WHh), y = tint.getContext('2d'); y.drawImage(c, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = 'rgb(' + AM + ')'; y.fillRect(0, 0, WW, WHh);
        var out = mk(WW, WHh), z = out.getContext('2d'), blur = function (src, n, a) { var q = mk(Math.round(WW / n), Math.round(WHh / n)), w = q.getContext('2d'); w.imageSmoothingQuality = 'high'; w.drawImage(src, 0, 0, q.width, q.height); z.globalAlpha = a; z.imageSmoothingQuality = 'high'; z.drawImage(q, 0, 0, WW, WHh); };
        blur(tint, 16, 0.42); blur(c, 9, 0.9); blur(c, 5, 1); blur(c, 5, 0.8); blur(c, 3.4, 0.8); z.globalAlpha = 0.22; z.drawImage(c, 7, 0); z.drawImage(c, -7, 0);
        if (k % 3 === 0) { z.globalAlpha = 1; z.globalCompositeOperation = 'lighter'; z.drawImage(glowImg(AM), hx - 9, hy - (up ? hh * 0.32 : hh * 0.45) - 9, 18, 18); }
        WR.push(out);
      }
      return WR;
    }
    /** Ayakları (x, y) noktasında, h boyunda bir gölge. rot verilirse başı o yöne uzanır. */
    function wraith(x, y, h, seed, t, a, rot, stretch) {
      if (a <= 0.01) return; var Q = wraiths(), fr = Math.floor(t * 7 + seed * 5), k = h / WHh, i, tw = rnd(seed + fr) > 0.72 && !calm ? 1 : 0;
      g.save(); g.translate(x, y); if (rot !== undefined) g.rotate(rot); g.scale(k, k * (stretch || 1));
      for (i = 0; i < 3; i++) { g.globalAlpha = a * [0.9, 0.42, 0.26][i]; var o = i ? (rnd(seed + fr * 3 + i) - 0.5) * (tw ? 90 : 26) : tw * (rnd(fr + seed) - 0.5) * 22; g.drawImage(Q[(Math.floor(seed * 7) + (rnd(fr + seed * 3) > 0.6 ? fr : 0) + i) % 16], -WW / 2 + o, -WHh + 8); }
      g.restore(); g.globalAlpha = 1;
    }
    /** Sisin içinde duran kalabalık (world ile aynı perspektif) */
    function crowd(t, n, a, o) {
      o = o || {}; var L2 = [], i; for (i = 0; i < n; i++) L2.push([330 + rnd(i + 40) * (o.far || 1500), i]); L2.sort(function (p, q) { return q[0] - p[0]; });
      L2.forEach(function (q) { var z = q[0], j = q[1], f = FL / z, s = rnd(j + 61) * 2 - 1, nr = tall ? 0.45 : 1, wx = (s * (o.w || 900) + (s > 0 ? 1 : -1) * (o.gap || 0)) * nr; wraith(wx * f, (210 - (o.y || 0)) * f - (o.y || 0) * 0.12, (400 + rnd(j + 8) * 190) * f, j + 1, t, a * ss(0, 1, (typeof o.come === 'number' ? o.come : 1) * 2 - rnd(j + 3)) * ss(2100, 900, z)); });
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
        g.globalCompositeOperation = 'lighter'; for (var m = 1; m <= 4; m++) { var C0 = pos(Math.max(0, p - 0.022 * (m - 1))), C1 = pos(Math.max(0, p - 0.022 * m)); line([C0, C1], AM, z * 0.7 * (1 - m / 5), 0.3 * (1 - m / 5)); } g.globalCompositeOperation = 'source-over';
        wraith(A[0] - Math.cos(a2) * z * 5, A[1] - Math.sin(a2) * z * 5, z * 15, n + 1, t, sat(p * 7), a2 + Math.PI / 2, 1.25);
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
      var ey = win(t, 6.2, 10.4, 0.8, 0.2); if (ey > 0) ultron(t, 0, 10, Math.min(VH * 0.34, VW * 0.3), { body: 0, pow: ey, eyes: ey, talk: talk('ULTRON', t), asm: 1, wide: 1 });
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
        var sp = ss(17, 21.8, t); glow(0, 0, 14 + sp * 160 + uT * 60, AM, sp * 0.95); flare(0, 0, 60 + sp * VW * 0.4, AM, sp * 0.7); dust(t, AM, sp * 0.6, 70, 1); for (h = 0; h < 5; h++) { var wv = win(t, 17.6 + h * 0.75, 18.15 + h * 0.75, 0.12, 0.2); if (wv > 0) { glow((h % 2 ? 1 : -1) * VW * (0.12 + 0.07 * h), 30, 250, AM, wv * 0.5); wraith((h % 2 ? 1 : -1) * VW * (0.12 + 0.07 * h), 250, 430 - h * 20, h + 3, t, wv); } }
      }
      else if (t < 42.6) {                                                        // ULTRON uyanır
        var wa = ss(27.5, 32, t), cu = ss(34.2, 34.35, t); world(t, { c: AM, a: wa * (cu ? 0.75 : 1), z: t * 34, x: Math.sin(t * 0.12) * 60, y: -10 }); if (wa < 1) { g.globalAlpha = 1 - wa; black(); g.globalAlpha = 1; }
        debris(t, 0.6 * (1 - cu * 0.5) * (1 - ss(40.5, 42.5, t)), cu ? 7 : 14, 1.08); if (wa > 0) crowd(t, 16, wa * 0.75, { gap: 330, far: 900, w: 700 });
        p = ss(22, 30, t); fx.fl = 0.35 * (1 - ss(22, 22.6, t));
        if (!cu) { push(1 + (t - 22) * 0.012); ultron(t, 0, tall ? -40 : -34, big * 0.86, { asm: p, yaw: 0.5 * Math.cos((t - 22) * 0.26), pitch: 0.06, talk: uT, pow: 0.55 + 0.45 * p, eyes: ss(22.6, 24, t) * (0.7 + uT * 0.3), wide: t < 29 }); }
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
        if (t < 61.8) { world(t, { c: AM, z: t * 30, x: -60, y: 0 }); crowd(t, 46, 1, { gap: 150, come: ss(57.6, 60.6, t), w: 820 }); push(1.12 + (t - 57) * 0.02); ultron(t, 0, tall ? 0 : -30, big * 0.92, { yaw: 0.34 - (t - 57) * 0.05, pitch: 0.12, talk: uT }); dust(t, AM, 0.8, 80, 3); }
        else if (t < 67.6) { world(t, { c: CY, z: t * 16, x: 80, y: 20 }); push(1.1 + (t - 62) * 0.03, tall ? 0 : -40, 0, -0.02); cal(t, 0, -12, tall ? VW * 0.32 : 190, { talk: cT, look: [0.55 + 0.1 * noise(t), -0.12] }); dust(t, CY, 0.8, 80, 1); }
        else if (t < 70.4) { black(); push(2.5 + (t - 67.6) * 0.12, 0, tall ? 60 : 50); ultron(t, 0, 0, big, { yaw: 0.06, pitch: 0.14, talk: uT, body: 0 }); dust(t, AM, 0.6, 40, 3); fx.ab = 0.004; }
        else { p = ss(70.4, 72, t); world(t, { c: AM, z: t * 30 }); glow(-VW * 0.5, 0, VW * 0.5, CY, 0.3); push(1 + p * 0.05); ultron(t, D.u[0], D.u[1], D.S, { yaw: tall ? 0 : -0.62, pitch: 0.08 }); cal(t, D.c[0], D.c[1], D.R, { look: tall ? [0, -0.8] : [0.85, -0.1], spin: 1 + p * 4 }); }
        fx.fl = 0.18 * (1 - ss(57.2, 57.7, t));
      }
      else if (t < 96) battle1(t, D, uT, cT, big, shock);
      else if (t < 112) {                                                         // yenilgi
        var bk = t - 96;
        if (t < 100.6) { world(t, { c: AM, z: 2200 + bk * 40, a: 0.8 }); var fallK = out3(bk / 4); push(1 + bk * 0.03); ultron(t, D.u[0], D.u[1], D.S * 1.05, { yaw: tall ? 0 : -0.6, pitch: 0.1 }); cal(t, D.c[0] - fallK * 40, D.c[1] + fallK * (tall ? 60 : 105), D.R, { dmg: ss(0, 0.6, bk), pow: 1 - 0.72 * fallK, open: 1 - 0.55 * fallK, look: [-0.3, 0.5] }); shield(t, D.c[0], D.c[1], D.R * 1.75, 1, bk * 0.42, [], 1); boom(D.c[0] + 60, D.c[1], 250, bk, 1.6, AM, 5); fx.fl = 0.8 * (1 - ss(96, 96.8, t)); shock(96, D.c[0], D.c[1], 1.8, 0.1); shake = 24 * (1 - ss(96, 98.6, t)); }
        else { var pz = t - 100.6; world(t, { c: AM, z: 2400 + pz * 14, a: 0.6, y: 60, led: 0.6 }); crowd(t, 40, 1, { gap: 40, far: 1100, w: 780, y: 60, come: ss(100.6, 106, t) }); push(1 + pz * 0.012); ultron(t, tall ? 0 : VW * 0.1, tall ? -VH * 0.16 : -58, big * 0.98, { yaw: -0.3 + 0.1 * Math.sin(t * 0.5), pitch: 0.24, talk: uT }); cal(t, tall ? -VW * 0.12 : -VW * 0.29, tall ? VH * 0.27 : 150, tall ? VW * 0.12 : 62, { dmg: 1, pow: 0.24 + 0.12 * noise(t * 5), open: 0.42 + 0.06 * noise(t * 2), spin: 0.25, look: [0.6, -0.5] }); text(L({ tr: 'CAL ÇEKİRDEK: %3', en: 'CAL CORE: 3%' }), tall ? -VW * 0.12 : -VW * 0.29, tall ? VH * 0.27 + VW * 0.17 : 246, 13, RD, 0.5 + 0.4 * Math.sin(t * 4)); dust(t, AM, 0.9, 80, 2); shake = uT * 3; }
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
        var lb = win(t, 164.3, 166, 0.25, 0.6); glow(0, 0, 36, AM, lb); flare(0, 0, 160, AM, lb); line([[0, -62], [54, 31], [-54, 31], [0, -62]], AM, 1.6, lb); line([[-34, 0], [0, -17], [34, 0], [0, 13], [-34, 0]], AM, 1.2, lb); // hâlâ orada
      }
      g.restore();
      if (calm) { shake = 0; fx.fl *= 0.25; fx.sh[3] *= 0.2; fx.ab = 0.001; }
    }

    function battle1(t, D, uT, cT, big, shock) {
      var bt = (t * 2) % 1, kick = Math.exp(-bt * 5), h, hits; fx.ab = 0.002 + kick * 0.002;
      if (t < 74.6) { var k = t - 72; world(t, { c: AM, z: t * 90, a: 1 }); push(1.25 + k * 0.05); ultron(t, 0, tall ? 0 : -20, big * 0.9, { yaw: 0.25 - k * 0.16, pitch: 0.12, eyes: 1.12, wide: 1 }); for (h = 0; h < 44; h++) { var q = (k * (0.42 + rnd(h) * 0.5) + rnd(h + 1) * 0.5) - 0.4; if (q < 0) continue; var an = (h % 2 ? 0 : Math.PI) + (rnd(h + 2) - 0.5) * 1.5, d = 120 + q * q * VW * 1.1, hh = 120 + q * q * 1500; wraith(Math.cos(an) * d, Math.sin(an) * d * 0.45 + hh * 0.42, hh, h + 1, t, sat(q * 5) * (1 - ss(0.75, 0.95, q))); } shake = 7; fx.fl = 0.45 * (1 - ss(72, 72.5, t)); shock(72, 0, 0, 1.1, 0.05); }
      else if (t < 79.4 || t >= 90.8) {
        var late = t >= 90.8, up = late ? 1 : ss(77.2, 78.4, t); world(t, { c: late ? AM : CY, z: t * 60, x: Math.sin(t * 0.5) * 70 });
        push(late ? 1.04 + (t - 90.8) * 0.02 : 1.02, 0, 0, Math.sin(t * 0.6) * 0.014);
        ultron(t, D.u[0], D.u[1], D.S, { yaw: tall ? 0 : -0.62, pitch: 0.08, talk: uT, crack: 0 }); hits = swarm(t, 74, 95.4, late ? 34 : 24, D.u, D.c, D.R * 1.75, 74);
        if (late) { var wb = ss(91.4, 92.2, t), uy = D.u[1]; beam(D.u[0] - (tall ? 0 : D.S * 0.12), uy, D.c[0] + (tall ? 0 : D.R * 1.7), D.c[1] - (tall ? D.R * 1.7 : 0), 13 + wb * 15, AM, wb, t); hits.push([D.c[0] + (tall ? 0 : D.R * 1.7), D.c[1] - (tall ? D.R * 1.7 : 0), (t * 2.2 % 1) * 0.45]); glow(D.c[0] + (tall ? 0 : D.R * 1.7), D.c[1] - (tall ? D.R * 1.7 : 0), 150, AM, wb); shake = 5 + wb * 9; }
        cal(t, D.c[0], D.c[1], D.R, { talk: cT, look: tall ? [0, -0.8] : [0.85, -0.1], spin: 3 }); shield(t, D.c[0], D.c[1], D.R * 1.75, up, 0, hits, late ? ss(91.5, 96, t) : 0); shake = Math.max(shake, 3 + kick * 3); shock(77.6, D.c[0], D.c[1], 1, 0.04);
      }
      else if (t < 83.6) { black(); push(1, 0, 0, (t - 79.4) * 0.09); tunnel(t, t < 81.5 ? CY : AM, 1, 0.55); if (t >= 81.2) glow(0, 0, 260 * ss(81.2, 83.6, t), AM, 1); shake = 6; fx.ab = 0.006; fx.fl = 0.3 * (1 - ss(79.4, 79.9, t)); g.rotate(-(t - 79.4) * 0.09); for (h = 0; h < 4; h++) { var ta = 79.8 + h * 0.85, a = win(t, ta, ta + 0.8, 0.12, 0.2); hud(t, (rnd(h + 3) - 0.5) * VW * 0.5, (rnd(h + 5) - 0.5) * VH * 0.4, 34, ['SYN FLOOD', 'SPOOF', 'ROOTKIT', 'PID 0x07BE'][h], a); } }
      else if (t < 87.4) { world(t, { c: AM, z: t * 80, x: -90 }); crowd(t, 34, 1, { gap: 200, w: 760 }); push(1.5 + (t - 83.6) * 0.05, 0, tall ? 0 : 24, -0.03); ultron(t, 0, tall ? 0 : -10, big * 0.98, { yaw: 0.5 - (t - 83.6) * 0.09, pitch: 0.1, talk: uT, eyes: 1.08, wide: 1 }); hitsRain(t, AM); shake = 4 + kick * 4; }
      else { world(t, { c: CY, z: t * 70, x: 60 }); push(1.12 + (t - 87.4) * 0.03, tall ? 0 : -60, 0, 0.02); var fake = swarm(t, 86, 95, 20, [VW * 0.75, -160], [0, 0], tall ? VW * 0.44 : 290, 105); cal(t, 0, 0, tall ? VW * 0.27 : 160, { talk: cT, look: [0.8 + 0.15 * noise(t * 5), -0.25 + 0.3 * noise(t * 4 + 9)], spin: 4 }); shield(t, 0, 0, tall ? VW * 0.44 : 290, 1, 0, fake, 0.12); for (h = 0; h < 4; h++) { var tb = 87.7 + h * 0.72, b = win(t, tb, tb + 1, 0.1, 0.25); hud(t, VW * (0.2 + 0.07 * h) * (tall ? 0.6 : 1), -150 + rnd(h + 14) * 230, 26, ['DROP', 'RST', 'QUARANTINE', 'READ 100%'][h], b); } shake = 4 + kick * 4; }
      if (t > 74.6) fx.fl = Math.max(fx.fl, 0.22 * (1 - Math.min(1, Math.min.apply(null, [74.6, 83.6, 87.4, 90.8].map(function (x) { return t >= x ? (t - x) / 0.35 : 1; })))));
    }
    function hitsRain(t, c) { for (var i = 0; i < 6; i++) { var k = (t * 0.9 + rnd(i)) % 1, n = Math.floor(t * 0.9 + rnd(i)); boom((rnd(n * 7 + i) - 0.5) * VW * 0.8, (rnd(n * 5 + i + 2) - 0.5) * VH * 0.7, 60, k, 0.6, i % 2 ? CY : c, n + i); } }

    function battle2(t, D, uT, cT, big, shock) {
      var k = t - 126, bt = (t * 2) % 1, kick = Math.exp(-bt * 5), h;
      // çarpışma noktası: önce ULTRON iter, sonra CAL bastırır
      var m = lerp(0.5, 0.36, ss(126.5, 128.6, t)); m = lerp(m, 0.6, ss(131.6, 133.6, t)); m = lerp(m, 0.93, ss(135.8, 137.8, t));
      if ((t >= 128.8 && t < 131.6)) { world(t, { c: AM, z: t * 60 }); push(1.6 + (t - 128.8) * 0.08, 0, tall ? 0 : 24, 0.04); glow(-VW * 0.4, 60, VW * 0.5, CY, 0.8); ultron(t, 0, tall ? 0 : -10, big, { yaw: -0.4 + 0.03 * noise(t * 9), pitch: 0.02, talk: uT, crack: ss(129, 131.6, t) * 0.9, eyes: 1.1, wide: 1 }); hitsRain(t, CY); shake = 9; fx.ab = 0.005; return; }
      if (t >= 132.8 && t < 135.6) { black(); world(t, { c: CY, z: t * 60 }); push(1.25 + (t - 132.8) * 0.12); cal(t, 0, 0, tall ? VW * 0.33 : 200, { charge: 1, talk: cT, look: [0.3, 0], spin: 5 }); var ra = win(t, 133.2, 135.5, 0.3, 0.2); g.strokeStyle = rgba(CY, ra); g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 330 - ss(133, 134.6, t) * 90, 0, TAU); g.stroke(); text('ROOT CAUSE: PID 0x07BE · ultron', 0, tall ? -VW * 0.5 : -238, 17, CY, ra, MONO, 'center', 700); text('kill -9', 0, tall ? VW * 0.5 : 236, 21, RD, win(t, 134.4, 135.6, 0.15, 0.1), MONO, 'center', 700); shake = 6; fx.ab = 0.004; return; }
      world(t, { c: m > 0.5 ? CY : AM, z: t * 60, x: Math.sin(t * 0.4) * 50 }); push(1.03 + ss(135.6, 138, t) * 0.2, 0, 0, Math.sin(t * 0.7) * 0.016);
      var ux = D.u[0] - (tall ? 0 : D.S * 0.12), uy = D.u[1], cx = D.c[0], cy = D.c[1], mx = lerp(cx, ux, m), my = lerp(cy, uy, m), on = ss(126, 126.35, t);
      ultron(t, D.u[0], D.u[1], D.S, { yaw: tall ? 0 : -0.62, pitch: 0.04, talk: uT, crack: ss(135, 138, t), eyes: 1.1, wide: 1 }); cal(t, cx, cy, D.R, { charge: 1, talk: cT, look: tall ? [0, -0.6] : [0.7, 0], spin: 5 });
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
