/* ==========================================================
   CALLAHAN // drop.js — Aşağıdaki bir bölüme götüren düğmelerin düşüşü
   Düğmenin sol kablosu kopar, sağ kablosunda sallanır, o da
   kopunca düşer; sayfa düğmeyi takip ederek bölüme iner. Düğme
   karşıladığı kartın üst kenarına çarpar, seker (katı cisim
   fiziği), sonra enerjisini kartın çevresine boşaltır. Hedef
   iletişim formundaki esnek telse tel gerilip düğmeyi fırlatır.
   Kullanım: href="#bolum" data-drop="#carpilacak-kart"
   - Tekerlek, dokunma veya kaydırma tuşu denetimi hemen geri verir
   - Hareket azaltma tercihinde, kısa ekranda ya da bir hata olursa
     bağlantı olağan çapa gibi çalışır
   - Yukarı dönülünce düğme yuvasına yeniden takılır
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.register) return;

  /* Zaman çizelgesi (saniye) */
  var T_SNAP = 0.07;        // sol kablo kopar
  var T_RELEASE = 0.37;     // sağ kablo kopar, düşüş başlar
  var T_CAM = 0.20;         // sayfa kaymaya başlar
  var T_CAM_LOW = 0.11;     // düğme ekranın dibindeyse daha erken (sallanırken görünür kalsın)
  var SLAM = 0.18;          // çarpmadan önceki son düşüş
  var T_REST = 0.74;        // çarpmadan boşalmaya kadar
  var T_DRAIN = 0.36;       // düğmenin karta boşalması
  var T_PULSE = 1.0;        // akımın kart çevresini dolaşması
  var GRAVITY = 3000;       // px/s² (sekme)
  var THICK = 3;            // düğmenin görünen kalınlığı (px)
  var WIRE_K = 850, WIRE_C = 16, SAG = GRAVITY / WIRE_K;   // iletişim formunun teli: sertlik, sönüm, düğme dururken sarkma
  var TILT = 14 * Math.PI / 180;   // karta köşe üstü iner
  var RED = '229,35,58', CYAN = '34,211,238', HOT = '255,236,214';

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function camEase(u) { u = clamp(u, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  CX.register('drop', function () {
    if (CX.reduced || !document.body.animate || !('IntersectionObserver' in window)) return;
    var root = document.documentElement;
    var run = null;

    /* ---------- Yuva: düğmenin yeri yeniden görününce geri takılır ---------- */
    function plug(btn) {
      btn.classList.remove('drop-out');
      btn.classList.add('drop-in');
      setTimeout(function () { btn.classList.remove('drop-in'); }, 700);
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
      try { if (start(btn)) e.preventDefault(); }   // uygun değilse olağan çapa davranışı
      catch (err) { if (window.console) console.warn('[CX:drop]', err); btn.classList.remove('drop-out'); finish(false); }
    });

    /** Sayfanın duracağı yer: tarayıcının çapa hizasıyla aynı */
    function goal(section) {
      var pad = (parseFloat(getComputedStyle(root).scrollPaddingTop) || 0) + (parseFloat(getComputedStyle(section).scrollMarginTop) || 0);
      return Math.min(section.getBoundingClientRect().top + window.scrollY - pad, root.scrollHeight - window.innerHeight);
    }

    function start(btn) {
      var section = CX.$(btn.getAttribute('href')), card = CX.$(btn.getAttribute('data-drop'));
      if (!section || !card || window.innerHeight < 420 || getComputedStyle(card).visibility === 'hidden') return false;
      var r = btn.getBoundingClientRect(), from = window.scrollY, to = goal(section), dist = to - from;
      var land = card.getBoundingClientRect().top + from - to;   // kartın üst kenarı varışta ekranda nerede
      if (!r.width || dist < 300 || land < r.height + 76 || land > window.innerHeight - 24) return false;

      var drawer = !!btn.closest('.drawer');            // çekmece kapanırken düğme havada kalır: kablosuz düşer
      var cyan = btn.matches('.btn-ghost, .upd-go');
      var pad = parseFloat(getComputedStyle(btn).paddingLeft) < 6 ? 12 : 0;   // düz metin bağlantısı düşerken etiket olur
      var canvas = CX.el('canvas', { class: 'drop-canvas' + (drawer ? ' drop-top' : ''), 'aria-hidden': 'true' });
      var ctx = canvas.getContext('2d');
      if (!ctx) return false;
      // Düşen gövde: düğmenin birebir kopyası (bağlantı değil, yalnızca görüntü)
      btn.classList.remove('drop-in', 'drop-out');
      var body = CX.el('span', { class: btn.className + ' drop-body' + (drawer ? ' drop-top' : ''), 'aria-hidden': 'true' });
      Array.prototype.forEach.call(btn.childNodes, function (n) { body.appendChild(n.cloneNode(true)); });
      var w = r.width + pad * 2;
      body.style.width = w + 'px';
      body.style.height = r.height + 'px';

      run = {
        btn: btn, section: section, card: card, drawer: drawer, wire: card.matches('.string'), tint: cyan ? CYAN : RED,
        radius: parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0,
        t0: 0, last: 0, raf: 0, canvas: canvas, ctx: ctx, body: body,
        w: w, h: r.height, H: r.height + THICK,
        left: r.left - pad, right: r.right + pad, midY: r.top + from + r.height / 2,
        from: from, camDur: clamp(0.85 + dist / 12500, 0.9, 1.8), camOn: true, camY: from,
        x: r.left + r.width / 2, y: r.top + from + r.height / 2, a: 0, vx: 0, vy: 0, va: 0,
        phi: 0, vphi: 0, phase: 'press', fade: 1, quit: 0,
        parts: [], lines: [], flashes: [], borders: [], impactAt: 0, drainAt: 0, looked: false
      };
      run.camAt = r.top + r.height / 2 + r.width > window.innerHeight ? T_CAM_LOW : T_CAM;
      run.slamAt = run.camAt + run.camDur * 0.84;
      run.freeAt = drawer ? T_SNAP + 0.03 : T_RELEASE;
      CX.$$('.sec').forEach(function (s) {
        var y = s.getBoundingClientRect().top + from;
        if (y > run.y + 80 && s !== section) run.borders.push(y);
      });
      size();
      document.body.appendChild(canvas);
      document.body.appendChild(body);
      btn.classList.add('drop-out');
      root.classList.add('drop-cam');
      listen(true);
      // Adres hemen işlenir: "geri" tuşu, olağan çapadaki gibi düğmenin olduğu yere döndürür
      if (location.hash !== btn.hash) history.pushState(null, '', btn.hash);
      run.raf = requestAnimationFrame(tick);
      return true;
    }

    function size() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      run.W = window.innerWidth; run.V = window.innerHeight;
      run.canvas.width = Math.round(run.W * dpr); run.canvas.height = Math.round(run.V * dpr);
      run.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      run.ctx.lineCap = 'round';
    }

    /** Tarayıcının kendi çapa davranışı: hedefe hizalar, klavye odağını oradan sürdürür */
    function anchor(btn) { location.replace(btn.hash); }

    /* ---------- Kullanıcı araya girerse denetim onundur ---------- */
    var KEYS = { ArrowUp: 1, ArrowDown: 1, PageUp: 1, PageDown: 1, Home: 1, End: 1, ' ': 1, Escape: 1, Tab: 1 };
    function takeOver(e) {
      if (!run || (e.type === 'keydown' && !KEYS[e.key])) return;
      // Çift tıklama düşüşü kesmesin
      if (/^(pointerdown|touchstart)$/.test(e.type) && (run.last < 0.4 || run.btn.contains(e.target))) return;
      freeCam();
      if (!run.impactAt && !run.quit) run.quit = run.last || 0.001;   // havadaysa söner
    }
    function onHide(e) { if (run && !e.detail) finish(run.camOn); }
    function onResize() { if (run) finish(run.camOn); }
    function listen(on) {
      var f = on ? 'addEventListener' : 'removeEventListener';
      window[f]('wheel', takeOver, { passive: true });
      window[f]('touchstart', takeOver, { passive: true });
      window[f]('pointerdown', takeOver, { passive: true });
      window[f]('keydown', takeOver);
      window[f]('orientationchange', onResize);
      document[f]('cx:overlay', takeOver);
      document[f]('cx:visibility', onHide);
    }
    function freeCam() { if (run) run.camOn = false; root.classList.remove('drop-cam'); }

    /** Her şeyi toplar. jump: sayfa hedefe henüz varmadıysa doğrudan götürür. */
    function finish(jump) {
      var had = run;
      run = null;
      listen(false);
      if (had) {
        if (had.held) CX.strings.release(had.card, 0);
        cancelAnimationFrame(had.raf);
        had.canvas.remove(); had.body.remove();
      }
      root.classList.remove('drop-cam');
      if (had && had.looked) CX.sensor.lookAt(null);
      if (jump && had) anchor(had.btn);
      if (had) awaitPlug(had.btn);
    }

    /* ---------- Parçacıklar (sayfa koordinatında) ---------- */
    function spark(x, y, vx, vy, life, col, w) {
      if (run.parts.length < 170) run.parts.push({ x: x, y: y, vx: vx, vy: vy, t: 0, life: life, c: col, w: w || 1.4 });
    }
    function burst(x, y, n, speed, up) {
      for (var i = 0; i < n; i++) {
        var a = up ? -Math.PI / 2 + rnd(-1.45, 1.45) : rnd(0, Math.PI * 2);
        var s = speed * (0.25 + Math.pow(Math.random(), 1.6));
        var c = Math.random();
        spark(x, y, Math.cos(a) * s, Math.sin(a) * s, rnd(0.18, 0.6), c < 0.5 ? HOT : (c < 0.8 ? RED : CYAN), rnd(1, 2));
      }
    }

    /* ---------- Hareket ---------- */
    function floorY() { return run.card.getBoundingClientRect().top + window.scrollY + (run.wire ? 4 : 0); }   // telin çizgisi 4px içeride

    function motion(t, dt) {
      var R = run, half = R.w / 2;

      if (R.phase === 'press' && t >= T_SNAP) {
        R.phase = 'swing';
        if (!R.drawer) burst(R.left, R.midY, 16, 420, false);
      }
      if (R.phase === 'swing') {
        // Sağ uca asılı çubuk: φ'' = K·cosφ
        R.vphi += 28 * Math.cos(R.phi) * dt;
        R.phi += R.vphi * dt;
        var sag = 9 * smooth(R.phi);
        R.x = R.right - Math.cos(R.phi) * half;
        R.y = R.midY + sag + Math.sin(R.phi) * half;
        R.a = -R.phi;
        if (t >= R.freeAt) release(t);
        return;
      }
      if (R.phase === 'fall') {
        var k = clamp((t - R.relAt) / (R.slamAt - R.relAt), 0, 1);
        if (t < R.slamAt) {
          // Ekrandaki yer yumuşak bir yayla izlenir: önce altta kalır, sayfa hızlanınca yukarı süzülür
          var track = R.V * (0.66 + (0.09 - 0.66) * smooth(k));
          R.vs += (81 * (track - R.s) - 18 * R.vs) * dt;
          R.s += R.vs * dt;
          var ny = R.camY + R.s;
          R.vy = dt ? (ny - R.y) / dt : R.vy;
          R.y = ny;
        } else {
          if (!R.slam) {
            // Son düşüş: karta tam zamanında değecek sabit ivme
            var ext = half * Math.sin(TILT) + R.H / 2 * Math.cos(TILT);
            R.vy = clamp(R.vy, 300, 1700);
            R.slam = { y: R.y, v: R.vy, t: t, to: floorY() - ext };
            R.slam.acc = 2 * (R.slam.to - R.slam.y - R.slam.v * SLAM) / (SLAM * SLAM);
          }
          var q = Math.min(t - R.slam.t, SLAM);
          R.y = R.slam.y + R.slam.v * q + R.slam.acc * q * q / 2;
          R.vy = R.slam.v + R.slam.acc * q;
          if (t - R.slam.t >= SLAM) impact(t);
        }
        if (R.phase === 'fall') {
          var life = R.slamAt + SLAM - R.relAt, u = clamp((t - R.relAt) / life, 0, 1);
          R.a = R.a0 + (R.a1 - R.a0) * u;                                       // tork yok: sabit açısal hız
          R.x = R.x0 + (R.x1 - R.x0) * (1 - Math.exp(-2.4 * u)) / (1 - Math.exp(-2.4));
          while (R.borders.length && R.y > R.borders[0]) cross(R.borders.shift(), t);
        }
        return;
      }
      if (R.phase === 'bounce') { if (R.wire) trampoline(t, dt); else bounce(t, dt); }
      if (R.phase === 'rest' || R.phase === 'gone') { R.y = floorY() + (R.wire ? SAG : 0) - R.H / 2; }
    }

    function release(t) {
      var R = run;
      R.phase = 'fall'; R.relAt = t;
      if (!R.drawer) burst(R.right, R.midY + 9, 22, 520, false);
      R.vy = R.vphi * Math.cos(R.phi) * R.w / 2;
      R.s = R.y - R.camY; R.vs = R.vy - R.camV;
      R.a0 = R.a; R.a1 = -Math.PI * 2 + TILT;
      var c = R.card.getBoundingClientRect(), m = R.w / 2 + 16;
      R.x0 = R.x; R.x1 = Math.max(c.left + m, Math.min(R.x + 170, c.right - m - 48));   // sekerken sağa kayma payı
      // Çarpılacak kart görünür olsun (kaydırınca-belirme beklenmesin)
      CX.$$('header.reveal', R.section).concat(R.card.closest('.reveal') || []).forEach(function (n) { n.classList.add('in'); });
    }

    function cross(y, t) {
      run.flashes.push({ y: y, x: run.x, t: t });
      for (var i = 0; i < 12; i++) spark(run.x + rnd(-40, 40), y, rnd(-700, 700), run.vy * rnd(0.3, 0.7), rnd(0.15, 0.35), Math.random() < 0.5 ? CYAN : HOT, 1.3);
    }

    function impact(t) {
      var R = run;
      R.phase = 'bounce'; R.impactAt = t;
      R.a = TILT; R.vy = Math.min(R.vy, 1500);
      // Küçük düğme fazla dönmesin, uzun düğme fazla havalanmasın
      R.elastic = 0.6 * Math.pow(Math.min(1, R.w / 176), 0.1);
      if (!R.wire) R.vy *= Math.min(1, R.w / 176, Math.sqrt(200 / R.w));
      R.va = clamp((R.a1 - R.a0) / (t - R.relAt), -6, 0);
      R.vx = R.x1 < R.x0 ? -40 : 70;
      var f = floorY();
      burst(R.x + R.w * 0.4, f - 2, 46, 1150, true);
      R.flashes.push({ y: f, x: R.x, t: t, hit: true });
      if (!R.wire) R.card.animate([
        { transform: 'translateY(0)' }, { transform: 'translateY(8px)', offset: 0.16, easing: 'ease-out' },
        { transform: 'translateY(-3px)', offset: 0.5, easing: 'ease-in-out' }, { transform: 'translateY(0)' }
      ], { duration: 480, easing: 'ease-out' });
      if (CX.sensor && CX.sensor.pulse && calIdle()) CX.sensor.pulse();
    }

    /** Katı cisim: dikdörtgenin köşeleri kart kenarına çarpar, itme + sürtünme uygulanır. */
    function bounce(t, dt) {
      var R = run, f = floorY(), n = Math.max(1, Math.ceil(dt * 480)), h = dt / n;
      var I = (R.w * R.w + R.H * R.H) / 12, box = R.card.getBoundingClientRect(), side = R.w / 2 + 12;
      for (var i = 0; i < n; i++) {
        R.vy += GRAVITY * h;
        if ((R.x > box.right - side && R.vx > 0) || (R.x < box.left + side && R.vx < 0)) R.vx = 0;   // kartın kenarından taşmaz
        R.x += R.vx * h; R.y += R.vy * h; R.a += R.va * h;
        var ca = Math.cos(R.a), sa = Math.sin(R.a), deep = 0;
        for (var c = 0; c < 4; c++) {
          var lx = (c & 1 ? 1 : -1) * R.w / 2, ly = (c & 2 ? 1 : -1) * R.H / 2;
          var rx = lx * ca - ly * sa, ry = lx * sa + ly * ca;
          var pen = R.y + ry - f;
          if (pen <= 0) continue;
          deep = Math.max(deep, pen);
          var vn = R.vy + R.va * rx;
          if (vn <= 0) continue;
          var e = vn > 160 ? R.elastic : 0;
          var jn = (1 + e) * vn / (1 + rx * rx / I);
          R.vy -= jn; R.va -= jn * rx / I;
          var vt = R.vx - R.va * ry, jt = clamp(vt / (1 + ry * ry / I), -0.3 * jn, 0.3 * jn);
          R.vx -= jt; R.va += jt * ry / I;
          if (vn > 420) burst(R.x + rx, f - 2, Math.min(14, Math.round(vn / 70)), vn * 0.6, true);
        }
        R.y -= deep;
      }
      // Tam düz ve kıpırtısız durması için son kısımda hafifçe yatıştırılır
      var calm = smooth((t - R.impactAt - 0.5) / 0.2);
      if (calm > 0) {
        var d = Math.pow(1 - calm, dt * 60);
        R.a *= d; R.va *= d; R.vx *= d;
      }
      if (t - R.impactAt >= T_REST) { R.phase = 'rest'; R.a = 0; R.drainAt = t; }
    }

    /** Esnek tel: düğme teli gerer, tel onu geri fırlatır; ikinci inişte sönümlenir. */
    function trampoline(t, dt) {
      var R = run, f = floorY(), n = Math.max(1, Math.ceil(dt * 480)), h = dt / n, pen = 0;
      for (var i = 0; i < n; i++) {
        pen = R.y + Math.abs(Math.sin(R.a)) * R.w * 0.3 + R.H / 2 - f;
        R.vy += (GRAVITY - (pen > 0 ? WIRE_K * pen + WIRE_C * R.vy : 0)) * h;
        R.va += (-420 * R.a - 15 * R.va) * h;
        R.y += R.vy * h; R.a += R.va * h; R.x += R.vx * h;
        R.vx *= 1 - 3 * h;
      }
      pull(pen);
      var calm = smooth((t - R.impactAt - 0.66) / 0.18);
      if (calm > 0) {
        R.a *= 1 - calm; R.va *= 1 - calm;
        R.y += (f + SAG - R.H / 2 - R.y) * calm; R.vy *= 1 - calm;
      }
      if (t - R.impactAt >= T_REST + 0.12) { R.phase = 'rest'; R.a = 0; R.drainAt = t; pull(SAG); }
    }
    /** Formun telini düğmenin altında tutar (px); 0 → tel serbest kalıp titreşir */
    function pull(pen) {
      var R = run, r = R.card.getBoundingClientRect(), u = clamp((R.x - r.left) / r.width, 0.12, 0.88);
      var y = pen > 0 ? pen / (4 * u * (1 - u)) : 0;
      if (!CX.strings || (!y && !R.held)) return;
      if (y) CX.strings.hold(R.card, y); else CX.strings.release(R.card, -2.2);
      R.held = y;
    }

    function calIdle() { var m = CX.sensor && CX.sensor.getMode(); return m === 'scan' || m === 'lock'; }

    /* ---------- Kare ---------- */
    function tick(now) {
      if (!run) return;
      try { frame(now); }
      catch (err) { if (window.console) console.warn('[CX:drop]', err); finish(run && run.camOn); }
    }
    function frame(now) {
      var R = run;
      if (!R.t0) { R.t0 = now; }
      var t = (now - R.t0) / 1000, dt = clamp(t - R.last, 0, 0.05);
      R.last = t;

      // Kamera
      R.camV = 0;
      if (R.camOn) {
        var u = clamp((t - R.camAt) / R.camDur, 0, 1), d = goal(R.section) - R.from;
        var y = R.from + d * camEase(u);
        R.camV = u > 0 && u < 1 ? d * 30 * u * u * (1 - u) * (1 - u) / R.camDur : 0;
        R.camY = y;
        if (R.impactAt) {
          var s = t - R.impactAt;
          y += 9 * Math.exp(-s * 11) * Math.sin(s * 42);   // çarpma sarsıntısı
        }
        window.scrollTo(0, y);
        if (R.impactAt && t - R.impactAt > 0.3 && u >= 1) { freeCam(); anchor(R.btn); }
      } else R.camY = window.scrollY;

      motion(t, dt);
      if (R.quit) {
        R.fade = 1 - (t - R.quit) / 0.2;
        if (R.fade <= 0) { finish(false); return; }
      }
      // CAL'ın gözü düşen düğmeyi izler (panelde konuşuyorsa karışılmaz)
      if (R.phase === 'gone') { if (R.looked) { R.looked = false; CX.sensor.lookAt(null); } }
      else if (calIdle()) { R.looked = true; CX.sensor.lookAt(R.x, R.y - window.scrollY); }
      draw(t, dt);
      if (R.drainAt && t - R.drainAt > T_DRAIN * 0.5 + T_PULSE + 0.4) { finish(false); return; }
      R.raf = requestAnimationFrame(tick);
    }

    /* ---------- Çizim ---------- */
    function line(x1, y1, x2, y2, col, a, w) {
      var c = run.ctx;
      c.strokeStyle = 'rgba(' + col + ',' + clamp(a, 0, 1).toFixed(3) + ')';
      c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    }
    /** Kopuk kablo ucu: (x,y)'den (dx,dy) yönünde dalgalanan kısa tel */
    function wire(x, y, dx, dy, wob, col, a) {
      var c = run.ctx;
      c.strokeStyle = 'rgba(' + col + ',' + clamp(a, 0, 1).toFixed(3) + ')';
      c.lineWidth = 2.2; c.beginPath(); c.moveTo(x, y);
      c.bezierCurveTo(x + dx * 0.35 + dy * wob, y + dy * 0.35 - dx * wob, x + dx * 0.7 - dy * wob, y + dy * 0.7 + dx * wob, x + dx, y + dy);
      c.stroke();
      c.fillStyle = 'rgba(' + HOT + ',' + clamp(a, 0, 1).toFixed(3) + ')';
      c.beginPath(); c.arc(x + dx, y + dy, 1.5, 0, 7); c.fill();
    }

    function draw(t, dt) {
      var R = run, c = R.ctx, sy = window.scrollY;
      c.clearRect(0, 0, R.W, R.V);
      c.globalCompositeOperation = 'lighter';
      var bx = R.x, by = R.y - sy, ca = Math.cos(R.a), sa = Math.sin(R.a);
      var flying = R.phase === 'fall';
      var speed = flying ? Math.max(0, R.camOn ? R.camV : 0) : 0;

      /* Hız çizgileri: sayfa akarken düğmenin çevresinden yukarı süzülür */
      if (speed > 1400) {
        for (var n = 0; n < 2; n++) R.lines.push({ x: bx + (Math.random() + Math.random() - 1) * Math.min(R.W * 0.6, 520), y: R.V + rnd(0, 160), k: rnd(0.45, 1), c: Math.random() < 0.3 ? CYAN : (Math.random() < 0.3 ? RED : '200,208,220') });
      }
      R.lines = R.lines.filter(function (l) {
        l.y -= Math.max(R.camV, 900) * l.k * dt;
        var len = Math.min(190, R.camV * 0.03 * l.k);
        if (l.y + len < 0) return false;
        if (len > 6) line(l.x, l.y, l.x, l.y + len, l.c, 0.2 * l.k * R.fade * clamp(speed / 3000, 0, 1), 1);
        return true;
      });

      /* Düğmenin ardındaki iz */
      if (flying && speed > 300) {
        var hw = Math.abs(ca) * R.w / 2 + Math.abs(sa) * R.h / 2, len = Math.min(260, speed * 0.055);
        var g = c.createLinearGradient(0, by - len, 0, by);
        g.addColorStop(0, 'rgba(' + R.tint + ',0)');
        g.addColorStop(1, 'rgba(' + R.tint + ',' + (0.3 * R.fade).toFixed(3) + ')');
        c.fillStyle = g;
        c.beginPath(); c.moveTo(bx - hw, by); c.lineTo(bx - hw * 0.55, by - len); c.lineTo(bx + hw * 0.55, by - len); c.lineTo(bx + hw, by); c.closePath(); c.fill();
        if (Math.random() < dt * 90) spark(bx + rnd(-hw, hw), R.y, rnd(-90, 90), R.vy * rnd(0.55, 0.8), rnd(0.2, 0.45), Math.random() < 0.6 ? HOT : R.tint, 1.3);
      }

      /* Geçilen bölüm çizgileri ve çarpma dalgası */
      R.flashes = R.flashes.filter(function (f) {
        var p = (t - f.t) / (f.hit ? 0.5 : 0.32);
        if (p >= 1) return false;
        var card0 = f.hit ? R.card.getBoundingClientRect() : null;
        var y = f.hit ? card0.top : f.y - sy, w = (f.hit ? 460 : 620) * (1 - Math.pow(1 - p, 3));
        var x1 = Math.max(f.x - w, f.hit ? card0.left + 10 : 0), x2 = Math.min(f.x + w, f.hit ? card0.right - 10 : R.W);
        var gr = c.createLinearGradient(f.x - w - 1, 0, f.x + w + 1, 0), a = (1 - p) * R.fade;
        gr.addColorStop(0, 'rgba(' + RED + ',0)'); gr.addColorStop(0.22, 'rgba(' + RED + ',' + (0.8 * a).toFixed(3) + ')');
        gr.addColorStop(0.5, 'rgba(' + HOT + ',' + a.toFixed(3) + ')');
        gr.addColorStop(0.78, 'rgba(' + CYAN + ',' + (0.8 * a).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(' + CYAN + ',0)');
        c.strokeStyle = gr; c.lineWidth = f.hit ? 2.4 : 1.6;
        c.beginPath();
        if (R.wire && f.hit) { c.moveTo(card0.left, y + 4); c.quadraticCurveTo((card0.left + card0.right) / 2, y + 4 + 2 * (R.held || 0), card0.right, y + 4); }
        else { c.moveTo(x1, y); c.lineTo(x2, y); }
        c.stroke();
        return true;
      });

      /* Kablolar: yuvadaki uçlar ve düğmenin üstündeki uçlar (sol kırmızı, sağ cyan) */
      var my = R.midY - sy;
      if (!R.drawer && t > T_SNAP && my > -60) {
        var q = t - T_SNAP, amp = Math.exp(-q * 5);
        wire(R.left, my, 7 + 6 * Math.sin(q * 30) * amp, 19, 0.25 * Math.sin(q * 24) * amp + 0.1, RED, R.fade);
      }
      var ex = R.w / 2 - 3, lx = bx - ex * ca, ly = by - ex * sa, rx = bx + ex * ca, ry = by + ex * sa;
      var tail = R.phase === 'rest' || R.phase === 'gone' ? 1 - smooth((t - R.drainAt) / T_DRAIN * 2) : 1;
      if (R.phase === 'swing') {
        if (!R.drawer) line(R.right, my, rx, ry, CYAN, 1, 2.2);                       // hâlâ taşıyan kablo
        wire(lx, ly, -12, 14, 0.2 * Math.sin(t * 40), RED, 1);
      } else if (R.phase !== 'press' && tail > 0) {
        if (!R.drawer && my > -60) { var o = t - (R.relAt || t), am = Math.exp(-o * 5); wire(R.right, my, -5 + 9 * Math.sin(o * 34) * am, 17 - 14 * am, 0.3 * Math.sin(o * 26) * am + 0.1, CYAN, R.fade); }
        // Uçarken yukarı savrulur, inince yanlara yatar
        var up = flying ? 1 : Math.max(0, 1 - (t - R.impactAt) / 0.22), wb = Math.sin(t * 46) * 0.3 * (0.25 + up);
        wire(lx, ly, -16 * (1 - up) - 5 * up, -24 * up + 10 * (1 - up), wb, RED, tail * R.fade);
        wire(rx, ry, 16 * (1 - up) + 5 * up, -24 * up + 10 * (1 - up), -wb, CYAN, tail * R.fade);
      }

      /* Kıvılcımlar */
      var f0 = R.impactAt ? floorY() : Infinity;
      R.parts = R.parts.filter(function (p) {
        p.t += dt; if (p.t >= p.life) return false;
        p.vy += 2300 * dt; p.vx *= Math.pow(0.2, dt);
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.y > f0 && p.vy > 0) { p.y = f0; p.vy *= -0.42; p.vx *= 0.7; }
        line(p.x, p.y - sy, p.x - p.vx * 0.016, p.y - sy - clamp(p.vy * 0.016, -26, 26), p.c, (1 - p.t / p.life) * R.fade, p.w);
        return true;
      });

      /* Boşalma: düğme kartın kenarından içeri gömülür, akım kartın kenarını iki yönden dolaşır */
      var level = 0;
      if (R.drainAt) {
        var z = t - R.drainAt;
        level = smooth(z / T_DRAIN);
        if (R.wire && level < 1) pull(SAG * (1 - level));
        if (level < 1) {
          var yl = by + R.H / 2, glow = Math.sin(Math.PI * level);
          line(bx - R.w / 2 + 3, yl, bx + R.w / 2 - 3, yl, R.tint, 0.5 * glow, 7);
          line(bx - R.w / 2 + 3, yl, bx + R.w / 2 - 3, yl, HOT, glow, 2);
        } else if (R.phase !== 'gone') { R.phase = 'gone'; if (R.wire) pull(0); }
        var p = (z - T_DRAIN * 0.5) / T_PULSE;
        if (p > 0) current(p, bx);
      }
      c.globalCompositeOperation = 'source-over';

      /* Gövde */
      var press = R.phase === 'press' ? smooth(t / T_SNAP) : 0;
      var st = R.body.style;
      st.transform = 'translate(' + (bx - R.w / 2).toFixed(2) + 'px,' + (by - R.H / 2 + press * 2 + level * R.H).toFixed(2) + 'px) rotate(' + R.a.toFixed(4) + 'rad) scale(' + (1 - press * 0.04).toFixed(3) + ')';
      st.opacity = String(clamp(R.fade, 0, 1));
      if (R.drainAt) st.clipPath = 'inset(-4px -4px ' + (level * R.H - THICK).toFixed(1) + 'px -4px)';
      if (R.phase === 'gone') st.visibility = 'hidden';
    }

    /** Kartın yuvarlatılmış çevresinde, değme noktasından iki yöne giden akım */
    function current(p, bx) {
      var c = run.ctx, r = run.card.getBoundingClientRect(), k = run.radius;
      var L = r.left + 0.5, T = r.top + (run.wire ? 4 : 0.5), Rt = r.right - 0.5, B = r.bottom - 0.5;
      var total = 2 * (Rt - L + B - T), e = 1 - Math.pow(1 - clamp(p, 0, 1), 2.2);
      var fade = p < 0.75 ? 1 : clamp(1 - (p - 0.75) / 0.55, 0, 1);
      [[1, CYAN], [-1, RED]].forEach(function (side) {
        var s = side[0], a = s > 0 ? Rt : L, b = s > 0 ? L : Rt;
        // Sağa ve sola giden yol; kartta ikisi alt kenarda buluşur, telde uçlarda biter
        var half = s > 0 ? (Rt - bx) : (bx - L); if (!run.wire) half += (B - T) + (Rt - L) / 2;
        var head = half * e;
        var path = function (len, alpha, width) {
          var show = Math.min(len, head);
          c.setLineDash([show, total * 2]); c.lineDashOffset = -(head - show);
          c.strokeStyle = 'rgba(' + side[1] + ',' + (alpha * fade).toFixed(3) + ')'; c.lineWidth = width;
          c.beginPath(); c.moveTo(bx, T);
          if (run.wire) c.lineTo(a, T);
          else { c.arcTo(a, T, a, B, k); c.arcTo(a, B, b, B, k); c.lineTo((L + Rt) / 2, B); }
          c.stroke();
        };
        path(1e5, 0.28, 1.2);        // geride kalan ışıma
        path(200, 0.12, 6);
        for (var q = 1; q <= 9; q++) path(34 * q, 0.14, 2.2);   // üst üste binince yumuşak kuyruk
      });
      c.setLineDash([]); c.lineDashOffset = 0;
    }
  });
})();
