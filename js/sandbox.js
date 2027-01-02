/* ==========================================================
   CALLAHAN // sandbox.js — amiral.html ve grid.html canlı önizleme
   Masaüstü / mobil görünüm, yenileme, tam ekran ve proje
   dosyaları eksikse bilgilendirme. iframe içine hiçbir kod
   enjekte edilmez; proje kendi belgesinde izole çalışır.
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.register) return;

  CX.register('sandbox', function () {
    var device = CX.$('#sb-device');
    var frame = CX.$('#sb-frame');
    if (!device || !frame) return;
    var src = frame.getAttribute('src');
    var KEY = 'cx_sb_view';

    function setView(v) {
      var mobile = v === 'mobile';
      device.classList.toggle('mobile', mobile);
      CX.$$('[data-view]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-view') === v ? 'true' : 'false'); });
      try { localStorage.setItem(KEY, v); } catch (e) { /* yoksay */ }
    }
    CX.$$('[data-view]').forEach(function (b) { b.addEventListener('click', function () { setView(b.getAttribute('data-view')); }); });
    var saved = 'desktop';
    try { saved = localStorage.getItem(KEY) || 'desktop'; } catch (e) { /* yoksay */ }
    setView(saved === 'mobile' ? 'mobile' : 'desktop');

    var reload = CX.$('#sb-reload');
    if (reload) reload.addEventListener('click', function () { frame.src = 'about:blank'; setTimeout(function () { frame.src = src; }, 30); });

    var full = CX.$('#sb-full');
    if (full) {
      if (!device.requestFullscreen) full.hidden = true;
      full.addEventListener('click', CX.safe('sb-full', function () {
        if (document.fullscreenElement) document.exitFullscreen();
        else device.requestFullscreen().catch(function (e) { if (window.console) console.warn('[CX:sandbox]', e); });
      }));
    }

    // Proje dosyası yoksa iframe'de 404 sayfası yerine açıklayıcı bir not göster
    if (window.fetch && !CX.dosyadan && new URL(src, location.href).origin === location.origin) {
      fetch(src, { method: 'HEAD', cache: 'no-store', credentials: 'same-origin' }).then(function (r) {
        if (!r.ok) { var m = CX.$('#sb-missing'); if (m) m.hidden = false; frame.hidden = true; }
      }).catch(function () { /* çevrimdışı vb.: iframe kendi hatasını gösterir */ });
    }
  });
})();
