/* ==========================================================
   CALLAHAN // warp.js — Uzay boşluğu sayfa geçişleri
   - Site içi sayfa bağlantıları: kısa, sakin bir "derinliğe kayma"
   - Amiral Defence ve GRID canlı inceleme: yıldızların uzadığı güçlü geçiş
   - Varılan sayfada geçiş tersine oynar (sessionStorage işareti)
   Bu dosya <head> içinde ertelenmeden yüklenir: varış perdesi
   sayfa görünmeden önce kurulur. Hareket azaltma tercihinde kapalı.
   Bir hata olursa CSS'teki yedek animasyon perdeyi 2.5 sn'de kaldırır.
   ========================================================== */
(function () {
  'use strict';
  var KEY = 'cx_warp';
  var reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var root = document.documentElement;
  var arrive = null;
  try { arrive = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch (e) { arrive = null; }
  if (arrive && !reduced) root.classList.add('warp-arrive');

  var canvas, ctx, W, H, stars = [], raf = 0, busy = false;

  function setup() {
    if (canvas) return true;
    canvas = document.createElement('canvas');
    canvas.className = 'warp-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    if (!ctx) return false;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = [];
    for (var i = 0; i < 340; i++) stars.push(star(true));
    return true;
  }
  function star(any) {
    var r = Math.random();
    return {
      x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2,
      z: any ? Math.random() : 1, pz: 0,
      c: r < 0.1 ? '229,35,58' : (r < 0.35 ? '34,211,238' : '230,236,245')
    };
  }

  /**
   * Yıldız alanını çizer. opts: { dur, speed(t), fade(t) } — t: 0..1
   * speed: z azalma hızı; fade: perdenin opaklığı (0 = şeffaf, 1 = siyah)
   */
  function play(opts, done) {
    if (!setup()) { done(); return; }
    var t0 = performance.now();
    canvas.classList.add('on');
    function frame(now) {
      var t = Math.min(1, (now - t0) / opts.dur);
      var sp = opts.speed(t), bg = opts.fade(t);
      ctx.fillStyle = 'rgba(2,3,6,' + bg.toFixed(3) + ')';
      ctx.clearRect(0, 0, W, H);
      ctx.fillRect(0, 0, W, H);
      var cx = W / 2, cy = H / 2, k = Math.max(W, H) * 0.16;   // uzakta merkeze toplanır, yaklaşınca ekrana yayılır
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        s.z -= sp;
        s.pz = s.z + sp * 4 + 0.004;   // iz uzunluğu: hız arttıkça yıldızlar çizgiye döner
        if (s.z <= 0.02) { stars[i] = star(false); continue; }
        var x = cx + (s.x / s.z) * k, y = cy + (s.y / s.z) * k;
        var px = cx + (s.x / s.pz) * k, py = cy + (s.y / s.pz) * k;
        if (x < -50 || x > W + 50 || y < -50 || y > H + 50) { stars[i] = star(false); continue; }
        var a = Math.min(1, 0.25 + (1 - s.z) * 1.4) * opts.alpha(t);
        ctx.strokeStyle = 'rgba(' + s.c + ',' + a.toFixed(3) + ')';
        ctx.lineWidth = Math.max(0.7, (1 - s.z) * 1.9);
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
      }
      if (t < 1) raf = requestAnimationFrame(frame);
      else done();
    }
    raf = requestAnimationFrame(frame);
  }
  function ease(t) { return t * t * (3 - 2 * t); }

  /* ---------- Çıkış: bağlantıya tıklanınca ---------- */
  function leave(href, strong) {
    if (busy) return;
    busy = true;
    try { sessionStorage.setItem(KEY, strong ? 'strong' : 'soft'); } catch (e) { /* yoksay */ }
    var go = function () { location.href = href; };
    var guard = setTimeout(go, strong ? 1600 : 900);   // ne olursa olsun gidilir
    play(strong ? {
      dur: 1050,
      speed: function (t) { return 0.008 + Math.pow(t, 2) * 0.06; },   // yavaş başlar, hızlanır
      fade: function (t) { return 0.15 + ease(t) * 0.85; },
      alpha: function () { return 1; }
    } : {
      dur: 420,
      speed: function () { return 0.006; },
      fade: function (t) { return ease(t); },
      alpha: function (t) { return 0.7 * t; }
    }, function () { clearTimeout(guard); go(); });
  }

  /* ---------- Varış: perde açılır ---------- */
  function land() {
    var strong = arrive === 'strong';
    play(strong ? {
      dur: 900,
      speed: function (t) { return 0.06 * Math.pow(1 - t, 2) + 0.003; },  // hızla gelir, durur
      fade: function (t) { return 1 - ease(t); },
      alpha: function (t) { return 1 - t; }
    } : {
      dur: 460,
      speed: function () { return 0.005; },
      fade: function (t) { return 1 - ease(t); },
      alpha: function (t) { return 0.6 * (1 - t); }
    }, function () { canvas.classList.remove('on'); ctx.clearRect(0, 0, W, H); busy = false; });
    // perde artık canvas'ta: CSS perdesini kaldır
    requestAnimationFrame(function () { root.classList.remove('warp-arrive'); });
  }

  function internal(a) {
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return false;
    var url;
    try { url = new URL(a.getAttribute('href'), location.href); } catch (e) { return false; }
    if (url.origin !== location.origin) return false;
    if (!/\.html$|\/$/.test(url.pathname)) return false;
    var norm = function (x) { return x.replace(/\/index\.html$/, '/'); };
    if (norm(url.pathname) === norm(location.pathname)) return false;   // aynı sayfa içi çapa
    return url.href;
  }

  function init() {
    if (reduced) return;
    if (arrive) land();
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]');
      var href = internal(a);
      if (!href) return;
      e.preventDefault();
      leave(href, /(amiral|grid)\.html/.test(href));
    });
    // Geri tuşuyla önbellekten dönülürse perde açık kalmasın
    window.addEventListener('pageshow', function (e) {
      if (e.persisted && canvas) { cancelAnimationFrame(raf); canvas.classList.remove('on'); busy = false; root.classList.remove('warp-arrive'); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
