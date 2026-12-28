/* ==========================================================
   CALLAHAN // form.js — "Bana Ulaş" formu
   Fizik: Alanların alt çizgisi yazdıkça ağırlık kazanıp yay
   (spring) fiziğiyle aşağı esner. Doğrulama geçerse form gerilmiş
   bir yay gibi yukarı fırlar; hata varsa geri teper (rebound).
   Spam / güvenlik (GitHub Pages uyumlu, istemci tarafı):
     1) Honeypot: gizli "company_fax" alanı doluysa sessizce yut.
     2) Zaman kilidi: sayfa açılışından sonraki ilk 3 sn gönderim yok.
        Hız sınırı: başarılı gönderimden sonra 60 sn bekleme (localStorage).
     3) Doğrulama + temizleme: katı uzunluk sınırları, e-posta regex,
        HTML etiketlerini ayıklama ve < > & " ' kaçırma.
   KVKK: Açık rıza onay kutusu (#f-consent) işaretlenmeden form
   gönderilmez. Kutu boşken "Gönder" düğmesi imleç yaklaştıkça
   form satırı içinde sağa sola kaçar (yay geçişli). Klavye ve
   azaltılmış hareket tercihinde kaçma yok: düğme aria-disabled
   olur ve gönderim denemesinde açıklayıcı hata gösterilir.
   Rehber: Onay verilmiş ama alanlar boş/hatalıyken "Gönder"e
   tıklanırsa hata yağmuru yerine düğme sırayla ilk boş alanın
   yanına uçar, göz de gelip kullanıcıyı izler. Alan dolunca bir
   sonrakine geçer; hepsi dolunca düğme yerine döner. Kullanıcı
   sayfayı kaydırırsa rehber kendini kapatır (rahat bırakır).
   Klavye ve azaltılmış hareket tercihinde klasik hata akışı.
   Servis: CX.data.form (firebase | web3forms) ile değiştirilebilir.
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.register) return;

  var LOADED_AT = Date.now();
  var LOCK_MS = 3000;
  var COOLDOWN_MS = 60000;
  var LAST_KEY = 'cx_form_last';
  var LIMITS = { name: [2, 60], email: [6, 120], message: [10, 1000] };
  var CONSENT_VERSION = 'v1.0 (2026-12-20)'; // yasal.html#acik-riza sürümü

  /* ---------- Temizleme yardımcıları ---------- */
  function stripTags(s) { return String(s || '').replace(/<\/?[a-z][^>]*>/gi, '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ''); }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function cleanName(s) { return stripTags(s).replace(/\s+/g, ' ').trim(); }
  function cleanEmail(s) { return stripTags(s).replace(/\s+/g, '').trim().toLowerCase(); }
  function cleanMessage(s) { return stripTags(s).replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim(); }
  var EMAIL_RE = /^[a-z0-9._%+-]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}$/i;
  var NAME_RE = /^[A-Za-zÀ-ÖØ-öø-ÿÇĞİÖŞÜçğıöşü' .-]+$/;

  function getLast() { try { return Number(localStorage.getItem(LAST_KEY) || 0) || 0; } catch (e) { return 0; } }
  function setLast() { try { localStorage.setItem(LAST_KEY, String(Date.now())); } catch (e) { /* yoksay */ } }

  CX.register('form', function () {
    var form = CX.$('#contact-form');
    if (!form) return;
    var statusEl = CX.$('#form-status');
    var sendBtn = CX.$('#send-btn');
    var done = CX.$('#form-done');
    var doneText = CX.$('#done-text');
    var again = CX.$('#form-again');
    var honeypot = CX.$('#f-company-fax');
    var cooldownTimer = 0;
    var sending = false;
    var statusKey = null; // dil değişince durum mesajını yeniden çevirmek için
    var statusVars = null;
    var statusKind = '';
    var doneName = '';
    var consent = CX.$('#f-consent');
    var consentWrap = CX.$('#consent-wrap');
    var consentMsg = CX.$('#msg-consent');
    var actions = sendBtn ? sendBtn.parentNode : null;
    var consentTouched = false;

    /* ---------- Alanlar ---------- */
    var fields = ['name', 'email', 'message'].map(function (k) {
      var wrap = CX.$('.field[data-field="' + k + '"]', form);
      return {
        key: k,
        wrap: wrap,
        el: CX.$('#f-' + k),
        msg: CX.$('#msg-' + k),
        cnt: CX.$('#cnt-' + k),
        path: wrap ? CX.$('.string path', wrap) : null,
        touched: false,
        errKey: null, errVars: null,
        y: 0, v: 0, rest: 0 // yay durumu
      };
    }).filter(function (f) { return f.wrap && f.el; });

    function validateOne(f) {
      var raw = f.el.value;
      var err = null, vars = null;
      if (f.key === 'name') {
        var n = cleanName(raw);
        if (!n) err = 'form.err.nameReq';
        else if (n.length < LIMITS.name[0] || n.length > LIMITS.name[1]) err = 'form.err.nameLen';
        else if (!NAME_RE.test(n)) err = 'form.err.nameChars';
      } else if (f.key === 'email') {
        var e = cleanEmail(raw);
        if (!e) err = 'form.err.emailReq';
        else if (e.length > LIMITS.email[1] || !EMAIL_RE.test(e) || e.indexOf('..') > -1) err = 'form.err.email';
      } else if (f.key === 'message') {
        var m = cleanMessage(raw);
        if (!m) err = 'form.err.msgReq';
        else if (m.length < LIMITS.message[0]) { err = 'form.err.msgLen'; vars = { min: LIMITS.message[0], n: m.length }; }
        else if ((m.match(/https?:\/\/|www\./gi) || []).length > 2) err = 'form.err.links';
      }
      f.errKey = err; f.errVars = vars;
      return !err;
    }
    function paint(f) {
      if (!f.touched) { f.wrap.classList.remove('valid', 'invalid'); if (f.msg) f.msg.textContent = ''; return; }
      var ok = !f.errKey;
      f.wrap.classList.toggle('invalid', !ok);
      f.wrap.classList.toggle('valid', ok);
      if (f.msg) f.msg.textContent = ok ? CX.t('form.ok.' + f.key) : CX.t(f.errKey, f.errVars);
    }
    function count(f) { if (f.cnt) f.cnt.textContent = f.el.value.length + ' / ' + LIMITS[f.key][1]; }

    function setStatus(key, kind, vars) {
      statusKey = key; statusKind = kind || ''; statusVars = vars || null;
      if (!statusEl) return;
      statusEl.className = 'form-status' + (kind ? ' ' + kind : '');
      statusEl.textContent = key ? CX.t(key, vars) : '';
    }

    /* ---------- Yay (spring) fiziği ---------- */
    var rafId = 0;
    var lastT = 0;
    var K = 0.16, DAMP = 0.2; // yay sertliği ve sönüm (60 fps referansı)
    function restFor(f) {
      var len = f.el.value.length;
      if (!len) return 0;
      // Metin uzadıkça "ağırlık" artar ama doyar: en fazla ~7 birim
      return Math.min(1.5 + Math.sqrt(len / LIMITS[f.key][1]) * 6, 7.5);
    }
    function drawString(f) {
      if (!f.path) return;
      var c = 4 + f.y * 2; // ikinci derece Bezier: kontrol noktası tepe esnemesinin 2 katı
      f.path.setAttribute('d', 'M0 4 Q200 ' + c.toFixed(2) + ' 400 4');
    }
    function tick(now) {
      rafId = 0;
      var dt = Math.min((now - (lastT || now)) / 16.67, 3) || 1;
      lastT = now;
      var active = false;
      fields.forEach(function (f) {
        if (f.held) return;
        var a = -K * (f.y - f.rest) - DAMP * f.v;
        f.v += a * dt;
        f.y += f.v * dt;
        if (f.y < -3) { f.y = -3; f.v = 0; } // yukarı aşırı sekmeyi sınırla
        if (Math.abs(f.v) > 0.01 || Math.abs(f.y - f.rest) > 0.01) active = true;
        else { f.y = f.rest; f.v = 0; }
        drawString(f);
      });
      if (active && CX.pageVisible) rafId = requestAnimationFrame(tick);
      else lastT = 0;
    }
    function kick() { if (!rafId && CX.pageVisible && !CX.reduced) rafId = requestAnimationFrame(tick); }
    /** Düşen düğme (js/drop.js) teli gerip bırakır. y: tepe esnemesi (px), v: bırakırken hız */
    function byString(svg) { return fields.filter(function (f) { return f.path && f.path.parentNode === svg; })[0]; }
    CX.strings = {
      hold: function (svg, y) { var f = byString(svg); if (f) { f.held = true; f.y = y; f.v = 0; drawString(f); } },
      release: function (svg, v) { var f = byString(svg); if (f) { f.held = false; f.v = v || 0; kick(); } }
    };
    document.addEventListener('cx:visibility', function (e) { if (e.detail) kick(); else if (rafId) { cancelAnimationFrame(rafId); rafId = 0; lastT = 0; } });

    fields.forEach(function (f) {
      f.el.addEventListener('input', function (ev) {
        if (f.el.value.length > LIMITS[f.key][1]) f.el.value = f.el.value.slice(0, LIMITS[f.key][1]);
        f.rest = restFor(f);
        // Her tuş vuruşu küçük bir darbe: silerken yukarı, yazarken aşağı
        var del = ev && ev.inputType && ev.inputType.indexOf('delete') === 0;
        f.v += del ? -0.9 : 1.3;
        if (CX.reduced) { f.y = f.rest; drawString(f); }
        kick();
        count(f);
        validateOne(f);
        if (guide && guide.f === f) { guideHint(f); guideTyping(f); }
        else if (f.touched) paint(f);
      });
      f.el.addEventListener('focus', function () { f.wrap.classList.add('focus'); });
      f.el.addEventListener('blur', function () {
        f.wrap.classList.remove('focus');
        if (guide && guide.f === f) { if (validateOne(f)) setTimeout(guideAdvance, 0); return; }
        if (f.el.value) { f.touched = true; validateOne(f); paint(f); }
      });
      f.el.addEventListener('focus', function () { if (guide) guide.quietUntil = Date.now() + 1200; });
      count(f);
    });

    /* ---------- KVKK açık rıza + kaçan düğme ---------- */
    var dodgeX = 0, dodgeN = 0, dodgeAt = 0;
    function consentOk() { return !consent || consent.checked; }
    function paintConsent() {
      if (!consentWrap) return;
      var ok = consentOk();
      consentWrap.classList.toggle('invalid', consentTouched && !ok);
      consentWrap.classList.toggle('valid', ok && consentTouched);
      if (consentMsg) consentMsg.textContent = !consentTouched ? '' : (ok ? CX.t('form.ok.consent') : CX.t('form.err.consent'));
    }
    function placeBtn(x, tilt) {
      dodgeX = x;
      if (sendBtn) sendBtn.style.transform = x ? 'translateX(' + x.toFixed(1) + 'px) rotate(' + (tilt || 0).toFixed(1) + 'deg)' : '';
    }
    function syncLock() {
      var locked = !consentOk();
      if (sendBtn) sendBtn.setAttribute('aria-disabled', locked ? 'true' : 'false');
      if (actions) actions.classList.toggle('locked', locked);
      if (!locked) {
        placeBtn(0);
        dodgeN = 0;
        if (statusKey && (statusKey.indexOf('form.dodge') === 0 || statusKey === 'form.fix')) setStatus(null, '');
      }
    }
    function nudgeConsent() {
      if (!consentWrap || CX.reduced) return;
      consentWrap.classList.remove('nudge'); void consentWrap.offsetWidth; consentWrap.classList.add('nudge');
    }
    function dodge(clientX) {
      if (consentOk() || !sendBtn || !actions || CX.reduced || sendBtn.disabled) return;
      var now = Date.now();
      if (now - dodgeAt < 140) return; // tek hamlede birden çok olayı birleştir
      dodgeAt = now;
      var rowW = actions.clientWidth;
      var w = sendBtn.offsetWidth;
      var base = sendBtn.offsetLeft; // .form-actions konumlu: transform'dan bağımsız doğal konum
      var minX = -base, maxX = Math.max(0, rowW - base - w);
      var rect = sendBtn.getBoundingClientRect();
      var fromLeft = clientX === undefined ? Math.random() < 0.5 : clientX < rect.left + rect.width / 2;
      var step = w * (0.75 + Math.random() * 0.6);
      var x = dodgeX + (fromLeft ? step : -step);
      if (x > maxX || x < minX) x = fromLeft ? minX + Math.random() * w * 0.3 : maxX - Math.random() * w * 0.3; // kenara sıkıştı: karşı uca sıçra
      x = Math.min(maxX, Math.max(minX, x));
      if (Math.abs(x - dodgeX) < w * 0.5) x = dodgeX > (minX + maxX) / 2 ? minX : maxX;
      placeBtn(x, (fromLeft ? 1 : -1) * (2 + Math.random() * 3));
      dodgeN++;
      setStatus('form.dodge' + (((dodgeN - 1) % 4) + 1), 'wait');
      nudgeConsent();
    }
    if (sendBtn) {
      sendBtn.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') dodge(e.clientX); });
      sendBtn.addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') dodge(e.clientX); });
      // Dokunmatik: parmak değdiği anda kaç, tıklamayı yut
      sendBtn.addEventListener('pointerdown', function (e) {
        if (consentOk() || CX.reduced) return;
        e.preventDefault();
        dodge(e.clientX);
      });
    }
    if (consentWrap) consentWrap.addEventListener('animationend', function () { consentWrap.classList.remove('nudge'); });
    if (consent) consent.addEventListener('change', function () { consentTouched = true; if (guide && !consentOk()) stopGuide(); paintConsent(); syncLock(); });
    window.addEventListener('resize', function () { if (dodgeX) placeBtn(0); if (guide) { guide.quietUntil = Date.now() + 1200; placeGuideBtn(guide.f); } });

    /* ---------- Rehber: düğme boş alanın yanına gider, göz izler ---------- */
    var guide = null;          // { f, y0, quietUntil }
    var lastPtrAt = 0;         // son fare/dokunma ile Gönder basışı (klavyeyi ayırt etmek için)
    var advTimer = 0, lookTimer = 0;
    var gx = 0, gy = 0;        // düğmenin rehber kayması (px)
    function canGuide() { return !CX.reduced && !!sendBtn && Date.now() - lastPtrAt < 1500; }
    function sensor() { return CX.sensor || null; }
    function guideHint(f) {
      var hasText = !!f.el.value.trim();
      f.wrap.classList.add('guide');
      f.wrap.classList.remove('valid');
      f.wrap.classList.toggle('invalid', hasText && !!f.errKey);
      if (f.msg) f.msg.textContent = !f.errKey ? CX.t('form.ok.' + f.key) : (hasText ? CX.t(f.errKey, f.errVars) : CX.t('form.guide.' + f.key));
    }
    function releaseField(f) {
      f.wrap.classList.remove('guide');
      f.el.style.paddingRight = '';
      if (f.el.value) f.touched = true;
      paint(f);
    }
    function placeGuideBtn(f) {
      if (!sendBtn || !f) return;
      // Doğal konum: offset değerleri transform'dan etkilenmez (geçiş sürerken de doğru)
      var ar = actions ? actions.getBoundingClientRect() : { left: 0, top: 0 };
      var homeL = ar.left + sendBtn.offsetLeft, homeT = ar.top + sendBtn.offsetTop;
      var w = sendBtn.offsetWidth, h = sendBtn.offsetHeight;
      var ir = f.el.getBoundingClientRect();
      var tx = ir.right - w - 4;
      var ty = f.el.tagName === 'TEXTAREA' ? ir.top + 6 : ir.top + (ir.height - h) / 2;
      gx = tx - homeL; gy = ty - homeT;
      sendBtn.style.transform = 'translate(' + gx.toFixed(1) + 'px,' + gy.toFixed(1) + 'px)';
      f.el.style.paddingRight = Math.round(w + 12) + 'px';
    }
    function eyeSpot() {
      if (!guide || !guide.f) return null;
      var f = guide.f;
      var r = f.wrap.getBoundingClientRect();
      var ir = f.el.getBoundingClientRect();
      var big = window.innerWidth >= 1100;
      var s = big ? 64 : 38;
      if (big && r.left - s - 22 >= 8) {
        var cy = f.el.tagName === 'TEXTAREA' ? ir.top + 28 : ir.top + ir.height / 2;
        return { x: r.left - s - 22, y: cy - s / 2, s: s };
      }
      // Dar ekran: etiket satırında, sayacın hemen solunda
      var lab = CX.$('label', f.wrap);
      var lr = lab ? lab.getBoundingClientRect() : r;
      var right = f.cnt ? f.cnt.getBoundingClientRect().left - 10 : r.right;
      return { x: right - s, y: lr.top + lr.height / 2 - s / 2, s: s };
    }
    function lookBriefly(el) {
      var sn = sensor(); if (!sn) return;
      sn.lookAtEl(el);
      clearTimeout(lookTimer);
      lookTimer = setTimeout(function () { if (guide && sensor()) sensor().lookAt(null); }, 1300);
    }
    function moveGuide(f) {
      if (!guide) return;
      if (guide.f && guide.f !== f) releaseField(guide.f);
      guide.f = f;
      guide.quietUntil = Date.now() + 1400;
      var r = f.wrap.getBoundingClientRect();
      if (r.top < 70 || r.bottom > window.innerHeight - 20) {
        f.wrap.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
      validateOne(f);
      guideHint(f);
      placeGuideBtn(f);
      try { f.el.focus({ preventScroll: true }); } catch (e) { f.el.focus(); }
      var sn = sensor();
      if (sn) { sn.pulse(); sn.blink(); }
      lookBriefly(f.el);
    }
    function startGuide(f) {
      if (!guide) {
        guide = { f: null, y0: window.scrollY, quietUntil: 0 };
        if (sendBtn) sendBtn.classList.add('guiding');
        form.classList.add('guiding');
        var sn = sensor();
        if (sn) { sn.guideTo(eyeSpot); sn.setMode('lock'); }
        setStatus('form.guide.start', 'wait');
      }
      moveGuide(f);
    }
    function stopGuide(finished) {
      if (!guide) return;
      clearTimeout(advTimer); clearTimeout(lookTimer);
      var f = guide.f;
      guide = null;
      if (f) releaseField(f);
      gx = 0; gy = 0;
      if (sendBtn) { sendBtn.style.transform = ''; sendBtn.classList.remove('guiding'); }
      form.classList.remove('guiding');
      var sn = sensor();
      if (sn) { sn.guideTo(null); sn.setMode(null); sn.lookAt(null); if (finished) sn.pulse(); }
      if (finished) setStatus('form.guide.done', 'ok');
      else if (statusKey && statusKey.indexOf('form.guide') === 0) setStatus(null, '');
    }
    function guideAdvance() {
      if (!guide) return;
      var next = null;
      fields.some(function (f) { if (!validateOne(f)) { next = f; return true; } return false; });
      if (!next) stopGuide(true);
      else if (next !== guide.f) moveGuide(next);
    }
    function guideTyping(f) {
      clearTimeout(advTimer);
      var sn = sensor();
      if (sn && window.innerWidth < 1100) lookBriefly(f.el); // dokunmatikte imleç yok: göz yazılan yere bakar
      if (!f.errKey) advTimer = setTimeout(guideAdvance, 1000);
    }
    // Kullanıcı sayfayı kaydırırsa rehber çekilir
    window.addEventListener('scroll', function () {
      if (!guide) return;
      if (Date.now() < guide.quietUntil) { guide.y0 = window.scrollY; return; }
      if (Math.abs(window.scrollY - guide.y0) > 140) stopGuide(false);
    }, { passive: true });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { if (guide) { guide.quietUntil = Date.now() + 1200; guide.y0 = window.scrollY; } });
    if (sendBtn) sendBtn.addEventListener('pointerdown', function () { lastPtrAt = Date.now(); });
    syncLock();

    /* ---------- Bekleme süresi (cooldown) ---------- */
    function cooldownLeft() { return Math.max(0, COOLDOWN_MS - (Date.now() - getLast())); }
    function runCooldown() {
      clearInterval(cooldownTimer);
      var upd = function () {
        var left = cooldownLeft();
        if (left <= 0) {
          clearInterval(cooldownTimer); cooldownTimer = 0;
          if (sendBtn) sendBtn.disabled = false;
          if (statusKey === 'form.cooldown') setStatus(null, '');
          return;
        }
        if (sendBtn) sendBtn.disabled = true;
        setStatus('form.cooldown', 'wait', { s: Math.ceil(left / 1000) });
      };
      upd();
      if (cooldownLeft() > 0) cooldownTimer = setInterval(upd, 1000);
    }

    /* ---------- Geri bildirim animasyonları ---------- */
    function shake() {
      if (CX.reduced) return;
      form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
      fields.forEach(function (f) { if (f.errKey) { f.v -= 2.2; } });
      kick();
    }
    form.addEventListener('animationend', function (e) { if (e.animationName === 'rebound') form.classList.remove('shake'); });

    function launch(firstName) {
      // Fırlatmadan önce tüm teller gerilir (aşağı çekilir), sonra form yukarı fırlar
      fields.forEach(function (f) { f.rest = 0; f.v += 3.5; });
      kick();
      doneName = firstName;
      if (doneText) doneText.textContent = CX.t('form.doneName', { name: firstName });
      if (CX.reduced) { form.hidden = true; if (done) done.classList.add('show'); return; }
      form.classList.add('launch');
      setTimeout(function () { if (done) done.classList.add('show'); }, 380);
      setTimeout(function () { form.setAttribute('aria-hidden', 'true'); form.style.visibility = 'hidden'; if (again) again.focus({ preventScroll: true }); }, 720);
    }
    function resetForm() {
      stopGuide(false);
      form.reset();
      form.classList.remove('launch');
      form.hidden = false;
      form.removeAttribute('aria-hidden');
      form.style.visibility = '';
      if (done) done.classList.remove('show');
      fields.forEach(function (f) { f.touched = false; f.errKey = null; f.rest = 0; f.v = -1.5; count(f); paint(f); });
      consentTouched = false; paintConsent(); syncLock();
      kick();
      setStatus(null, '');
      if (cooldownLeft() > 0) runCooldown();
    }
    if (again) again.addEventListener('click', resetForm);

    /* ---------- Gönderim ---------- */
    function send(payload, consentAt) {
      var cfg = (CX.data && CX.data.form) || {};
      var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, cfg.timeoutMs || 9000);
      var req;
      if (cfg.provider === 'web3forms') {
        if (!cfg.web3formsKey) { clearTimeout(timer); return Promise.reject(new Error('not-configured')); }
        req = fetch(CX.safeUrl(cfg.web3formsUrl) || 'https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: cfg.web3formsKey,
            subject: 'callahan.exe · ' + payload.name,
            from_name: 'callahan.exe portfolio',
            name: payload.name, email: payload.email, message: payload.message,
            kvkk_acik_riza: consentAt ? 'Evet · ' + CONSENT_VERSION + ' · ' + consentAt : 'Hayır',
            botcheck: ''
          }),
          signal: ctrl ? ctrl.signal : undefined,
          credentials: 'omit',
          referrerPolicy: 'strict-origin-when-cross-origin'
        }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) throw new Error('HTTP ' + r.status); return j; }); });
      } else {
        var base = CX.safeUrl(cfg.firebaseUrl);
        if (!base) { clearTimeout(timer); return Promise.reject(new Error('not-configured')); }
        req = fetch(base.replace(/\/+$/, '') + '/messages.json', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: ctrl ? ctrl.signal : undefined,
          credentials: 'omit',
          referrerPolicy: 'strict-origin-when-cross-origin'
        }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
      }
      return req.then(function (v) { clearTimeout(timer); return v; }, function (e) { clearTimeout(timer); throw e; });
    }

    form.addEventListener('submit', CX.safe('form-submit', function (e) {
      e.preventDefault();
      if (sending) return;

      // 1) Honeypot: bot ise başarılıymış gibi davran, hiçbir şey gönderme
      if (honeypot && honeypot.value) { launch('…'); return; }

      // 2a) Zaman kilidi
      if (Date.now() - LOADED_AT < LOCK_MS) { setStatus('form.tooFast', 'wait'); shake(); return; }
      // 2b) Bekleme süresi
      if (cooldownLeft() > 0) { runCooldown(); shake(); return; }

      // 3) Doğrulama
      var firstBad = null;
      fields.forEach(function (f) { if (!validateOne(f) && !firstBad) firstBad = f; });
      if (firstBad && consentOk() && (guide || canGuide())) { startGuide(firstBad); return; }
      if (guide) stopGuide(false);
      fields.forEach(function (f) { f.touched = true; paint(f); });
      if (firstBad) { setStatus('form.fix', 'err'); shake(); firstBad.el.focus(); return; }
      // 3b) KVKK açık rıza
      if (!consentOk()) {
        consentTouched = true; paintConsent();
        setStatus('form.fix', 'err'); shake(); nudgeConsent();
        consent.focus();
        return;
      }

      var name = cleanName(CX.$('#f-name').value);
      var payload = {
        name: escapeHtml(name).slice(0, LIMITS.name[1] * 2),
        email: escapeHtml(cleanEmail(CX.$('#f-email').value)),
        message: escapeHtml(cleanMessage(CX.$('#f-message').value)).slice(0, LIMITS.message[1] * 2),
        lang: CX.i18n ? CX.i18n.lang : 'tr',
        page: location.pathname.slice(0, 80),
        ts: Date.now()
      };

      var consentAt = new Date().toISOString();
      sending = true;
      if (sendBtn) sendBtn.disabled = true;
      setStatus('form.sending', 'wait');
      send(payload, consentAt).then(function () {
        setLast();
        setStatus(null, '');
        launch(name.split(' ')[0]);
      }).catch(function (err) {
        setStatus(err && err.message === 'not-configured' ? 'form.notConfigured' : 'form.fail', 'err');
        shake();
        if (window.console) console.warn('[CX:form]', err);
      }).then(function () {
        sending = false;
        if (sendBtn && cooldownLeft() <= 0) sendBtn.disabled = false;
      });
    }));

    document.addEventListener('cx:lang', function () {
      fields.forEach(function (f) { if (guide && guide.f === f) guideHint(f); else paint(f); });
      paintConsent();
      if (doneText && doneName) doneText.textContent = CX.t('form.doneName', { name: doneName });
      if (statusKey) setStatus(statusKey, statusKind, statusKey === 'form.cooldown' ? { s: Math.ceil(cooldownLeft() / 1000) } : statusVars);
    });

    if (cooldownLeft() > 0) runCooldown();
  });
})();
