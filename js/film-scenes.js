/* ==========================================================
   CALLAHAN // film-scenes.js — CAL vs ZİFİR: sahneler
   - Her kare yalnızca zamana (t) bağlı çizilir: ileri/geri sarılabilir,
     atlanan kare görüntüyü bozmaz.
   - Sahne 2D canvas'a çizilir, sonra o sahnenin kendi gölgelendiricisinden
     geçer (js/film-shaders.js). WebGL yoksa 2D görüntü aynen kalır.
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

  /* ---------- ZİFİR: üçgenin içindeki göz ----------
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
    } catch (e) { if (window.console) console.warn('[CX:film-zifir]', e); return null; }
  }
  CX.createFilmStage = function (cv, glcv, opts) {
    var g = cv.getContext('2d');
    var W = 0, H = 0, U = 1, VW = 1280, VH = 720, tall = false;
    var calm = !!opts.calm, L = opts.pick, lines = opts.data.lines, env = opts.data.env;
    var fx = {}, head = entityGL(mk);
    var gl = null, tex = [], b1 = mk(4, 4), b2 = mk(4, 4);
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

    /* ---------- ZİFİR ---------- */
    function zifir(t, x, y, S, o) {
      var yaw = o.yaw || 0, asm = o.asm === undefined ? 1 : o.asm, pw = o.pow === undefined ? 1 : o.pow, tk = o.talk || 0, crack = o.crack || 0, i;
      var body = ss(0.35, 0.95, asm), open = (o.eyes === undefined ? ss(0.8, 1, asm) : Math.min(1.12, o.eyes)), sq = 0.55 + 0.45 * Math.cos(yaw * 1.1);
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
    }

    /* ==========================================================
       SAHNELER — her birinin kendi çizim katmanı ve kendi gölgelendiricisi var
       (js/film-shaders.js). Karakterler (zifir, cal, wraith) ve temel çizim
       araçları dışında hiçbir efekt iki sahnede kullanılmaz.
       ========================================================== */
    function push(z, x, y, rot) { g.translate(x || 0, y || 0); g.scale(z, z); if (rot) g.rotate(rot); }
    function duo() { return tall ? { u: [0, -VH * 0.21], c: [0, VH * 0.2], S: VW * 0.21, R: VW * 0.15 } : { u: [VW * 0.265, -36], c: [-VW * 0.27, 6], S: 138, R: 92 }; }
    /** Sahne noktasını gölgelendirici koordinatına çevirir */
    function uv(x, y) { var m = g.getTransform(); return [(m.a * x + m.c * y + m.e) / W, 1 - (m.b * x + m.d * y + m.f) / H]; }
    /** Yumuşak kopya: yarıya indirip geri büyütür (canvas filter her tarayıcıda yok) */
    function soft(src, n) {
      var a = src, i, w = src.width, h = src.height, q, x;
      for (i = 0; i < n * 2; i++) { var up = i >= n; w = up ? w * 2 : w / 2; h = up ? h * 2 : h / 2; q = mk(Math.max(2, Math.round(w)), Math.max(2, Math.round(h))); x = q.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, q.width, q.height); a = q; }
      return a;
    }
    /** Sitenin kartları: 2. sahnede enkaz, 11. sahnede yerine oturan portföy */
    var CARDS = null;
    function cards() {
      if (CARDS) return CARDS;
      return (CARDS = [
        [L({ tr: 'Projeler', en: 'Projects' }), 'Amiral Defence'], ['CS SAVUNMA', 'IPC/WHMA-A-620'], [L({ tr: 'Kablodan Koda', en: 'From Cable to Code' }), '01 02 03 04'], ['UDEA', 'cobot · PCB · AOI'], ['Siber Vatan', '2027'],
        ['CallahanOS', 'callahan@callahanos:~$'], ['Doğukan Özkan', '// callahan.exe'], ['TÜBİTAK 2209-A', L({ tr: 'Akıllı Baston', en: 'Smart Cane' })], [L({ tr: 'İletişim', en: 'Contact' }), '[ ............ ]'], ['AWS', 'EC2 · S3']
      ].map(function (d) {
        var c = mk(260, 150), x = c.getContext('2d');
        x.fillStyle = '#10151c'; x.fillRect(0, 0, 260, 150); x.strokeStyle = '#3a4554'; x.lineWidth = 2; x.strokeRect(1, 1, 258, 148); x.fillStyle = '#e5233a'; x.fillRect(16, 18, 42, 4);
        x.fillStyle = '#e8edf4'; x.font = '700 26px ' + SANS; x.fillText(d[0], 16, 58, 228); x.fillStyle = '#94a3b8'; x.font = '15px ' + MONO; x.fillText(d[1], 16, 84); x.fillStyle = '#27303c'; for (var i = 0; i < 3; i++) x.fillRect(16, 100 + i * 13, 200 - i * 46, 6);
        return c;
      }));
    }

    /* ---------- 1 · Çöküş (0-10.5): cam kırılır, pencereler menteşesinden sarkıp düşer ---------- */
    function s01(t, D, uT) {
      var i, hit = function (t0, end) { return t < t0 ? 0 : 0.16 + 0.12 * out3((t - t0) / 0.2) + end * Math.pow(sat((t - t0) / (10.45 - t0)), 1.7); };
      g.fillStyle = rgba('2,3,5', 0.72 * ss(4, 10.2, t)); g.fillRect(-VW, -VH, VW * 2, VH * 2);
      var ey = win(t, 6.1, 10.5, 1, 0.05); if (ey > 0) zifir(t, 0, 10, Math.min(VH * 0.34, VW * 0.3), { body: 0, pow: ey, eyes: ey, talk: uT, wide: 1 });
      var M = L({
        tr: ['callahan.exe yanıt vermiyor', 'index.html okunamadı', 'S3: erişim reddedildi', 'Yetkisiz süreç: zifir', 'CAL bağlantısı kesiliyor', 'ÇEKİRDEK PANİĞİ 0x07BE', 'root erişimi alındı'],
        en: ['callahan.exe is not responding', 'index.html unreadable', 'S3: access denied', 'Unauthorised process: zifir', 'CAL link dropping', 'KERNEL PANIC 0x07BE', 'root access granted']
      });
      for (i = 0; i < 7; i++) {
        var ta = 2.6 + i * 0.95, k = t - ta; if (k < 0) continue;
        var w = Math.min(300, VW * 0.5), sx = (i % 2 ? 1 : -1) * (0.1 + 0.13 * (i % 3)) * VW, x0 = clamp(sx, -(VW - w) / 2 + 8, (VW - w) / 2 - 8), y0 = (rnd(i + 80) - 0.5) * (VH - 250);
        // sağ üst köşe koptuktan sonra sol üst köşeden sallanır, sonra düşer
        var sw = Math.max(0, k - 0.7), an = sw > 0 ? 1.25 * (1 - Math.exp(-sw * 1.5) * Math.cos(sw * 5.2)) : 0, fall = Math.max(0, k - 2.1 - rnd(i) * 0.6);
        g.save(); g.translate(x0 - w / 2 + fall * 30, y0 - 44 + 900 * fall * fall); g.rotate(an + fall * 1.5); g.globalAlpha = sat(k * 8);
        g.fillStyle = 'rgb(13,16,21)'; g.fillRect(0, 0, w, 88); g.strokeStyle = 'rgb(92,104,120)'; g.lineWidth = 1.2; g.strokeRect(0, 0, w, 88); g.fillStyle = 'rgb(198,206,216)'; g.fillRect(0, 0, w, 20);
        text(L({ tr: 'KRİTİK HATA', en: 'CRITICAL ERROR' }), 9, 11, 11, '10,12,16', 1, MONO, 'left', 700); text(M[i], 14, 46, Math.min(14, w / 20), WH, 1, MONO, 'left'); text('pid 1982 · 0x07BE', 14, 69, 11, '130,142,160', 1, MONO, 'left'); g.restore();
      }
      g.globalAlpha = 1;
      fx.sh = 'glass'; fx.P = [0.63, 0.62, hit(2.4, 0.5), ss(2.4, 9.5, t)]; fx.Q = [0.27, 0.40, hit(5, 0.8), 0]; fx.R = [0.5, 0.5, hit(7.6, 1.5), 0]; fx.bar = 0;
    }

    /* ---------- 2 · Yokluk (10.5-22): enkaz, alan derinliğiyle yavaşça uzaklaşır ---------- */
    var WRK = null;
    function wreck() {
      if (WRK) return WRK; WRK = [];
      for (var i = 0; i < 20; i++) {
        var c = mk(320, 320), x = c.getContext('2d'), P = [], N = 4 + i % 3, j; for (j = 0; j < N; j++) { var a = (j + rnd(i * 9 + j) * 0.7) / N * TAU, r = 62 + rnd(i * 5 + j * 3) * 62; P.push([160 + Math.cos(a) * r, 160 + Math.sin(a) * r]); }
        x.beginPath(); P.forEach(function (p, q) { x[q ? 'lineTo' : 'moveTo'](p[0], p[1]); }); x.closePath(); x.save(); x.clip(); x.fillStyle = '#0d1218'; x.fillRect(0, 0, 320, 320); x.translate(160, 160); x.rotate((rnd(i) - 0.5) * 0.9); x.drawImage(cards()[i % 10], -150 + (rnd(i + 2) - 0.5) * 60, -86, 300, 172); x.restore();
        x.strokeStyle = 'rgba(205,218,232,.75)'; x.lineWidth = 1.6; x.stroke(); WRK.push([c, soft(c, 2), soft(c, 3), soft(c, 4)]);
      }
      return WRK;
    }
    function s02(t, D, uT) {
      var a = t - 10.5, Lz = [], i, T = wreck(), foc = lerp(620, 2300, ss(13, 21, t)), drift = 1 - Math.exp(-a * 1.05), N = calm ? 50 : 96;
      g.fillStyle = '#000'; g.fillRect(-VW, -VH, VW * 2, VH * 2); g.rotate(a * 0.006);
      for (i = 0; i < N; i++) {
        var near = i % 9 === 0, z = 560 + rnd(i) * 220 + (near ? -drift * (260 + rnd(i + 1) * 200) + a * 42 : drift * (250 + Math.pow(rnd(i + 1), 1.4) * 2900) + a * (30 + rnd(i + 2) * 50));
        Lz.push([Math.max(90, z), i]);
      }
      Lz.sort(function (p, q) { return q[0] - p[0]; });
      Lz.forEach(function (q) {
        var j = q[0], n = q[1], f = 660 / j, sp = 1 + drift * (0.5 + rnd(n + 3) * 1.5), X = (rnd(n + 11) - 0.5) * VW * sp, Y = (rnd(n + 23) - 0.5) * VH * sp + a * a * 0.12, r = n % 9 === 0 ? 0.3 : 1;
        // gerçek 3B dönüş: levhanın iki ekseni perspektifle ekrana iner
        var ax = rnd(n + 31) * TAU + (rnd(n + 5) - 0.5) * (drift * 5 + a * 0.16) * r, ay = (rnd(n + 7) - 0.5) * (drift * 6 + a * 0.2), az = (rnd(n + 9) - 0.5) * (drift * 4 + a * 0.12), ca = Math.cos(ax * drift), sa = Math.sin(ax * drift), cb = Math.cos(ay), sb = Math.sin(ay), cc = Math.cos(az), sc = Math.sin(az);
        var s = f * (0.55 + rnd(n + 13) * 0.75), lit = 0.35 + 0.65 * Math.abs(ca * cb), blur = Math.abs(660 / j - 660 / foc) * 5.2, lv = clamp(blur, 0, 2.999), k = Math.floor(lv), im = T[n % 20];
        var al = lit * Math.exp(-j / 5200) * 2.1 * (1 + uT * 0.8) * ss(22, 20.6, t) * ss(90, 200, j); if (al < 0.01) return;
        g.save(); g.translate(X * f, Y * f); g.transform(cb * cc * s, (ca * sc + sa * sb * cc) * s, -cb * sc * s, (ca * cc - sa * sb * sc) * s, 0, 0);
        g.globalAlpha = Math.min(1, al * (1 - (lv - k) * 0.999)); g.drawImage(im[k], -160, -160, 320, 320); if (lv > k) { g.globalAlpha = Math.min(1, al * (lv - k)); g.drawImage(im[k + 1], -160, -160, 320, 320); } g.restore();
      });
      g.globalAlpha = 1;
      var m1 = L({ tr: 'BAĞLANTI KOPTU', en: 'CONNECTION LOST' }); if (t > 12.9) text(m1.slice(0, Math.floor(sat((t - 13.3) / 1.1) * m1.length)) + ((t * 1.6) % 1 < 0.55 ? '▌' : ' '), 0, 0, 20, '165,175,190', 1 - ss(16.2, 17.1, t));
      fx.sh = 'cold'; fx.P = [(calm ? 0.12 : 0.7) * Math.exp(-a * 7), 0.12, 0, 0]; fx.bl = 0.35;
    }

    /* ---------- 3 · ZİFİR'in doğuşu (22-42.6): manyetik alan çizgilerinde birleşen üçgenler ---------- */
    var PER = [[0, -1.25], [1.08, 0.625], [-1.08, 0.625]];
    function rim(u) { u = (u % 1 + 1) % 1 * 3; var i = Math.floor(u), k = u - i, A = PER[i], B = PER[(i + 1) % 3]; return [lerp(A[0], B[0], k), lerp(A[1], B[1], k)]; }
    function fieldPt(j, e, S) { var T = rim((j + 0.5) / 48), a0 = Math.atan2(T[1], T[0]), r0 = Math.hypot(T[0], T[1]) * S, q = 1 - e, A = a0 + (T[0] >= 0 ? 1 : -1) * Math.pow(q, 1.15) * 2.3, r = r0 + Math.pow(q, 1.5) * (VW * 0.2 + VW * 0.42 * Math.abs(Math.cos(A))); return [Math.cos(A) * r, Math.sin(A) * r]; }
    function s03(t, D, uT, cT, big) {
      var cut = t >= 34.2, S = cut ? big : big * 0.86, y0 = tall ? -30 : cut ? 4 : -24, i, j, p = ss(24.5, 31, t);
      if (cut) push(1.42 + (t - 34.2) * 0.03, 0, 0, 0.02 * Math.sin(t * 0.4)); else push(1.18 - 0.16 * ss(22, 31, t));
      var hub = uv(0, y0), rad = S * U * g.getTransform().a / U / H;
      g.save(); g.translate(0, y0); g.globalCompositeOperation = 'lighter';
      // alan çizgileri: iki kutuptan çıkıp kapanan halkalar
      for (i = 1; i <= 7; i++) for (j = -1; j <= 1; j += 2) {
        var P = [], R0 = S * (0.9 + i * 0.52); for (var q = 0; q <= 40; q++) { var th = q / 40 * Math.PI, rr = R0 * Math.pow(Math.sin(th), 2); P.push([j * rr * Math.sin(th) * 1.25, -rr * Math.cos(th) * 1.1 - S * 1.05 * Math.cos(th) * (1 - Math.sin(th))]); }
        g.setLineDash([S * 0.5, S * 0.16]); g.lineDashOffset = -t * S * 0.22 * j; line(P, AM, 1.1, (0.10 + uT * 0.22) * ss(22.4 + i * 0.35, 24.4 + i * 0.35, t)); g.setLineDash([]);
      }
      if (t < 32) for (i = 0; i < 48; i++) { var F = []; for (q = 0; q <= 22; q++) F.push(fieldPt(i, q / 22, S)); line(F, '255,140,70', 0.8, 0.17 * win(t, 22 + rnd(i), 31.5, 0.8, 1.5)); }
      g.globalCompositeOperation = 'source-over';
      // keskin üçgenler çizgi boyunca akar, kenara oturur
      if (t < 32) for (i = 0; i < 240; i++) {
        var e = sat((t - 22.1 - rnd(i + 4) * 4.2) / (2.6 + rnd(i + 6) * 1.6)); if (e <= 0) continue; e = e * e * (3 - 2 * e);
        var A = fieldPt(i % 48, e, S), B = fieldPt(i % 48, Math.min(1.0, e + 0.012), S), an = e > 0.985 ? Math.atan2(A[1], A[0]) + Math.PI : Math.atan2(B[1] - A[1], B[0] - A[0]), l = S * (0.05 + 0.13 * Math.pow(rnd(i + 8), 2)) * (1 + (1 - e) * 1.4), wd = l * 0.2, al = sat(e * 9) * (1 - ss(29.6, 32, t));
        var ux = Math.cos(an), uy = Math.sin(an); g.globalAlpha = al; poly([[A[0] + ux * l, A[1] + uy * l], [A[0] - ux * l * 0.5 - uy * wd, A[1] - uy * l * 0.5 + ux * wd], [A[0] - ux * l * 0.5 + uy * wd, A[1] - uy * l * 0.5 - ux * wd]]);
        g.fillStyle = i % 5 ? '#0a0605' : rgba(AM, 0.85); g.fill(); g.strokeStyle = rgba(i % 7 ? AM : '255,225,190', 0.95); g.lineWidth = 1; g.stroke(); g.globalAlpha = 1;
      }
      g.restore();
      zifir(t, 0, y0, S, { asm: p, yaw: cut ? -0.36 + (t - 34.2) * 0.05 : 0.4 * Math.cos((t - 22) * 0.24), pitch: 0.08, talk: uT, pow: 0.4 + 0.6 * p, eyes: ss(23, 24.2, t) * (0.72 + 0.28 * p + uT * 0.2), wide: t < 31 });
      fx.sh = 'heat'; fx.P = [hub[0], hub[1], rad * (cut ? 1.0 : 1.25), 0.55 + 0.45 * ss(24, 31, t) + uT * 0.25]; fx.Q = [ss(23, 31, t), 0, 0, 0]; fx.fd = ss(22, 23, t) * (1 - ss(41.9, 42.6, t));
    }

    /* ---------- 4 · CAL'ın dönüşü (42.6-57.2): diyafram ve tek dalga ---------- */
    function s04(t, D, uT, cT) {
      var R = tall ? VW * 0.29 : 172, y0 = tall ? 0 : -14, op = ss(47.9, 49, t) * (1 - 0.9 * win(t, 53.5, 53.8, 0.12, 0.12));
      push(1.16 - 0.14 * ss(43, 49, t) + 0.10 * ss(50, 57, t)); var m = uv(0, y0);
      cal(t, 0, y0, R, { asm: ss(43.2, 47.6, t), open: 0.03 + 0.97 * op, pow: 0.45 * ss(43, 46, t) + 0.55 * op, talk: cT, spin: 1, look: [Math.sin(t * 0.7) * 0.3 * op, Math.sin(t * 0.43) * 0.18 * op] });
      var ap = 0.02 + 0.2 * ss(42.7, 43.6, t) + 0.13 * ss(44.4, 45.1, t) + 0.16 * ss(46.3, 46.9, t) + 0.49 * ss(48.0, 49.1, t);
      fx.sh = 'iris'; fx.P = [ap >= 0.999 ? 1 : ap, 0.045 * (1 - ss(44.5, 48.9, t)), t < 49.2 ? -1 : 0.02 + 1.35 * Math.pow(sat((t - 49.2) / 2.6), 0.8), 0]; fx.Q = [m[0], m[1], 0, 0]; fx.fd = ss(42.6, 42.9, t) * (1 - ss(56.7, 57.2, t)); if (t > 52) fx.P[2] = 3;
    }

    /* ---------- 5 · Yüzleşme (57.2-72): kaydırmalı odak ---------- */
    function s05(t, D, uT, cT) {
      var i, k = t - 57.2, zx = tall ? 0 : VW * 0.235, zy = tall ? -VH * 0.2 : -34, cx = tall ? 0 : -VW * 0.255, cy = tall ? VH * 0.17 : 22, S = tall ? VW * 0.25 : 176, R = tall ? VW * 0.17 : 104;
      // odak: 1 ZİFİR, 0 CAL
      var fc = 1 - ss(61.95, 62.3, t) + ss(67.65, 67.95, t), both = ss(70.5, 71.8, t);
      g.fillStyle = '#030407'; g.fillRect(-VW, -VH, VW * 2, VH * 2);
      push(1.05 + 0.10 * Math.sin(k / 14.8 * Math.PI) + 0.12 * win(t, 67.7, 71, 0.8, 1.2), (tall ? 0 : lerp(40, -44, fc)) * (1 - both), tall ? lerp(-40, 40, fc) * (1 - both) : 0);
      glow(zx, zy + 40, S * 3.1, AM, 0.20); glow(cx, cy + 30, R * 4.2, CY, 0.17);
      // uzak ışıklar: odak dışında bokeh olur
      for (i = 0; i < 120; i++) { var row = i % 6, lx = (rnd(i) - 0.5) * VW * 1.25, ly = -VH * 0.36 + row * VH * 0.115 + rnd(i + 3) * 14, side = tall ? ly > 0 : lx < 0, al = (0.25 + 0.75 * rnd(i + 7)) * (0.75 + 0.25 * Math.sin(t * (0.6 + rnd(i)) + i)); g.fillStyle = rgba(rnd(i + 9) > 0.86 ? WH : side ? CY : AM, al * 0.9); g.fillRect(lx, ly, 3.2, rnd(i + 5) > 0.7 ? 9 : 3.2); }
      var fy = tall ? VH * 0.36 : 208, G = g.createLinearGradient(0, fy, 0, VH * 0.6); G.addColorStop(0, 'rgba(20,24,30,1)'); G.addColorStop(1, 'rgba(3,4,6,1)'); g.fillStyle = G; g.fillRect(-VW, fy, VW * 2, VH); g.fillStyle = 'rgba(170,185,205,.28)'; g.fillRect(-VW, fy, VW * 2, 1);
      for (i = 0; i < 60; i++) { var rx = (rnd(i + 70) - 0.5) * VW * 1.2; g.fillStyle = rgba((tall ? i % 2 : rx < 0) ? CY : AM, 0.05 + 0.10 * rnd(i + 71)); g.fillRect(rx, fy + 4 + rnd(i + 72) * 50, 2.5, 16 + rnd(i + 73) * 46); }
      // ordu ZİFİR'in arkasında dizilir
      for (i = 0; i < 13; i++) { var wx = zx + (i - 6) * (tall ? VW * 0.075 : 62) + (rnd(i) - 0.5) * 24; if (!tall && wx < 20) continue; wraith(wx, fy + 14 + (i % 3) * 14, (tall ? 300 : 330) + (i % 3) * 46 + rnd(i + 2) * 40, i + 3, t, 0.92 * ss(57.4 + rnd(i) * 1.6, 59 + rnd(i) * 1.6, t)); }
      zifir(t, zx, zy, S, { yaw: tall ? 0.1 : -0.5, pitch: 0.06, talk: uT });
      cal(t, cx, cy, R, { talk: cT, look: tall ? [0, -0.7] : [0.8, -0.12], spin: 1 });
      fx.sh = 'rack'; fx.P = [0.030 * fc * (1 - both), 0.034 * (1 - fc) * (1 - both), tall ? 1 : 0, 0.5]; fx.fd = ss(57.2, 57.7, t); fx.bl = 0.55;
    }

    /* ---------- 6 · Savaş (72-96): altıgen matris ile akışkan duman ---------- */
    function s06(t, D, uT, cT, big) {
      var i, F, sm = 1, hxg = 1, c = D.c, u = D.u, hit = 0, m;
      if (t < 79.4) F = lerp(lerp(0.62, 0.34, ss(72, 75.6, t)), 0.56, ss(77.2, 79, t));
      else if (t < 83.6) F = 0.86 - 0.10 * ss(79.4, 83.6, t); else if (t < 87.4) F = 0.13 + 0.05 * Math.sin(t * 1.4); else if (t < 90.8) F = 0.88; else F = lerp(0.52, 0.02, Math.pow(sat((t - 91.2) / 4.8), 1.5));
      if (t < 79.4 || t >= 90.8) {
        push(1.02 + 0.012 * (t % 9)); m = uv(c[0], c[1]); zifir(t, u[0], u[1], D.S, { yaw: tall ? 0 : -0.55, pitch: 0.06, talk: uT, wide: 1 }); cal(t, c[0], c[1], D.R, { talk: cT, look: tall ? [0, -0.8] : [0.85, -0.1], spin: 1.6, dmg: ss(93.8, 96, t) * 0.7 });
        hxg = t < 79.4 ? 0.30 + 0.70 * ss(76.8, 78.2, t) : 1 - 0.75 * ss(92.5, 95.8, t); sm = t < 79.4 ? 0.7 + 0.3 * ss(72, 73.5, t) : 1 + 0.35 * ss(91, 95, t); hit = 0.5 * win(t, 94.6, 96, 1, 0.05);
      } else if (t < 83.6) { // CAL doğrular: her hücre bir iddiayı sınar
        push(1.08 + (t - 79.4) * 0.02); m = uv(tall ? 0 : -VW * 0.13, tall ? VH * 0.06 : -6); cal(t, tall ? 0 : -VW * 0.13, tall ? VH * 0.06 : -6, tall ? VW * 0.27 : 158, { talk: cT, look: [0.5 + 0.2 * noise(t * 2), 0.2 * noise(t * 2 + 5)], spin: 2 });
        for (i = 0; i < 6; i++) { var ok = ss(80.2 + i * 0.45, 80.35 + i * 0.45, t), vx = tall ? -VW * 0.4 : VW * 0.12, vy = tall ? -VH * 0.25 + i * 34 : -150 + i * 40; text(L({ tr: 'İDDİA ', en: 'CLAIM ' }) + (i + 1), vx, vy, 15, '150,200,215', win(t, 79.8 + i * 0.3, 83.6, 0.2, 0.3), MONO, 'left'); text(i % 3 === 1 ? L({ tr: 'KANITSIZ', en: 'UNPROVEN' }) : L({ tr: 'ÇÜRÜTÜLDÜ', en: 'REFUTED' }), vx + 105, vy, 15, i % 3 === 1 ? '255,180,110' : CY, ok * (1 - ss(83.3, 83.6, t)), MONO, 'left', 700); }
      } else if (t < 87.4) { push(1.3 + (t - 83.6) * 0.04, tall ? 0 : VW * 0.05); m = [0.02, 0.5]; zifir(t, 0, tall ? 0 : -6, big * 0.98, { yaw: 0.45 - (t - 83.6) * 0.09, pitch: 0.1, talk: uT, wide: 1 }); }
      else { // yedi hamle, yedi aynı iz
        push(1.05 + (t - 87.4) * 0.02); var qx = tall ? 0 : -VW * 0.24, qy = tall ? VH * 0.14 : -8; m = uv(qx, qy); cal(t, qx, qy, tall ? VW * 0.22 : 122, { talk: cT, look: tall ? [0, -0.6] : [0.7, -0.05], spin: 2 });
        for (i = 0; i < 7; i++) { var a7 = ss(88.9 + i * 0.26, 89.05 + i * 0.26, t), s7 = tall ? VW * 0.052 : 34, x7 = tall ? (i - 3) * VW * 0.125 : -8 + i * 72, y7 = tall ? -VH * 0.17 : -8; if (a7 <= 0) continue; line([[x7, y7 - s7 * 1.25], [x7 + s7 * 1.08, y7 + s7 * 0.625], [x7 - s7 * 1.08, y7 + s7 * 0.625], [x7, y7 - s7 * 1.25]], AM, 2, a7); line([[x7 - s7 * 0.45, y7], [x7, y7 - s7 * 0.3], [x7 + s7 * 0.45, y7], [x7, y7 + s7 * 0.25], [x7 - s7 * 0.45, y7]], AM, 1.3, a7); text('#' + (i + 1), x7, y7 + s7 + 16, 13, CY, a7, MONO, 'center', 700); }
        text(L({ tr: 'EŞLEŞME: %100', en: 'MATCH: 100%' }), tall ? 0 : 208, tall ? -VH * 0.17 + 80 : 66, 15, CY, ss(90.1, 90.3, t), MONO, 'center', 700);
      }
      fx.sh = 'war'; fx.P = [F, tall ? 1 : 0, sm, hxg]; fx.Q = [m[0], m[1], hit, t < 79.4 || t >= 90.8 ? 1 : 0]; fx.fd = ss(72, 72.4, t); fx.bl = 0.6;
    }

    /* ---------- 7 · Yenilgi (96-112): görüş daralır, kare hızı düşer ---------- */
    var FPS = [[96, 24], [97.5, 15], [100.5, 10], [103.5, 7], [106.5, 5], [109, 3]];
    function stutter(t) { var s = FPS[0]; FPS.forEach(function (q) { if (t >= q[0]) s = q; }); return calm ? t : s[0] + Math.floor((t - s[0]) * s[1] + 1e-6) / s[1]; }
    function s07(t0, D, uT, cT, big) {
      var t = stutter(t0), i, foc; uT = talk('ZİFİR', t);
      if (t < 100.5) { // dışarıdan: CAL sönerek çöker
        var f = out3((t - 96) / 4); push(1.04 + (t - 96) * 0.02); zifir(t, D.u[0], D.u[1], D.S * 1.1, { yaw: tall ? 0 : -0.6, pitch: 0.1, talk: uT }); cal(t, D.c[0] - f * 30, D.c[1] + f * (tall ? 50 : 96), D.R, { dmg: 1, pow: 1 - 0.75 * f, open: 1 - 0.6 * f, look: [-0.3, 0.5], spin: 0.4 }); foc = [0.5, 0.5];
      } else { // CAL'ın gözünden: üstüne eğilen ZİFİR ve yaklaşan ordusu
        var k = t - 100.5, dr = tall ? 0.6 : 1; push(1 + k * 0.02, 0, k * 2, -0.05 + 0.02 * noise(t * 0.7));
        var W2 = []; for (i = 0; i < 24; i++) W2.push([1500 - i * 52 - Math.max(0, k) * (40 + rnd(i) * 45), i]); W2.sort(function (a, b) { return b[0] - a[0]; });
        W2.forEach(function (q) { var z = Math.max(330, q[0]), j = q[1], f2 = 660 / z, sd = j % 2 ? 1 : -1; wraith(sd * (190 + rnd(j + 4) * 560) * f2 * dr, 330 * f2 + 40, (470 + rnd(j + 6) * 180) * f2, j + 1, t, 0.95 * ss(1500, 1150, z)); });
        zifir(t, 0, tall ? -VH * 0.08 : -40, big * (0.88 + k * 0.012), { yaw: 0.1 * Math.sin(t * 0.5), pitch: 0.3, talk: uT }); foc = uv(0, tall ? -VH * 0.06 : -26);
        // kendi merceğindeki çatlak
        for (i = 0; i < 5; i++) { var a = 0.5 + i * 1.3, P = [[VW * 0.19, VH * 0.17]]; for (var j = 1; j < 8; j++) { a += (rnd(i * 7 + j) - 0.5) * 0.8; P.push([P[j - 1][0] + Math.cos(a) * 62, P[j - 1][1] + Math.sin(a) * 62]); } line(P, '205,218,232', 1.1, 0.4); }
        text(L({ tr: 'CAL ÇEKİRDEK  %', en: 'CAL CORE  %' }) + Math.max(3, Math.round(41 * Math.exp(-k * 0.7))), 0, tall ? VH * 0.23 : 176, 15, '190,205,220', 0.75 * (1 - ss(110, 111, t)), MONO);
      }
      fx.sh = 'tunnelVision'; fx.P = [lerp(lerp(1.25, 0.72, ss(96, 101, t)), 0.0, Math.pow(sat((t - 101) / 10.9), 1.5)), 0.35 + 0.5 * ss(98, 110, t), 0.9, 0]; fx.Q = [foc[0], foc[1], 0, 0]; fx.time = t; fx.gr = 0.07; fx.bl = 0.45;
    }

    /* ---------- 8 · Kablodan koda (112-126): devre yolları, 5000 V'ta Lichtenberg dalları ---------- */
    var PCB = null, LICH = {};
    function board() {
      if (PCB) return PCB; PCB = { tr: [], ic: [] }; var i, ey = tall ? -VH * 0.06 : -40, R = tall ? VW * 0.25 : 138, bot = VH * 0.62;
      for (i = 0; i < 18; i++) { // CAL'a bağlanan hatlar
        var u = (i + 0.5) / 18 * 2 - 1, tx = u * R * 0.97, ty = ey + Math.sqrt(Math.max(0, R * R - tx * tx)), sx = u * VW * 0.40 + (rnd(i) - 0.5) * 10, dx = Math.abs(sx - tx), y2 = ty + 26 + (1 - Math.abs(u)) * 46, y1 = Math.min(bot, y2 + dx); if (y2 + dx > bot) sx = tx + (sx > tx ? 1 : -1) * (bot - y2);
        PCB.tr.push({ P: [[sx, bot + 40], [sx, y1], [tx, y2], [tx, ty]], w: i % 4 === 0 ? 7 : 4, d: rnd(i + 3) * 0.25, main: 1 });
      }
      for (i = 0; i < 30; i++) { // çevredeki hatlar
        var s = i % 2 ? 1 : -1, x = s * (R * 1.25 + rnd(i + 20) * (VW * 0.5 - R * 1.1)), P = [[x, bot + 40]], y = bot; for (var j = 0; j < 4; j++) { y -= 40 + rnd(i * 5 + j) * 120; P.push([x, y]); var st = (rnd(i * 7 + j) - 0.4) * s * 60; x += st; y -= Math.abs(st); P.push([x, y]); }
        PCB.tr.push({ P: P, w: 2.4 + rnd(i + 5) * 2, d: rnd(i + 9) * 0.5, main: 0 });
      }
      [[-0.37, 0.24, 'U1  MCU'], [0.37, 0.25, 'U2  CAL'], [-0.40, 0.0, 'K1'], [0.40, -0.02, 'J1  24AWG']].forEach(function (q, n) { PCB.ic.push([q[0] * VW, q[1] * VH, tall ? 58 : 104, tall ? 40 : 58, q[2], n]); });
      PCB.tr.forEach(function (T) { var l = 0; T.L = [0]; for (var j = 1; j < T.P.length; j++) { l += Math.hypot(T.P[j][0] - T.P[j - 1][0], T.P[j][1] - T.P[j - 1][1]); T.L.push(l); } });
      return PCB;
    }
    function upto(T, k) { var d = k * T.L[T.L.length - 1], O = [T.P[0]]; for (var j = 1; j < T.P.length; j++) { if (T.L[j] <= d) { O.push(T.P[j]); continue; } var q = (d - T.L[j - 1]) / (T.L[j] - T.L[j - 1]); O.push([lerp(T.P[j - 1][0], T.P[j][0], q), lerp(T.P[j - 1][1], T.P[j][1], q)]); break; } return O; }
    /** Lichtenberg ağacı: dallandıkça incelen, kökten uca büyüyen yollar */
    function lichten(seed, R) {
      var key = seed % 24; if (LICH[key]) return LICH[key]; var S = [], n = key * 997;
      (function grow(x, y, a, len, dep, at) { if (dep > 6 || S.length > 700) return; var k = 3 + Math.floor(rnd(++n) * 3); for (var i = 0; i < k; i++) { var a2 = a + (rnd(++n) - 0.5) * 0.95, x2 = x + Math.cos(a2) * len / k, y2 = y + Math.sin(a2) * len / k; S.push([x, y, x2, y2, dep, at + i / k]); x = x2; y = y2; if (rnd(++n) > 0.42) grow(x, y, a2 + (rnd(++n) > 0.5 ? 1 : -1) * (0.35 + rnd(++n) * 0.6), len * 0.66, dep + 1, at + i / k + 0.2); } grow(x, y, a, len * 0.72, dep + 1, at + 1); })(0, 0, 0, R, 0, 0);
      return (LICH[key] = S);
    }
    function s08(t, D, uT, cT) {
      var B = board(), i, R = tall ? VW * 0.25 : 138, ey = tall ? -VH * 0.06 : -40, up = ss(116.2, 121.4, t), cg = ss(121.6, 125.8, t), wake = ss(112.6, 115, t);
      var hz = calm ? 0 : cg * 1.8; push(1.10 - 0.06 * ss(116, 121, t) + 0.09 * ss(122, 126, t), noise(t * 13) * hz, lerp(-70, 6, ss(114.5, 121, t)) + noise(t * 13 + 50) * hz); var m = uv(0, ey);
      g.lineJoin = 'round'; g.lineCap = 'round';
      B.tr.forEach(function (T, n) {
        var k = T.main ? out3((up - T.d) / (1 - T.d) * 1.15) : ss(T.d, T.d + 0.5, up); if (k <= 0) return; var P = upto(T, k), e = P[P.length - 1];
        line(P, '6,26,28', T.w + 5, 0.9); line(P, '150,78,38', T.w, 1); line(P, CU, T.w * 0.45, 0.95);
        if (k < 0.995) { g.fillStyle = rgba(WH, 0.95); g.fillRect(e[0] - 2, e[1] - 2, 4, 4); } else { g.beginPath(); g.arc(e[0], e[1], T.w * 0.95 + 2.5, 0, TAU); g.fillStyle = 'rgb(205,128,72)'; g.fill(); g.beginPath(); g.arc(e[0], e[1], T.w * 0.4 + 0.6, 0, TAU); g.fillStyle = '#03090a'; g.fill(); }
        if (k > 0.99) for (var j = 0; j < 2; j++) { var q = (t * (0.45 + cg * 0.9) + rnd(n + j * 9)) % 1, w = upto(T, q), h2 = w[w.length - 1]; g.fillStyle = rgba(T.main ? CY : '255,214,170', 0.95); g.fillRect(h2[0] - 2.6, h2[1] - 2.6, 5.2, 5.2); }
      });
      B.ic.forEach(function (q) { var k = ss(117 + q[5] * 0.5, 118.4 + q[5] * 0.5, t); if (k <= 0) return; g.fillStyle = 'rgba(5,14,17,' + (0.94 * k).toFixed(2) + ')'; g.fillRect(q[0] - q[2] / 2, q[1] - q[3] / 2, q[2], q[3]); g.strokeStyle = 'rgba(214,226,232,' + (0.65 * k).toFixed(2) + ')'; g.lineWidth = 1.4; g.setLineDash([k * 330, 400]); g.strokeRect(q[0] - q[2] / 2, q[1] - q[3] / 2, q[2], q[3]); g.setLineDash([]); for (var j = 0; j < 7; j++) [-1, 1].forEach(function (s) { g.fillStyle = rgba(CU, 0.85 * sat(k * 7 - j)); g.fillRect(q[0] - q[2] / 2 + (j + 0.5) * q[2] / 7 - 2, q[1] + s * (q[3] / 2 + 5) - 5, 4, 10); }); text(q[4], q[0], q[1], tall ? 9 : 12, '214,226,232', 0.8 * k); });
      if (cg > 0.12) { // ark: her saniye üç kez yeni ağaç
        var sd = Math.floor(t * (calm ? 1 : 3)); g.globalCompositeOperation = 'lighter';
        for (i = 0; i < 6; i++) { var T = lichten(sd * 6 + i, R * 1.7), gr = ((t * (calm ? 1 : 3)) % 1), a = i / 6 * TAU + 0.4 + (rnd(sd + i) - 0.5) * 0.7, reach = (0.6 + 3.4 * sat(gr * 2.4)) * (0.35 + 0.65 * cg), fd = (1 - ss(0.55, 1, gr)) * cg; g.save(); g.translate(Math.cos(a) * R * 0.98, ey + Math.sin(a) * R * 0.98); g.rotate(a);
          [[5.5, '98,48,255', 0.20], [2.1, '150,105,255', 0.65], [0.8, '236,228,255', 0.95]].forEach(function (Lr) { for (var dp = 0; dp < 7; dp++) { g.beginPath(); var any = 0; T.forEach(function (s) { if (s[4] === dp && s[5] < reach) { g.moveTo(s[0], s[1]); g.lineTo(s[2], s[3]); any = 1; } }); if (!any) continue; g.strokeStyle = rgba(Lr[1], Lr[2] * fd * (1 - dp * 0.09)); g.lineWidth = Lr[0] * (1 - dp * 0.12); g.stroke(); } }); g.restore(); }
        g.globalCompositeOperation = 'source-over';
      }
      cal(t, 0, ey, R, { dmg: 1 - ss(118.5, 122, t), pow: 0.25 + 0.3 * wake + 0.45 * up, open: 0.4 + 0.6 * wake * (0.6 + 0.4 * up), talk: cT, charge: cg, spin: 0.5 + up + cg * 2, look: [0, 0.35 * win(t, 115.8, 120, 0.6, 1.5)] });
      [['CONTINUITY', 'OK'], ['ESD', 'OK'], ['IPC/WHMA-A-620', 'PASS'], ['DMC CRIMP', 'PASS']].forEach(function (r, n) { var a3 = win(t, 118 + n * 0.75, 125.6, 0.3, 0.4), lx = tall ? -VW * 0.42 : -VW * 0.42, ly = (tall ? -VH * 0.36 : -190) + n * 24; text(r[0], lx, ly, 14, '190,205,212', a3, MONO, 'left'); text(r[1], lx + 150, ly, 14, CU, a3, MONO, 'left', 700); });
      if (cg > 0) { var vx = tall ? VW * 0.12 : VW * 0.27, vy = tall ? -VH * 0.36 : -190; text('HIPOT', vx, vy, 13, '190,205,212', 1, MONO, 'left'); text(Math.round(cg * 5000) + ' V', vx, vy + 30, 34, cg > 0.98 ? '190,165,255' : WH, 1, MONO, 'left', 700); g.fillStyle = 'rgba(190,205,212,.2)'; g.fillRect(vx, vy + 54, 150, 3); g.fillStyle = 'rgb(160,120,255)'; g.fillRect(vx, vy + 54, 150 * cg, 3); }
      fx.sh = 'board'; fx.P = [-0.1 + 1.25 * ((t - 116.2) / 3.2 % 1), cg, 0.35 + 0.65 * up, 0]; if (t < 116.2) fx.P[0] = -1; fx.Q = [m[0], m[1], 0, 0]; fx.fd = 0.25 + 0.75 * ss(112, 113.4, t); fx.bl = 0.6;
    }

    /* ---------- 9 · Son çarpışma (126-138): kütleçekim kırılması ---------- */
    function s09(t, D, uT, cT, big) {
      var x, y, r = 0.075, lean, end = ss(135.8, 137.7, t), c = D.c, u = D.u;
      if (t < 128.8 || t >= 135.8) {
        var k = t < 128.8 ? lerp(0.5, 0.4, ss(126.4, 128.6, t)) : lerp(0.55, 0.98, end); push(1.02 + 0.02 * (t < 128.8 ? t - 126 : t - 135.8));
        zifir(t, u[0], u[1], D.S * (1 - end * 0.25), { yaw: tall ? 0 : -0.6, pitch: 0.04, talk: uT, crack: 0.25 + 0.75 * end, wide: 1 }); cal(t, c[0], c[1], D.R, { charge: 1, talk: cT, look: tall ? [0, -0.6] : [0.75, 0], spin: 3 });
        x = lerp(c[0], u[0], k); y = lerp(c[1], u[1], k); r = t < 128.8 ? 0.03 + 0.055 * ss(126, 127.2, t) : 0.08 + 0.10 * end; lean = t < 128.8 ? 0.25 : -0.3 - end * 0.6;
      } else if (t < 132.8) { push(1.12 + (t - 128.8) * 0.03); zifir(t, tall ? 0 : VW * 0.10, tall ? VH * 0.05 : -8, big * 0.92, { yaw: -0.45 + 0.03 * noise(t * 7), pitch: 0.02, talk: uT, crack: ss(129, 132, t) * 0.9, wide: 1 }); x = tall ? 0 : -VW * 0.30; y = tall ? -VH * 0.30 : 20; lean = 0.1; }
      else {
        push(1.10 + (t - 132.8) * 0.05); cal(t, tall ? 0 : -VW * 0.09, tall ? VH * 0.03 : 0, tall ? VW * 0.28 : 172, { charge: 1, talk: cT, look: [0.6, 0], spin: 3 }); x = tall ? 0 : VW * 0.30; y = tall ? -VH * 0.25 : 0; lean = -0.35;
        var ra = win(t, 133.2, 135.8, 0.3, 0.15), tx = tall ? 0 : -VW * 0.09, ty = tall ? VH * 0.03 + VW * 0.38 : -212; text(L({ tr: 'KÖK NEDEN: PID 0x07BE · zifir', en: 'ROOT CAUSE: PID 0x07BE · zifir' }), tx, ty, 16, CY, ra, MONO, 'center', 700); text('kill -9', tx, ty + 24, 20, WH, win(t, 134.4, 135.8, 0.08, 0.1), MONO, 'center', 700);
      }
      var m = uv(x, y); fx.sh = 'singular'; fx.P = [m[0], m[1], r * (1 + 0.05 * Math.sin(t * 7)), ss(126, 126.8, t)]; fx.Q = [lean, ss(137, 137.95, t), 0, 0]; fx.fd = 1 - ss(137.85, 138, t); fx.bl = 0.6;
    }

    /* ---------- 10 · ZİFİR'in sonu (138-148): sessiz dikey çözülme ---------- */
    function s10(t, D, uT, cT, big) {
      var y0 = tall ? 0 : 24; g.fillStyle = '#000'; g.fillRect(-VW, -VH, VW * 2, VH * 2); push(1 + (t - 138) * 0.008); var m = uv(0, y0);
      zifir(Math.min(t, 139.4) + (t - 139.4 > 0 ? (t - 139.4) * 0.25 : 0), 0, y0, big * 0.86, { yaw: 0.05, pitch: 0, talk: uT * 0.6, crack: 0.35, wide: 1, pow: 1 });
      fx.sh = 'sort'; fx.P = [m[0], m[1], 1.75 * Math.pow(sat((t - 138.9) / 8.4), 0.9), ss(138, 138.6, t) * (1 + uT * 0.6)]; fx.fd = 1 - ss(147, 148, t); fx.bl = 0.7; fx.gr = 0.03;
    }

    /* ---------- 11 · Portföy (148-157.6): tek odak geçişi ---------- */
    function s11(t, D, uT, cT) {
      var C = cards(), n = tall ? 3 : 5, cw = tall ? VW * 0.28 : 176, i, s = Math.min(1, VW * 0.86 / 900), ny = tall ? 0 : 34;
      g.fillStyle = '#020305'; g.fillRect(-VW, -VH, VW * 2, VH * 2); glow(0, tall ? -VH * 0.17 : -140, VW * 0.4, CY, 0.12); push(1.06 - 0.06 * ss(148, 154, t));
      cal(t, 0, tall ? -VH * 0.17 : -150, tall ? VW * 0.16 : 78, { open: 1 - 0.92 * win(t, 154.4, 154.7, 0.12, 0.12), talk: cT, look: [0, 0.2 * (1 - ss(154, 155, t))], spin: 0.7 });
      text('Doğukan Özkan', 0, ny, 104 * s, WH, 1, SANS, 'center', 700); text('// callahan.exe', 0, ny + 78 * s, 36 * s, RD, 1, MONO, 'center', 700);
      for (i = 0; i < n; i++) { var e = 1 - ss(148.2 + i * 0.25, 152.4 + i * 0.12, t), gx = (i - (n - 1) / 2) * (cw + 16), gy = (tall ? VH * 0.17 : 196) + e * 130; g.save(); g.translate(gx * (1 + e * 0.5), gy); g.scale(1 + e * 0.5, 1 + e * 0.5); g.globalAlpha = 0.92; g.drawImage(C[i], -cw / 2, -cw * 0.29, cw, cw * 0.577); g.restore(); }
      g.globalAlpha = 1; fx.sh = 'focus'; fx.P = [0.085 * Math.pow(1 - ss(148, 153, t), 1.4), 0, 0, 0]; fx.fd = ss(148, 149.2, t) * (1 - ss(157, 157.6, t)); fx.bl = 0.35; fx.gr = 0.03;
    }

    /* ---------- 12 · Kapanış ve gizli son (157.6-168): efekt yok ---------- */
    function s12(t) {
      g.fillStyle = '#000'; g.fillRect(-VW, -VH, VW * 2, VH * 2); var a = win(t, 157.8, 163.8, 0.5, 0.8), z = Math.min(1, VW / 1000); push(z, 41 * z);
      if (a > 0) { text('CAL', -150, -12, 128, WH, a, SANS, 'right', 700); text('vs', -96, 14, 40, RD, a, MONO, 'center', 700); text('ZİFİR', -42, -12, 128, AM, a, SANS, 'left', 700); text(L({ tr: 'kablodan koda · callahan.exe', en: 'from cable to code · callahan.exe' }), -41, 100, 19, '160,174,192', a * ss(159, 160, t)); }
      // Karanlıkta yalnızca tek bir karede görünür
      if (t < 164.8) blink = false;
      else if (!blink && t < 164.95) { blink = true; g.translate(-41, 0); line([[0, -112], [97, 56], [-97, 56], [0, -112]], AM, 3, 1); line([[-58, 0], [0, -30], [58, 0], [0, 24], [-58, 0]], AM, 2, 1); poly([[0, -14], [9, 9], [-9, 9]]); g.fillStyle = rgba(AM, 1); g.fill(); }
      fx.sh = 'plain'; fx.bar = tall ? 0 : 0.075;
    }

    var blink = false, ORDER = [[10.5, s01], [22, s02], [42.6, s03], [57.2, s04], [72, s05], [96, s06], [112, s07], [126, s08], [138, s09], [148, s10], [157.6, s11], [1e9, s12]];
    function draw(t) {
      var i = 0; while (t >= ORDER[i][0]) i++;
      fx = { sh: 'plain', bl: 0.75, fd: 1, bar: tall ? 0 : 0.075, gr: 0.045, P: [0, 0, 0, 0], Q: [0, 0, 0, 0], R: [0, 0, 0, 0], time: t };
      g.save(); ORDER[i][1](t, duo(), talk('ZİFİR', t), talk('CAL', t), tall ? VW * 0.4 : 215); g.restore();
    }

    /* ---------- WebGL son işlem ---------- */
    var VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}', PR = {};
    var UN = ['s', 'b', 'c', 't', 'as', 'fd', 'ba', 'gr', 'bl', 'P', 'Q', 'R'];
    function initGL() {
      try {
        gl = glcv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); if (!gl) return;
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        var mkSh = function (ty, src) { var o = gl.createShader(ty); gl.shaderSource(o, src); gl.compileShader(o); return o; }, vs = mkSh(gl.VERTEX_SHADER, VS), Z = CX.filmShaders;
        // Hepsi baştan derlenir, sonuç ilk kullanımda sorulur: tarayıcı derlemeyi arka planda yapabilir
        Object.keys(Z.body).forEach(function (k) { var pr = gl.createProgram(), fs = mkSh(gl.FRAGMENT_SHADER, Z.head + Z.body[k]); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); PR[k] = { p: pr, f: fs, u: null }; });
        for (var i = 0; i < 3; i++) { tex[i] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]);[[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k[0], k[1]); }); }
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        glcv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); gl = null; });
      } catch (err) { gl = null; if (window.console) console.warn('[CX:film-gl]', err); }
    }
    function program(k) {
      var o = PR[k]; if (!o || o.bad) return null;
      if (!o.u) { if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) { o.bad = true; if (window.console && !gl.isContextLost()) console.warn('[CX:film-gl]', k, gl.getShaderInfoLog(o.f), gl.getProgramInfoLog(o.p)); return null; } o.u = {}; UN.forEach(function (n) { o.u[n] = gl.getUniformLocation(o.p, n); }); gl.useProgram(o.p); gl.uniform1i(o.u.s, 0); gl.uniform1i(o.u.b, 1); gl.uniform1i(o.u.c, 2); }
      gl.useProgram(o.p); return o.u;
    }
    function down(c, src, k) { var w = Math.max(2, Math.round(W / k)), h = Math.max(2, Math.round(H / k)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } var x = c.getContext('2d'); x.clearRect(0, 0, w, h); x.imageSmoothingQuality = 'medium'; x.drawImage(src, 0, 0, w, h); }
    function post() {
      var u = program(fx.sh); if (!u) return false;
      down(b1, cv, 8); down(b2, b1, 4);
      [cv, b1, b2].forEach(function (c, i) { gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); });
      gl.viewport(0, 0, W, H); gl.uniform1f(u.t, fx.time); gl.uniform1f(u.as, W / H); gl.uniform1f(u.fd, fx.fd); gl.uniform1f(u.ba, fx.bar); gl.uniform1f(u.gr, fx.gr); gl.uniform1f(u.bl, fx.bl);
      gl.uniform4fv(u.P, fx.P); gl.uniform4fv(u.Q, fx.Q); gl.uniform4fv(u.R, fx.R); gl.drawArrays(gl.TRIANGLES, 0, 3); return true;
    }
    initGL();

    return {
      size: function (w, h) { W = w; H = h; cv.width = w; cv.height = h; glcv.width = w; glcv.height = h; tall = w / h < 1; U = tall ? w / 620 : Math.min(h / 720, w / 1080); VW = w / U; VH = h / U; PCB = null; LICH = {}; },
      /** t anındaki kareyi çizer. true dönerse WebGL katmanı, false ise saydam 2D katman gösterilir. */
      frame: function (t) {
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
        g.setTransform(U, 0, 0, U, W / 2, H / 2);
        draw(t); g.setTransform(1, 0, 0, 1, 0, 0);
        if (gl && post()) return true;
        if (t < 10.5) return false; // WebGL yok: sahne sade haliyle sürer
        if (fx.fd < 1) { g.fillStyle = 'rgba(0,0,0,' + (1 - fx.fd) + ')'; g.fillRect(0, 0, W, H); }
        g.fillStyle = '#000'; g.fillRect(0, 0, W, H * fx.bar); g.fillRect(0, H - H * fx.bar, W, H * fx.bar);
        return false;
      },
      destroy: function () { try { if (head) head.kill(); var e = gl && gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } catch (x) { /* yoksay */ } gl = null; }
    };
  };
})();
