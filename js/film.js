/* ==========================================================
   CALLAHAN // film.js — CAL vs ZİFİR: oynatıcı
   Terminalde "aws zifir start" yazılınca çalışır, kendiliğinden başlamaz.
   - Sahneler ve replikler yalnızca film başlatılınca indirilir.
   - İlk 10 saniyede sayfanın gerçek parçaları çatlar, köşesinden sarkar ve
     düşer; büyük parçalar kırık çizgisinden ikiye ayrılır. Film bitince
     hepsi eski yerine döner ve satır içi stiller eski haline getirilir.
   - Saat, ses dosyasını izler; ses açılamazsa film kendi saatiyle sürer.
   - Atla, Esc, sekmeden ayrılma ve hata durumunda sayfa her zaman geri gelir.
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.register) return;
  var VER = '?v=20261223b';
  var L = function (o) { return CX.pick(o); };
  var cur = null, loading = false;

  function script(src) {
    return new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = src + VER; s.onload = ok; s.onerror = function () { s.remove(); no(new Error(src)); };
      document.head.appendChild(s);
    });
  }
  function load() {
    return Promise.all([CX.filmData ? 0 : script('js/film-data.js'), CX.createFilmStage ? 0 : script('js/film-scenes.js'), CX.filmShaders ? 0 : script('js/film-shaders.js'),
      document.fonts && document.fonts.load ? Promise.race([Promise.all([document.fonts.load('700 40px Inter'), document.fonts.load('500 16px "JetBrains Mono"')]), new Promise(function (r) { setTimeout(r, 1500); })]).catch(function () {}) : 0]);
  }
  function rnd(n) { var x = Math.sin(n * 91.7 + 17.3) * 43758.5453; return x - Math.floor(x); }

  /* ---------- Sayfanın düşecek parçaları ---------- */
  function pieces() {
    var out = [], vh = window.innerHeight, area = window.innerWidth * vh;
    function walk(n) {
      if (out.length > 70 || n.nodeType !== 1 || /^(SCRIPT|STYLE|CANVAS|BR)$/.test(n.tagName)) return;
      var r = n.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > vh) return;
      var cs = getComputedStyle(n); if (cs.display === 'inline' || cs.visibility === 'hidden') return;
      if (r.width * r.height > area * 0.05 && n.children.length > 1 && n.tagName !== 'P' && !(n instanceof SVGElement)) { Array.prototype.forEach.call(n.children, walk); return; }
      out.push({ n: n, cy: (r.top + r.height / 2) / vh, tr: n.style.transform, ts: n.style.transition, op: n.style.opacity, og: n.style.transformOrigin, cp: n.style.clipPath, cx: (r.left + r.width / 2) / window.innerWidth, w: r.width, h: r.height, l: r.left, t: r.top });
    }
    CX.$$('.site-header > *, main > *').forEach(walk);
    ['#sensor-wrap'].forEach(function (s) { var n = CX.$(s); if (n) out.push({ n: n, fade: true, tr: n.style.transform, ts: n.style.transition, op: n.style.opacity, og: n.style.transformOrigin, cp: n.style.clipPath }); });
    out.forEach(function (p, i) { p.n.style.transition = 'none'; crack(p, i); });
    return out;
  }
  /** Büyük parçayı tırtıklı bir çizgiden ikiye ayırır: alt yarı için geçici bir kopya eklenir */
  var made = 0;
  function crack(p, i) {
    if (!i) made = 0;
    if (p.fade || CX.reduced || made > 13 || p.w < 90 || p.h < 34 || /^(LI|TR|TD|TBODY|THEAD|OPTION)$/.test(p.n.tagName)) return;
    var up = [], n = 7, k, base = 38 + rnd(i + 5) * 22, slope = (rnd(i + 6) - 0.5) * 34;
    for (k = 0; k <= n; k++) up.push((k / n * 100).toFixed(1) + '% ' + (base + slope * (k / n - 0.5) + (rnd(i * 11 + k) - 0.5) * 22).toFixed(1) + '%');
    var c = p.n.cloneNode(true), s = c.style; made++;
    [c].concat(CX.$$('*', c)).forEach(function (q) { q.removeAttribute('id'); q.removeAttribute('name'); q.removeAttribute('for'); });
    c.setAttribute('aria-hidden', 'true'); c.setAttribute('inert', '');
    s.position = 'fixed'; s.boxSizing = 'border-box'; s.margin = '0'; s.left = p.l + 'px'; s.top = p.t + 'px'; s.width = p.w + 'px'; s.height = p.h + 'px'; s.maxWidth = 'none'; s.zIndex = '2'; s.pointerEvents = 'none'; s.transition = 'none'; s.visibility = 'hidden';
    p.n.parentNode.insertBefore(c, p.n.nextSibling);
    var r = c.getBoundingClientRect(); s.left = (p.l * 2 - r.left) + 'px'; s.top = (p.t * 2 - r.top) + 'px';  // dönüşümlü üst öğe varsa düzelt
    s.clipPath = 'polygon(' + up.join(',') + ',100% 100%,0% 100%)'; p.cut = 'polygon(0% 0%,100% 0%,' + up.slice().reverse().join(',') + ')'; p.c = c;
  }
  var HITS = [[2.4, 0.63, 0.38], [5, 0.27, 0.6], [7.6, 0.5, 0.5]];             // cama gelen darbeler: film-scenes.js s01 ile aynı
  function plate(rz, rx, x, y) { return 'perspective(900px) translate3d(' + x.toFixed(1) + 'px,' + Math.min(y, 5000).toFixed(1) + 'px,0) rotateZ(' + rz.toFixed(2) + 'deg) rotateX(' + Math.min(rx, 80).toFixed(2) + 'deg)'; }
  function pose(P, t, calm) {
    P.forEach(function (p, i) {
      var s = p.n.style, h = rnd(i + 1), h2 = rnd(i + 40);
      if (p.fade) { s.opacity = String(Math.max(0, 1 - Math.max(0, t - 4) / 2)); return; }
      var H = HITS[i % 3], t0 = H[0] + 0.05 + Math.hypot(p.cx - H[1], p.cy - H[2]) * 0.9, right = h > 0.5, k;
      if (p.c) {                                                              // alt yarı darbede kopar
        var on = t >= t0; s.clipPath = on ? p.cut : p.cp; p.c.style.visibility = on ? 'visible' : 'hidden';
        k = Math.max(0, t - t0 - 0.12); p.c.style.transformOrigin = right ? '0% 40%' : '100% 40%';
        p.c.style.transform = plate((right ? 1 : -1) * (3 * Math.min(1, k * 6) + 46 * k * k), k * k * 38, (right ? -1 : 1) * 26 * k, 3 + 760 * k * k);
        t0 += 0.35;
      }
      // üst yarı tek köşesinden asılı kalır, sönümlenerek sallanır, sonra kopar
      k = Math.max(0, t - t0); var fall = Math.max(0, k - (1.1 + h2 * 1.7)), lim = calm ? 0 : 6 + 22 * h * Math.min(1, 220 / (p.w || 220));
      var a = k ? lim * (1 - Math.exp(-k * 1.7) * Math.cos(k * 6.2)) : 0;
      s.transformOrigin = right ? '100% 0%' : '0% 0%';
      s.transform = plate((right ? -1 : 1) * (a + 38 * fall * fall), fall * fall * 46, (h - 0.5) * 120 * fall, 820 * fall * fall);
    });
  }
  function rebuild(P, k) { // k: 0-1, parçalar yerine süzülür
    P.forEach(function (p, i) {
      var e = Math.min(1, Math.max(0, k * 1.6 - rnd(i + 3) * 0.6)); e = 1 - Math.pow(1 - e, 3);
      p.n.style.opacity = e >= 1 ? p.op : String(e); p.n.style.clipPath = p.cp || ''; p.n.style.transformOrigin = p.og; if (p.c) p.c.style.visibility = 'hidden';
      if (!p.fade) p.n.style.transform = 'translate3d(0,' + ((1 - e) * 46).toFixed(1) + 'px,0)';
    });
  }
  function restore(P) { P.forEach(function (p) { var s = p.n.style; if (p.c) p.c.remove(); s.clipPath = p.cp || ''; s.transformOrigin = p.og; s.transform = p.tr; s.opacity = p.op; void p.n.offsetWidth; s.transition = p.ts; }); }

  /* ---------- Oynatma ---------- */
  function play(o) {
    o = o || {};
    if (cur || loading) return Promise.resolve(false);
    loading = true;
    // Ses izni tıklama/Enter anında alınır; dosya sonradan bağlanır
    var audio = new Audio(); audio.preload = 'auto';
    return load().then(function () { loading = false; begin(o, audio); return true; }, function (e) { loading = false; if (window.console) console.warn('[CX:film]', e); CX.toast(L({ tr: 'Film yüklenemedi.', en: 'The film could not be loaded.' })); return false; });
  }

  function begin(o, audio) {
    var data = CX.filmData, calm = CX.reduced;
    document.dispatchEvent(new CustomEvent('cx:overlay'));           // açık panelleri kapat
    if (CX.calVoice) CX.calVoice.stop();
    var c2 = CX.el('canvas', { class: 'film-2d', 'aria-hidden': 'true' }), cg = CX.el('canvas', { class: 'film-gl', 'aria-hidden': 'true' });
    var who = CX.el('b', {}), say = CX.el('span', {}), sub = CX.el('p', { class: 'film-sub' }, [who, say]);
    var bSnd = CX.el('button', { type: 'button', class: 'film-btn', 'aria-pressed': 'true', text: L({ tr: 'Ses açık', en: 'Sound on' }) });
    var bSkip = CX.el('button', { type: 'button', class: 'film-btn', text: L({ tr: 'Atla', en: 'Skip' }) + ' · Esc' });
    var root = CX.el('div', { class: 'film', role: 'dialog', 'aria-modal': 'true', 'aria-label': L({ tr: 'CAL ve ZİFİR kısa filmi', en: 'CAL vs ZİFİR short film' }) }, [c2, cg, sub, CX.el('div', { class: 'film-ctl' }, [bSnd, bSkip])]);
    document.body.appendChild(root); document.documentElement.classList.add('film-on');
    var stage = CX.createFilmStage(c2, cg, { data: data, pick: L, calm: calm });
    var P = pieces(), focus = document.activeElement, raf = 0, dark = false, back = false, T = 0, last = 0, slow = 0, q = 1, line = null, idle = 0, ended = false;

    function size() {
      var d = Math.min(window.devicePixelRatio || 1, 2), w = root.clientWidth, h = root.clientHeight, k = Math.min(d, 1000 / Math.min(w, h)) * q;
      stage.size(Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k)));
    }
    function captions(t) {
      var l = null; for (var i = 0; i < data.lines.length; i++) { var x = data.lines[i]; if (t >= x.t - 0.05 && t < x.t + x.max) l = x; }
      if (l === line) return; line = l; sub.classList.toggle('on', !!l);
      if (l) { who.textContent = l.who; say.textContent = L(l); sub.setAttribute('data-who', l.who); }
    }
    function draw(t) {
      var useGL = stage.frame(t); root.classList.toggle('gl', useGL); root.classList.toggle('solid', t >= 10.5);
      captions(t);
      if (t < 10.8) pose(P, t, calm);
      else if (!dark) { dark = true; document.dispatchEvent(new CustomEvent('cx:visibility', { detail: false })); } // arkadaki animasyonlar dursun
      if (t >= 165.4 && !back) { back = true; document.dispatchEvent(new CustomEvent('cx:visibility', { detail: true })); }
      root.style.opacity = t < 165.4 ? '1' : String(Math.max(0, 1 - (t - 165.4) / 1.4));
      if (t >= 165.4) rebuild(P, (t - 165.4) / 2.4);
    }
    function clock(now) {
      var dt = Math.min(0.1, (now - last) / 1000 || 0); last = now; T += dt;
      if (!audio.paused && audio.readyState > 2 && !audio.ended) { var df = audio.currentTime - T; T += Math.abs(df) > 0.25 ? df : df * 0.08; }
      return dt;
    }
    function tick(now) {
      raf = 0; if (!cur) return;
      var dt = clock(now);
      if (T >= data.duration) { finish(false); return; }
      try { draw(T); } catch (e) { if (window.console) console.warn('[CX:film]', e); finish(true); return; }
      // yavaş cihazda çözünürlüğü kademeli düşür
      slow = slow * 0.95 + dt * 0.05; if (slow > 0.036 && q > 0.45 && T > 1) { q *= 0.8; slow = 0.02; size(); }
      raf = requestAnimationFrame(tick);
    }
    function key(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(true); }
      else if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === bSkip ? bSnd : bSkip).focus(); wake(); }
      else if ((e.ctrlKey || e.metaKey) && /^k$/i.test(e.key)) { e.preventDefault(); e.stopPropagation(); }
    }
    function wake() { root.classList.add('ui'); clearTimeout(idle); idle = setTimeout(function () { root.classList.remove('ui'); }, 2600); }
    function vis() { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; audio.pause(); } else if (cur && !raf) { last = performance.now(); start(); } }
    function start() { if (o.manual) return; var p = audio.play(); if (p && p.catch) p.catch(function () { /* ses yoksa film sessiz sürer */ }); raf = requestAnimationFrame(tick); }
    function block(e) { e.preventDefault(); }
    function finish(skipped) {
      if (ended) return; ended = true;
      cancelAnimationFrame(raf); clearTimeout(idle); cur = null;
      audio.pause(); audio.removeAttribute('src'); audio.load();
      window.removeEventListener('keydown', key, true); window.removeEventListener('resize', size); document.removeEventListener('visibilitychange', vis);
      restore(P); stage.destroy(); root.remove(); document.documentElement.classList.remove('film-on');
      if (dark && !back) document.dispatchEvent(new CustomEvent('cx:visibility', { detail: !document.hidden }));
      if (focus && focus.focus) focus.focus({ preventScroll: true });
      if (o.onEnd) CX.safe('film-end', o.onEnd)(skipped);
    }
    bSkip.addEventListener('click', function () { finish(true); });
    bSnd.addEventListener('click', function () { audio.muted = !audio.muted; bSnd.setAttribute('aria-pressed', audio.muted ? 'false' : 'true'); bSnd.textContent = audio.muted ? L({ tr: 'Ses kapalı', en: 'Sound off' }) : L({ tr: 'Ses açık', en: 'Sound on' }); });
    window.addEventListener('keydown', key, true); window.addEventListener('resize', size); document.addEventListener('visibilitychange', vis);
    root.addEventListener('pointermove', wake); root.addEventListener('pointerdown', wake); root.addEventListener('wheel', block, { passive: false }); root.addEventListener('touchmove', block, { passive: false });
    cur = { seek: function (t) { T = t; draw(t); }, stop: function () { finish(true); } };
    if (!o.manual) audio.src = data.audio + VER;
    size(); wake(); bSkip.focus({ preventScroll: true }); last = performance.now(); start();
  }

  CX.film = { play: play, active: function () { return !!cur; }, seek: function (t) { if (cur) cur.seek(t); }, stop: function () { if (cur) cur.stop(); } };
})();
