/* ==========================================================
   CALLAHAN // sensor.js — Merkez Optik Sensör
   İç iris, fare imlecini lerp (doğrusal yumuşatma) ile takip eder;
   kilit braketleri daha geç gelerek "odaklanma" hissi verir.
   İmleç bir süre hareket etmezse sensör yavaş bir tarama
   desenine geçer. Sensör sayfayla birlikte gezer (hero yuvası ↔ köşe HUD).
   Görüntüyü js/nano-eye.js çizer; WebGL yoksa SVG göz çalışır.
   Sekme gizlendiğinde requestAnimationFrame döngüsü tamamen durur.
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.register) return;

  CX.register('sensor', function () {
    var wrap = CX.$('#sensor-wrap');
    var svg = CX.$('#sensor-svg');
    var iris = CX.$('#sensor-iris');
    var pupil = CX.$('#sensor-pupil');
    var lock = CX.$('#sensor-lock');
    if (!wrap || !svg || !iris || !pupil || !lock) return;

    var NS = 'http://www.w3.org/2000/svg';
    var C = 200;              // SVG merkez koordinatı
    var MAX_IRIS = 46;        // irisin merkezden en fazla kayması (SVG birimi)
    var LERP_IRIS = 0.12;
    var LERP_LOCK = 0.07;
    var IDLE_MS = 2200;

    // Kadran çentikleri ve iris lifleri (bir kez çizilir)
    var ticks = CX.$('#sensor-ticks');
    if (ticks) {
      for (var i = 0; i < 120; i += 5) {   // sade: yalnızca seyrek çentikler
        var a = (i / 120) * Math.PI * 2;
        var major = i % 10 === 0;
        var r1 = 150, r2 = major ? 144 : 147;
        var ln = document.createElementNS(NS, 'line');
        ln.setAttribute('x1', (C + Math.cos(a) * r1).toFixed(2));
        ln.setAttribute('y1', (C + Math.sin(a) * r1).toFixed(2));
        ln.setAttribute('x2', (C + Math.cos(a) * r2).toFixed(2));
        ln.setAttribute('y2', (C + Math.sin(a) * r2).toFixed(2));
        ln.setAttribute('class', (major && i % 30 === 0 ? 's-red' : 's-line') + (major ? ' tk-major' : ' tk-minor'));
        ln.setAttribute('stroke-width', major ? '1.4' : '1');
        ticks.appendChild(ln);
      }
    }
    var fibers = CX.$('#iris-fibers');
    if (fibers) {
      for (var f = 0; f < 36; f++) {
        var b = (f / 36) * Math.PI * 2;
        var p = document.createElementNS(NS, 'line');
        p.setAttribute('x1', (C + Math.cos(b) * 24).toFixed(2));
        p.setAttribute('y1', (C + Math.sin(b) * 24).toFixed(2));
        p.setAttribute('x2', (C + Math.cos(b) * (f % 3 === 0 ? 57 : 50)).toFixed(2));
        p.setAttribute('y2', (C + Math.sin(b) * (f % 3 === 0 ? 57 : 50)).toFixed(2));
        fibers.appendChild(p);
      }
    }

    // Tüm çizgiler ekran pikselinde sabit kalınlıkta: küçülünce incelip çamurlaşmaz
    // (vector-effect kalıtılmaz; her şekle ayrı ayrı verilir)
    CX.$$('circle, line, path, polyline', svg).forEach(function (n) { n.setAttribute('vector-effect', 'non-scaling-stroke'); });

    var roState = CX.$('#ro-state'), roXY = CX.$('#ro-xy'), roDist = CX.$('#ro-dist'), roFocus = CX.$('#ro-focus');

    // Nano göz: WebGL varsa SVG'nin yerini alır (js/nano-eye.js)
    var nano = CX.nanoEye ? CX.safe('nano-goz', CX.nanoEye)(wrap) : null;
    if (nano && !CX.reduced) nano.build = 0;   // ilk açılışta plaka plaka kurulur
    var yol = null;           // göz sürü hâlinde yer değiştirirken { t0, h }

    var target = { x: 0, y: 0 };
    var irisPos = { x: 0, y: 0 };
    var lockPos = { x: 0, y: 0 };
    var pointer = { x: 0, y: 0, dist: 0, has: false };
    var lastMove = 0;
    var running = false;
    var inView = true;
    var rafId = 0;
    var state = '';
    var lastRO = 0, atla = false;

    /* ---- CAL arayüzü durumu ---- */
    var mode = null;          // null → otomatik (scan/lock); aksi halde CAL'ın verdiği mod
    var look = null;          // { x, y } ekran noktası: göz oraya bakar (imleç yerine)
    var pupilScale = 1, pupilTarget = 1;
    var slotEl = null;        // CAL panelindeki yuva: doluysa göz oraya uçar
    var guideFn = null;       // iletişim formu rehberi: {x,y,s} döndüren fonksiyon; göz oraya gelir
    var contactSeen = false;  // mobilde iletişim formu görünürken küçük göz gizlenir
    var MODES = { scan: 1, lock: 1, listen: 1, analyze: 1, respond: 1, unknown: 1 };
    var PUPIL = { listen: 1.35, analyze: 0.68 };
    var tone = null;          // 'dark' → Karanlık ses tarzında konuşurken: dar göz bebeği, yavaş takip, koyu kırmızı
    var frozenUntil = 0;      // konuşma bitince göz kısa süre hareketsiz kalır
    var lastPulse = 0;

    /* ---- Sayfayla gezen yerleşim (hero yuvası ↔ köşe HUD) ----
       Sensör position:fixed'tir. Yuvası (#sensor-anchor) ekrandayken
       onun üzerine büyük biçimde oturur; yuva ekran dışına çıkınca
       sağ alt köşeye küçük bir HUD lens olarak süzülür. Konum ve
       boyut da lerp ile yumuşatılır; lens hiçbir zaman tıklamayı
       engellemez (pointer-events: none). */
    var anchor = CX.$('#sensor-anchor');
    var place = { x: 0, y: 0, s: 0, init: false };
    var docked = null;
    var LERP_PLACE = 0.14;
    var DOCK_SIZE = 84;       // köşedeki göz (px)
    var DOCK_MIN_VW = 1344;   // bu genişliğin altında kenarda yer yok: küçük düğme olur
    var ICERIK = 1176;        // sayfa içeriğinin genişliği (css/tasarim.css .wrap)
    var MOBILE_SIZE = 58;     // dar ekranda sağ altta duran küçük göz düğmesi
    function formFocused() {
      var a = document.activeElement;
      return !!(a && a.closest && a.closest('#contact-form'));
    }
    function placeTarget() {
      if (!anchor) return null;
      var vh = window.innerHeight, vw = window.innerWidth;
      // 1) CAL paneli açıksa göz panel başlığındaki yuvaya yerleşir
      if (slotEl && slotEl.offsetParent !== null) {
        var q = slotEl.getBoundingClientRect();
        if (q.width) return { x: q.left, y: q.top, s: q.width, dock: true, where: 'slot', hide: false };
      }
      // 2) Form rehberi: boş alanın yanına gelir (mobilde de gizlenmez)
      if (guideFn) {
        var g = guideFn();
        if (g && g.s) return { x: g.x, y: g.y, s: g.s, dock: true, where: 'guide', hide: false };
      }
      var r = anchor.getBoundingClientRect();
      var headerH = 64;
      var inSlot = r.width > 0 && r.bottom > headerH + r.height * 0.45 && r.top < vh - r.height * 0.45;
      if (inSlot) return { x: r.left, y: r.top, s: r.width, dock: false, where: 'hero', hide: false };
      // 2) Mobil / dar ekran: sağ altta küçük düğme; form alanının üstünü kapatmaz
      if (vw < DOCK_MIN_VW) {
        return { x: vw - MOBILE_SIZE - 14, y: vh - MOBILE_SIZE - 14, s: MOBILE_SIZE, dock: true, where: 'mobile', hide: contactSeen || formFocused() };
      }
      // 3) Masaüstü: sağ alt köşe, içeriğin dışındaki boşlukta
      var cw = document.documentElement.clientWidth, bos = (cw - ICERIK) / 2, d = Math.max(60, Math.min(DOCK_SIZE, bos - 20)), pay = Math.min(28, (bos - d) / 2);
      return { x: cw - d - pay, y: vh - d - 28, s: d, dock: true, where: 'side', hide: false };
    }
    function applyPlace(snap) {
      var t = placeTarget();
      if (!t) return;
      if (place.init && !snap && place.where !== t.where) gez(t);
      place.where = t.where;
      if (!place.init || snap || yol) { place.x = t.x; place.y = t.y; place.s = t.s; place.init = true; }
      else {
        // Yuvadayken sayfa kaydırmasını gecikmesiz izle; geçişlerde yumuşat
        var k = (!t.dock && !docked) ? 1 : (CX.reduced ? 1 : ((t.where === 'slot' || t.where === 'guide') && docked ? 0.2 : LERP_PLACE));
        place.x += (t.x - place.x) * k; place.y += (t.y - place.y) * k; place.s += (t.s - place.s) * k;
      }
      if (docked !== t.dock) { docked = t.dock; wrap.classList.toggle('docked', docked); }
      wrap.classList.toggle('dock-hidden', !!t.hide);
      if (wrap.getAttribute('data-where') !== t.where) {
        wrap.setAttribute('data-where', t.where);
        if (anchor) anchor.classList.toggle('vacant', t.where === 'slot');
      }
      // Keskinlik: SVG ölçeklenmez, gerçek width/height değişir; konum ve boyut tam piksele
      // yuvarlanır (alt-piksel konumlandırma ince çizgileri bulanıklaştırır).
      var size = Math.round(place.s);
      wrap.style.width = size + 'px';
      wrap.style.height = size + 'px';
      wrap.style.transform = 'translate(' + Math.round(place.x) + 'px,' + Math.round(place.y) + 'px)';
    }
    /** Göz yer değiştirince nano parçalara ayrılır, sürü olarak uçar, yeni yerinde yeniden kurulur */
    function gez(t) {
      if (!nano || !CX.nano || !CX.pageVisible || (CX.kalite && CX.kalite() > 2) || !CX.nano.hazir()) return;
      var gizli = wrap.classList.contains('dock-hidden'), a = { x: place.x, y: place.y, s: place.s }, N = CX.nano;
      if (gizli && t.hide) return;
      if (yol) { a.x = yol.orta[0] - a.s / 2; a.y = yol.orta[1] - a.s / 2; var eski = yol; yol = null; eski.h.stop(); }
      var ps = clamp2(a.s / 30, 2, 4.4), bs = clamp2(t.s / 30, 2, 4.4), me = yol = { t0: performance.now(), orta: [a.x + a.s / 2, a.y + a.s / 2], h: null };
      var at = function () { return [place.x, place.y]; };
      me.h = N.akis({
        A: { slots: N.dose(a.s, a.s, ps, 0, true), s: ps, from: [a.s / 2, a.s / 2], at: function () { return [a.x, a.y]; } },
        B: { slots: N.dose(t.s, t.s, bs, 0, true), s: bs, hit: [t.s / 2, t.s / 2], at: at },
        ta: 0, taD: .10, tb: .44, tbD: .26, fl: .30, hold: .02, peel: .24, R: 16, sf: 2.3, tint: 1, hale: 0,
        yol: function (tt, u, out) {
          var k = N.sm((tt - u * .16) / .5), x0 = a.x + a.s / 2, y0 = a.y + a.s / 2, x1 = place.x + place.s / 2, y1 = place.y + place.s / 2, d = Math.hypot(x1 - x0, y1 - y0), e = Math.sin(Math.PI * k) * Math.min(110, d * .22);
          out[0] = x0 + (x1 - x0) * k - (y1 - y0) / (d || 1) * e; out[1] = y0 + (y1 - y0) * k + (x1 - x0) / (d || 1) * e;
          if (u < .1) { me.orta[0] = out[0]; me.orta[1] = out[1]; }
        },
        kare: function (tt) { if (yol === me) nano.build = clamp2((tt - .42) / .55, 0, 1); },
        end: function () { if (yol === me) { yol = null; wrap.classList.remove('nano-yol'); } }
      });
      if (!me.h) { yol = null; return; }
      nano.build = 0; wrap.classList.add('nano-yol');
    }
    function clamp2(v, a, b) { return v < a ? a : v > b ? b : v; }
    window.addEventListener('resize', function () { applyPlace(true); start(); });
    window.addEventListener('scroll', function () { start(); }, { passive: true });

    function pad(n) { var s = String(Math.abs(Math.round(n))); while (s.length < 4) s = '0' + s; return (n < 0 ? '-' : '+') + s; }

    function onPointer(x, y) {
      var r = svg.getBoundingClientRect();
      if (!r.width) return;
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var dx = x - cx, dy = y - cy;
      var dist = Math.sqrt(dx * dx + dy * dy) || 1;
      // Uzaklık arttıkça kayma doyar; yakında hassas, uzakta sınırda
      var reach = Math.min(dist / (Math.max(window.innerWidth, window.innerHeight) * 0.45), 1);
      var eased = 1 - Math.pow(1 - reach, 2);
      target.x = (dx / dist) * eased * MAX_IRIS;
      target.y = (dy / dist) * eased * MAX_IRIS;
      pointer.x = dx; pointer.y = dy; pointer.dist = dist; pointer.has = true;
      lastMove = performance.now();
      start();
    }

    window.addEventListener('pointermove', function (e) { onPointer(e.clientX, e.clientY); }, { passive: true });
    window.addEventListener('touchmove', function (e) { if (e.touches && e.touches[0]) onPointer(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });

    function setState(s) {
      if (s === state) return;
      state = s;
      wrap.setAttribute('data-state', s);
      if (roState) { roState.textContent = CX.t('sensor.' + s); roState.className = s; }
    }
    function aimAt(x, y) {
      var r = svg.getBoundingClientRect();
      if (!r.width) return;
      var dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2);
      var dist = Math.sqrt(dx * dx + dy * dy) || 1;
      var reach = Math.min(dist / (Math.max(window.innerWidth, window.innerHeight) * 0.45), 1);
      var eased = 1 - Math.pow(1 - reach, 2);
      target.x = (dx / dist) * eased * MAX_IRIS;
      target.y = (dy / dist) * eased * MAX_IRIS;
    }

    function frame(now) {
      rafId = 0;
      if (!running) return;
      var idle = !pointer.has || now - lastMove > IDLE_MS;
      if (look) { aimAt(look.x, look.y); idle = false; }
      else if (idle) {
        // Lissajous tarama deseni: sakin, mekanik
        var t = now / 1000;
        target.x = Math.sin(t * 0.7) * MAX_IRIS * 0.55;
        target.y = Math.sin(t * 1.1 + 1.2) * MAX_IRIS * 0.35;
      }
      setState(mode || (idle ? 'scan' : 'lock'));
      pupilTarget = tone && state === 'respond' ? 0.58 : (PUPIL[state] || 1);
      pupilScale += (pupilTarget - pupilScale) * (CX.reduced ? 1 : 0.12);
      applyPlace(false);
      if (now < frozenUntil || (atla = !atla && CX.kalite && CX.kalite() > 2)) { rafId = requestAnimationFrame(frame); return; }   // zayıf cihazda iki karede bir

      var slow = tone ? 0.3 : 1;  // Karanlık tarzda takip yavaşlar
      irisPos.x += (target.x - irisPos.x) * LERP_IRIS * slow;
      irisPos.y += (target.y - irisPos.y) * LERP_IRIS * slow;
      lockPos.x += (target.x * 1.05 - lockPos.x) * LERP_LOCK;
      lockPos.y += (target.y * 1.05 - lockPos.y) * LERP_LOCK;

      if (nano) {
        if (!yol && nano.build < 1) nano.build = Math.min(1, nano.build + .03);
        if (!wrap.classList.contains('dock-hidden')) nano.render({ now: now, size: Math.round(place.s), gx: irisPos.x / MAX_IRIS, gy: irisPos.y / MAX_IRIS, pupil: pupilScale, state: state, dark: !!tone });
      } else {
      iris.setAttribute('transform', 'translate(' + irisPos.x.toFixed(2) + ' ' + irisPos.y.toFixed(2) + ')');
      // Göz bebeği irisin biraz daha önünde: derinlik / paralaks hissi
      pupil.setAttribute('transform', 'translate(' + (irisPos.x * 0.22).toFixed(2) + ' ' + (irisPos.y * 0.22).toFixed(2) + ')' +
        (Math.abs(pupilScale - 1) > 0.005 ? ' translate(200 200) scale(' + pupilScale.toFixed(3) + ') translate(-200 -200)' : ''));
      lock.setAttribute('transform', 'translate(' + lockPos.x.toFixed(2) + ' ' + lockPos.y.toFixed(2) + ')');
      }

      // Okumaları ~10 Hz güncelle (gereksiz DOM yazımı yok)
      if (now - lastRO > 100) {
        lastRO = now;
        var err = Math.hypot(target.x - irisPos.x, target.y - irisPos.y);
        if (roXY) roXY.textContent = pointer.has ? pad(pointer.x) + ' / ' + pad(pointer.y) : '+0000 / +0000';
        if (roDist) roDist.textContent = pad(pointer.has ? pointer.dist : 0).slice(1) + ' px';
        if (roFocus) roFocus.textContent = Math.max(0, 1 - err / 20).toFixed(2);
      }
      rafId = requestAnimationFrame(frame);
    }

    function start() {
      if (running || !inView || !CX.pageVisible) return;
      running = true;
      rafId = requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    }

    document.addEventListener('cx:visibility', function (e) { e.detail ? start() : stop(); });
    document.addEventListener('cx:lang', function () { var s = state; state = ''; setState(s || 'scan'); });

    if (CX.reduced) {
      // Hareket azaltma tercihi: takip anlık ama yumuşatmasız, tarama yok
      LERP_IRIS = 1; LERP_LOCK = 1;
    }

    /* ---- Göz kırpma ve nabız ---- */
    var blinkTimer = 0, unknownTimer = 0;
    function blink(slow) {
      if (CX.reduced) return;
      if (nano) { nano.blink(slow === true); return; }
      wrap.classList.remove('blink', 'slow'); void wrap.getBoundingClientRect();
      wrap.classList.add('blink'); if (slow === true) wrap.classList.add('slow');
      setTimeout(function () { wrap.classList.remove('blink', 'slow'); }, slow === true ? 240 : 260);
    }
    function scheduleBlink() {
      clearTimeout(blinkTimer);
      if (CX.reduced) return;
      blinkTimer = setTimeout(function () {
        if (CX.pageVisible && (state === 'scan' || state === 'lock')) blink();
        scheduleBlink();
      }, 6000 + Math.random() * 4000);
    }
    var pulseRing = CX.$('#sensor-pulse');
    function pulse() {
      // saniyede 3'ten fazla parlama olmasın
      var t = performance.now();
      if (CX.reduced || !pulseRing || t - lastPulse < 360) return;
      lastPulse = t;
      if (nano) { nano.pulse(); return; }
      pulseRing.classList.remove('go'); void pulseRing.getBoundingClientRect(); pulseRing.classList.add('go');
    }

    /* ---- Mobilde iletişim formu görünürken küçük göz gizlenir ---- */
    var contact = CX.$('#iletisim');
    if (contact && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { contactSeen = en[0].isIntersecting; }, { threshold: 0.05 }).observe(contact);
    }

    /* ---- CAL için dış arayüz ---- */
    CX.sensor = {
      /** mod: scan | lock | listen | analyze | respond | unknown | null (otomatik) */
      setMode: function (m) {
        clearTimeout(unknownTimer);
        mode = MODES[m] ? m : null;
        if (mode === 'unknown') unknownTimer = setTimeout(function () { mode = null; start(); }, 900);
        start();
      },
      getMode: function () { return state; },
      /** Ekran koordinatına bak; null → imleç takibine dön */
      lookAt: function (x, y) { look = (typeof x === 'number' && typeof y === 'number') ? { x: x, y: y } : null; start(); },
      lookAtEl: function (el) {
        if (!el || !el.getBoundingClientRect) { look = null; return; }
        var r = el.getBoundingClientRect();
        look = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; start();
      },
      blink: blink,
      pulse: pulse,
      /** 'dark' → Karanlık tarz göz tepkisi; null → normal. Hareket azaltmada kapalı. */
      setTone: function (t) { tone = t === 'dark' && !CX.reduced ? 'dark' : null; wrap.classList.toggle('tone-dark', !!tone); start(); },
      /** Göz ms boyunca hareketsiz durur, sonra cb çağrılır */
      hold: function (ms, cb) {
        if (CX.reduced) { if (cb) cb(); return; }
        frozenUntil = performance.now() + ms;
        setTimeout(function () { if (cb) cb(); }, ms);
      },
      /** CAL panel yuvası: eleman verilirse göz oraya uçar, null → yerine döner */
      dockTo: function (el) { slotEl = el || null; start(); },
      /** Form rehberi: fn ekran konumu {x,y,s} döndürür; null → yerine döner */
      guideTo: function (fn) { guideFn = typeof fn === 'function' ? fn : null; start(); }
    };
    scheduleBlink();
    setState('scan');
    applyPlace(true);
    wrap.classList.add('ready');
    start();
  });
})();
