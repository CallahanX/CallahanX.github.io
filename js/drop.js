/* ==========================================================
   CALLAHAN // drop.js — Aşağıdaki bir bölüme götüren düğmelerin nano geçişi
   Düğme basılan noktadan başlayarak nano plakalara ayrılır; sürü
   sıvı metal gibi akarken sayfa bölüme iner. Parçalar bölümün
   üstünde kenetlenip yüzeyi kurar, sonra dönerek gerçek içeriği açar.
   Kullanım: href="#bolum" data-drop="#kurulacak-kart"
   - Tekerlek, dokunma veya kaydırma tuşu denetimi hemen geri verir
   - Hareket azaltma tercihinde, kısa ekranda ya da bir hata olursa
     bağlantı olağan çapa gibi çalışır
   - Yukarı dönülünce düğme yuvasında nano parçalardan yeniden kurulur
   Sürü motoru: js/nano.js
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.register) return;

  var T_CAM = 0.20;         // sayfa kaymaya başlar (saniye)
  var KUR = 0.62;           // kart bu sürede döşenir

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function camEase(u) { u = clamp(u, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); }

  CX.register('drop', function () {
    if (CX.reduced || !CX.nano || !('IntersectionObserver' in window)) return;
    var root = document.documentElement, sm = CX.nano.sm;
    var run = null;

    /* ---------- Yuva: düğmenin yeri yeniden görününce parçalar geri kenetlenir ---------- */
    function plug(btn) {
      var r = btn.getBoundingClientRect(), bos = function () { btn.classList.remove('drop-out', 'nano-gizli'); };
      if (!r.width || !CX.nano.hazir()) { bos(); return; }
      btn.classList.remove('drop-out'); btn.classList.add('nano-gizli');
      var f = CX.nano.yuz(btn), s = CX.nano.boy(r.width * r.height, 420, 2.6, 6), b = CX.nano.dose(r.width, r.height, s, f.rad), a = [], i, n = b.length;
      for (i = 0; i < n; i += 2) { var q = Math.random() * 6.283, d = 70 + Math.random() * 120; a.push(r.width / 2 + Math.cos(q) * d * 1.5, r.height / 2 + Math.sin(q) * d); }
      var at = function () { var k = btn.getBoundingClientRect(); return [k.left, k.top]; };
      var h = CX.nano.akis({
        A: { slots: a, s: 1.4, at: at, face: f, from: [r.width / 2, r.height / 2] }, B: { slots: b, s: s, at: at, hit: [r.width * .5, r.height * .5], yuz: true },
        gizliA: true, ta: 0, taD: .12, tb: .34, tbD: .30, fl: .30, peel: .26, R: 20, sf: 2.4, hale: 0, tint: btn.matches('.btn-ghost, .upd-go') ? 0 : 1,
        yol: function (t, u, out) { var k = at(), w = 1 - sm(t / .5); out[0] = k[0] + r.width * (.5 + (u - .5) * .9) + Math.sin(u * 8 + t * 6) * 40 * w; out[1] = k[1] + r.height / 2 + Math.cos(u * 7 + t * 5) * 34 * w; },
        end: bos
      });
      if (!h) bos();
    }
    function awaitPlug(btn) {
      new IntersectionObserver(function (en, io) {
        if (run && run.btn === btn) { io.disconnect(); return; }   // bu arada yeniden basıldı
        if (!en[en.length - 1].isIntersecting) return;
        io.disconnect();
        if (btn.classList.contains('drop-out')) plug(btn);
      }, { threshold: 0.6 }).observe(btn);
    }

    /* ---------- Başlat ---------- */
    document.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('a[data-drop]');
      if (!btn) return;
      if (run) { if (run.btn === btn) e.preventDefault(); return; }
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      try { if (start(btn, e)) e.preventDefault(); }   // uygun değilse olağan çapa davranışı
      catch (err) { if (window.console) console.warn('[CX:drop]', err); btn.classList.remove('drop-out'); if (run) son(); }
    });

    /** Karttaki canlı nano levhalar; canlı zemin kapalıysa null */
    function levhalar(card) { var a = CX.zemin && CX.zemin.acik() ? [card].concat(CX.$$('.nano-y', card)).filter(CX.zemin.var) : []; return a.length ? a : null; }
    function hucreler(a, c, ust, alt) {
      var o = []; a.forEach(function (el) { var r = el.getBoundingClientRect(), x = r.left - c.left, y = r.top - c.top, h = CX.zemin.hucre(el, ust - y, alt - y), i; for (i = 0; i < h.length; i += 2) o.push(h[i] + x, h[i + 1] + y); });
      return o;
    }

    /** Sayfanın duracağı yer: tarayıcının çapa hizasıyla aynı */
    function goal(section) {
      var pad = (parseFloat(getComputedStyle(root).scrollPaddingTop) || 0) + (parseFloat(getComputedStyle(section).scrollMarginTop) || 0);
      return Math.min(section.getBoundingClientRect().top + window.scrollY - pad, root.scrollHeight - window.innerHeight);
    }

    function start(btn, e) {
      var section = CX.$(btn.getAttribute('href')), card = CX.$(btn.getAttribute('data-drop'));
      if (!section || !card || window.innerHeight < 420 || getComputedStyle(card).visibility === 'hidden' || !CX.nano.hazir()) return false;
      // Karta varınca görünecek alanı (kaydırınca-belirme beklenmesin)
      CX.$$('header.reveal', section).forEach(function (n) { n.classList.add('in'); });
      [].concat(card.closest('.reveal') || [], CX.$$('.reveal', card)).forEach(function (n) { n.classList.add('in'); n.nanoKuruldu = true; });   // kartı bu sürü kurar, ikinci kez kurulmaz
      var V = window.innerHeight, r = btn.getBoundingClientRect(), from = window.scrollY, to = goal(section), dist = to - from, c = card.getBoundingClientRect();
      var top = c.top - dist, gT = Math.max(0, 72 - top), gB = Math.min(c.height, V - 6 - top);      // kartın varışta ekranda kalan dilimi
      if (!r.width || dist < 300 || gB - gT < 60) return false;

      var N = CX.nano, face = N.yuz(btn), bs = N.boy(r.width * r.height, 430, 2.5, 6), as = N.dose(r.width, r.height, bs, face.rad);
      var ks = N.boy(c.width * (gB - gT), N.butce(), 6.5, 30), rad = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0, Z = levhalar(card), sl = Z ? hucreler(Z, c, gT, gB) : N.dose(c.width, gB - gT, ks, rad), i, pay = Math.min(1, N.butce() / (sl.length / 2));
      if (Z) { ks = CX.zemin.EN / 1.8; if (pay < 1) { var az = []; for (i = 0; i < sl.length; i += 2) if (Math.random() < pay) az.push(sl[i], sl[i + 1]); sl = az; } }   // plakalar kartın canlı zeminindeki yerlerine oturur
      else for (i = 1; i < sl.length; i += 2) sl[i] += gT;
      var hit = [c.width * clamp((r.left + r.width / 2 - c.left) / c.width, .16, .84), gT + Math.min(70, (gB - gT) * .3)];
      var klav = !e || !e.detail, click = [klav ? r.width / 2 : e.clientX - r.left, klav ? r.height / 2 : e.clientY - r.top];
      var dur = clamp(0.85 + dist / 12500, 0.9, 1.7), tb = T_CAM + dur * .84, tint = btn.matches('.btn-ghost, .upd-go') ? 0 : 1;

      var R = run = { btn: btn, section: section, card: card, from: from, camOn: true, last: 0, looked: false, camV: 0, quit: 0, ac: null, teller: CX.$$('.string', card), h: null };
      var px = r.left, py = r.top + from, bas = [0, 0], orta = [0, 0];
      var kt = -1, kyer = null, kart = function (t) { if (t !== kt || !kyer) { var k = card.getBoundingClientRect(); kt = t; kyer = [k.left, k.top]; } return kyer; };   // aynı karede bir kez ölçülür
      var kirp = function (q) { if (Z) CX.zemin.kirp(card, hit[0], hit[1], q === Infinity ? Infinity : q > 0 ? q + 34 : 0, 64); card.style.clipPath = q === Infinity ? '' : 'circle(' + q.toFixed(0) + 'px at ' + hit[0].toFixed(0) + 'px ' + hit[1].toFixed(0) + 'px)'; };
      R.ac = function () { kirp(Infinity); }; kirp(0);

      R.h = N.akis({
        A: { slots: as, s: bs, face: face, from: click, at: function () { return [px, py - window.scrollY]; } },
        B: { slots: sl, s: ks * 1.01, hit: hit, at: kart },
        ta: .10, taD: .26, tb: tb, tbD: KUR, fl: .44, hold: Z ? .05 : .13, don: Z ? .30 : .2, eri: !!Z, peel: .38, R: Math.min(34, window.innerWidth * .07), sf: 3.1, tint: tint,
        yol: function (t, u, out) { // baş önden gider, kuyruk sayfanın akışıyla yukarı uzar
          var k = kart(t), q = t - u * .20, V2 = window.innerHeight, W2 = window.innerWidth, hx = W2 * .5 + (r.left + r.width / 2 - W2 * .5) * .45;
          var a = sm((q - .12) / .55), b = sm((t - tb + .34) / .40), w = 1 - b;
          bas[0] = r.left + r.width * (.5 + (u - .5) * .7 * (1 - a)); bas[1] = py + r.height / 2 - window.scrollY;
          out[0] = bas[0] + (hx - bas[0]) * a; out[1] = bas[1] + (V2 * .56 - bas[1]) * a;
          var L = Math.min(V2 * .46, 90 + Math.abs(R.camV) * .07) * a * w;
          out[1] -= (u - .25) * L; out[0] += Math.sin(u * 5.2 + t * 4.6) * (18 + 46 * u) * a * w;
          out[0] += (k[0] + hit[0] - out[0]) * b; out[1] += (Math.min(k[1] + hit[1], V2 * .8) - out[1]) * b;
          if (u < .1) { orta[0] = out[0]; orta[1] = out[1]; }
        },
        kare: function (t, dt) { return kare(t, dt, kirp); },
        end: function () { if (run === R) son(); }
      });
      if (!R.h) { run = null; R.ac(); return false; }
      R.orta = orta; R.dur = dur; R.tb = tb;
      btn.classList.add('drop-out');
      root.classList.add('drop-cam');
      listen(true);
      // Adres hemen işlenir: "geri" tuşu, olağan çapadaki gibi düğmenin olduğu yere döndürür
      if (location.hash !== btn.hash) history.pushState(null, '', btn.hash);
      return true;
    }

    /** Tarayıcının kendi çapa davranışı: hedefe hizalar, klavye odağını oradan sürdürür */
    function anchor(btn) { location.replace(btn.hash); }
    function calIdle() { var m = CX.sensor && CX.sensor.getMode(); return m === 'scan' || m === 'lock'; }

    /* ---------- Kamera ve açılış (motor her karede çağırır) ---------- */
    function kare(t, dt, kirp) {
      var R = run; if (!R) return false;
      R.last = t;
      if (R.camOn) {
        var u = clamp((t - T_CAM) / R.dur, 0, 1), d = goal(R.section) - R.from;
        R.camV = u > 0 && u < 1 ? d * 30 * u * u * (1 - u) * (1 - u) / R.dur : 0;
        window.scrollTo(0, R.from + d * camEase(u));
        if (u >= 1 && t > R.tb + .25) { freeCam(); anchor(R.btn); }
      } else R.camV = 0;
      if (R.quit) { R.h.run.fade = 1 - (t - R.quit) / .22; if (R.h.run.fade <= 0) return false; }
      var q = R.h ? R.h.run.acik(t) : 0;
      if (!R.quit) kirp(q);
      // Açılan alan formun tellerine değdikçe teller titreşir
      if (q > 0 && R.teller.length && CX.strings) {
        var c = R.card.getBoundingClientRect(), o = R.orta;
        R.teller = R.teller.filter(function (s) { var b = s.getBoundingClientRect(); if (q !== Infinity && Math.abs(b.top - c.top) > q * .8) return true; CX.strings.release(s, -2.4); return false; });
      }
      if (t > R.tb && !R.vur) { R.vur = true; if (CX.sensor && CX.sensor.pulse && calIdle()) CX.sensor.pulse(); }
      // CAL'ın gözü sürüyü izler (panelde konuşuyorsa karışılmaz)
      if (t > R.tb + KUR) { if (R.looked) { R.looked = false; CX.sensor.lookAt(null); } }
      else if (calIdle()) { R.looked = true; CX.sensor.lookAt(R.orta[0], R.orta[1]); }
      return true;
    }

    /* ---------- Kullanıcı araya girerse denetim onundur ---------- */
    var KEYS = { ArrowUp: 1, ArrowDown: 1, PageUp: 1, PageDown: 1, Home: 1, End: 1, ' ': 1, Escape: 1, Tab: 1 };
    function takeOver(e) {
      if (!run || (e.type === 'keydown' && !KEYS[e.key])) return;
      // Çift tıklama geçişi kesmesin
      if (/^(pointerdown|touchstart)$/.test(e.type) && (run.last < 0.4 || run.btn.contains(e.target))) return;
      freeCam();
      if (run.last < run.tb && !run.quit) { run.quit = run.last || 0.001; run.ac(); }   // daha varmadıysa sürü söner, bölüm açılır
    }
    function onHide(e) { if (run && !e.detail) dur(); }
    function dur() { if (run) { var R = run; if (R.camOn) { freeCam(); anchor(R.btn); } if (R.h) R.h.stop(); } }
    function listen(on) {
      var f = on ? 'addEventListener' : 'removeEventListener';
      window[f]('wheel', takeOver, { passive: true });
      window[f]('touchstart', takeOver, { passive: true });
      window[f]('pointerdown', takeOver, { passive: true });
      window[f]('keydown', takeOver);
      window[f]('resize', onResize);
      document[f]('cx:overlay', takeOver);
      document[f]('cx:visibility', onHide);
    }
    var gen = window.innerWidth;
    function onResize() { if (window.innerWidth !== gen) { gen = window.innerWidth; dur(); } }   // telefonda adres çubuğu gizlenince kesilmesin
    function freeCam() { if (run) run.camOn = false; root.classList.remove('drop-cam'); }

    function son() {
      var R = run; run = null;
      listen(false);
      root.classList.remove('drop-cam');
      if (!R) return;
      if (R.ac) R.ac();
      if (R.looked) CX.sensor.lookAt(null);
      if (R.camOn && !R.quit) anchor(R.btn);
      awaitPlug(R.btn);
    }
  });
})();
