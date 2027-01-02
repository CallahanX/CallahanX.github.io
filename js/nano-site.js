/* ==========================================================
   CALLAHAN // nano-site.js — Sayfanın nano parçalardan kurulması
   - Kaydırdıkça kartlar CAL'ın gözünden çıkan sürüyle, başlıklar
     harf harf plakalarla kurulur
   - İlk açılışta fotoğraf, ad ve bağlantılar parçalardan birleşir
   - Menüdeki iz, basılan düğmeler, dil değişimi ve pencereler aynı
     malzemeyle davranır
   Hızlı kaydırmada, zayıf cihazda ya da bir hata olursa içerik
   beklemeden açılır. Hareket azaltma tercihinde hiçbiri çalışmaz.
   Sürü: js/nano.js · Kart zemini: js/nano-zemin.js · Stil: css/nano.css
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.register) return;
  var kok = document.documentElement;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ekranda(r) { return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight; }
  /** Öğenin ekrandaki yeri; aynı karede yüzlerce plaka sorar, bir kez ölçülür */
  function yeri(el) { var s = -1, r = null; return function (t) { if (t !== s || !r) { s = t; r = el.getBoundingClientRect(); } return r; }; }
  function zemin() { return !!(CX.zemin && CX.zemin.acik()); }

  /* ---------- Kaydırma hızı: hızlı geçilen yerde gösteri yapılmaz ---------- */
  var hiz = 0, sonY = window.scrollY, sonT = performance.now();
  window.addEventListener('scroll', function () { var t = performance.now(), dt = Math.max(8, t - sonT); hiz = dt > 200 ? 0 : hiz * .6 + Math.abs(window.scrollY - sonY) / dt * 400; sonY = window.scrollY; sonT = t; }, { passive: true });
  function acele() { return performance.now() - sonT < 120 && hiz > 3200; }

  /* ---------- Küçük parçalar ve zayıf cihaz: nokta nokta birleşme ---------- */
  function belirt(el, gec) {
    if (!el || el.classList.contains('nano-belir')) return;
    if (gec) el.style.setProperty('--gec', gec + 's');
    el.classList.add('nano-belir');
    var bit = function (e) { if (e && e.target !== el) return; el.removeEventListener('animationend', bit); el.classList.remove('nano-belir'); el.style.removeProperty('--gec'); };
    el.addEventListener('animationend', bit); setTimeout(bit, 1100 + (gec || 0) * 1000);
  }

  /* ---------- Parçaların çıktığı yer: görünüyorsa CAL'ın gözü ---------- */
  function kaynak(r) {
    var g = CX.$('#sensor-wrap'), q = g && g.getBoundingClientRect();
    if (q && q.width && q.left > -20 && q.top > 0 && q.bottom < window.innerHeight + 10 && !g.classList.contains('dock-hidden') && !g.classList.contains('nano-yol')) return { x: q.left + q.width / 2, y: q.top + q.height / 2, goz: true };
    return { x: clamp(r.left + r.width * (r.left < window.innerWidth * .4 ? .1 : .9), 20, window.innerWidth - 20), y: window.innerHeight + 30, goz: false };
  }

  /** Kartı kurar: sürü karta varır, plakalar yerine oturdukça zemin ve yazı açılır */
  function kart(el, o) {
    o = o || {};
    var N = CX.nano, r = el.getBoundingClientRect();
    if (!zemin() || !CX.zemin.var(el) || !N || !N.hazir() || !ekranda(r) || N.say() > 5) { CX.zemin && CX.zemin.ciz(); belirt(el, o.gec); return; }
    var k = N.kutu(el), S = o.S || kaynak(r), hit = o.hit || [clamp(S.x - r.left, k.x + 8, k.x + k.w - 8), clamp(S.y - r.top, k.y + 8, k.y + k.h - 8)], tum = CX.zemin.hucre(el, k.y - 12, k.y + k.h + 30);
    if (tum.length < 24) { belirt(el); return; }
    var n = tum.length / 2, but = Math.min(n, Math.round(N.butce() * (o.pay || .26))), sl = [], i, bas = (o.gec || 0), D = o.sure || clamp(.26 + Math.hypot(k.w, k.h) / 3000, .30, .52);
    for (i = 0; i < n; i++) if (Math.random() < but / n) sl.push(tum[i * 2], tum[i * 2 + 1]);
    var A = N.dose(30, 30, 2.6, 0, true), h = null, V = [0, 0], yol = Math.hypot(r.left + hit[0] - S.x, r.top + hit[1] - S.y), ucus = clamp(.16 + yol / 2600, .18, .46), tb = bas + .10 + ucus, egri = (Math.random() - .5) * Math.min(160, yol * .3), yer = yeri(el);
    var ac = function (R) { CX.zemin.kirp(el, hit[0], hit[1], R === Infinity ? Infinity : R > 0 ? R + 34 : 0, 64); el.style.clipPath = R === Infinity ? '' : 'circle(' + Math.max(0, R - 26).toFixed(0) + 'px at ' + hit[0].toFixed(0) + 'px ' + hit[1].toFixed(0) + 'px)'; };
    var bit = function () { el.style.clipPath = ''; CX.zemin.kirp(el, hit[0], hit[1], Infinity); };
    el.style.clipPath = 'circle(0px)'; CX.zemin.kirp(el, hit[0], hit[1], 0);
    h = N.akis({
      A: { slots: A, s: 1.2, at: function () { return [S.x - 15, S.y - 15]; }, from: [15, 15] }, gizliA: true,
      B: { slots: sl, s: CX.zemin.EN / 1.78, hit: hit, at: function (t) { var q = yer(t); return [q.left, q.top]; } },
      belge: true, eri: true, hold: .02, don: .26, ta: bas, taD: .10, tb: tb, tbD: D, fl: .30, peel: .2, R: o.R || 18, sf: 2.7, tint: o.tint || 0, hale: 0,
      yol: function (t, u, out) { var q = yer(t), m = N.sm((t - bas - u * .12) / ucus), w = Math.sin(Math.PI * m) * egri; V[0] = q.left + hit[0]; V[1] = q.top + hit[1]; out[0] = S.x + (V[0] - S.x) * m - (V[1] - S.y) / Math.max(yol, 1) * w; out[1] = S.y + (V[1] - S.y) * m + (V[0] - S.x) / Math.max(yol, 1) * w; },
      kare: function (t) { ac(h ? h.run.acik(t + .08) : 0); },
      end: bit
    });
    if (!h) { bit(); return; }
    if (S.goz && CX.sensor && /scan|lock/.test(CX.sensor.getMode())) CX.sensor.pulse();
  }

  /** Başlığı kurar: yazının üstüne düşen plakalar harfleri oluşturur, sonra gerçek yazı açılır */
  function baslik(el, gec) {
    var N = CX.nano, r = el.getBoundingClientRect();
    if (!N || !N.hazir() || !N.gl() || !ekranda(r) || N.say() > 4) { belirt(el, gec); return; }
    var f = N.yazi(el), k = f.k, px = parseFloat(getComputedStyle(el).fontSize) || 30, s = clamp(px / 15, 1.5, 3), t = N.dose(f.w, f.h, s, 0), b = [], i, v = f.g.getImageData(0, 0, f.cv.width, f.cv.height).data, W = f.cv.width, H = f.cv.height;
    var dolu = function (x, y) { var X = Math.round(x * k), Y = Math.round(y * k); return X >= 0 && Y >= 0 && X < W && Y < H && v[(Y * W + X) * 4 + 3] > 40; }, q = s * .72;
    for (i = 0; i < t.length; i += 2) { var x = t[i], y = t[i + 1]; if (dolu(x, y) || dolu(x + q, y) || dolu(x - q, y) || dolu(x, y + q) || dolu(x, y - q)) b.push(x, y); }
    if (b.length < 20 || b.length > 5200) { belirt(el, gec); return; }
    var a = []; for (i = 0; i < b.length; i += 2) { var w = Math.random() * 6.283, d = 30 + Math.random() * 150; a.push(b[i] + Math.cos(w) * d, b[i + 1] + Math.sin(w) * d * .8 + 20); }
    var yer = yeri(el), at = function (t2) { var z = yer(t2); return [z.left, z.top - f.ust]; }, g = gec || 0, son = function () { el.classList.remove('nano-saklan'); };
    el.classList.add('nano-saklan');
    var h = N.akis({
      A: { slots: a, s: .9, at: at, face: f, from: [0, f.h / 2] }, B: { slots: b, s: s * 1.04, at: at, hit: [0, f.h / 2], yuz: true },
      gizliA: true, belge: true, ta: g, taD: .22, tb: g + .30, tbD: .36, fl: .30, peel: .24, R: 12, sf: 1.7, hale: 0, tint: 0,
      yol: function (t2, u, out) { var z = at(t2); out[0] = z[0] + f.w * u + Math.sin(u * 9 + t2 * 5) * 16; out[1] = z[1] + f.h * .5 + Math.cos(u * 8 - t2 * 5) * 14; }, end: son
    });
    if (!h) son();
  }

  /** Fotoğraf yuvarlağı: her plaka fotoğrafın kendi parçasını taşır */
  function foto(img, gec) {
    var N = CX.nano, r = img.getBoundingClientRect(); if (!N || !N.hazir() || !ekranda(r) || !img.complete || !img.naturalWidth) { belirt(img, gec); return; }
    var cn = document.createElement('canvas'), k = Math.min(window.devicePixelRatio || 1, 2), g = cn.getContext('2d'), bw = parseFloat(getComputedStyle(img).borderTopWidth) || 0, son = function () { img.classList.remove('nano-saklan'); };
    cn.width = cn.height = Math.round(r.width * k); g.scale(k, k); g.beginPath(); g.arc(r.width / 2, r.width / 2, r.width / 2 - bw, 0, 7); g.clip();
    g.drawImage(img, bw, bw, r.width - 2 * bw, r.width - 2 * bw);
    var s = N.boy(r.width * r.width * .78, 900, 3, 7), b = N.dose(r.width, r.width, s, 0, true), a = [], i, yer = yeri(img), at = function (t) { var z = yer(t); return [z.left, z.top]; }, t0 = gec || 0;
    for (i = 0; i < b.length; i += 2) { var w = Math.random() * 6.283, d = r.width * (.5 + Math.random() * .8); a.push(r.width / 2 + Math.cos(w) * d * 1.3, r.width / 2 + Math.sin(w) * d); }
    img.classList.add('nano-saklan');
    var h = N.akis({
      A: { slots: a, s: 1.2, at: at, face: { cv: cn, w: r.width, h: r.width, rad: 0 }, from: [r.width / 2, r.width / 2] }, B: { slots: b, s: s * 1.03, at: at, hit: [r.width / 2, r.width / 2], yuz: true },
      gizliA: true, belge: true, ta: t0, taD: .24, tb: t0 + .40, tbD: .46, fl: .40, peel: .3, R: 30, sf: 2.3, hale: 0, tint: 0,
      yol: function (t, u, out) { var z = at(t), w = u * 6.283 * 1.5 + t * 3, R = r.width * (.62 - .2 * N.sm(t / .8)); out[0] = z[0] + r.width / 2 + Math.cos(w) * R; out[1] = z[1] + r.width / 2 + Math.sin(w) * R * .7; }, end: son
    });
    if (!h) son();
  }

  /* ---------- Kaydırınca kurulma (js/core.js çağırır) ---------- */
  var bekleyen = 0;
  CX.belir = function (n) {
    if (CX.reduced || n.nanoKuruldu) return;
    var hizli = acele() || kok.classList.contains('drop-cam'), z = zemin(), k = [], r = n.getBoundingClientRect();
    if (!ekranda(r)) { if (CX.zemin) CX.zemin.ciz(); return; }
    if (z) { if (CX.zemin.var(n)) k = [n]; else k = CX.$$('.nano-y', n).filter(function (e) { return CX.zemin.var(e); }); }
    if (hizli) { if (CX.zemin) CX.zemin.ciz(); belirt(n); return; }
    if (k.length) {
      // yan yana gelen kartlar sırayla kurulur
      k.forEach(function (e) { kart(e, { gec: Math.min(.3, bekleyen * .10) }); bekleyen++; setTimeout(function () { bekleyen--; }, 260); });
      if (k[0] !== n) CX.$$('.method-head, .eyebrow', n).forEach(function (e) { belirt(e); });
      return;
    }
    var b = CX.$('.sec-title', n);
    if (b) { baslik(b); Array.prototype.forEach.call(n.children, function (c) { if (c !== b) belirt(c, .12); }); return; }
    belirt(n);
  };

  CX.register('nano-site', function () {
    if (CX.reduced) { kok.classList.remove('nano-ilk'); return; }
    kok.classList.add('nano-var');

    /* ---------- Kenar hattı ---------- */
    var hero = CX.$('#hero'), alt = CX.$('.site-footer');
    if (hero && alt && CX.$('#sensor-wrap') && CX.zemin) {
      var hat = CX.el('div', { class: 'nano-omurga', 'aria-hidden': 'true' }), olc = function () { var y = window.scrollY, a = hero.getBoundingClientRect().bottom + y, b = alt.getBoundingClientRect().top + y; hat.style.top = a.toFixed(0) + 'px'; hat.style.height = Math.max(0, b - a).toFixed(0) + 'px'; };
      document.body.appendChild(hat); olc(); if (window.ResizeObserver) new ResizeObserver(olc).observe(CX.$('#main')); CX.zemin.topla();
    }

    /* ---------- Menüdeki iz ---------- */
    var nl = CX.$('#nav-links');
    if (nl && CX.$('a.active, a[aria-current]', nl) || nl && hero) {
      var iz = CX.el('span', { class: 'nano-iz', 'aria-hidden': 'true' }), p = [], i, N = 9, son = null;
      for (i = 0; i < N; i++) { p.push(CX.el('i')); iz.appendChild(p[i]); }
      var koy = function () {
        var a = CX.$('a.active', nl); if (!a || !a.offsetWidth || window.innerWidth < 1161) { iz.style.opacity = '0'; return; }
        iz.style.opacity = ''; var x = a.offsetLeft + 10, w = a.offsetWidth - 20, y = a.offsetTop + a.offsetHeight - 3, sag = son === null || x > son; son = x;
        p.forEach(function (e, j) { e.style.transitionDelay = ((sag ? N - 1 - j : j) * 24) + 'ms'; e.style.transform = 'translate(' + (x + w * (j + .5) / N).toFixed(1) + 'px,' + y + 'px) scale(' + (w / N / 7.4).toFixed(2) + ',.62)'; });
      };
      nl.appendChild(iz); nl.classList.add('nano-iz-var'); koy();
      new MutationObserver(koy).observe(nl, { attributes: true, attributeFilter: ['class'], subtree: true });
      window.addEventListener('resize', koy); document.addEventListener('cx:lang', function () { setTimeout(koy, 30); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(koy);
    }

    /* ---------- Basılan düğme ---------- */
    document.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || !CX.nano) return;
      var b = e.target.closest && e.target.closest('.btn, .kbd-btn, .lang-switch button, .cal-chip, .cal-send, .chips button, .flow-node, .term-close, .upd-play, .upd-pause, .film-btn');
      if (!b || b.disabled || b.matches('.drop-out, [data-drop]') || kok.classList.contains('film-on') || !CX.nano.hazir()) return;
      CX.nano.sicra(b, e.clientX, e.clientY, b.matches('.btn:not(.btn-ghost), .cal-send, [aria-pressed="true"]') ? 1 : 0);
    }, { passive: true });

    /* ---------- Dil değişince yazılar yeniden birleşir ---------- */
    var ilkDil = true;
    document.addEventListener('cx:lang', function () {
      if (ilkDil) { ilkDil = false; if (performance.now() < 1500) return; }
      CX.$$('.reveal.in, .pf-sol, .pf-sag').forEach(function (n) { if (ekranda(n.getBoundingClientRect())) belirt(n); });
    });

    /* ---------- Pencereler ---------- */
    var acilan = function (n, kutu, tint) { // açıldığı anda parçalardan kurulur; fare basılan yerden, yoksa üstten
      if (!n || !kutu) return; var onceki = gorunur(n);
      new MutationObserver(function () { var s = gorunur(n); if (s && !onceki) { if (CX.nano && CX.nano.hazir()) { kutu.classList.add('nano-kur'); if (!CX.nano.kur(kutu, { from: [bas.x, bas.y], tint: tint, end: function () { kutu.classList.remove('nano-kur'); } })) { kutu.classList.remove('nano-kur'); belirt(kutu); } } else belirt(kutu); } onceki = s; }).observe(n, { attributes: true, attributeFilter: ['hidden', 'class', 'open'] });
    }, gorunur = function (n) { return !n.hidden && (n.tagName !== 'DIALOG' || n.open) && (!n.classList.contains('drawer') || n.classList.contains('open')); }, bas = { x: window.innerWidth / 2, y: 40 };
    window.addEventListener('pointerdown', function (e) { bas.x = e.clientX; bas.y = e.clientY; }, { passive: true, capture: true });
    window.addEventListener('keydown', function () { bas.x = window.innerWidth / 2; bas.y = 40; }, true);
    acilan(CX.$('#palette'), CX.$('.palette-panel'), 0); acilan(CX.$('#about-drawer'), CX.$('#about-drawer'), 1);
    CX.$$('dialog').forEach(function (d) { new MutationObserver(function () { if (d.open) belirt(d); }).observe(d, { attributes: true, attributeFilter: ['open'] }); });

    /* ---------- İlk açılış ---------- */
    var sol = CX.$('.pf-sol'), sag = CX.$('.pf-sag');
    if (!sol || !kok.classList.contains('nano-ilk')) { // alt sayfalar: başlık ve ekrandaki ilk levha
      yaziHazir(function () {
        kok.classList.remove('nano-ilk'); var h1 = CX.$('.page-hero h1, .article-hero h1'), n = 0;
        if (h1 && ekranda(h1.getBoundingClientRect())) baslik(h1, .05);
        CX.$$('.legal-note, .gp-nav, .prose, .legal-doc > .legal-sec').forEach(function (e) { var r = e.getBoundingClientRect(); if (n < 2 && ekranda(r) && r.top < window.innerHeight - 40) kart(e, { gec: .12 + n++ * .14, S: h1 && { x: 30, y: h1.getBoundingClientRect().bottom } }); });
      });
      return;
    }
    var img = CX.$('.pf-foto', sol), basla = function () {
      if (!kok.classList.contains('nano-ilk')) return;
      kok.classList.remove('nano-ilk');
      var F = CX.$('.pf-foto-k', sol), fr = F.getBoundingClientRect();
      foto(img, 0); baslik(CX.$('h1', sol), .22);
      Array.prototype.forEach.call(sol.children, function (c, j) { if (c !== F && c.tagName !== 'H1') belirt(c, .30 + j * .05); });
      CX.$$('.pf-bas, .pf-is', sag).forEach(function (c, j) { belirt(c, .25 + j * .15); });
      // göz kartın içindedir: kırpma verilmez, yalnızca zemini kurulur
      CX.$$('.pf-bag a, .pf-bag #cal-ask', sag).forEach(function (c, j) { kart(c, { gec: .18 + j * .09, pay: .09, S: { x: fr.left + fr.width / 2, y: fr.top + fr.height / 2 }, R: 12 }); });
      if (zemin() && CX.$('.pf-halka')) { var hl = CX.$('.pf-halka'), T = performance.now(); CX.zemin.kirp(hl, 0, 0, 0); CX.zemin.surdur(function (now) { var t = (now - T) / 900; CX.zemin.kirp(hl, 0, 0, t >= 1 ? Infinity : t * 260); return t < 1; }); }
    };
    yaziHazir(function () { if (img.complete) basla(); else { img.addEventListener('load', basla); img.addEventListener('error', basla); setTimeout(basla, 1200); } });
    function yaziHazir(f) { // yazı tipi yüklenmiş ve sayfa geçişinin duvarı açılmaya başlamış olmalı
      var bir = false, g = CX.safe('nano-ilk', function () { if (bir) return; if (kok.classList.contains('warp-var')) { document.addEventListener('cx:vardi', g, { once: true }); return; } bir = true; requestAnimationFrame(function () { requestAnimationFrame(CX.safe('nano-ilk', f)); }); }); if (document.fonts && document.fonts.ready) document.fonts.ready.then(g); setTimeout(g, 700); }
  });
})();
