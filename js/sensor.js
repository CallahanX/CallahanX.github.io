/* ==========================================================
   CALLAHAN // sensor.js — Merkez Optik Sensör
   İç iris, fare imlecini lerp (doğrusal yumuşatma) ile takip eder;
   kilit braketleri daha geç gelerek "odaklanma" hissi verir.
   İmleç bir süre hareket etmezse sensör yavaş bir tarama
   desenine geçer. Sensör sayfayla birlikte gezer (hero yuvası ↔ köşe HUD).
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
      for (var i = 0; i < 120; i++) {
        var a = (i / 120) * Math.PI * 2;
        var major = i % 10 === 0;
        var r1 = 184, r2 = major ? 172 : 179;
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

    var target = { x: 0, y: 0 };
    var irisPos = { x: 0, y: 0 };
    var lockPos = { x: 0, y: 0 };
    var pointer = { x: 0, y: 0, dist: 0, has: false };
    var lastMove = 0;
    var running = false;
    var inView = true;
    var rafId = 0;
    var state = '';
    var lastRO = 0;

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
    var DOCK_SIZE = 132;      // köşe/kenar HUD boyutu (px)
    var DOCK_MIN_VW = 1100;   // bu genişliğin altında kenar HUD metni kapatır → gizlenir
    function placeTarget() {
      if (!anchor) return null;
      var r = anchor.getBoundingClientRect();
      var vh = window.innerHeight, vw = window.innerWidth;
      var headerH = 64;
      var inSlot = r.width > 0 && r.bottom > headerH + r.height * 0.45 && r.top < vh - r.height * 0.45;
      if (inSlot) return { x: r.left, y: r.top, s: r.width, dock: false, hide: false };
      // Sol orta merkez: left 24px, dikeyde ortalı (header payı düşülür)
      var y = headerH + (vh - headerH - DOCK_SIZE) / 2;
      return { x: 24, y: y, s: DOCK_SIZE, dock: true, hide: vw < DOCK_MIN_VW };
    }
    function applyPlace(snap) {
      var t = placeTarget();
      if (!t) return;
      if (!place.init || snap) { place.x = t.x; place.y = t.y; place.s = t.s; place.init = true; }
      else {
        // Yuvadayken sayfa kaydırmasını gecikmesiz izle; geçişlerde yumuşat
        var k = (!t.dock && !docked) ? 1 : (CX.reduced ? 1 : LERP_PLACE);
        place.x += (t.x - place.x) * k; place.y += (t.y - place.y) * k; place.s += (t.s - place.s) * k;
      }
      if (docked !== t.dock) { docked = t.dock; wrap.classList.toggle('docked', docked); }
      wrap.classList.toggle('dock-hidden', !!t.hide);
      // Keskinlik: SVG ölçeklenmez, gerçek width/height değişir; konum ve boyut tam piksele
      // yuvarlanır (alt-piksel konumlandırma ince çizgileri bulanıklaştırır).
      var size = Math.round(place.s);
      wrap.style.width = size + 'px';
      wrap.style.height = size + 'px';
      wrap.style.transform = 'translate(' + Math.round(place.x) + 'px,' + Math.round(place.y) + 'px)';
    }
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
      if (roState) { roState.textContent = CX.t(s === 'lock' ? 'sensor.lock' : 'sensor.scan'); roState.className = s; }
    }

    function frame(now) {
      rafId = 0;
      if (!running) return;
      var idle = !pointer.has || now - lastMove > IDLE_MS;
      if (idle) {
        // Lissajous tarama deseni: sakin, mekanik
        var t = now / 1000;
        target.x = Math.sin(t * 0.7) * MAX_IRIS * 0.55;
        target.y = Math.sin(t * 1.1 + 1.2) * MAX_IRIS * 0.35;
      }
      setState(idle ? 'scan' : 'lock');
      applyPlace(false);

      irisPos.x += (target.x - irisPos.x) * LERP_IRIS;
      irisPos.y += (target.y - irisPos.y) * LERP_IRIS;
      lockPos.x += (target.x * 1.05 - lockPos.x) * LERP_LOCK;
      lockPos.y += (target.y * 1.05 - lockPos.y) * LERP_LOCK;

      iris.setAttribute('transform', 'translate(' + irisPos.x.toFixed(2) + ' ' + irisPos.y.toFixed(2) + ')');
      // Göz bebeği irisin biraz daha önünde: derinlik / paralaks hissi
      pupil.setAttribute('transform', 'translate(' + (irisPos.x * 0.22).toFixed(2) + ' ' + (irisPos.y * 0.22).toFixed(2) + ')');
      lock.setAttribute('transform', 'translate(' + lockPos.x.toFixed(2) + ' ' + lockPos.y.toFixed(2) + ')');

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
    setState('scan');
    applyPlace(true);
    wrap.classList.add('ready');
    start();
  });
})();
