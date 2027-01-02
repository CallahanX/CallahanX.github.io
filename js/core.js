/* ==========================================================
   CALLAHAN // core.js
   Ortak çekirdek: isim alanı, güvenli modül başlatıcı, DOM
   yardımcıları, üst bar, kaydırma göstergesi, komut paleti.
   Her modül try/catch ile izole edilir: biri çökerse diğerleri
   çalışmaya devam eder.
   ========================================================== */
(function () {
  'use strict';

  var CX = window.CX = window.CX || {};
  var modules = [];

  /* ---------- Yardımcılar ---------- */
  CX.$ = function (sel, root) { return (root || document).querySelector(sel); };
  CX.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  CX.reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /** Güvenli eleman üretici: metin her zaman textContent ile basılır (XSS yok). */
  CX.el = function (tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'text') node.textContent = String(v);
        else if (k === 'class') node.className = v;
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v === true ? '' : String(v));
      });
    }
    (children || []).forEach(function (c) {
      if (c === null || c === undefined) return;
      node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return node;
  };

  /** Bir fonksiyonu izole eder; hata konsola yazılır, site çökmez. */
  CX.safe = function (name, fn) {
    return function () {
      try { return fn.apply(this, arguments); }
      catch (err) { if (window.console) console.warn('[CX:' + name + ']', err); return undefined; }
    };
  };

  CX.register = function (name, init) { modules.push({ name: name, init: init }); };

  /* Hafif teslim kopyası: <html data-canli="https://…/">. Filmler ve CAL'ın ses kayıtları o kopyada
     bulunmaz, canlı siteden açılır. Canlı sitede öznitelik yoktur, değer boştur. */
  CX.canli = document.documentElement.getAttribute('data-canli') || '';
  CX.canliAc = function (yol) { window.open(CX.canli + (yol || ''), '_blank', 'noopener'); };
  /** Sayfa sunucudan değil, doğrudan bilgisayardaki dosyadan mı açıldı? */
  CX.dosyadan = location.protocol === 'file:';

  /** Yalnızca http(s) / mailto bağlantılarına izin verir; dosyadan açılan sayfada yanındaki dosyalara da. */
  CX.safeUrl = function (url) {
    if (typeof url !== 'string' || !url) return '';
    try {
      var u = new URL(url, location.href);
      return /^(https?:|mailto:)$/.test(u.protocol) || (CX.dosyadan && u.protocol === 'file:') ? u.href : '';
    } catch (e) { return ''; }
  };

  /** Dış bağlantıyı güvenlik öznitelikleriyle hazırlar. */
  CX.hardenLink = function (a) {
    if (!a || !a.href) return;
    var external = a.hostname && a.hostname !== location.hostname && /^https?:$/.test(a.protocol);
    if (external || a.target === '_blank') {
      a.target = '_blank';
      var rel = (a.getAttribute('rel') || '').split(/\s+/);
      ['noopener', 'noreferrer'].forEach(function (r) { if (rel.indexOf(r) < 0) rel.push(r); });
      a.setAttribute('rel', rel.join(' ').trim());
    }
  };

  var toastTimer = 0;
  CX.toast = function (msg) {
    var t = CX.$('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2400);
  };

  /** Sekme gizliyken animasyon döngülerini durdurmak için ortak görünürlük durumu. */
  CX.pageVisible = !document.hidden;
  document.addEventListener('visibilitychange', function () {
    CX.pageVisible = !document.hidden;
    document.dispatchEvent(new CustomEvent('cx:visibility', { detail: CX.pageVisible }));
  });

  /* ---------- Modül: veri bağlantıları (data-link) ---------- */
  CX.register('links', function () {
    var links = (CX.data && CX.data.links) || {};
    CX.$$('[data-link]').forEach(function (a) {
      var url = CX.safeUrl(links[a.getAttribute('data-link')]);
      if (url) a.href = url;
    });
    CX.$$('a[href]').forEach(CX.hardenLink);
  });

  /* ---------- Modül: üst bar ---------- */
  CX.register('nav', function () {
    var toggle = CX.$('#nav-toggle');
    var links = CX.$('#nav-links');
    if (toggle && links) {
      var close = function () { links.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); };
      toggle.addEventListener('click', function () {
        var open = links.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      links.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
      document.addEventListener('cx:overlay', close);
    }

    // Aktif bölüm vurgusu (yalnızca ana sayfadaki #çapalar için)
    var navAnchors = CX.$$('#nav-links a[href^="#"]:not([href="#terminal"])');
    if (!navAnchors.length || !('IntersectionObserver' in window)) return;
    var map = {};
    navAnchors.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var a = map[en.target.id];
        if (!a) return;
        navAnchors.forEach(function (x) { x.classList.remove('active'); x.removeAttribute('aria-current'); });
        a.classList.add('active');
        a.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  });

  /* ---------- Modül: kaydırınca görünme ---------- */
  CX.register('reveal', function () {
    var items = CX.$$('.reveal');
    if (CX.reduced || !('IntersectionObserver' in window)) { items.forEach(function (n) { n.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (n) { io.observe(n); });
  });

  /* ---------- Modül: yıl ---------- */
  CX.register('year', function () {
    var y = CX.$('#year');
    if (y) y.textContent = String(new Date().getFullYear());
  });

  /* ---------- Modül: komut paleti (Ctrl/Cmd + K) ---------- */
  CX.register('palette', function () {
    var root = CX.$('#palette');
    var input = CX.$('#palette-input');
    var list = CX.$('#palette-list');
    if (!root || !input || !list) return;
    var t = function (k) { return CX.t ? CX.t(k) : k; };
    var onHome = !!document.getElementById('hero');
    var go = function (hash) {
      return function () {
        if (onHome) { var el = document.getElementById(hash); if (el) el.scrollIntoView({ behavior: CX.reduced ? 'auto' : 'smooth' }); }
        else location.href = 'index.html#' + hash;
      };
    };
    var runCmd = function (cmd) {
      return function () {
        if (CX.terminal) CX.terminal.run(cmd); else location.href = 'index.html#terminal';
      };
    };
    var items = function () {
      var arr = [
        { label: t('pal.home'), group: t('pal.g.nav'), run: go('hero') },
        { label: t('pal.new'), group: t('pal.g.nav'), run: go('guncellemeler') },
        { label: t('pal.exp'), group: t('pal.g.nav'), run: go('deneyim') },
        { label: t('pal.proj'), group: t('pal.g.nav'), run: go('projeler') },
        { label: t('pal.skills'), group: t('pal.g.nav'), run: go('yetkinlik') },
        { label: t('pal.term'), group: 'Ctrl J', run: function () { if (CX.terminal) CX.terminal.open(); else location.href = 'index.html#terminal'; } },
        { label: t('pal.contact'), group: t('pal.g.nav'), run: go('iletisim') },
        { label: t('pal.edu'), group: t('pal.g.page'), run: function () { location.href = 'egitim.html'; } },
        { label: t('pal.article'), group: t('pal.g.page'), run: function () { location.href = 'makale.html'; } },
        { label: t('pal.amiral'), group: t('pal.g.page'), run: function () { location.href = 'amiral.html'; } },
        { label: t('pal.gridsim'), group: t('pal.g.page'), run: function () { location.href = 'grid.html'; } },
        { label: t('pal.ev'), group: t('pal.g.page'), run: function () { location.href = 'akilli-ev.html'; } },
        { label: t('pal.kol'), group: t('pal.g.page'), run: function () { location.href = 'robot-kol.html'; } },
        { label: t('pal.grid'), group: t('pal.g.page'), run: function () { location.href = 'grid-projesi.html'; } },
        { label: t('pal.legal'), group: t('pal.g.page'), run: function () { location.href = 'yasal.html'; } },
        { label: t('cal.ask'), group: 'CAL', run: function () { if (onHome && CX.cal && CX.cal.open) setTimeout(CX.cal.open, 30); else location.href = 'index.html#hero'; } },
        { label: t('pal.lang'), group: t('pal.g.pref'), run: function () { if (CX.i18n) CX.i18n.toggle(); } },
        { label: 'GitHub', group: t('pal.g.ext'), run: function () { window.open(CX.data.links.github, '_blank', 'noopener,noreferrer'); } },
        { label: 'LinkedIn', group: t('pal.g.ext'), run: function () { window.open(CX.data.links.linkedin, '_blank', 'noopener,noreferrer'); } }
      ];
      ['whoami', 'udea', 'cssavunma', 'amiral', 'grid', 'baston', 'nmap', 'hiz'].forEach(function (c) {
        arr.push({ label: '$ ' + c, group: 'terminal', run: runCmd(c) });
      });
      arr.push({ label: CX.pick({ tr: 'SON EMİR (uzay filmi)', en: 'THE LAST ORDER (space film)' }), group: 'aws', run: runCmd('aws uzay start') });
      arr.push({ label: 'CAL vs ZİFİR', group: 'aws', run: runCmd('aws zifir start') });
      if (CX.yilbasi && CX.yilbasi.mevsim) {
        var yb = CX.yilbasi, tercih = t('pal.g.pref');
        if (yb.acik && onHome) arr.push({ label: CX.pick({ tr: 'Yeni yıl kutlamasını başlat', en: 'Start the New Year celebration' }), group: String(yb.yil), run: function () { yb.goster(); } });
        arr.push(yb.acik ? { label: CX.pick({ tr: 'Yılbaşı temasını kapat', en: 'Turn off the New Year theme' }), group: tercih, run: yb.kapat } : { label: CX.pick({ tr: 'Yılbaşı temasını aç', en: 'Turn on the New Year theme' }), group: tercih, run: yb.ac });
      }
      return arr;
    };
    var current = [];
    var sel = 0;
    var lastFocus = null;

    function render() {
      var q = input.value.trim().toLocaleLowerCase();
      current = items().filter(function (it) { return !q || it.label.toLocaleLowerCase().indexOf(q) > -1 || it.group.toLocaleLowerCase().indexOf(q) > -1; });
      sel = Math.min(sel, Math.max(current.length - 1, 0));
      list.textContent = '';
      if (!current.length) { list.appendChild(CX.el('li', { class: 'empty', text: t('pal.empty') })); return; }
      current.forEach(function (it, i) {
        var li = CX.el('li', { role: 'option', id: 'pal-' + i, 'aria-selected': i === sel ? 'true' : 'false' }, [
          CX.el('span', { text: it.label }), CX.el('small', { text: it.group })
        ]);
        li.addEventListener('mousemove', function () { if (sel !== i) { sel = i; mark(); } });
        li.addEventListener('click', function () { exec(i); });
        list.appendChild(li);
      });
      input.setAttribute('aria-activedescendant', 'pal-' + sel);
    }
    function mark() {
      CX.$$('li[role="option"]', list).forEach(function (li, i) { li.setAttribute('aria-selected', i === sel ? 'true' : 'false'); });
      var cur = CX.$('#pal-' + sel); if (cur) cur.scrollIntoView({ block: 'nearest' });
      input.setAttribute('aria-activedescendant', 'pal-' + sel);
    }
    function exec(i) { var it = current[i]; close(); if (it) CX.safe('palette-run', it.run)(); }
    function open() {
      document.dispatchEvent(new CustomEvent('cx:overlay'));
      lastFocus = document.activeElement;
      root.hidden = false; input.value = ''; sel = 0; render();
      setTimeout(function () { input.focus(); }, 0);
    }
    function close() { root.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
    CX.palette = { open: open, close: close };

    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); root.hidden ? open() : close(); return; }
      if (root.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(current.length, 1); mark(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + current.length) % Math.max(current.length, 1); mark(); }
      else if (e.key === 'Enter') { e.preventDefault(); exec(sel); }
      else if (e.key === 'Tab') { e.preventDefault(); input.focus(); }
    });
    input.addEventListener('input', function () { sel = 0; render(); });
    root.addEventListener('mousedown', function (e) { if (e.target === root) close(); });
    CX.$$('[data-open-palette]').forEach(function (b) { b.addEventListener('click', open); });
    document.addEventListener('cx:lang', function () { if (!root.hidden) render(); });
    document.addEventListener('cx:overlay', function () { if (!root.hidden) close(); });
  });

  /* ---------- Modül: terminal kısayolu (Ctrl/Cmd + J) ---------- */
  // Terminal penceresi ana sayfada; öteki sayfalarda kısayol, üst bardaki bağlantı gibi oraya götürür
  CX.register('terminal-key', function () {
    document.addEventListener('keydown', function (e) {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || (e.key !== 'j' && e.key !== 'J')) return;
      var link = CX.$('a.term-btn');
      if (!CX.terminal && !link) return;
      e.preventDefault();
      if (e.repeat) return;
      if (CX.terminal) CX.terminal.toggle(); else location.href = link.href;
    });
  });

  /* ---------- Başlatıcı ---------- */
  function boot() {
    document.documentElement.classList.remove('no-js');
    if (CX.reduced) document.documentElement.classList.add('reduced');
    // Önce dil (diğer modüller çevrilmiş metne ihtiyaç duyar)
    if (CX.i18n) CX.safe('i18n', CX.i18n.init)();
    modules.forEach(function (m) { CX.safe(m.name, m.init)(); });
  }
  window.addEventListener('error', function (e) { if (window.console) console.warn('[CX:global]', e.message); });
  window.addEventListener('unhandledrejection', function (e) { if (window.console) console.warn('[CX:promise]', e.reason); });
  // defer ile yüklenen tüm modüller kaydolduktan sonra başlat
  if (document.readyState === 'complete') boot();
  else document.addEventListener('DOMContentLoaded', boot);
})();
