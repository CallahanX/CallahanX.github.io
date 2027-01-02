/* ==========================================================
   CALLAHAN // nano-site.js — Nano parçalardan kurulan görseller
   - İlk açılışta giriş fotoğrafı parçalardan birleşir
   - Proje görselleri ekrana ilk gelişlerinde CAL'ın gözünden çıkan
     parçalarla kurulur; her parça görselin kendi yerini taşır
   Hızlı kaydırmada, zayıf cihazda ya da bir hata olursa görsel
   beklemeden açılır. Hareket azaltma tercihinde hiçbiri çalışmaz.
   Sürü: js/nano.js · Uzaydaki dalga: js/cosmos-nano.js
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.register) return;
  var kok = document.documentElement;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ekranda(r) { return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight; }
  /** Öğenin ekrandaki yeri; aynı karede yüzlerce plaka sorar, bir kez ölçülür */
  function yeri(el) { var s = -1, r = null; return function (t) { if (t !== s || !r) { s = t; var q = el.getBoundingClientRect(); r = [q.left, q.top]; } return r; }; }

  /* Hızlı geçilen yerde gösteri yapılmaz */
  var hiz = 0, sonY = window.scrollY, sonT = performance.now();
  window.addEventListener('scroll', function () { var t = performance.now(), dt = Math.max(8, t - sonT); hiz = dt > 200 ? 0 : hiz * .6 + Math.abs(window.scrollY - sonY) / dt * 400; sonY = window.scrollY; sonT = t; }, { passive: true });
  function acele() { return kok.classList.contains('drop-cam') || performance.now() - sonT < 120 && hiz > 3200; }

  /** Çizilecek görsel. Dosyadan açılan sayfada tarayıcı yerel görseli WebGL'e vermez; js/dokular.js içindeki eşi kullanılır. */
  function asil(img) {
    if (!CX.dosyadan || !img) return img;
    if (!img.cxEs) { var v = (window.CX_DOKU || {})[(img.getAttribute('src') || '').split('?')[0]]; if (!v) return null; img.cxEs = new Image(); img.cxEs.src = v; }
    return img.cxEs;
  }
  function hazirMi(img) { var a = asil(img); return !!a && a.complete && a.naturalWidth > 0; }

  /** Görselin plakalara dağıtılacak kopyası; yuvarlak: fotoğraf çerçevesi dışarıda kalır */
  function yuz(img, r, yuvarlak) {
    var cn = document.createElement('canvas'), k = Math.min(window.devicePixelRatio || 1, 2, 1600 / r.width), g = cn.getContext('2d'), b = yuvarlak ? parseFloat(getComputedStyle(img).borderTopWidth) || 0 : 0, w = r.width - 2 * b, h = r.height - 2 * b;
    cn.width = Math.round(r.width * k); cn.height = Math.round(r.height * k); g.scale(k, k);
    if (yuvarlak) { g.beginPath(); g.arc(r.width / 2, r.height / 2, w / 2, 0, 7); g.clip(); }
    g.drawImage(asil(img), b, b, w, h);
    return { cv: cn, w: r.width, h: r.height, rad: 0 };
  }

  function foto(img) {
    var N = CX.nano, r = img.getBoundingClientRect(); if (!N || !N.hazir() || !ekranda(r) || !img.naturalWidth || !hazirMi(img)) return;
    var R = r.width, b = N.dose(R, R, N.boy(R * R * .78, 900, 3, 7), 0, true), a = [], i, at = yeri(img), son = function () { img.classList.remove('nano-saklan'); };
    for (i = 0; i < b.length; i += 2) { var w = Math.random() * 6.283, d = R * (.5 + Math.random() * .8); a.push(R / 2 + Math.cos(w) * d * 1.3, R / 2 + Math.sin(w) * d); }
    img.classList.add('nano-saklan');
    var h = N.akis({
      A: { slots: a, s: 1.2, at: at, face: yuz(img, r, true), from: [R / 2, R / 2] }, B: { slots: b, s: N.boy(R * R * .78, 900, 3, 7) * 1.03, at: at, hit: [R / 2, R / 2], yuz: true },
      gizliA: true, belge: true, ta: 0, taD: .24, tb: .40, tbD: .46, fl: .40, peel: .3, R: 30, sf: 2.3, hale: 0, tint: 0,
      yol: function (t, u, out) { var z = at(t), w = u * 6.283 * 1.5 + t * 3, q = R * (.62 - .2 * N.sm(t / .8)); out[0] = z[0] + R / 2 + Math.cos(w) * q; out[1] = z[1] + R / 2 + Math.sin(w) * q * .7; }, end: son
    });
    if (!h) son();
  }

  /** Parçaların çıktığı yer: görünüyorsa CAL'ın gözü */
  function kaynak(r) {
    var g = CX.$('#sensor-wrap'), q = g && g.getBoundingClientRect();
    if (q && q.width && q.top > 0 && q.bottom < window.innerHeight + 10 && !g.classList.contains('dock-hidden') && !g.classList.contains('nano-yol')) return [q.left + q.width / 2, q.top + q.height / 2, true];
    return [clamp(r.left + r.width / 2, 20, window.innerWidth - 20), window.innerHeight + 30, false];
  }
  function gorsel(img) {
    var N = CX.nano, r = img.getBoundingClientRect(); if (acele() || !N || !N.hazir() || !N.gl() || !ekranda(r) || !img.naturalWidth || !hazirMi(img) || N.say() > 2) return;
    var S = kaynak(r), s = N.boy(r.width * r.height, Math.min(3000, N.butce() * .7), 5, 12), b = N.dose(r.width, r.height, s, 0), a = N.dose(30, 30, 2.6, 0, true), hit = [clamp(S[0] - r.left, r.width * .1, r.width * .9), clamp(S[1] - r.top, r.height * .1, r.height * .9)];
    var yol = Math.max(1, Math.hypot(r.left + hit[0] - S[0], r.top + hit[1] - S[1])), uc = clamp(.2 + yol / 2600, .22, .5), egri = Math.min(140, yol * .22), at = yeri(img), son = function () { img.classList.remove('nano-saklan'); };
    img.classList.add('nano-saklan');
    var h = N.akis({
      A: { slots: a, s: 1.2, at: function () { return [S[0] - 15, S[1] - 15]; }, face: yuz(img, r), from: [15, 15] }, B: { slots: b, s: s * 1.03, at: at, hit: hit, yuz: true },
      gizliA: true, belge: true, ta: 0, taD: .12, tb: .10 + uc, tbD: .55, fl: .34, peel: .2, R: 20, sf: 2.8, hale: 0, tint: 0,
      yol: function (t, u, out) { var z = at(t), m = N.sm((t - u * .14) / uc), w = Math.sin(Math.PI * m) * egri, x = z[0] + hit[0], y = z[1] + hit[1]; out[0] = S[0] + (x - S[0]) * m - (y - S[1]) / yol * w; out[1] = S[1] + (y - S[1]) * m + (x - S[0]) / yol * w; }, end: son
    });
    if (!h) { son(); return; }
    if (S[2] && CX.sensor && /scan|lock/.test(CX.sensor.getMode())) CX.sensor.pulse();
  }

  CX.register('nano-site', function () {
    if (CX.reduced || !('IntersectionObserver' in window)) { kok.classList.remove('nano-ilk'); return; }

    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (!e.isIntersecting) return; io.unobserve(e.target); var i = CX.$('img', e.target); if (!i) return; if (i.complete) CX.safe('nano-gorsel', gorsel)(i); });
    }, { threshold: .4 });
    CX.$$('.shot-main').forEach(function (n) { asil(CX.$('img', n)); io.observe(n); });

    var img = CX.$('.pf-foto'), bitti = false;
    var basla = CX.safe('nano-ilk', function () {
      if (bitti) return;
      if (kok.classList.contains('warp-var')) { document.addEventListener('cx:vardi', basla, { once: true }); return; }   // sayfa geçişinin duvarı açılmaya başlasın
      bitti = true; kok.classList.remove('nano-ilk'); if (img) foto(img);
    });
    var g = asil(img) || img;
    if (!g || g.complete) requestAnimationFrame(basla); else { g.addEventListener('load', basla); g.addEventListener('error', basla); setTimeout(basla, 1200); }
  });
})();
