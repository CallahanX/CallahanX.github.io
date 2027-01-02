/* ==========================================================
   CALLAHAN // cal.js — CAL (Callahan Autonomous Logic)
   Optik gözün içinde yaşayan mini asistan. Yapay zekâ servisi
   yok: cevaplar js/cal-data.js içinden, anahtar kelime ile seçilir.
   Gizlilik: sorular kaydedilmez, hiçbir yere gönderilmez.
   Güvenlik: tüm metin textContent / CX.el ile basılır.
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.register) return;

  /* ---------- Eşleştirme ---------- */
  var TRMAP = { 'ı': 'i', 'İ': 'i', 'ş': 's', 'ğ': 'g', 'ü': 'u', 'ö': 'o', 'ç': 'c', 'â': 'a', 'î': 'i', 'û': 'u' };
  function norm(s) {
    return String(s || '').toLocaleLowerCase('tr').replace(/[ıİşğüöçâîû]/g, function (c) { return TRMAP[c] || c; })
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 2;
    var p = [], c, i, j;
    for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) {
      c = [i];
      for (j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      p = c;
    }
    return p[b.length];
  }
  /** Tek anahtar kelime bir belirteçle eşleşiyor mu? (ön ek + 1 harf hata toleransı) */
  function hit(tok, kw) {
    var pre = kw.charAt(kw.length - 1) === '*';
    if (pre) kw = kw.slice(0, -1);
    if (tok === kw) return true;
    if ((pre || kw.length >= 4) && tok.indexOf(kw) === 0) return true;
    if (kw.length >= 5) return lev(tok, kw) <= 1 || (tok.length > kw.length && lev(tok.slice(0, kw.length), kw) <= 1);
    return false;
  }
  function score(text, toks, kws) {
    var sc = 0;
    kws.forEach(function (raw) {
      var weak = raw.charAt(0) === '~';
      var kw = norm(weak ? raw.slice(1) : raw) + (raw.slice(-1) === '*' ? '*' : '');
      if (kw.indexOf(' ') > -1) { if ((' ' + text + ' ').indexOf(' ' + kw + ' ') > -1 || text.indexOf(kw) > -1) sc += 3; return; }
      for (var i = 0; i < toks.length; i++) if (hit(toks[i], kw)) { sc += weak ? 1 : 2; return; }
    });
    return sc;
  }
  function blocked(text, toks, list) {
    return list.some(function (b) {
      if (b.indexOf(' ') > -1) return text.indexOf(b) > -1;
      var pre = b.slice(-1) === '*', w = pre ? b.slice(0, -1) : b;
      return toks.some(function (t) { return pre ? t.indexOf(w) === 0 : t === w; });
    });
  }
  /** Soruya en uygun kaydı döndürür; emin değilse null (uydurmaz). */
  function match(q) {
    var D = CX.calData, text = norm(q), toks = text.split(' ').filter(Boolean);
    if (!D || !toks.length || blocked(text, toks, D.blockers)) return null;
    var best = null, bestSc = 0;
    D.items.forEach(function (it) {
      var sc = score(text, toks, (it.k.tr || []).concat(it.k.en || []));
      if (sc > bestSc) { bestSc = sc; best = it; }
    });
    return bestSc >= 2 ? best : null;
  }
  function byId(id) { var D = CX.calData; for (var i = 0; i < D.items.length; i++) if (D.items[i].id === id) return D.items[i]; return null; }

  CX.cal = {
    /** Terminal için düz metin cevap */
    answer: function (q) { var it = match(q); return it ? CX.pick(it.a) : CX.pick(CX.calData.unknown); },
    match: match
  };

  CX.register('cal', function () {
    var panel = CX.$('#cal-panel');
    if (!panel || !CX.calData) return;
    var $ = function (id) { return CX.$('#' + id); };
    var log = $('cal-log'), sugg = $('cal-sugg'), form = $('cal-form'), input = $('cal-input'),
        vBtn = $('cal-voice'), sBtn = $('cal-settings'), menu = $('cal-menu'), closeBtn = $('cal-close'),
        slot = $('cal-eye-slot'), title = $('cal-title'), vNote = $('cal-vnote'), mini = $('cal-mini'), miniText = $('cal-mini-text');
    var V = CX.calVoice, S = function () { return CX.sensor || { setMode: noop, lookAt: noop, lookAtEl: noop, blink: noop, pulse: noop, dockTo: noop, setTone: noop, hold: function (m, cb) { if (cb) cb(); } }; };
    function noop() {}
    var mq = window.matchMedia('(max-width: 760px)');
    var entries = [], typing = [], lastFocus = null, titled = false, tour = -1, tourTimer = 0, askTimer = 0, speakingEntry = null;

    /* ---------- Yardımcılar ---------- */
    function L(o) { return CX.pick(o); }
    function scrollEnd() { log.scrollTop = log.scrollHeight; }
    function finishTyping() {
      typing.forEach(function (t) { clearInterval(t.timer); t.node.textContent = t.text; });
      typing = []; scrollEnd(); afterTyping();
    }
    function afterTyping() { if (!typing.length && !(V && V.speaking())) S().setMode(document.activeElement === input ? 'listen' : null); }
    function typeInto(node, text) {
      if (CX.reduced) { node.textContent = text; return; }
      var t = { node: node, text: text, i: 0 };
      t.timer = setInterval(function () {
        t.i = Math.min(text.length, t.i + Math.max(2, Math.ceil(text.length / 60)));
        node.textContent = text.slice(0, t.i);
        if (t.i >= text.length) { clearInterval(t.timer); typing.splice(typing.indexOf(t), 1); afterTyping(); }
        scrollEnd();
      }, 18);
      typing.push(t);
    }
    function btn(label, cls, fn, extra) {
      var b = CX.el('button', Object.assign({ type: 'button', class: 'cal-chip ' + (cls || ''), text: label }, extra || {}));
      b.addEventListener('click', function (e) { e.stopPropagation(); if (V) V.unlock(); CX.safe('cal-btn', fn)(); });
      return b;
    }
    /** Hazır ses dosyası kimliği */
    function idOf(e) {
      if (e.item) return e.item.id;
      if (e.kind === 'tour') return 'tour-' + (e.idx + 1);
      if (e.kind === 'greet') return V && V.style() === 'calm' ? 'greet-calm' : 'greet';
      if (e.kind === 'unknown') return 'unknown';
      return e.key === 'cal.tourDone' ? 'tour-done' : null;
    }
    function textOf(e) {
      if (e.kind === 'tour') return L(CX.calData.tour[e.idx].t);
      if (e.kind === 'unknown') {
        var h = CX.calData.unknownHints || [], hint = e.n > 0 && h.length ? h[(e.n - 1) % h.length] : null;
        return L(CX.calData.unknown) + (hint ? ' ' + L(hint) : '');
      }
      if (e.kind === 'greet') return L(V && V.style() === 'calm' ? CX.calData.greetCalm : CX.calData.greet);
      if (e.kind === 'note') return CX.t(e.key);
      return L(e.item.a);
    }

    /* ---------- Mesaj çizimi ---------- */
    function renderEntry(e, animate) {
      var node;
      if (e.kind === 'user') {
        node = CX.el('div', { class: 'cal-msg cal-user' }, [CX.el('p', { text: e.text })]);
      } else if (e.kind === 'pick') {
        node = renderPick(e);
      } else {
        var p = CX.el('p'), txt = textOf(e);
        var acts = CX.el('div', { class: 'cal-acts' });
        var ev = e.item && e.item.ev;
        if (e.kind === 'tour') ev = CX.calData.tour[e.idx].sel;
        if (ev && e.kind !== 'tour') acts.appendChild(btn(CX.t(ev === '#terminal' ? 'cal.terminal' : 'cal.evidence'), '', function () { evidence(ev); }));
        if (e.kind === 'unknown' || (e.item && e.item.act === 'contact')) acts.appendChild(btn(CX.t('cal.contact'), 'pri', goContact));
        if (e.kind === 'tour' && e === entries[entries.length - 1] && tour === e.idx) {
          if (e.idx > 0) acts.appendChild(btn(CX.t('cal.prev'), '', function () { stopAt(e.idx - 1); }));
          acts.appendChild(btn(CX.t(e.idx < CX.calData.tour.length - 1 ? 'cal.next' : 'cal.finish'), 'pri', function () { stopAt(e.idx + 1); }));
          if (e.idx < CX.calData.tour.length - 1) acts.appendChild(btn(CX.t('cal.finish'), '', endTour));
        }
        if (V && V.canSay(idOf(e), CX.i18n.lang)) {   // kaydı olmayan cevapta Dinle düğmesi yok
          var on = speakingEntry === e;
          acts.appendChild(btn(CX.t(on ? 'cal.stop' : 'cal.listen'), 'ghost listen', function () {
            if (speakingEntry === e) { V.stop(); } else { V.unlockNow(); say(e); }
          }, { 'aria-label': CX.t(on ? 'cal.stopAria' : 'cal.listenAria'), disabled: V.canSay(idOf(e), CX.i18n.lang) ? null : true }));
        }
        node = CX.el('div', { class: 'cal-msg cal-bot' + (e.kind === 'unknown' ? ' unk' : '') }, [p, acts]);
        if (animate) typeInto(p, txt); else p.textContent = txt;
        if (miniText) miniText.textContent = txt.replace(/\n/g, ' ');
      }
      e.node = node;
      return node;
    }
    /* ---------- Ses seçimi kartı (ilk açılış) ---------- */
    var PICKS = [{ v: 'dark', name: 'CAL 2.0', n: '01' }, { v: 'calm', name: 'MiniCAL', n: '02' }];
    var previewing = null;
    function renderPick(e) {
      var rows = CX.el('div', { class: 'cal-pick-rows', role: 'group', 'aria-label': CX.t('cal.pick.q') });
      PICKS.forEach(function (o) {
        var sel = e.chosen === o.v, on = previewing === o.v;
        var choose = btn(o.name, 'pick-main' + (sel ? ' pri' : ''), function () { pickVoice(e, o.v); },
          { 'aria-pressed': sel ? 'true' : 'false', title: CX.t('cal.pick.choose') });
        choose.insertBefore(CX.el('span', { class: 'pick-n', text: o.n, 'aria-hidden': 'true' }), choose.firstChild);
        var row = CX.el('div', { class: 'cal-pick-row' + (sel ? ' sel' : '') }, [choose]);
        if (V && CX.calFx && CX.calFx.supported) {
          row.appendChild(btn(CX.t(on ? 'cal.pick.stop' : 'cal.pick.listen'), 'ghost listen', function () { previewPick(e, o.v); },
            { 'aria-label': on ? CX.t('cal.pick.stop') : CX.t('cal.pick.listenAria', { v: o.name }) }));
        }
        rows.appendChild(row);
      });
      var txt = btn(CX.t('cal.pick.text'), 'pick-main pick-text' + (e.chosen === 'off' ? ' pri' : ''), function () { pickVoice(e, 'off'); },
        { 'aria-pressed': e.chosen === 'off' ? 'true' : 'false' });
      rows.appendChild(CX.el('div', { class: 'cal-pick-row' + (e.chosen === 'off' ? ' sel' : '') }, [txt]));
      var kids = [CX.el('p', { text: CX.t('cal.pick.q') }), rows];
      if (e.chosen) {
        var nm = e.chosen === 'off' ? CX.t('cal.pick.text') : (e.chosen === 'dark' ? 'CAL 2.0' : 'MiniCAL');
        kids.push(CX.el('p', { class: 'cal-pick-note', text: CX.t('cal.pick.done', { v: nm }) + ' ' + CX.t('cal.pick.change') }));
      } else kids.push(CX.el('p', { class: 'cal-pick-note', text: CX.t('cal.pick.note') }));
      return CX.el('div', { class: 'cal-msg cal-bot cal-pick' + (e.chosen ? ' done' : '') }, kids);
    }
    function previewPick(e, v) {
      if (!V) return;
      if (previewing === v) { V.stop(); return; }
      var ok = V.preview(v, {
        onStart: function () { S().setTone(v === 'dark' ? 'dark' : null); S().setMode('respond'); },
        onEnd: function () { previewing = null; refreshEntry(e); S().setTone(null); afterTyping(); }
      });
      if (ok) { previewing = v; refreshEntry(e); }
    }
    function pickVoice(e, v) {
      if (!V) return;
      previewing = null;
      var again = !!e.chosen;
      V.choose(v);
      e.chosen = v;
      refreshEntry(e);
      syncVoiceUi();
      S().pulse();
      if (again) {   // seçim değişti: yeni karşılama yok, kısa bir sesli onay
        if (v !== 'off') previewPick(e, v);
        else { S().setTone(null); afterTyping(); }
        return;
      }
      var g = push({ kind: 'greet' }, true);
      chips(CX.calData.start);
      if (v !== 'off') { V.unlockNow(); if (V.canSay(idOf(g), CX.i18n.lang)) autoSay(g); else previewPick(e, v); }
      setTimeout(function () { input.focus({ preventScroll: true }); }, 60);
    }
    // Örnek dinlerken kesinti olursa (Esc, başka ses) kart düğmesi normale döner
    if (V) V.on(function (type) {
      if (type !== 'end' || !previewing) return;
      previewing = null;
      var pe = entries.filter(function (x) { return x.kind === 'pick'; })[0];
      if (pe) refreshEntry(pe);
    });

    /** Ses seçimi kartını yeniden göster (durum satırındaki "Ses" düğmesi) */
    function showPick() {
      var pe = entries.filter(function (x) { return x.kind === 'pick'; })[0];
      if (!pe) pe = push({ kind: 'pick', chosen: V && V.picked() ? (V.enabled() ? V.style() : 'off') : null }, false);
      else refreshEntry(pe);
      if (pe.node && pe.node.scrollIntoView) pe.node.scrollIntoView({ block: 'nearest', behavior: CX.reduced ? 'auto' : 'smooth' });
      var first = pe.node && CX.$('button', pe.node);
      if (first) first.focus({ preventScroll: true });
    }
    function syncPickBtn() {
      if (!pickBtn || !V) return;
      var nm = !V.enabled() ? CX.t('cal.pick.text') : (V.style() === 'dark' ? 'CAL 2.0' : 'MiniCAL');
      pickBtn.textContent = CX.t('cal.voiceBtn', { v: nm });
    }
    var pickBtn = CX.$('#cal-pick-btn');
    if (pickBtn) pickBtn.addEventListener('click', function () { if (V) V.unlock(); showPick(); });
    if (V) V.on(function (t) { if (t === 'state') syncPickBtn(); });
    document.addEventListener('cx:lang', syncPickBtn);
    syncPickBtn();

    function rerender() {
      finishTyping();
      log.textContent = '';
      entries.forEach(function (e) { log.appendChild(renderEntry(e, false)); });
      scrollEnd();
    }
    function refreshEntry(e) { if (e && e.node && e.node.parentNode) { var n = e.node; n.parentNode.replaceChild(renderEntry(e, false), n); } }
    function push(e, animate) { entries.push(e); if (entries.length > 40) { entries.shift(); if (log.firstChild) log.removeChild(log.firstChild); } log.appendChild(renderEntry(e, animate)); scrollEnd(); return e; }
    function chips(ids) {
      sugg.textContent = '';
      (ids || []).forEach(function (id) { var it = byId(id); if (it) sugg.appendChild(btn(L(it.q), 'sugg', function () { ask(L(it.q), it); })); });
    }

    /* ---------- Seslendirme ---------- */
    var holdTok = 0;
    /** Ses başlarken/biterken göz tepkisi. Karanlık tarzda: dar bebek, yavaş takip, koyu kırmızı; sonda 1 sn hareketsiz. */
    function voiceCb(onDone) {
      return {
        onPre: function () { S().blink(true); },
        onStart: function () { holdTok++; S().setTone(V.style() === 'dark' ? 'dark' : null); S().setMode('respond'); },
        onBoundary: function () { S().pulse(); },
        onEnd: function (dark) {
          if (onDone) onDone();
          var my = ++holdTok;
          var back = function () { if (my !== holdTok) return; S().setTone(null); afterTyping(); };
          if (dark) S().hold(1000, back); else back();
        }
      };
    }
    function say(e) {
      if (!V) return false;
      var prev = speakingEntry;
      var ok = V.speak(textOf(e), CX.i18n.lang, voiceCb(function () {
        var was = speakingEntry; speakingEntry = null; refreshEntry(was);
        if (e.kind === 'tour' && tour === e.idx && V.enabled()) { tourTimer = setTimeout(function () { stopAt(e.idx + 1); }, 1000); }
      }), idOf(e));
      if (ok) { speakingEntry = e; refreshEntry(prev); refreshEntry(e); }
      return ok;
    }
    function autoSay(e) { if (V && V.enabled() && V.canSay(idOf(e), CX.i18n.lang)) say(e); }
    function stopVoice() { clearTimeout(tourTimer); if (V) V.stop(); holdTok++; S().setTone(null); S().hold(0); }
    // Durdur / kesinti: ses ve göz tepkisi hemen normale döner
    if (V) V.on(function (type) {
      if (type !== 'end') return;
      holdTok++; S().setTone(null);
      if (speakingEntry) { var was = speakingEntry; speakingEntry = null; refreshEntry(was); }
      afterTyping();
    });

    function syncVoiceUi() {
      if (!vBtn) return;
      var avail = V && V.available(CX.i18n.lang), on = V && V.enabled();
      vBtn.setAttribute('aria-pressed', on && avail ? 'true' : 'false');
      vBtn.disabled = !avail;
      vBtn.setAttribute('aria-label', CX.t(on ? 'cal.voiceOff' : 'cal.voiceOn'));
      if (vNote) { vNote.textContent = avail ? '' : CX.t('cal.noVoice'); vNote.hidden = !!avail; }
      CX.$$('[data-rate]', menu).forEach(function (b) { b.setAttribute('aria-pressed', V && V.rate() === b.getAttribute('data-rate') ? 'true' : 'false'); });
      CX.$$('[data-style]', menu).forEach(function (b) {
        var s = b.getAttribute('data-style');
        b.setAttribute('aria-pressed', (s === 'off' ? !on : (on && V && V.style() === s)) ? 'true' : 'false');
      });
    }

    /* ---------- Soru akışı ---------- */
    function ask(q, forced) {
      q = String(q || '').replace(/[\u0000-\u001f]/g, '').slice(0, 160).trim();
      if (!q) return;
      stopVoice(); finishTyping();
      if (tour > -1) endTour(true);
      push({ kind: 'user', text: q });
      var it = forced || match(q);
      // "evet" / "olur": önceki cevabın önerdiği şeye geç (örn. tur)
      var lastBot = entries.filter(function (x) { return x.kind === 'bot' || x.kind === 'unknown'; }).pop();
      if (it && it.id === 'yes' && lastBot && lastBot.item && lastBot.item.yes) it = byId(lastBot.item.yes) || it;
      var unkRun = lastBot && lastBot.kind === 'unknown' ? (lastBot.n || 0) + 1 : 0;
      S().lookAt(null);
      S().setMode('analyze');
      clearTimeout(askTimer);
      var delay = CX.reduced ? 0 : 420;
      askTimer = setTimeout(function () {
        askTimer = 0;
        if (!isOpen()) return;
        if (!it) {
          S().setMode('unknown');
          var u = push({ kind: 'unknown', n: unkRun }, true);
          chips(unkRun ? ['help', 'internships', 'contact'] : ['help', 'about', 'tldr']);
          autoSay(u);
          return;
        }
        S().setMode('respond');
        var e = push({ kind: 'bot', item: it }, true);
        chips(it.next && it.next.length ? it.next : CX.calData.start);
        if (it.act === 'blink') S().blink();
        if (it.act === 'tour') { setTimeout(function () { stopAt(0); }, CX.reduced ? 0 : 600); return; }
        if (it.act === 'message') { setTimeout(leaveMessage, CX.reduced ? 0 : 700); }
        if (it.act === 'terminal') { setTimeout(function () { if (isOpen()) evidence('#terminal'); }, 1100); } // cevap okunacak kadar beklenir
        autoSay(e);
      }, delay);
    }

    /* ---------- Kanıt, iletişim, mesaj ---------- */
    function highlight(el) {
      var card = el.closest('.card, .showcase, .matrix, .brief, .form-shell, .method, .hero-grid') || el;
      card.classList.remove('cal-hl'); void card.offsetWidth; card.classList.add('cal-hl');
      setTimeout(function () { card.classList.remove('cal-hl'); }, 2000);
    }
    function evidence(ev) {
      if (ev.charAt(0) !== '#') { location.href = ev; return; }
      if (ev === '#terminal') { if (CX.terminal) CX.terminal.open(); return; } // pencere açılınca CAL kapanır
      var el = CX.$(ev);
      if (!el) return;
      if (mq.matches) setMini(true);
      el.scrollIntoView({ behavior: CX.reduced ? 'auto' : 'smooth', block: 'start' });
      setTimeout(function () { highlight(el); S().lookAtEl(el); setTimeout(function () { S().lookAt(null); }, 2000); }, CX.reduced ? 0 : 450);
    }
    function goContact() { evidence('#iletisim'); }
    function leaveMessage() {
      var f = CX.$('#f-name'), sec = CX.$('#iletisim');
      if (mq.matches) close(true);
      if (sec) sec.scrollIntoView({ behavior: CX.reduced ? 'auto' : 'smooth', block: 'start' });
      if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, CX.reduced ? 0 : 500);
    }

    /* ---------- Tur ---------- */
    function stopAt(i) {
      clearTimeout(tourTimer); stopVoice();
      var stops = CX.calData.tour;
      if (i >= stops.length) { endTour(); return; }
      if (i < 0) i = 0;
      var prev = entries[entries.length - 1];
      tour = i;
      if (prev && prev.kind === 'tour') refreshEntry(prev);
      var el = CX.$(stops[i].sel);
      if (mq.matches) setMini(true);
      if (el) {
        el.scrollIntoView({ behavior: CX.reduced ? 'auto' : 'smooth', block: 'start' });
        setTimeout(function () { S().lookAtEl(el); highlight(el); }, CX.reduced ? 0 : 450);
      }
      S().setMode('respond');
      var e = push({ kind: 'tour', idx: i }, true);
      chips([]);
      renderMiniNav();
      autoSay(e);
    }
    function endTour(silent) {
      clearTimeout(tourTimer);
      var last = entries[entries.length - 1];
      tour = -1;
      if (last && last.kind === 'tour') refreshEntry(last);
      S().lookAt(null);
      renderMiniNav();
      if (!silent) { push({ kind: 'note', key: 'cal.tourDone' }, true); chips(['contact', 'tldr', 'why']); setMini(false); }
    }
    function renderMiniNav() {
      var nav = $('cal-mini-nav');
      if (!nav) return;
      nav.textContent = '';
      if (tour < 0) return;
      var n = CX.calData.tour.length;
      if (tour > 0) nav.appendChild(btn('‹', 'ic', function () { stopAt(tour - 1); }, { 'aria-label': CX.t('cal.prev') }));
      nav.appendChild(btn('›', 'ic pri', function () { stopAt(tour + 1); }, { 'aria-label': CX.t(tour < n - 1 ? 'cal.next' : 'cal.finish') }));
      nav.appendChild(btn('■', 'ic', function () { endTour(); }, { 'aria-label': CX.t('cal.finish') }));
    }

    /* ---------- Panel aç / kapa / küçült ---------- */
    function isOpen() { return !panel.hidden; }
    function setMini(on) {
      panel.classList.toggle('mini', !!on);
      if (mini) mini.hidden = !on;
      trapState();
    }
    function trapState() { document.documentElement.classList.toggle('cal-lock', isOpen() && mq.matches && !panel.classList.contains('mini')); }
    function animateTitle() {
      if (titled || CX.reduced || !title) return;
      titled = true;
      var seq = 'C.A.L.', i = 0;   // önce açılım, sonra sürüm adı
      title.textContent = '';
      var t = setInterval(function () {
        i++; title.textContent = seq.slice(0, i);
        if (i >= seq.length) { clearInterval(t); setTimeout(function () { title.textContent = 'MiniCAL'; }, 520); }
      }, 110);
    }
    function open() {
      if (isOpen()) { input.focus(); return; }
      lastFocus = document.activeElement;
      panel.hidden = false;
      void panel.offsetWidth;
      panel.classList.add('open');
      var eye = CX.$('#sensor-wrap'), er = eye && eye.getBoundingClientRect();
      setMini(false);
      CX.$$('[aria-controls="cal-panel"]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
      S().dockTo(slot);
      animateTitle();
      if (!entries.length) {
        // Ses seçimi kartı her açılışta en üstte: önceden seçildiyse o seçenek işaretli gelir
        if (V && !V.picked()) { push({ kind: 'pick' }, true); sugg.textContent = ''; }
        else {
          if (V) push({ kind: 'pick', chosen: V.enabled() ? V.style() : 'off' }, false);
          push({ kind: 'greet' }, true); chips(CX.calData.start);
        }
      }
      syncVoiceUi(); viewport();
      // Panel, CAL'ın gözünden çıkan nano parçalarla kurulur (js/nano.js)
      if (CX.nano && er && er.width) { panel.classList.add('nano-kur'); if (!CX.nano.kur(panel, { from: [er.left + er.width / 2, er.top + er.height / 2], end: function () { panel.classList.remove('nano-kur'); } })) panel.classList.remove('nano-kur'); }
      setTimeout(function () { input.focus({ preventScroll: true }); }, CX.reduced ? 0 : 120);
    }
    function close(keepFocus) {
      if (!isOpen()) return;
      clearTimeout(askTimer); askTimer = 0;
      stopVoice(); finishTyping();
      if (tour > -1) endTour(true);
      panel.classList.remove('open');
      if (menu) { menu.hidden = true; sBtn.setAttribute('aria-expanded', 'false'); }
      S().dockTo(null); S().setMode(null); S().lookAt(null);
      CX.$$('[aria-controls="cal-panel"]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
      setTimeout(function () { panel.hidden = true; panel.classList.remove('mini'); trapState(); }, CX.reduced ? 0 : 220);
      document.documentElement.classList.remove('cal-lock');
      if (!keepFocus && lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
    }
    CX.cal.open = open; CX.cal.close = close; CX.cal.ask = function (q) { open(); ask(q); };

    /* ---------- Mobil klavye: yazı kutusu görünür kalsın ---------- */
    function viewport() {
      var vv = window.visualViewport;
      if (!vv || !mq.matches || !isOpen()) { panel.style.bottom = ''; panel.style.maxHeight = ''; return; }
      var hidden = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      panel.style.bottom = hidden + 'px';
      panel.style.maxHeight = Math.round(vv.height * 0.75) + 'px';
    }
    if (window.visualViewport) { window.visualViewport.addEventListener('resize', viewport); window.visualViewport.addEventListener('scroll', viewport); }

    /* ---------- Olaylar ---------- */
    CX.$$('#sensor-btn, #cal-ask').forEach(function (b) { b.addEventListener('click', function () { isOpen() ? close() : open(); }); });
    if (closeBtn) closeBtn.addEventListener('click', function () { close(); });
    form.addEventListener('submit', function (e) { e.preventDefault(); if (V) V.unlock(); var v = input.value; input.value = ''; ask(v); });
    input.addEventListener('focus', function () { if (!typing.length) { S().setMode('listen'); S().lookAtEl(input); } });
    input.addEventListener('input', function () { if (!typing.length && !(V && V.speaking())) { S().setMode('listen'); S().lookAtEl(input); } });
    input.addEventListener('blur', function () { if (S().getMode && S().getMode() === 'listen') { S().setMode(null); S().lookAt(null); } });
    log.addEventListener('click', function () { if (typing.length) finishTyping(); });
    if (mini) mini.addEventListener('click', function (e) { if (!e.target.closest('button')) setMini(false); });
    if (vBtn) vBtn.addEventListener('click', function () {
      if (!V) return;
      var on = !V.enabled();
      V.setEnabled(on); syncVoiceUi();
      if (on) { V.unlockNow(); V.preview(V.style(), voiceCb()); }
      else { S().setTone(null); S().setMode(null); }
    });
    if (sBtn && menu) sBtn.addEventListener('click', function () { menu.hidden = !menu.hidden; sBtn.setAttribute('aria-expanded', menu.hidden ? 'false' : 'true'); });
    CX.$$('[data-rate]', menu).forEach(function (b) { b.addEventListener('click', function () { V && V.setRate(b.getAttribute('data-rate')); syncVoiceUi(); }); });
    CX.$$('[data-style]', menu).forEach(function (b) { b.addEventListener('click', function () {
      if (!V) return;
      var s = b.getAttribute('data-style');
      V.choose(s);
      entries.forEach(function (x) { if (x.kind === 'pick' && x.chosen) x.chosen = s; });
      if (s !== 'off') { V.unlockNow(); }
      else { S().setTone(null); S().setMode(null); }
      syncVoiceUi(); rerender();
    }); });

    document.addEventListener('keydown', function (e) {
      if (!isOpen()) return;
      if (e.key === 'Escape') {
        if (menu && !menu.hidden) { menu.hidden = true; sBtn.setAttribute('aria-expanded', 'false'); sBtn.focus(); return; }
        e.preventDefault(); close(); return;
      }
      // Odak hapsi yalnızca mobildeki tam açık panelde
      if (e.key === 'Tab' && mq.matches && !panel.classList.contains('mini')) {
        var f = CX.$$('button:not([disabled]), input, [tabindex="0"]', panel).filter(function (n) { return n.offsetParent !== null; });
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    // Hakkımda çekmecesi veya komut paleti açılınca CAL kapanır
    document.addEventListener('cx:overlay', function () { close(true); });
    document.addEventListener('cx:visibility', function (e) { if (!e.detail) stopVoice(); });
    document.addEventListener('cx:lang', function () { speakingEntry = null; rerender(); syncVoiceUi(); renderMiniNav(); if (sugg.firstChild) { var last = entries.filter(function (x) { return x.item; }).pop(); chips(last && last.item.next && last.item.next.length ? last.item.next : CX.calData.start); } });
    if (V) V.on(function (t) { if (t === 'voices') syncVoiceUi(); });
    if (mq.addEventListener) mq.addEventListener('change', function () { trapState(); viewport(); });
  });
})();
