/* ==========================================================
   CALLAHAN // giris.js — Ana sayfanın giriş bölümü
   <section id="hero" data-giris="mercek | ufuk | cal">
   - mercek: adın içinde kablo, kart, paket ve kod katmanları durur;
     CAL'ın gözü mercek olup harflerin içini gösterir
   - ufuk: ad, Dünya'nın arkasında WebGL ile çizilir (CX.cosmos.sahne.arka)
   - cal: CAL ziyaretçiye kim olduğunu sorar, yanıta göre yol açar
   Tuval çizilemezse ad olağan yazı olarak görünür kalır.
   Hareket azaltma tercihinde kendiliğinden gezinme yoktur.
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.register) return;
  var AILE = "'Archivo Ad'", ORTA = 0.334;       // ORTA: satır kutusunun ortasından taban çizgisine (em)

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function tuval(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }

  /* ---------- Katmanlar ---------- */
  var KAT = [
    { ad: { tr: 'Kablo', en: 'Cable' }, not: { tr: 'CS Savunma stajında veri, güç, fiber ve RF kablo ağaçları üzerinde çalıştım.', en: 'At CS Defence I worked on data, power, fibre and RF wire harnesses.' } },
    { ad: { tr: 'Kart', en: 'Board' }, not: { tr: 'Elle dizgi ve lehim yaptım, mikroskop altında kontrol ettim. UDEA’da PCB test hattını izledim.', en: 'I placed and soldered parts by hand and checked them under a microscope. At UDEA I followed a PCB test line.' } },
    { ad: { tr: 'Paket', en: 'Packet' }, not: { tr: 'Ağ trafiğini Wireshark ile okuyor, açık servisleri Nmap ile çıkarıyorum.', en: 'I read network traffic with Wireshark and map open services with Nmap.' } },
    { ad: { tr: 'Kod', en: 'Code' }, not: { tr: 'C, Python ve JavaScript ile yazıyor, AWS üzerinde deniyorum.', en: 'I write in C, Python and JavaScript, and try things out on AWS.' } }
  ];
  var HARF_KAT = [0, 0, 0, 1, 1, 1, 1, 2, 2, 3, 3, 3];       // DOĞ · UKAN · ÖZ · KAN

  /** Adın harflerini ölçer: her harfin yeri, satırı ve katmanı (giris-ad kutusuna göre). */
  function olc(kok) {
    var g = tuval(1, 1).getContext('2d'), top = kok.getBoundingClientRect(), out = { harf: [], satir: [], w: top.width, h: top.height }, n = 0;
    CX.$$('h1 span', kok).forEach(function (s) {
      var px = parseFloat(getComputedStyle(s).fontSize), yazi = s.textContent.toLocaleUpperCase('tr'), r = s.getBoundingClientRect();
      var x = r.left - top.left, b = r.top - top.top + r.height / 2 + px * ORTA; g.font = '800 ' + px + 'px ' + AILE;
      out.satir.push({ yazi: yazi, x: x, b: b, px: px });
      for (var i = 0; i < yazi.length; i++) {
        var x0 = x + g.measureText(yazi.slice(0, i)).width, x1 = x + g.measureText(yazi.slice(0, i + 1)).width;
        out.harf.push({ x0: x0, x1: x1, y0: b - px * 0.69, y1: b, px: px, kat: HARF_KAT[n++] });
      }
    });
    return out;
  }
  function yaz(g, o, fn) { o.satir.forEach(function (s) { g.font = '800 ' + s.px + 'px ' + AILE; g.textBaseline = 'alphabetic'; g[fn || 'fillText'](s.yazi, s.x, s.b); }); }

  /* ---------- Katman çizimleri: her biri kendi dikdörtgenini doldurur ---------- */
  function hat(g, P, w, renk, ton) {          // silindir gibi gölgelenen tek tel
    function yol(dy) { g.beginPath(); P.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1] + dy); else g.moveTo(p[0], p[1] + dy); }); }
    g.lineJoin = 'round'; g.lineCap = 'butt';
    yol(w * 0.28); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = w * 1.25; g.stroke();
    yol(0); g.strokeStyle = renk; g.lineWidth = w; g.stroke();
    yol(w * 0.30); g.strokeStyle = 'rgba(0,0,0,.30)'; g.lineWidth = w * 0.38; g.stroke();
    yol(-w * 0.22); g.strokeStyle = 'rgba(255,255,255,' + (ton || 0.42) + ')'; g.lineWidth = w * 0.17; g.stroke();
  }
  function kablo(g, k, s, iz) {
    var R = rng(11), H = k.y1 - k.y0, W = k.x1 - k.x0, n = Math.round(H / (7.4 * s)), renk = ['#c4202f', '#d8dbe2', '#2b2e36', '#1f56b5', '#c9922a', '#c4202f', '#787f8c', '#b5562a', '#d8dbe2', '#1d7f8c'];
    g.fillStyle = '#090b10'; g.fillRect(k.x0, k.y0, W, H);
    var bag = [], x; for (x = k.x0 + 26 * s; x < k.x1; x += (62 + R() * 26) * s) bag.push(x);
    function sik(x) { var m = 1; bag.forEach(function (b) { m = Math.min(m, 0.80 + 0.20 * ease(Math.abs(x - b) / (30 * s))); }); return m; }
    var tel = []; for (var i = 0; i < n; i++) tel.push({ i: i, f: R() * 6.3, a: (1.5 + R() * 5) * s, h: 0.014 + R() * 0.02, c: renk[(i * 7 + 3) % renk.length], w: (5.4 + R() * 3.6) * s });
    tel.slice().sort(function (a, b) { return Math.sin(a.f * 9) - Math.sin(b.f * 9); }).forEach(function (t, j) {
      var P = [], y0 = (t.i - (n - 1) / 2) * (H / n) * 1.06, cy = (k.y0 + k.y1) / 2;
      for (var x = k.x0 - 4; x <= k.x1 + 4; x += 3 * s) P.push([x, cy + y0 * sik(x) + Math.sin(x * t.h / s + t.f) * t.a]);
      hat(g, P, t.w, t.c, t.c === '#2b2e36' ? 0.22 : 0.45);
      if (j % 4 === 1) { g.setLineDash([9 * s, 7 * s]); g.beginPath(); P.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.1 * s; g.stroke(); g.setLineDash([]); }
      if (j % 3 === 0) iz.push({ P: P, c: '255,214,150', v: 90 * s, r: 6 * s, f: t.f });
    });
    bag.forEach(function (b, i) {             // kablo bağları ve numara etiketleri
      var gr = g.createLinearGradient(b - 4 * s, 0, b + 4 * s, 0); gr.addColorStop(0, '#0c0d11'); gr.addColorStop(0.35, '#4a4e59'); gr.addColorStop(1, '#0a0b0e');
      g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(b - 5.5 * s, k.y0, 12 * s, H); g.fillStyle = gr; g.fillRect(b - 3.6 * s, k.y0, 7.2 * s, H);
      var ty = k.y0 + H * (0.22 + 0.5 * R()); g.fillStyle = '#eceef2'; g.fillRect(b + 12 * s, ty, 27 * s, 9.5 * s); g.fillStyle = '#14161b'; g.font = '700 ' + 7.4 * s + 'px "JetBrains Mono", monospace'; g.textBaseline = 'middle'; g.fillText('W' + (12 + i * 7), b + 15.5 * s, ty + 5.2 * s);
    });
  }
  function kart(g, k, s, iz) {
    var R = rng(29), H = k.y1 - k.y0, W = k.x1 - k.x0, a = 5.6 * s, i, j;
    g.fillStyle = '#0b2b21'; g.fillRect(k.x0, k.y0, W, H);
    var gr = g.createLinearGradient(k.x0, k.y0, k.x1, k.y1); gr.addColorStop(0, 'rgba(90,190,140,.14)'); gr.addColorStop(0.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = gr; g.fillRect(k.x0, k.y0, W, H);
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (i = 0; i < W * H / (210 * s * s); i++) {          // bakır yollar: 45 derece kırılır
      var x = k.x0 + Math.round(R() * W / a) * a, y = k.y0 + Math.round(R() * H / a) * a, P = [[x, y]], d = Math.floor(R() * 8);
      for (j = 0; j < 3; j++) { var L = (2 + Math.floor(R() * 7)) * a, q = d * Math.PI / 4; x += Math.cos(q) * L * (d % 2 ? 1.2 : 1); y += Math.sin(q) * L * (d % 2 ? 1.2 : 1); P.push([x, y]); d += R() < 0.5 ? 1 : -1; }
      g.beginPath(); P.forEach(function (p, n) { if (n) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
      g.strokeStyle = '#071d16'; g.lineWidth = 4 * s; g.stroke(); g.strokeStyle = i % 5 ? '#2a7a58' : '#3b9a70'; g.lineWidth = 2 * s; g.stroke();
      [P[0], P[3]].forEach(function (p) { g.fillStyle = '#d8ac55'; g.beginPath(); g.arc(p[0], p[1], 2.6 * s, 0, 7); g.fill(); g.fillStyle = '#05100c'; g.beginPath(); g.arc(p[0], p[1], 1.1 * s, 0, 7); g.fill(); });
      if (i % 4 === 0) iz.push({ P: P, c: '150,255,205', v: 70 * s, r: 4.5 * s, f: R() * 6 });
    }
    function bacak(x, y, w, h) { g.fillStyle = '#7d8590'; g.fillRect(x, y, w, h); g.fillStyle = '#dfe5ec'; g.fillRect(x, y, w, h * 0.45); }
    for (i = 0; i < W * H / (1250 * s * s); i++) {          // parçalar
      var px = k.x0 + R() * W, py = k.y0 + R() * H, t = R();
      g.fillStyle = 'rgba(0,0,0,.45)';
      if (t < 0.16) {
        var q = (30 + R() * 12) * s, n = 6; g.fillRect(px + 2 * s, py + 3 * s, q + 3 * s, q + 3 * s);
        for (j = 0; j < n; j++) { var o = q * (0.10 + 0.8 * j / (n - 1)) - 1.4 * s; bacak(px + o, py - 4 * s, 2.8 * s, 5 * s); bacak(px + o, py + q - s, 2.8 * s, 5 * s); bacak(px - 4 * s, py + o, 5 * s, 2.8 * s); bacak(px + q - s, py + o, 5 * s, 2.8 * s); }
        var c = g.createLinearGradient(px, py, px + q, py + q); c.addColorStop(0, '#30343c'); c.addColorStop(1, '#121419'); g.fillStyle = c; g.fillRect(px, py, q, q);
        g.fillStyle = '#6d7480'; g.beginPath(); g.arc(px + 5 * s, py + 5 * s, 1.6 * s, 0, 7); g.fill(); g.fillStyle = '#b3bac5'; g.font = '500 ' + 5.4 * s + 'px "JetBrains Mono", monospace'; g.textBaseline = 'middle'; g.fillText('ATMEGA', px + 5 * s, py + q * 0.48); g.fillText('328P', px + 5 * s, py + q * 0.68);
      } else {
        var dik = R() < 0.5, w = 15 * s, h = 8 * s, dir = t < 0.62; g.save(); g.translate(px, py); if (dik) g.rotate(Math.PI / 2);
        g.fillRect(1.5 * s, 2 * s, w, h); g.fillStyle = '#c9ced6'; g.fillRect(0, 0, w, h); g.fillStyle = '#eef1f5'; g.fillRect(0, 0, w, h * 0.35);
        g.fillStyle = dir ? '#15171c' : '#b28a5e'; g.fillRect(3 * s, 0, w - 6 * s, h); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(3 * s, 0, w - 6 * s, h * 0.3);
        if (dir) { g.fillStyle = '#e6e9ee'; g.font = '700 ' + 4.8 * s + 'px "JetBrains Mono", monospace'; g.textBaseline = 'middle'; g.fillText('103', 3.4 * s, h * 0.58); }
        g.fillStyle = 'rgba(232,240,236,.85)'; g.font = '500 ' + 5 * s + 'px "JetBrains Mono", monospace'; g.textBaseline = 'alphabetic'; g.fillText((dir ? 'R' : 'C') + (1 + Math.floor(R() * 40)), 1 * s, -2.4 * s); g.restore();
      }
    }
  }
  function paket(g, k, s) {
    var R = rng(53), px = 11 * s, sat = px * 1.28, x, y, r = 0; g.fillStyle = '#060b14'; g.fillRect(k.x0, k.y0, k.x1 - k.x0, k.y1 - k.y0);
    g.font = '700 ' + px + 'px "JetBrains Mono", monospace'; g.textBaseline = 'alphabetic';
    for (y = k.y0 + px; y < k.y1 + sat; y += sat, r++) {
      if (r % 5 === 2) { g.fillStyle = 'rgba(34,211,238,.20)'; g.fillRect(k.x0, y - px * 0.92, k.x1 - k.x0, sat); }
      if (r % 7 === 5) { g.fillStyle = 'rgba(229,35,58,.30)'; g.fillRect(k.x0, y - px * 0.92, k.x1 - k.x0, sat); }
      for (x = k.x0 - R() * px; x < k.x1; x += px * 1.56) { var v = R(); g.fillStyle = r % 5 === 2 ? '#8ff0ff' : r % 7 === 5 ? '#ffb0ba' : v < 0.16 ? '#5d7390' : '#b4c7df'; g.fillText((v * 256 | 0).toString(16).toUpperCase().padStart(2, '0'), x, y); }
    }
  }
  var KOD = [['k:int ', 'f:main', 't:(', 'k:void', 't:) {'], ['t:  ', 'k:while ', 't:(link_up) {'], ['t:    n = ', 'f:read', 't:(fd, buf, ', 's:1500', 't:);'], ['t:    ', 'k:if ', 't:(n < ', 's:0', 't:) ', 'k:break', 't:;'], ['t:    ', 'f:parse', 't:(buf, n);'], ['t:  }'], ['t:  ', 'k:return ', 's:0', 't:;'], ['t:}'],
    ['k:def ', 'f:olc', 't:(pin):'], ['t:  v = ', 'f:adc', 't:(pin)'], ['t:  ', 'k:return ', 't:v * ', 's:3.3'], ['k:for ', 't:p ', 'k:in ', 't:paketler:'], ['t:  ', 'f:incele', 't:(p)'], ['k:const ', 't:s = ', 'k:await ', 'f:ac', 't:();']];
  function kod(g, k, s) {
    var px = 10.5 * s, sat = px * 1.36, C = { k: '#ff6678', f: '#6fe3f5', s: '#ffc46b', t: '#dfe4ec' }, sut = px * 15.5, n = 0; g.fillStyle = '#0a0b11'; g.fillRect(k.x0, k.y0, k.x1 - k.x0, k.y1 - k.y0);
    g.font = '700 ' + px + 'px "JetBrains Mono", monospace'; g.textBaseline = 'alphabetic';
    for (var c = 0, x0 = k.x0 + 2 * s; x0 < k.x1; x0 += sut, c++) {
      g.save(); g.beginPath(); g.rect(x0, k.y0, sut - px * 0.4, k.y1 - k.y0); g.clip();
      for (var y = k.y0 + px; y < k.y1 + sat; y += sat) { var x = x0; KOD[(n++ + c * 3) % KOD.length].forEach(function (p) { g.fillStyle = C[p[0]]; g.fillText(p.slice(2), x, y); x += g.measureText(p.slice(2)).width; }); }
      g.restore();
    }
  }
  var CIZ = [kablo, kart, paket, kod];

  /** Dünya'nın ufkunu sayfadaki bir yüksekliğe oturtur (px, sayfa başına göre). null: sahnenin kendi açılışı. */
  function ufukYeri(top, kat) {
    if (!CX.cosmos || !CX.cosmos.sahne) return false;
    var W = window.innerWidth, dar = W < 921;
    CX.cosmos.sahne.ufuk = top === null ? null : { top: top, R: W * (kat || (dar ? 1.7 : 1.06)), x: W * (dar ? 0.5 : 0.52), l: [0.26, 0.50, -0.82] };
    CX.cosmos.yenile(); return true;
  }
  function beklet(fn) { var n = 0; (function dene() { if (fn() === false && n++ < 60) setTimeout(dene, 150); })(); }

  /* ---------- MERCEK ---------- */
  function Mercek(hero) {
    var ad = CX.$('#giris-ad'), cv = CX.$('#giris-tuval'), g = cv.getContext('2d'), yuva = CX.$('#sensor-anchor'), kat = CX.$('#giris-kat');
    var o = null, yuz = null, ic = null, iz = [], dpr = 1, pay = 0, r = 60, L = { x: 0, y: 0 }, H = { x: 0, y: 0 }, raf = 0, son = 0, u = 0, elde = 0, simdi = -1, gor = true, acik = true, suruk = null, dur = 0;
    var kar = null, karNo = 0;
    /** Yılbaşında adın üstünde kar birikir: merceğin içinde görünmesin. */
    function karDel() {
      if (!kar || !kar.isConnected) { if (karNo++ % 40) return; kar = CX.$('#yb-kar canvas'); if (!kar) return; }
      var k = kar.getBoundingClientRect(), b = ad.getBoundingClientRect(), m = 'radial-gradient(circle ' + (r + 1) + 'px at ' + Math.round(b.left + L.x - k.left) + 'px ' + Math.round(b.top + L.y - k.top) + 'px, transparent 98%, #000)';
      kar.style.webkitMaskImage = m; kar.style.maskImage = m;
    }
    var tus = KAT.map(function (k, i) { var b = CX.el('button', { type: 'button', 'aria-pressed': 'false' }); b.addEventListener('click', function () { git(i); }); kat.appendChild(b); return b; }), not = CX.el('p', { 'aria-live': 'polite' }); kat.appendChild(not);

    function dil() { tus.forEach(function (b, i) { b.textContent = CX.pick(KAT[i].ad); b.appendChild(CX.el('span', { text: CX.pick(KAT[i].not) })); }); if (simdi >= 0) not.textContent = CX.pick(KAT[simdi].not); }
    function sec(i) {
      if (i === simdi) return; simdi = i; tus.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      not.textContent = CX.pick(KAT[i].not); not.classList.remove('gel'); void not.offsetWidth; not.classList.add('gel');
    }
    function bolge(i) { var h = o.harf.filter(function (q) { return q.kat === i; }); return { x0: h[0].x0, x1: h[h.length - 1].x1, y0: h[0].y0 - h[0].px * 0.20, y1: h[0].y1 + h[0].px * 0.02, px: h[0].px }; }
    function git(i) { var b = bolge(i); H.x = (b.x0 + b.x1) / 2; H.y = (b.y0 + b.y1) / 2 + b.px * 0.09; elde = performance.now() + 5200; var n = 0; while (o.harf[n].kat !== i) n++; u = n + 1; baslat(); if (CX.reduced) { L.x = H.x; L.y = H.y; ciz(0); } }

    function kur() {
      o = olc(ad); if (!o.w || !o.harf.length) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2.5); var dar = window.innerWidth < 921;
      r = dar ? clamp(o.w * 0.165, 48, 84) : clamp(o.w * 0.082, 70, 116); pay = Math.ceil(r + 14);
      var W = o.w + pay * 2, h = o.h + pay * 2; cv.width = Math.ceil(W * dpr); cv.height = Math.ceil(h * dpr); cv.style.width = W + 'px'; cv.style.height = h + 'px'; cv.style.left = cv.style.top = -pay + 'px';
      yuva.style.width = Math.round(r / 0.315) + 'px';
      function yeni() { var c = tuval(cv.width, cv.height), q = c.getContext('2d'); q.setTransform(dpr, 0, 0, dpr, pay * dpr, pay * dpr); return [c, q]; }
      /* yüz: soğuk metal, üstten ışık alır */
      var a = yeni(), q = a[1]; o.satir.forEach(function (s) {
        var gr = q.createLinearGradient(0, s.b - s.px * 0.9, 0, s.b); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.42, '#e3e7ee'); gr.addColorStop(0.80, '#b4bbc8'); gr.addColorStop(1, '#8f98a8');
        q.fillStyle = gr; q.font = '800 ' + s.px + 'px ' + AILE; q.fillText(s.yazi, s.x, s.b);
      });
      q.globalCompositeOperation = 'source-atop'; var R = rng(5); for (var i = 0; i < o.w * o.h / 26; i++) { q.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(20,28,44,.07)'; q.fillRect(R() * o.w, R() * o.h, 1 + R() * 5, 0.5); }
      yuz = a[0];
      /* iç: her harf grubunun kendi katmanı */
      a = yeni(); q = a[1]; iz = [];
      for (i = 0; i < 4; i++) { var b = bolge(i), pz = []; if (o.satir.length > 1 && o.satir[1].b > o.satir[0].b + 4 && i > 1) b.y0 = Math.max(b.y0, o.satir[0].b + 2); b.x0 -= b.px * 0.03; b.x1 += b.px * 0.03; q.save(); q.beginPath(); q.rect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); q.clip(); CIZ[i](q, b, b.px / (dar ? 112 : 150), pz); q.restore(); pz.forEach(function (p) { p.b = b; iz.push(p); }); }
      var hayal = a[0]; a = yeni(); q = a[1];
      q.globalAlpha = 0.15; q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(hayal, 0, 0); q.globalAlpha = 1;
      var m = yeni(); m[1].fillStyle = '#000'; yaz(m[1], o); m[1].globalCompositeOperation = 'source-in'; m[1].setTransform(1, 0, 0, 1, 0, 0); m[1].drawImage(hayal, 0, 0); q.drawImage(m[0], 0, 0);
      q.setTransform(dpr, 0, 0, dpr, pay * dpr, pay * dpr); q.strokeStyle = 'rgba(226,240,255,.95)'; q.lineWidth = 1.4; q.lineJoin = 'round'; yaz(q, o, 'strokeText');
      ic = a[0];
      if (window.innerWidth >= 921) kat.style.gridTemplateColumns = [0, 1, 2, 3].map(function (i) { var b = bolge(i), c = i < 3 ? bolge(i + 1).x0 : o.w; return 'minmax(0,' + Math.round(c - (i ? b.x0 : 0)) + 'fr)'; }).join(' ');
      else kat.style.gridTemplateColumns = '';
      if (!L.x) { L.x = H.x = (o.harf[1].x0 + o.harf[1].x1) / 2; L.y = H.y = (o.harf[1].y0 + o.harf[1].y1) / 2; u = 1; }
      hero.classList.add('hazir'); ciz(0);
      beklet(function () { if (!acik) return true; var a = kat.getBoundingClientRect().bottom, b = CX.$('.hero-role', hero).getBoundingClientRect().top; return ufukYeri(window.scrollY + (dar ? (a + b) / 2 : b + 64)); });
    }

    /** Kendiliğinden gezinti: harften harfe, uçlarda yavaşlar. */
    function gez(dt) {
      if (dur > 0) { dur -= dt; return; }
      var n = o.harf.length - 1, e = Math.floor(u), k = u - e; u += dt * 0.62;
      if (u >= n) { u = 0; dur = 1.6; }
      e = clamp(Math.floor(u), 0, n - 1); k = ease(u - e); var a = o.harf[e], b = o.harf[e + 1];
      H.x = (a.x0 + a.x1) / 2 * (1 - k) + (b.x0 + b.x1) / 2 * k; H.y = (a.y0 + a.y1) / 2 * (1 - k) + (b.y0 + b.y1) / 2 * k;
    }
    function ciz(t) {
      var x = Math.round(L.x), y = Math.round(L.y), D = dpr, cx = (x + pay) * D, cy = (y + pay) * D, R = r * D;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(yuz, 0, 0);
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
      g.fillStyle = '#05060a'; g.fillRect(cx - R, cy - R, R * 2, R * 2);
      var z = 1.10; g.translate(cx, cy); g.scale(z, z); g.translate(-cx, -cy); g.drawImage(ic, 0, 0);          // mercek hafifçe büyütür
      g.globalCompositeOperation = 'lighter'; g.setTransform(D * z, 0, 0, D * z, cx - (cx - pay * D) * z, cy - (cy - pay * D) * z);
      if (t) iz.forEach(function (p) {                                                                       // tellerden ve yollardan geçen sinyal
        var n = p.P.length, uz = p.uz || (p.uz = p.P.reduce(function (a, q, i) { return i ? a + Math.hypot(q[0] - p.P[i - 1][0], q[1] - p.P[i - 1][1]) : 0; }, 0)), d = (t * p.v + p.f * 60) % (uz + 40), i = 1, a;
        while (i < n && d > (a = Math.hypot(p.P[i][0] - p.P[i - 1][0], p.P[i][1] - p.P[i - 1][1]))) { d -= a; i++; } if (i >= n) return;
        a = Math.hypot(p.P[i][0] - p.P[i - 1][0], p.P[i][1] - p.P[i - 1][1]) || 1; var sx = p.P[i - 1][0] + (p.P[i][0] - p.P[i - 1][0]) * d / a, sy = p.P[i - 1][1] + (p.P[i][1] - p.P[i - 1][1]) * d / a;
        if (Math.hypot(sx - L.x, sy - L.y) > r || sx < p.b.x0 || sx > p.b.x1 || sy < p.b.y0 || sy > p.b.y1) return;
        var gr = g.createRadialGradient(sx, sy, 0, sx, sy, p.r * 2); gr.addColorStop(0, 'rgba(' + p.c + ',.95)'); gr.addColorStop(0.25, 'rgba(' + p.c + ',.45)'); gr.addColorStop(1, 'rgba(' + p.c + ',0)'); g.fillStyle = gr; g.fillRect(sx - p.r * 2, sy - p.r * 2, p.r * 4, p.r * 4);
      });
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over';
      var v = g.createRadialGradient(cx, cy, R * 0.62, cx, cy, R); v.addColorStop(0, 'rgba(4,6,12,0)'); v.addColorStop(0.86, 'rgba(4,6,12,.42)'); v.addColorStop(1, 'rgba(4,6,12,.85)'); g.fillStyle = v; g.fillRect(cx - R, cy - R, R * 2, R * 2);
      v = g.createLinearGradient(cx - R * 0.5, cy - R, cx + R * 0.2, cy); v.addColorStop(0, 'rgba(200,225,255,.20)'); v.addColorStop(0.6, 'rgba(200,225,255,0)'); g.fillStyle = v; g.fillRect(cx - R, cy - R, R * 2, R * 2);
      g.restore();
      g.lineWidth = 2.2 * D; g.strokeStyle = 'rgba(222,234,248,.9)'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
      var s = yuva.offsetWidth; yuva.style.left = x - Math.round(s / 2) + 'px'; yuva.style.top = y - Math.round(s / 2) + 'px';
      var en = 1e9, k = simdi; o.harf.forEach(function (h) { var d = Math.hypot((h.x0 + h.x1) / 2 - L.x, ((h.y0 + h.y1) / 2 - L.y) * 1.2); if (d < en) { en = d; k = h.kat; } }); sec(k); karDel();
    }
    function kare(now) {
      raf = 0; if (!gor || !acik || !CX.pageVisible || !o) return; raf = requestAnimationFrame(kare);
      if (now - son < 15) return; var dt = Math.min(0.05, (now - son) / 1000); son = now;
      if (!suruk && now > elde) gez(dt);
      var k = 1 - Math.exp(-dt * (suruk || now < elde ? 11 : 6)); L.x += (H.x - L.x) * k; L.y += (H.y - L.y) * k; ciz(now / 1000);
    }
    function baslat() { if (!raf && acik && gor && !CX.reduced) { son = performance.now() - 16; raf = requestAnimationFrame(kare); } }

    function tut(e) {                          // parmak ya da imleç: mercek onu izler
      var b = ad.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, pr = 26; if (!o) return;
      if (y < -pr * 2 || y > b.height + pr * 2) return;
      var ust = e.pointerType === 'touch' ? r * 0.25 : 0; H.x = clamp(x, 0, o.w); H.y = clamp(y - ust, 0, o.h); elde = performance.now() + 2600;
      var en = 1e9; o.harf.forEach(function (h, i) { var d = Math.hypot((h.x0 + h.x1) / 2 - H.x, (h.y0 + h.y1) / 2 - H.y); if (d < en) { en = d; u = i; } }); dur = 0;
      if (CX.reduced) { L.x = H.x; L.y = H.y; ciz(0); } else baslat();
    }
    function bas(e) { if (e.pointerType === 'mouse') return; suruk = { x: e.clientX, y: e.clientY, k: false }; tut(e); }
    function oyna(e) { if (e.pointerType === 'mouse') { if (e.target.closest && !e.target.closest('.cal-panel')) tut(e); return; } if (!suruk) return; if (Math.hypot(e.clientX - suruk.x, e.clientY - suruk.y) > 8) suruk.k = true; tut(e); }
    function birak() { if (suruk && suruk.k) { var ol = function (e) { e.stopPropagation(); e.preventDefault(); }; ad.addEventListener('click', ol, { capture: true, once: true }); setTimeout(function () { ad.removeEventListener('click', ol, { capture: true }); }, 60); } suruk = null; }
    ad.addEventListener('pointerdown', bas); hero.addEventListener('pointermove', oyna, { passive: true }); window.addEventListener('pointerup', birak); window.addEventListener('pointercancel', birak);
    document.addEventListener('cx:lang', dil); document.addEventListener('cx:visibility', baslat);
    var io = new IntersectionObserver(function (e) { gor = e[0].isIntersecting; baslat(); }); io.observe(ad);
    var tm = 0, ro = new ResizeObserver(function () { clearTimeout(tm); tm = setTimeout(CX.safe('giris', function () { if (acik && o && Math.abs(o.w - ad.offsetWidth) > 1) { L.x = 0; kur(); } }), 120); }); ro.observe(ad);
    dil(); CX.safe('giris', kur)(); baslat();
    return { sok: function () { acik = false; ufukYeri(null); cancelAnimationFrame(raf); if (kar) { kar.style.webkitMaskImage = ''; kar.style.maskImage = ''; } io.disconnect(); ro.disconnect(); ad.removeEventListener('pointerdown', bas); hero.removeEventListener('pointermove', oyna); window.removeEventListener('pointerup', birak); window.removeEventListener('pointercancel', birak); document.removeEventListener('cx:lang', dil); document.removeEventListener('cx:visibility', baslat); kat.textContent = ''; ['width', 'left', 'top'].forEach(function (k) { yuva.style[k] = ''; }); hero.classList.remove('hazir'); } };
  }

  /* ---------- UFUK ---------- */
  var UF_V = '#version 300 es\nin vec2 a; uniform vec4 k; uniform vec2 res2; out vec2 p; void main(){ p = k.xy + (a*.5+.5)*k.zw; gl_Position = vec4(p.x/res2.x*2.-1., 1.-p.y/res2.y*2., 0., 1.); }';
  var UF_F = '#version 300 es\nprecision highp float;\n' + [
    'in vec2 p; out vec4 o; uniform sampler2D ad, noi; uniform vec4 kutu; uniform vec3 yer; uniform vec2 gun; uniform float e, t, boy;',
    'float m(vec2 q){ vec2 u = (q-kutu.xy)/kutu.zw; if (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) return 0.; return texture(ad, u).r; }',
    'void main(){',
    '  float h = length(p-yer.xy)-yer.z; if (h < -2.) { o = vec4(0.); return; } float a = m(p); vec2 v = gun-p; float d = length(v)/boy;',
    // güneşin önündeki harfler ışığı keser: huzmeler harflerin arasından süzülür
    '  float j = texture(noi, gl_FragCoord.xy/256.).r, s = 0.; for (int i = 0; i < 18; i++) { float u = (float(i)+j)/18.; s += 1.-m(p+v*u*.6); } s /= 18.;',
    '  float ac = max(h,0.)/boy; vec3 isik = vec3(1.,.83,.66)*exp(-d*7.)*.75 + vec3(.55,.68,1.)*exp(-d*2.6)*.16; vec3 hava = vec3(.20,.42,.90)*exp(-ac*16.)*.30*exp(-d*1.3);',
    '  vec3 disari = (isik*s*s + hava)*.9;',
    // harf yüzü: ışık aşağıdan, ufkun ardından gelir; yukarı çıktıkça çeliğe döner
    '  float al = exp(-ac*4.2); vec3 yuz = mix(vec3(.42,.47,.56), vec3(.93,.95,.99), al); yuz = mix(yuz, vec3(1.,.93,.84), exp(-d*3.6)*.75); yuz *= .97+.05*texture(noi, p/vec2(190.,3.)).r;',
    '  vec3 c = mix(disari, yuz, a)*e*smoothstep(-2.,0.,h); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233)))*43758.5453)-.5)/255.; o = vec4(max(c,0.), a*e*smoothstep(-2.,0.,h));',
    '}'].join('\n');
  function Ufuk(hero) {
    var ad = CX.$('#giris-ad'), o = null, cv = null, tex = null, pr = null, gen = -1, yeni = false, kutu = null, acik = true;
    function kur() {
      o = olc(ad); if (!o.w) return; var q = Math.min(window.devicePixelRatio || 1, 2), b = ad.getBoundingClientRect(), pay = 24, dar = window.innerWidth < 921;
      cv = tuval((o.w + pay * 2) * q, (o.h + pay * 2) * q); var g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(q, 0, 0, q, pay * q, pay * q); g.fillStyle = '#fff'; yaz(g, o); yeni = true;
      kutu = [b.left - pay, b.top + window.scrollY - pay, o.w + pay * 2, o.h + pay * 2];
      var s = o.satir[o.satir.length - 1], taban = b.top + window.scrollY + s.b, top = taban - s.px * (dar ? 0.15 : 0.17);
      CX.cosmos.sahne.arka = ciz; ufukYeri(top);
    }
    function ciz(c) {
      if (!kutu || !acik) return; var gl = c.gl, W = c.W;
      if (gen !== c.gen) { gen = c.gen; pr = c.build(gl, UF_V, UF_F); tex = null; yeni = true; }
      if (yeni) { yeni = false; if (tex) gl.deleteTexture(tex); tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 5); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, cv); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
      var E = c.yer, y = kutu[1] - window.scrollY; if (y + kutu[3] < 0) return;   // kaydırınca ad yazılarla yükselir, Dünya geride kalır
      var p = c.ready(gl, pr), v = p.u, a = Math.PI * 0.5 - 0.20 - c.mx * 0.05 - c.t * 0.0006, boy = kutu[3];
      gl.useProgram(p.p); c.sampler(p, 'ad', 5, tex); c.sampler(p, 'noi', 4, c.noi);
      gl.uniform4f(v.k, 0, 0, W, clamp(E.y - Math.sqrt(Math.max(0, E.R * E.R - W * W * 0.28)) + 4, 1, c.H)); gl.uniform2f(v.res2, W, c.H); gl.uniform4f(v.kutu, kutu[0], y, kutu[2], kutu[3]);
      gl.uniform3f(v.yer, E.x, E.y, E.R); gl.uniform2f(v.gun, E.x + Math.cos(a) * E.R * 0.995, E.y - Math.sin(a) * E.R * 0.995); gl.uniform1f(v.e, c.e); gl.uniform1f(v.boy, Math.max(boy, W * 0.42)); if (v.t) gl.uniform1f(v.t, c.t);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); hero.classList.add('hazir');
    }
    var tm = 0; function boyut() { clearTimeout(tm); tm = setTimeout(CX.safe('giris', function () { if (acik && Math.abs(o.w - ad.offsetWidth) > 1) kur(); }), 200); }
    window.addEventListener('resize', boyut); document.documentElement.classList.add('giris-ufuk');
    beklet(function () { if (!acik) return true; if (!CX.cosmos || !CX.cosmos.sahne) return false; CX.safe('giris', kur)(); });
    return { sok: function () { acik = false; window.removeEventListener('resize', boyut); document.documentElement.classList.remove('giris-ufuk'); if (CX.cosmos) { CX.cosmos.sahne.arka = null; ufukYeri(null); } hero.classList.remove('hazir'); } };
  }

  /* ---------- CAL ---------- */
  var SOZ = {
    bas: { tr: 'Ben CAL, Doğukan’ın asistanıyım. Seni tanırsam doğru yerden başlatırım.', en: 'I am CAL, Doğukan’s assistant. Tell me who you are and I will start you in the right place.' },
    sec: [
      { ad: { tr: 'İşe alım yapıyorum', en: 'I am hiring' },
        soz: { tr: 'Doğukan, iki savunma sanayii stajı yapmış bir Bilgisayar Programcılığı öğrencisi. E-E Ustalık Belgesi var. Ankara’da, staj ve Ar-Ge iş birliğine açık.', en: 'Doğukan is a Computer Programming student with two defence industry internships and an E-E Master Craftsman Certificate. He is in Ankara and open to internships and R&D work.' },
        yol: [['#iletisim', { tr: 'İletişime Geç', en: 'Get in Touch' }, '#contact-form .string'], ['#deneyim', { tr: 'Stajlarını gör', en: 'See his internships' }]] },
      { ad: { tr: 'Teknik biriyim', en: 'I am technical' },
        soz: { tr: 'Kablo ağacından ağ paketine kadar her katmana dokundu: IPC/WHMA-A-620 kablaj, lehim, PCB testi, Wireshark, Nmap, C, Python ve AWS.', en: 'He has touched every layer from wire harness to network packet: IPC/WHMA-A-620 harnessing, soldering, PCB testing, Wireshark, Nmap, C, Python and AWS.' },
        yol: [['#projeler', { tr: 'Projeleri İncele', en: 'View Projects' }, '#amiral'], ['#terminal', { tr: 'Terminali aç', en: 'Open the terminal' }]] },
      { ad: { tr: 'Merak edip geldim', en: 'Just curious' },
        soz: { tr: 'O zaman filmle başla. SON EMİR bu sitenin içinde oynuyor ve üç buçuk dakika sürüyor. Sonra GRID simülasyonunu gez.', en: 'Then start with the film. The Last Order plays inside this site and runs three and a half minutes. After that, try the GRID simulation.' },
        yol: [['#guncellemeler', { tr: 'Filme git', en: 'Go to the film' }, '.upd-film'], ['grid.html', { tr: 'GRID’i gez', en: 'Explore GRID' }]] }
    ], geri: { tr: 'Başa dön', en: 'Start over' }
  };
  function Cal() {
    var kok = CX.$('#giris-cal'), hal = -1, tm = 0;
    function soyle(p, metin) {
      clearInterval(tm); var i = 0; if (CX.sensor) CX.sensor.setMode('respond'); p.setAttribute('aria-label', metin);
      if (CX.reduced) { p.textContent = metin; son(); return; }
      var a = CX.el('span'), b = CX.el('span'); a.setAttribute('aria-hidden', 'true'); b.setAttribute('aria-hidden', 'true'); b.style.opacity = '0'; p.appendChild(a); p.appendChild(b); b.textContent = metin;
      tm = setInterval(function () { i += 2; a.textContent = metin.slice(0, i); b.textContent = metin.slice(i); if (i >= metin.length) { clearInterval(tm); son(); } }, 34);
      function son() { setTimeout(function () { if (CX.sensor) CX.sensor.setMode(null); }, 500); }
    }
    function bas() {
      kok.textContent = ''; var s = SOZ.sec[hal], p = CX.el('p', { class: 'soz' + (s ? ' uzun' : '') }), alt; kok.appendChild(p);
      if (!s) { alt = CX.el('div', { class: 'sec-list gel' }, SOZ.sec.map(function (q, i) { return CX.el('button', { type: 'button', text: CX.pick(q.ad), onclick: function () { hal = i; if (CX.sensor) { CX.sensor.blink(); CX.sensor.pulse(); } bas(); } }); })); kok.appendChild(alt); }
      else {
        kok.appendChild(CX.el('div', { class: 'yol gel' }, s.yol.map(function (y, i) { var a = CX.el('a', { class: 'btn' + (i ? ' btn-ghost' : ''), href: y[0], text: CX.pick(y[1]) }); if (y[2]) a.setAttribute('data-drop', y[2]); return a; })));
        kok.appendChild(CX.el('button', { type: 'button', class: 'geri', text: CX.pick(SOZ.geri), onclick: function () { hal = -1; bas(); } }));
      }
      soyle(p, CX.pick(s ? s.soz : SOZ.bas));
    }
    document.addEventListener('cx:lang', bas); bas();
    return { sok: function () { clearInterval(tm); document.removeEventListener('cx:lang', bas); kok.textContent = ''; if (CX.sensor) CX.sensor.setMode(null); } };
  }

  CX.register('giris', function () {
    var hero = CX.$('#hero'); if (!hero || !hero.classList.contains('giris')) return;
    var TUR = { mercek: Mercek, ufuk: Ufuk, cal: Cal }, su = null;
    function ac(ad) {
      if (su) { su.sok(); su = null; } hero.setAttribute('data-giris', ad); var is = CX.safe('giris', function () { if (!su && hero.getAttribute('data-giris') === ad) su = TUR[ad](hero); });
      if (document.fonts && document.fonts.load) document.fonts.load('800 80px ' + AILE, 'DOĞUKANÖZ').then(function () { return document.fonts.load('700 12px "JetBrains Mono"').catch(function () {}); }).then(is, is); else is();
    }
    ac(hero.getAttribute('data-giris') || 'mercek');
    CX.giris = { ac: ac };
  });
})();
