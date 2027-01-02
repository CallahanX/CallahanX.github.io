/* ==========================================================
   CALLAHAN // legal.js — hukuki metinler
   - yasal.html: içindekiler menüsünde okunan bölümü işaretler.
   - Diğer sayfalar: [data-legal-modal] bağlantıları, yasal.html'deki
     ilgili bölümü (ör. #iletisim-formu) aynı kaynaktan çekip modal
     içinde gösterir. Metin tek yerde (yasal.html) tutulur.
     Fetch başarısız olursa bağlantı normal sayfa geçişiyle açılır.
   - TR/EN: metin blokları <div class="lb" lang="tr|en"> olarak
     yazılır; hangisinin görüneceğini CSS, <html lang> ile seçer.
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.register) return;

  /* ---------- yasal.html: içindekiler vurgusu ---------- */
  CX.register('legal-toc', function () {
    var links = CX.$$('.legal-toc a[href^="#"]');
    if (!links.length || !('IntersectionObserver' in window)) return;
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (x) { x.classList.remove('active'); x.removeAttribute('aria-current'); });
        var a = map[en.target.id];
        if (a) { a.classList.add('active'); a.setAttribute('aria-current', 'location'); }
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  });

  /* ---------- Modal: yasal.html bölümünü yerinde göster ---------- */
  CX.register('legal-modal', function () {
    var dlg = CX.$('#legal-modal');
    var triggers = CX.$$('[data-legal-modal]');
    if (!dlg || !triggers.length || typeof dlg.showModal !== 'function' || CX.dosyadan) return; // eski tarayıcı ya da dosyadan açılış: bağlantı normal açılır
    var body = CX.$('#legal-modal-body', dlg);
    var full = CX.$('#legal-modal-full', dlg);
    var cache = null; // Promise<Document>
    var lastTrigger = null;

    function load() {
      if (!cache) {
        cache = fetch('yasal.html', { credentials: 'same-origin' })
          .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
          .then(function (html) { return new DOMParser().parseFromString(html, 'text/html'); });
        cache.catch(function () { cache = null; });
      }
      return cache;
    }

    function fill(doc, id) {
      var sec = doc.getElementById(id);
      if (!sec) throw new Error('missing #' + id);
      body.textContent = '';
      CX.$$('.lb', sec).forEach(function (block) {
        var node = document.importNode(block, true);
        // Kimlikler sayfada çakışmasın; modal başlığı ilk görünür h2'den gelir
        CX.$$('[id]', node).forEach(function (n) { n.removeAttribute('id'); });
        CX.$$('h2', node).forEach(function (h) { h.classList.add('legal-modal-h'); });
        CX.$$('a[target="_blank"]', node).forEach(CX.hardenLink);
        body.appendChild(node);
      });
      syncTitle();
    }

    // aria-labelledby: seçili dildeki başlık
    function syncTitle() {
      var lang = document.documentElement.lang === 'en' ? 'en' : 'tr';
      CX.$$('.legal-modal-h', body).forEach(function (h) { h.removeAttribute('id'); });
      var h = CX.$('.lb[lang="' + lang + '"] .legal-modal-h', body);
      if (h) h.id = 'legal-modal-title';
    }

    function open(e) {
      var a = e.currentTarget;
      var href = a.getAttribute('href') || 'yasal.html';
      var id = (href.split('#')[1] || 'iletisim-formu');
      e.preventDefault();
      lastTrigger = a;
      if (full) full.setAttribute('href', href);
      load().then(function (doc) {
        fill(doc, id);
        dlg.showModal();
        body.scrollTop = 0;
        var close = CX.$('#legal-modal-close', dlg);
        if (close) close.focus({ preventScroll: true });
      }).catch(function (err) {
        if (window.console) console.warn('[CX:legal]', err);
        location.href = href;
      });
    }

    triggers.forEach(function (a) { a.addEventListener('click', open); });
    CX.$$('[data-legal-close]', dlg).forEach(function (b) { b.addEventListener('click', function () { dlg.close(); }); });
    // Arka plana tıklayınca kapat (dialog'un kendisi = backdrop alanı)
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () {
      if (lastTrigger) lastTrigger.focus({ preventScroll: true });
    });
    document.addEventListener('cx:lang', syncTitle);
  });
})();
