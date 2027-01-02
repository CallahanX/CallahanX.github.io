/* ==========================================================
   CALLAHAN // yazi.js — Formda nano yazı
   Basılan her harf küçük altıgen parçalardan kurulur: parçalar alttaki
   telden ve çevreden kopup harfin yerine kenetlenir, harf ortaya
   çıkar. Silinen harf aynı parçalara dağılır.
   - Yazının kendisi her zaman gerçek alandadır. Yalnızca harf
     kurulurken alanın yazısı saydamlaşır, yerine birebir aynı ölçüde
     bir kopya görünür; iş bitince alan eski haline döner
   - Değişen yer eski ve yeni değer karşılaştırılarak bulunur: telefon
     klavyesi, otomatik düzeltme ve yapıştırma da çalışır
   - Ses dosyası yok: tık sesi Web Audio ile üretilir. #yazi-ses
     düğmesi açıp kapatır, tercih bu cihazda kalır (cx_yazi_ses)
   - Hareket azaltma tercihinde parçacık yok, ses çalışır
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.register) return;
  var KEY = 'cx_yazi_ses', PAY = 46, PAB = 104;  // tuvalin alandan taşma payı, altta taşan harfler düşsün diye daha geniş (px)
  var SUR = 430, DAG = 380, COK = 70;            // bir harfin kurulma ve dağılma süresi (ms); bir seferde canlanan en çok harf

  /* ---------- Ses ---------- */
  var AC = window.AudioContext || window.webkitAudioContext, ctx = null, cikis = null, hisir = null, sonSes = 0, acik = true;
  try { acik = localStorage.getItem(KEY) !== '0'; } catch (e) { /* yoksay */ }
  function hazirla() {
    if (!AC) return false;
    try {
      if (!ctx) {
        ctx = new AC(); cikis = ctx.createGain(); cikis.gain.value = 1.7; cikis.connect(ctx.destination);
        var n = Math.round(ctx.sampleRate * .25), d; hisir = ctx.createBuffer(1, n, ctx.sampleRate); d = hisir.getChannelData(0);
        for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === 'suspended') ctx.resume();
    } catch (e) { ctx = null; }
    return !!ctx;
  }
  function yon(p) { if (!ctx.createStereoPanner) return cikis; var s = ctx.createStereoPanner(); s.pan.value = p; s.connect(cikis); return s; }
  /** Süzülmüş kısa hışırtı: tuşun tıkı ve kenetlenen parçalar */
  function tane(t, f, q, v, s, p) {
    var b = ctx.createBufferSource(), y = ctx.createBiquadFilter(), g = ctx.createGain(); b.buffer = hisir; y.type = 'bandpass'; y.frequency.value = f; y.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + s); b.connect(y); y.connect(g); g.connect(yon(p)); b.start(t, Math.random() * .2, s + .01);
  }
  /** İnce metal çınlaması */
  function cin(t, f, f2, v, s, p) {
    var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + s);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + s); o.connect(g); g.connect(yon(p)); o.start(t); o.stop(t + s + .02);
  }
  function r(a, b) { return a + Math.random() * (b - a); }
  /** tur: harf, bosluk, satir, sil, cok, tas. p: harfin alandaki yeri (-1 sol, 1 sağ) */
  function cal(tur, p) {
    var simdi = performance.now(); if (!acik || simdi - sonSes < 16 || !hazirla()) return; sonSes = simdi;
    var t = ctx.currentTime + .004, i; p = (p || 0) * .45;
    if (tur === 'sil') { tane(t, r(1500, 1900), 1.4, .30, .022, p); cin(t, r(1500, 1700), 620, .020, .09, p); for (i = 0; i < 3; i++) tane(t + .018 + i * .022, 5200 - i * 1100, 5, .07, .012, p + r(-.2, .2)); return; }
    if (tur === 'tas') { tane(t, 2300, 1.2, .24, .020, p); cin(t + .02, 1250, 240, .026, .26, p); for (i = 0; i < 7; i++) tane(t + .07 + i * r(.026, .040), 5400 - i * 560, 5, .085 - i * .008, .012, p + r(-.25, .25)); return; }   // dökülüş: incelerek aşağı iner
    if (tur === 'bosluk') { tane(t, r(900, 1100), 1.1, .34, .030, p); tane(t + .03, 3000, 4, .05, .014, p); return; }
    if (tur === 'satir') { tane(t, 700, 1, .40, .045, p); cin(t + .01, 980, 660, .024, .14, p); for (i = 0; i < 4; i++) tane(t + .03 + i * .024, r(3200, 5200), 5, .07, .012, r(-.4, .4)); return; }
    var k = tur === 'cok' ? 9 : 4, f = r(1950, 2650);
    tane(t, r(2600, 3600), 1.3, .30, .018, p); cin(t, f, f * 1.03, .016, .075, p); cin(t, f * 1.51, 0, .007, .05, p);
    for (i = 0; i < k; i++) tane(t + .026 + i * r(.020, .030), r(4200, 7600), 6, .085 - i * .006, .010, p + r(-.25, .25));   // parçalar yerine oturuyor
  }

  /* ---------- Harfin parçaları ---------- */
  var ob = document.createElement('canvas'), oc = ob.getContext('2d', { willReadFrequently: true }), bellek = {};
  /** Harfin içine düşen altıgen ızgara noktaları: [x, y, ...], sol üst köşeye göre px */
  function noktalar(h, yazi, w, y, taban, adim) {
    var k = h + '|' + yazi + '|' + adim, O = 3; if (bellek[k]) return bellek[k];
    var W = Math.ceil(w) + 6, H = Math.ceil(y), a = [], d, i, j; ob.width = W * O; ob.height = H * O; oc.scale(O, O); oc.font = yazi; oc.textBaseline = 'alphabetic'; oc.fillStyle = '#fff'; oc.fillText(h, 3, taban);
    try { d = oc.getImageData(0, 0, ob.width, ob.height).data; } catch (e) { return []; }
    for (j = 0; j * adim * .866 < H; j++) for (i = 0; i * adim < W; i++) { var X = (i + (j & 1 ? .5 : 0)) * adim, Y = j * adim * .866, q = (Math.round(Y * O) * ob.width + Math.round(X * O)) * 4 + 3; if (d[q] > 110) a.push(X - 3, Y); }
    return (bellek[k] = a);
  }

  /** Eski ve yeni değerin ortak baş ve son uzunluğu. im: imlecin yeri, okunamıyorsa null */
  function fark(e, v, im) {
    var en = Math.min(e.length, v.length), son = im == null ? -1 : v.length - im, bas = 0;
    if (son < 0 || son > en || e.slice(e.length - son) !== v.slice(im)) son = -1;
    while (bas < en - Math.max(0, son) && v[bas] === e[bas]) bas++;
    if (son < 0) for (son = 0; son < en - bas && v[v.length - 1 - son] === e[e.length - 1 - son];) son++;
    return [bas, son];
  }

  CX.register('yazi', function () {
    var form = CX.$('#contact-form'), dugme = CX.$('#yazi-ses'); if (!form) return;
    var cv = null, c = null, dpr = 1, raf = 0, alan = null, parca = [], RENK = ['#4d5f72', '#7d93a8', '#aebfce', '#e6eef5', '#7fdcf0'];

    /* ---------- Ses düğmesi ---------- */
    function yaz() { if (!dugme) return; dugme.setAttribute('aria-pressed', acik ? 'true' : 'false'); var s = CX.$('span', dugme); if (s) s.textContent = CX.t(acik ? 'form.sesAcik' : 'form.sesKapali'); }
    if (dugme) {
      if (!AC) dugme.hidden = true;
      dugme.addEventListener('click', function () { acik = !acik; try { localStorage.setItem(KEY, acik ? '1' : '0'); } catch (e) { /* yoksay */ } yaz(); sonSes = 0; cal('harf', .5); });
      document.addEventListener('cx:lang', yaz); yaz();
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden && ctx && ctx.state === 'running') ctx.suspend(); });

    function canli() { return !CX.reduced && !document.hidden; }

    /* ---------- Birebir kopya: harflerin yerini ölçer, kurulurken yazıyı gösterir ---------- */
    var STIL = ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontStretch', 'fontKerning', 'fontFeatureSettings', 'fontVariationSettings', 'textRendering', 'lineHeight', 'letterSpacing', 'wordSpacing', 'textIndent', 'textAlign', 'tabSize', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'];
    function kopyaKur(A) {
      var e = A.el, cs = getComputedStyle(e), k = A.kopya;
      if (!k) { k = A.kopya = CX.el('div', { class: 'yazi-kopya' + (e.tagName === 'TEXTAREA' ? ' cok' : ''), 'aria-hidden': 'true' }); e.parentNode.appendChild(k); }
      STIL.forEach(function (s) { k.style[s] = cs[s]; });
      k.style.left = e.offsetLeft + 'px'; k.style.top = e.offsetTop + 'px'; k.style.width = e.clientWidth + 'px'; k.style.height = e.clientHeight + 'px';
      A.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; A.boy = parseFloat(cs.fontSize); A.olcek = null; A.en = e.clientWidth;
    }
    /** Kopyayı değere eşitler: kurulan harfler ayrı parçada, ötekiler düz yazı */
    function kopyaYaz(A) {
      var v = A.el.value, k = A.kopya, b = 0; k.textContent = '';
      A.canli.sort(function (x, y) { return x.i - y.i; }).forEach(function (h) {
        if (h.i > b) k.appendChild(document.createTextNode(v.slice(b, h.i)));
        h.n = CX.el('span', { text: h.h }); h.n.style.opacity = h.o; k.appendChild(h.n); b = h.i + h.h.length;
      });
      if (b < v.length) k.appendChild(document.createTextNode(v.slice(b)));
      k.appendChild(document.createTextNode('\u200b')); esle(A); yer(A);
    }
    function esle(A) { A.kopya.scrollTop = A.el.scrollTop; A.kopya.scrollLeft = A.el.scrollLeft; }
    /** Kurulan harflerin alandaki yeri (kaydırma ve satır değişince yeniden) */
    function yer(A) {
      var t = A.kopya.getBoundingClientRect(); A.sol = A.el.scrollLeft; A.ust = A.el.scrollTop;
      A.canli.forEach(function (h) { var q = h.n.getBoundingClientRect(); h.x = q.left - t.left; h.y = q.top - t.top; h.w = q.width; h.b = q.height; });
    }
    /** Kopyadaki [a, b) aralığının harf kutuları; silinmeden önceki yerleri verir */
    function kutular(A, a, b) {
      var out = [], t = A.kopya.getBoundingClientRect(), g = document.createRange(), i = 0;
      (function gez(n) { for (n = n.firstChild; n; n = n.nextSibling) { if (n.nodeType === 1) { gez(n); continue; } for (var j = 0; j < n.length; j++, i++) if (i >= a && i < b && /\S/.test(n.data[j])) { g.setStart(n, j); g.setEnd(n, j + 1); var q = g.getBoundingClientRect(); out.push({ h: n.data[j], x: q.left - t.left, y: q.top - t.top, w: q.width, b: q.height }); } } })(A.kopya);
      return out;
    }

    /* ---------- Parçalar ---------- */
    function tuval(A) {
      if (!cv) { cv = CX.el('canvas', { class: 'yazi-tuval', 'aria-hidden': 'true' }); c = cv.getContext('2d'); }
      if (alan !== A) { if (alan) birak(alan); alan = A; A.el.parentNode.appendChild(cv); }
      var w = A.el.clientWidth + PAY * 2, h = A.el.clientHeight + PAY + PAB; dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
      cv.style.left = A.el.offsetLeft - PAY + 'px'; cv.style.top = A.el.offsetTop - PAY + 'px'; cv.style.display = '';
    }
    function gorunur(A, k) { return k.y + k.b > 2 && k.y < A.el.clientHeight - 2 && k.x + k.w > 0 && k.x < A.el.clientWidth; }
    function parcala(A, k, adim) {
      if (!A.olcek) { oc.font = A.font; var q = oc.measureText('Hg'); A.olcek = { u: q.fontBoundingBoxAscent || A.boy * .9, a: q.fontBoundingBoxDescent || A.boy * .25 }; }
      var m = A.olcek;
      return noktalar(k.h, A.font, k.w, k.b + 4, (k.b - m.u - m.a) / 2 + m.u, adim);
    }
    function kurul(A, h, sira, n) {
      var adim = n > 14 ? 2.7 : CX.kalite && CX.kalite() > 2 ? 2.3 : 1.75, P = parcala(A, h, adim), i, t0 = performance.now() + sira * (n > 20 ? 5 : 9), tel = A.el.clientHeight - h.y + 4;
      h.t = t0; h.o = 0; h.sur = P.length ? SUR : 1;
      for (i = 0; i < P.length; i += 2) {
        var alt = Math.random() < .62, a = r(0, 6.283), u = r(16, 46);       // çoğu alttaki telden kopar, kalanı çevreden gelir
        parca.push({ k: h, x: P[i], y: P[i + 1], sx: alt ? P[i] + r(-38, 38) : P[i] + Math.cos(a) * u, sy: alt ? Math.min(tel, 74) + r(-5, 7) : P[i + 1] + Math.sin(a) * u, g: r(0, 130), s: r(190, 270), e: r(-14, 14), d: r(0, 6), z: Math.max(1.2, adim * .6), t: t0, f: Math.random() });
      }
    }
    function dagit(A, L) {
      var t = performance.now(), adim = L.length > 14 ? 3.2 : 2;
      L.slice(0, COK).forEach(function (k) { if (!gorunur(A, k)) return; var P = parcala(A, k, adim), i; for (i = 0; i < P.length; i += 2) { var a = r(-2.9, -.25), v = r(14, 62); parca.push({ dag: 1, x: k.x + P[i], y: k.y + P[i + 1], vx: Math.cos(a) * v, vy: Math.sin(a) * v, d: r(0, 6), z: adim * .58, t: t + r(0, 60), f: Math.random() }); } });
    }
    /** Kopyada i'inci harfin sol üst köşesi (sonda görünmez boşluk olduğundan hep bir harf bulunur) */
    function ucu(A, i) {
      var t = A.kopya.getBoundingClientRect(), g = document.createRange(), o = null;
      (function gez(n) { for (n = n.firstChild; n && !o; n = n.nextSibling) { if (n.nodeType === 1) { gez(n); continue; } if (i < n.length) { g.setStart(n, i); g.setEnd(n, i + 1); var q = g.getBoundingClientRect(); o = { x: q.left - t.left, y: q.top - t.top, b: q.height }; } else i -= n.length; } })(A.kopya);
      return o;
    }
    /** Yazılan harf sınırı aştı: olduğu yerde belirir, tutunamaz, parçalarına ayrılıp alandan aşağı dökülür */
    function tas(A, metin) {
      cal('tas', .6); var s = CX.$('.cnt', A.wrap); if (s) { s.classList.remove('tasti'); void s.offsetWidth; s.classList.add('tasti'); }
      if (!canli()) return;
      var e = A.el, im = null, t = performance.now(), n = 0; try { im = e.selectionStart; } catch (x) { /* e-posta */ }
      if (!A.kopya || A.en !== e.clientWidth) kopyaKur(A);
      if (!A.canli.length) { A.eski = e.value; kopyaYaz(A); } else esle(A);
      tuval(A); var u = ucu(A, im == null ? e.value.length : im); if (!u) return;
      oc.font = A.font; var x = Math.min(Math.max(0, u.x), e.clientWidth - A.boy * .9), y = Math.max(-4, Math.min(u.y, e.clientHeight - u.b));
      for (var i = 0; i < metin.length && n < 26 && parca.length < 2600; i++) {
        oc.font = A.font; var w = oc.measureText(metin[i]).width; if (!/\S/.test(metin[i])) { x += w; continue; }
        var P = parcala(A, { h: metin[i], w: w, b: u.b }, metin.length > 8 ? 2.5 : 1.75), yon = r(14, 60), j;
        for (j = 0; j < P.length; j += 2) parca.push({ tas: 1, x: x + P[j], y: y + P[j + 1], vx: yon + r(-26, 26), vy: r(-70, 8), g: 90 + P[j + 1] * -2 + r(40, 150), sek: Math.random() < .55, d: r(0, 6), z: r(1.05, 1.45), t: t + n * 34, f: Math.random() });
        x += w; n++; if (x > e.clientWidth - 4) x = e.clientWidth - A.boy * r(.9, 2.4);
      }
      if (!raf && parca.length) raf = requestAnimationFrame(kare);
    }
    /** Sınıra yaklaşınca yeni harften birkaç parça sızar; yaklaştıkça artar */
    function sizinti(A, h, oran) {
      var P = parcala(A, h, 1.75), n = Math.round(2 + 11 * oran), t = performance.now() + h.sur * .8; if (!P.length) return;
      for (var i = 0; i < n; i++) { var j = (Math.random() * P.length / 2 | 0) * 2; parca.push({ tas: 1, x: h.x + P[j], y: h.y + P[j + 1], vx: r(-22, 34), vy: r(-20, 10), g: r(0, 160), sek: Math.random() < .5, d: r(0, 6), z: r(1, 1.35), t: t, f: Math.random() }); }
    }
    function alti(x, y, z, d, ez) { c.moveTo(x + Math.cos(d) * z, y + Math.sin(d) * z * ez); for (var i = 1; i < 6; i++) c.lineTo(x + Math.cos(d + i * 1.0472) * z, y + Math.sin(d + i * 1.0472) * z * ez); c.closePath(); }
    function kare(t) {
      raf = 0; var A = alan; if (!A) return;
      if (A.el.scrollTop !== A.ust || A.el.scrollLeft !== A.sol) { esle(A); yer(A); }
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, cv.width / dpr, cv.height / dpr); c.translate(PAY, PAY);
      var kova = RENK.map(function () { return []; }), kal = [];
      parca.forEach(function (p) {
        var q = t - p.t, x, y, al, z = p.z, ez = 1, ren; if (q < 0) { kal.push(p); return; }
        if (p.tas) {
          if (p.g > q) { x = p.x; y = p.y; al = Math.min(1, q / 60); ren = 3; }
          else {
            var s1 = (q - p.g) / 1000, yer1 = A.el.clientHeight + 2, G = 760; if (s1 > 1.05) return;
            x = p.x + p.vx * s1; y = p.y + p.vy * s1 + .5 * G * s1 * s1;
            if (p.sek && p.y < yer1) { var th = (-p.vy + Math.sqrt(p.vy * p.vy + 2 * G * (yer1 - p.y))) / G; if (s1 > th) { var s2 = s1 - th, v1 = (p.vy + G * th) * .34, y1 = v1 * s2 - .5 * G * s2 * s2; y = yer1 - y1; } }   // alttaki telden bir kez seker
            al = 1 - Math.max(0, (s1 - .35) / .7); al *= al; ez = .3 + .7 * Math.abs(Math.cos(p.d + q * .013)); ren = p.f < .3 ? 4 : p.f < .6 ? 3 : 2;
          }
        } else if (p.dag) {
          var u = q / DAG; if (u >= 1) return; var s = q / 1000; x = p.x + p.vx * s * (1 - u * .4); y = p.y + p.vy * s + 210 * s * s; al = (1 - u) * (1 - u); ez = .35 + .65 * Math.abs(Math.cos(p.d + q * .016)); z *= 1.15 - u * .4; ren = u < .15 ? 3 : p.f < .2 ? 4 : 1 + (p.f * 2 | 0);
        } else {
          if (p.k.at || q > p.k.sur || p.k.y + p.k.b < 4 || p.k.y > A.el.clientHeight - 4) return;   // harf kayıp alanın dışına çıktıysa parçası da çizilmez
          var m = Math.max(0, Math.min(1, (q - p.g) / p.s)), e = 1 - Math.pow(1 - m, 3), y2 = Math.sin(m * 3.1416) * p.e; if (m <= 0) { kal.push(p); return; }
          x = p.k.x + p.sx + (p.x - p.sx) * e + y2; y = p.k.y + p.sy + (p.y - p.sy) * e - y2 * .4;
          ez = m < 1 ? .3 + .7 * Math.abs(Math.cos(p.d * (1 - m) + (1 - m) * 7)) : 1; z *= 1 + (1 - m) * .8; al = Math.min(1, m * 5) * (1 - Math.max(0, (q - p.k.sur + 90) / 90)); ren = m >= 1 ? (q - p.g - p.s < 60 ? 4 : 3) : p.f < .22 ? 4 : 1 + (p.f * 3 | 0) % 3;
        }
        kal.push(p); if (al > .03 && x > -PAY && x < A.el.clientWidth + PAY) kova[ren].push(x, y, z, p.d, ez, al);
      });
      parca = kal;
      kova.forEach(function (K, i) { c.fillStyle = RENK[i]; for (var b = 0; b < 3; b++) { c.globalAlpha = .33 * (b + 1); c.beginPath(); for (var j = 0, v = 0; j < K.length; j += 6) if (Math.min(2, K[j + 5] * 3 | 0) === b) { alti(K[j], K[j + 1], K[j + 2], K[j + 3], K[j + 4]); v = 1; } if (v) c.fill(); } });
      var biten = false;
      A.canli.forEach(function (h) { var q = (t - h.t - (h.sur - 170)) / 130; h.o = Math.max(0, Math.min(1, q)); if (t - h.t >= h.sur) { h.o = 1; h.at = true; biten = true; } if (h.n) h.n.style.opacity = h.o; });
      if (biten) { A.canli = A.canli.filter(function (h) { return !h.at; }); if (!A.canli.length) A.wrap.classList.remove('nano-yaz'); }
      if (parca.length || A.canli.length) raf = requestAnimationFrame(kare); else birak(A);
    }
    function birak(A) { A.canli = []; A.wrap.classList.remove('nano-yaz'); parca = []; if (cv) cv.style.display = 'none'; if (raf) { cancelAnimationFrame(raf); raf = 0; } }

    /* ---------- Alanlar ---------- */
    CX.$$('.field input, .field textarea', form).forEach(function (el) {
      var A = { el: el, wrap: el.parentNode, eski: el.value, canli: [], kopya: null }, EN = el.maxLength;
      el.addEventListener('focus', function () { if (canli() && !A.canli.length) { A.eski = el.value; kopyaKur(A); kopyaYaz(A); } });
      el.addEventListener('input', CX.safe('yazi', function (ev) {
        var v = el.value, e = A.eski, im = null, fazla = ''; try { im = el.selectionEnd; } catch (x) { /* e-posta alanında imleç okunamaz */ }
        if (v === e) return;
        var d = fark(e, v, im), bas = d[0], son = d[1];
        if (EN > 0 && v.length > EN) {                            // telefon klavyesi sınırı kelime bitene dek aşabilir: fazlası hemen kesilir
          var u = v.length - son, kes = Math.max(bas, u - (v.length - EN)); fazla = v.slice(kes, u); v = (v.slice(0, kes) + v.slice(u)).slice(0, EN); el.value = v; son = v.length - kes;
          try { el.setSelectionRange(kes, kes); } catch (x) { /* e-posta */ }
          setTimeout(function () { tas(A, fazla); el.dispatchEvent(new Event('input', { bubbles: true })); }, 0);
          if (v === e) return;
        }
        var yeni = v.slice(bas, v.length - son), giden = e.slice(bas, e.length - son), p = 0;
        if (canli()) {
          if (!A.kopya || A.en !== el.clientWidth) { kopyaKur(A); if (!A.canli.length) A.kopya.textContent = e; }
          var L = giden && giden.length <= 400 ? kutular(A, bas, Math.min(bas + giden.length, bas + COK)) : [];
          tuval(A);
          A.canli = A.canli.filter(function (h) { if (h.i >= bas && h.i < bas + giden.length) { h.at = true; return false; } if (h.i >= bas + giden.length) h.i += yeni.length - giden.length; return true; });
          var ek = []; if (yeni.length <= COK) for (var i = 0; i < yeni.length; i++) if (/\S/.test(yeni[i]) && !/[\ud800-\udfff\u0300-\u036f\u200d\ufe0f]/.test(yeni[i] + (yeni[i + 1] || ''))) ek.push({ i: bas + i, h: yeni[i], o: 0, x: 0, y: 0, w: 0, b: 0, t: 1e15, sur: SUR });
          A.canli = A.canli.concat(ek); kopyaYaz(A); dagit(A, L); ek.forEach(function (h, k) { if (gorunur(A, h)) { kurul(A, h, k, ek.length); if (EN > 0 && ek.length < 4 && v.length > EN * .8) sizinti(A, h, (v.length / EN - .8) * 5); } else h.t = 0; });
          if (A.canli.length) A.wrap.classList.add('nano-yaz');
          if (ek.length) p = ek[ek.length - 1].x / Math.max(1, el.clientWidth) * 2 - 1; else if (L.length) p = L[0].x / Math.max(1, el.clientWidth) * 2 - 1;
          if (!raf && (parca.length || A.canli.length)) raf = requestAnimationFrame(kare);
        }
        A.eski = v;
        cal(!yeni ? 'sil' : yeni.length > 3 ? 'cok' : yeni === '\n' ? 'satir' : /^\s+$/.test(yeni) ? 'bosluk' : 'harf', Math.max(-1, Math.min(1, p)));
      }));
      // sınır doluyken yazılan ya da yapıştırılan fazlalık alana girmez, dökülür
      el.addEventListener('beforeinput', CX.safe('yazi-sinir', function (o) {
        if (!(EN > 0) || o.isComposing || !/^insert/.test(o.inputType || '')) return;
        var m = o.data != null ? o.data : o.dataTransfer ? o.dataTransfer.getData('text/plain') : '', sec = 0; if (!m) return;
        try { sec = el.selectionEnd - el.selectionStart; } catch (x) { /* yoksay */ } if (!sec && el.type === 'email') sec = String(window.getSelection() || '').length;
        var bos = EN - (el.value.length - sec); if (m.length <= bos) return;
        if (bos <= 0) { o.preventDefault(); tas(A, m); } else setTimeout(function () { tas(A, m.slice(bos)); }, 30);
      }));
      el.addEventListener('scroll', function () { if (A.kopya && A.canli.length) { esle(A); yer(A); } }, { passive: true });
      form.addEventListener('reset', function () { if (alan === A) birak(A); A.canli = []; setTimeout(function () { A.eski = el.value; }, 0); });
    });
    window.addEventListener('resize', function () { if (alan) birak(alan); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && alan) birak(alan); });
    // deneme için
    CX.yazi = { cal: cal, durum: function () { return { parca: parca.length, harf: alan ? alan.canli.length : 0, acik: acik, ses: ctx ? ctx.state : 'yok' }; } };
  });
})();
