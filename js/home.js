/* ==========================================================
   CALLAHAN // home.js
   Ana sayfa etkileşimleri: Yeni Güncellemeler ve Amiral Defence
   vitrini (data.js'ten),
   4 adımlı metodoloji sekmeleri, Akıllı Baston blok şeması.
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.register) return;

  /* ---------- Amiral Defence vitrini ---------- */
  CX.register('amiral', function () {
    var root = CX.$('#amiral');
    var d = CX.data && CX.data.amiral;
    if (!root || !d) return;
    var shotIdx = 0;

    function list(id, items) {
      var ul = CX.$(id);
      if (!ul) return;
      ul.textContent = '';
      (items || []).forEach(function (it) { ul.appendChild(CX.el('li', { text: CX.pick(it) })); });
    }

    function showShot(i) {
      var shots = (d.screenshots || []).filter(function (s) { return s && CX.safeUrl(s.src); });
      var main = CX.$('#amiral-shot');
      var thumbs = CX.$('#amiral-thumbs');
      if (!main || !thumbs) return;
      if (!shots.length) return; // yer tutucu HTML'de kalır
      shotIdx = Math.max(0, Math.min(i, shots.length - 1));
      var s = shots[shotIdx];
      main.textContent = '';
      var img = CX.el('img', { src: s.src, alt: CX.pick(s.alt) || (d.title + ' · ' + CX.t('amiral.shot')), loading: 'lazy', decoding: 'async' });
      img.addEventListener('error', function () { main.textContent = ''; main.appendChild(CX.el('div', { class: 'shot-ph', text: CX.t('amiral.noShot') })); });
      main.appendChild(img);
      main.appendChild(CX.el('span', { class: 'shot-play', 'aria-hidden': 'true', text: '▶ LIVE SANDBOX' }));
      thumbs.textContent = '';
      if (shots.length > 1) {
        shots.forEach(function (sh, k) {
          var b = CX.el('button', { type: 'button', 'aria-label': CX.t('amiral.shot') + ' ' + (k + 1), 'aria-current': k === shotIdx ? 'true' : 'false' }, [
            CX.el('img', { src: sh.src, alt: '', loading: 'lazy' })
          ]);
          b.addEventListener('click', function () { showShot(k); });
          thumbs.appendChild(b);
        });
      }
    }

    function render() {
      var set = function (id, txt) { var n = CX.$(id); if (n) n.textContent = txt; };
      set('#amiral-title', d.title || 'Amiral Defence');
      set('#amiral-kicker', CX.pick(d.kicker));
      set('#amiral-sum', CX.pick(d.summary));
      var st = CX.$('#amiral-status');
      if (st) { st.textContent = CX.pick(d.status); st.className = 'status ' + (/^(dev|live|rd)$/.test(d.statusKind) ? d.statusKind : 'dev'); }
      list('#amiral-arch', d.architecture);
      list('#amiral-design', d.design);
      var tech = CX.$('#amiral-tech');
      if (tech) {
        tech.textContent = '';
        (d.tech || []).forEach(function (t, i) { tech.appendChild(CX.el('span', { class: 'tag' + (i === 0 ? ' r' : ''), text: t })); });
      }
      var live = CX.$('#amiral-live'); var liveUrl = CX.safeUrl(d.liveUrl);
      if (live) {
        if (liveUrl) {
          live.href = liveUrl; live.hidden = false;
          // Site içi sayfa aynı sekmede açılır; dış bağlantı yeni sekmede
          if (new URL(liveUrl).origin === location.origin) { live.removeAttribute('target'); live.removeAttribute('rel'); }
          else { live.target = '_blank'; live.rel = 'noopener noreferrer'; }
        } else live.hidden = true;
      }
      var media = CX.$('#amiral-shot');
      if (media && liveUrl) media.href = liveUrl;
      var src = CX.$('#amiral-src'); var srcUrl = CX.safeUrl(d.sourceUrl);
      if (src) { if (srcUrl) { src.href = srcUrl; src.hidden = false; } else src.hidden = true; }
      showShot(shotIdx);
    }
    render();
    document.addEventListener('cx:lang', CX.safe('amiral-lang', render));
  });

  /* ---------- Yeni Güncellemeler ---------- */
  CX.register('updates', function () {
    var root = CX.$('#guncellemeler');
    var ol = CX.$('#upd-list');
    if (!root || !ol) return;
    var NEW_DAYS = 7;

    function fresh(iso) { return (Date.now() - new Date(iso + 'T00:00:00').getTime()) / 864e5 < NEW_DAYS; }
    function date(iso) {
      return new Date(iso + 'T12:00:00').toLocaleDateString(document.documentElement.lang === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    }
    function openCal() { if (CX.cal && CX.cal.open) CX.cal.open(); }

    function render() {
      ol.textContent = '';
      ((CX.data && CX.data.updates) || []).forEach(function (u) {
        var cta = CX.pick(u.cta), go;
        if (u.action === 'cal') {
          go = CX.el('button', { type: 'button', class: 'upd-go', text: cta });
          // açılış tıklaması paneli dışarı tıklama sayıp kapatmasın
          go.addEventListener('click', function () { setTimeout(openCal, 30); });
        } else if (u.action === 'terminal') {
          go = CX.el('button', { type: 'button', class: 'upd-go', text: cta });
          go.addEventListener('click', function () { if (CX.terminal) CX.terminal.open(); });
        } else if (u.action === 'zifir') {
          go = CX.el('button', { type: 'button', class: 'upd-go', text: cta });
          go.addEventListener('click', function () { if (video) video.pause(); if (CX.film) CX.film.play({ onEnd: sync }); });
        } else {
          var here = u.href.charAt(0) === '#';
          go = CX.el('a', { class: 'upd-go', href: here ? u.href : CX.safeUrl(u.href), 'data-drop': here ? u.href : null, text: cta });
        }
        ol.appendChild(CX.el('li', null, [
          CX.el('p', { class: 'upd-meta' }, [fresh(u.date) ? CX.el('b', { class: 'upd-badge', text: CX.t('upd.new') }) : null, CX.el('time', { datetime: u.date, text: date(u.date) })].filter(Boolean)),
          CX.el('h3', { text: CX.pick(u.title) }), CX.el('p', { class: 'upd-text', text: CX.pick(u.text) }), go
        ]));
      });
      CX.$$('[data-date]', root).forEach(function (n) { n.textContent = date(n.getAttribute('datetime')); });
      CX.$$('[data-new]', root).forEach(function (n) { n.hidden = !fresh(n.getAttribute('data-new')); });
      label();
    }

    CX.$$('[data-film]', root).forEach(function (b) {
      // film komutla açılır: terminal penceresini açıp komutu orada çalıştırır
      b.addEventListener('click', function () {
        if (video) video.pause();
        if (!CX.terminal || (CX.uzay && CX.uzay.active())) return;
        CX.terminal.run('aws uzay start');
      });
    });

    // Sessiz önizleme: yalnızca ekrandayken oynar; hareket azaltma ya da veri tasarrufu açıksa kendiliğinden başlamaz
    var video = CX.$('#upd-video');
    var pause = CX.$('#upd-pause');
    var auto = !CX.reduced && !(navigator.connection && navigator.connection.saveData);
    var stopped = !auto;
    var seen = false;
    function label() {
      if (!pause) return;
      pause.setAttribute('aria-label', CX.t(stopped ? 'upd.resume' : 'upd.pause'));
      pause.classList.toggle('is-paused', stopped);
    }
    function sync() {
      if (!video) return;
      if (seen && !stopped && CX.pageVisible && !(CX.film && CX.film.active()) && !(CX.uzay && CX.uzay.active())) { var p = video.play(); if (p && p.catch) p.catch(function () { /* afiş kalır */ }); }
      else video.pause();
    }
    if (video && pause && 'IntersectionObserver' in window) {
      video.muted = true; pause.hidden = false;
      pause.addEventListener('click', function () { stopped = !stopped; label(); sync(); });
      new IntersectionObserver(function (en) { seen = en[en.length - 1].isIntersecting; sync(); }, { threshold: 0.35 }).observe(video);
      document.addEventListener('cx:visibility', sync);
    }
    render();
    document.addEventListener('cx:lang', CX.safe('updates-lang', render));
  });

  /* ---------- 4 adımlı metodoloji ---------- */
  CX.register('method', function () {
    var tabs = CX.$$('.method-step');
    var panel = CX.$('#method-panel');
    var hw = CX.$('#method-hw');
    var net = CX.$('#method-net');
    if (!tabs.length || !panel || !hw || !net) return;
    var cur = 0;
    var timer = 0;
    var userTook = false;

    function show(i, focus) {
      cur = (i + tabs.length) % tabs.length;
      tabs.forEach(function (t, k) {
        var on = k === cur;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      panel.setAttribute('aria-labelledby', tabs[cur].id);
      hw.textContent = CX.t('method.hw.' + cur);
      net.textContent = CX.t('method.net.' + cur);
      panel.classList.remove('swap'); void panel.offsetWidth; panel.classList.add('swap');
      if (focus) tabs[cur].focus();
    }
    tabs.forEach(function (t, k) {
      t.addEventListener('click', function () { userTook = true; stopAuto(); show(k); });
      t.addEventListener('keydown', function (e) {
        var map = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
        if (map[e.key]) { e.preventDefault(); userTook = true; stopAuto(); show(cur + map[e.key], true); }
        else if (e.key === 'Home') { e.preventDefault(); show(0, true); }
        else if (e.key === 'End') { e.preventDefault(); show(tabs.length - 1, true); }
      });
    });

    // Görünür olduğunda adımlar arasında yavaşça otomatik ilerler; kullanıcı dokununca durur.
    function stopAuto() { clearInterval(timer); timer = 0; }
    function startAuto() { if (CX.reduced || userTook || timer) return; timer = setInterval(function () { if (CX.pageVisible) show(cur + 1); }, 5200); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { en.forEach(function (x) { x.isIntersecting ? startAuto() : stopAuto(); }); }, { threshold: 0.4 }).observe(panel);
    }
    show(0);
    document.addEventListener('cx:lang', function () { show(cur); });
  });

  /* ---------- Akıllı Baston blok şeması ---------- */
  CX.register('flow', function () {
    var nodes = CX.$$('.flow-node');
    var detail = CX.$('#flow-detail');
    if (!nodes.length || !detail) return;
    var cur = 0;
    function show(i) {
      cur = i;
      nodes.forEach(function (n, k) { n.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      var title = CX.$('.v', nodes[i]);
      detail.textContent = '';
      detail.appendChild(CX.el('b', { text: (title ? title.textContent : '') + ': ' }));
      detail.appendChild(document.createTextNode(CX.t('flow.' + i)));
    }
    nodes.forEach(function (n, k) { n.addEventListener('click', function () { show(k); }); });
    show(0);
    document.addEventListener('cx:lang', function () { show(cur); });
  });

  /* ---------- callahan.exe → Hakkımda çekmecesi ---------- */
  CX.register('about', function () {
    var btn = CX.$('#exe-btn');
    var drawer = CX.$('#about-drawer');
    var scrim = CX.$('#about-scrim');
    var closeBtn = CX.$('#about-close');
    if (!btn || !drawer || !scrim) return;
    var lastFocus = null;
    var hideTimer = 0;
    var FOCUSABLE = 'a[href]:not([hidden]), button:not([disabled]), [tabindex]:not([tabindex="-1"])';

    function visibleFocusables() {
      return CX.$$(FOCUSABLE, drawer).filter(function (n) { return n.offsetParent !== null; });
    }
    function open() {
      document.dispatchEvent(new CustomEvent('cx:overlay'));
      clearTimeout(hideTimer);
      lastFocus = document.activeElement;
      drawer.hidden = false; scrim.hidden = false;
      void drawer.offsetWidth;
      drawer.classList.add('open'); scrim.classList.add('open');
      document.documentElement.classList.add('drawer-lock');
      btn.setAttribute('aria-expanded', 'true');
      setTimeout(function () { if (closeBtn) closeBtn.focus(); }, 30);
    }
    function close() {
      if (drawer.hidden) return;
      drawer.classList.remove('open'); scrim.classList.remove('open');
      document.documentElement.classList.remove('drawer-lock');
      btn.setAttribute('aria-expanded', 'false');
      hideTimer = setTimeout(function () { drawer.hidden = true; scrim.hidden = true; }, CX.reduced ? 0 : 320);
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }
    btn.addEventListener('click', open);
    scrim.addEventListener('click', close);
    if (closeBtn) closeBtn.addEventListener('click', close);
    CX.$$('[data-close-drawer]', drawer).forEach(function (a) { a.addEventListener('click', close); });
    document.addEventListener('keydown', function (e) {
      if (drawer.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'Tab') { // odak çekmecenin içinde kalır
        var f = visibleFocusables(); if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  });
})();
