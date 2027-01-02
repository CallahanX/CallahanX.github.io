/* ==========================================================
   CALLAHAN // robot-kol.js — robot-kol.html
   - Sayfanın İngilizce metni (TR metin HTML içindedir).
   - 3D model görüntüleyicisi: servo ayarları, parça listesi, kod satırları.
   - Yıkım simülasyonu: dosyaları istenince yüklenir, tam ekran açılır.
   3D dosyaları js/3d/ içindedir; sayfa onlarsız da okunur.
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX = window.CX || {}, S = '?v=20270107a';
  CX.EN_EXTRA = {
    'rk.desc': '3D model of a four-servo acrylic robot arm driven by Arduino, with a demolition simulation and seven arm heads.',
    'rk.docTitle': 'Robot Arm · Doğukan Özkan // callahan.exe',
    'rk.ad': 'Robot Arm',
    'rk.tur': 'An Arduino project from high school',
    'rk.giris': 'An acrylic robot arm driven by four servos. Turn the 3D model around, move its servos, take it apart. Then put the same arm in the middle of a city and pick a head.',
    'rk.basla': 'Start the Simulation', 'rk.incele': 'Explore the 3D model',
    'rk.m.h': 'The kit in 3D', 'rk.m.p': 'Dimensions were worked out from the photo of the kit. The model opens in the same pose as the photo.',
    'rk.m.yuk': 'Preparing the 3D model', 'rk.m.yak': 'Zoom in', 'rk.m.uz': 'Zoom out', 'rk.m.servo': 'Servos',
    'rk.s.taban': 'Base', 'rk.s.omuz': 'Shoulder', 'rk.s.dirsek': 'Elbow', 'rk.s.kiskac': 'Gripper',
    'rk.m.ayir': 'Take it apart', 'rk.m.bagla': 'Wire to Arduino', 'rk.m.sifir': 'Reset',
    'rk.k.h': 'In the box', 'rk.k.pleksi': 'Acrylic parts', 'rk.k.servo': 'Tower Pro SG90 servos', 'rk.k.vida': 'M3 screws, five lengths from 6 to 20 mm', 'rk.k.somun': 'M3 nuts',
    'rk.sim.h': 'Demolition simulation', 'rk.sim.p': 'The arm turns to wherever you aim and the head you picked does the rest. Buildings collapse floor by floor and the broken pieces hit each other.',
    'rk.sim.aria': 'Start the demolition simulation', 'rk.sim.alt': 'The robot arm knocking down a building with a rocket in the evening light',
    'rk.sim.not': 'There are three maps: a city in the evening, a port and a moon base with low gravity.',
    'rk.b1': 'Gripper', 'rk.b1d': 'Grabs a piece and throws it on the second press.', 'rk.b2': 'Hammer', 'rk.b2d': 'Comes down from above and shakes the area.', 'rk.b3': 'Wrecking ball', 'rk.b3d': 'Swings on a chain and speeds up as the arm turns.', 'rk.b4': 'Saw', 'rk.b4d': 'Splits a wall wherever you drag it.',
    'rk.b5': 'Laser', 'rk.b5d': 'Heats and cuts pieces, sets off barrels.', 'rk.b6': 'Rocket', 'rk.b6d': 'Has four tubes that reload in turn.', 'rk.b7': 'Magnet', 'rk.b7d': 'Collects cars and containers in mid-air.', 'rk.b8': 'Controls', 'rk.b8d': 'Aim with the mouse and click. Keys 1 to 7 change the head, Space strikes, Esc exits. On a phone, just tap.',
    'rk.n.h': 'How does it work?', 'rk.n1': 'A servo reads its angle from a pulse', 'rk.n1d': 'Arduino sends each servo a short pulse 50 times a second. The length of the pulse sets the angle: write(90) brings the servo to the middle.',
    'rk.n2': 'The gripper stays level', 'rk.n2d': 'The thin rods at the back and on top form two parallelograms. Whatever the shoulder and elbow do, the wrist stays horizontal without a motor of its own.',
    'rk.n3': 'From target to angle: inverse kinematics', 'rk.n3d': 'In the simulation you pick a point. The two arm segments and the distance to the target form a triangle, and solving it gives the shoulder and elbow angles.',
    'rk.n4': 'The collapse is computed', 'rk.n4d': 'The demolition is not a canned animation. Every wall and floor is a separate body, and a physics engine written for this page solves their collisions in your browser.',
    'rk.c.h': 'On the Arduino side', 'rk.c.p': 'The four sliders above map to four lines of code. Move a servo on the model and its angle changes here too.', 'rk.c.aria': 'Example Arduino code', 'rk.c.kop': 'Copy the code',
    'rk.c.n1': 'This is a short example written for this page. The pin numbers match the wiring on the model.', 'rk.c.n2': 'With four servos running together, current from USB may not be enough. Give the servos their own 5 V supply and join its GND with the Arduino\'s.',
    'rk.c.n3': 'The model is based on Robotistan\'s REX Discovery Series acrylic robot arm kit. The kit\'s design comes from the open source MeArm project, and the box does not include an Arduino.', 'rk.c.kit': 'Kit page', 'rk.c.mak': 'My story, from cable to code'
  };
  if (!CX.register) return;
  var $ = CX.$, MODEL = ['three', 'kol-model', 'kol-sahne'], SIM = ['three', 'kol-model', 'kol-basliklar', 'kol-fizik', 'kol-efekt', 'kol-harita', 'kol-yikim', 'kol-oyun'], yuklu = {};

  /** Betikleri sırayla yükler; aynı dosya ikinci kez istenmez */
  function yukle(liste) { return liste.reduce(function (p, ad) { return p.then(function () { return yuklu[ad] || (yuklu[ad] = new Promise(function (tamam, hata) { var s = document.createElement('script'); s.src = 'js/3d/' + ad + '.js' + S; s.onload = tamam; s.onerror = function () { delete yuklu[ad]; hata(new Error(ad)); }; document.head.appendChild(s); })); }); }, Promise.resolve()); }
  function webgl() { try { var c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch (e) { return false; } }

  /* ---------- Örnek kod: açılar kaydırıcılardan gelir ---------- */
  var ACI = { taban: 90, omuz: 109, dirsek: 77, kiskac: 11 };
  function kod() {
    var tr = CX.pick({ tr: 1, en: 0 }), a = function (k) { return '\u0001' + k + '\u0002'; };
    return ['#include <Servo.h>', '', 'Servo taban, omuz, dirsek, kiskac;', '', 'void setup() {', '  taban.attach(9);', '  omuz.attach(10);', '  dirsek.attach(11);', '  kiskac.attach(6);', '', '  taban.write(' + a('taban') + ');', '  omuz.write(' + a('omuz') + ');', '  dirsek.write(' + a('dirsek') + ');', '  kiskac.write(' + a('kiskac') + ');', '}', '',
      '// ' + (tr ? 'Servoyu hedef açıya yavaş yavaş götürür' : 'Moves a servo slowly to the target angle'), 'void git(Servo &s, int hedef) {', '  int aci = s.read();', '  while (aci != hedef) {', '    aci += aci < hedef ? 1 : -1;', '    s.write(aci);', '    delay(15);', '  }', '}', '',
      'void loop() {', '  git(kiskac, 70);   // ' + (tr ? 'aç' : 'open'), '  git(omuz, 70);     // ' + (tr ? 'öne uzan' : 'reach forward'), '  git(kiskac, 10);   // ' + (tr ? 'tut' : 'grab'), '  git(omuz, 110);    // ' + (tr ? 'kaldır' : 'lift'), '  git(taban, 150);   // ' + (tr ? 'dön' : 'turn'), '  git(kiskac, 70);   // ' + (tr ? 'bırak' : 'release'), '  git(taban, 90);', '}'].join('\n');
  }
  function kodYaz() {
    var k = $('#rk-kod'); if (!k) return; k.textContent = ''; kod().split('\n').forEach(function (s, i) { if (i) k.append('\n'); var y = s.indexOf('//'), kod1 = y < 0 ? s : s.slice(0, y); kod1.split('\u0001').forEach(function (p, j) { if (!j) { k.append(p); return; } var q = p.split('\u0002'); k.append(CX.el('b', { 'data-aci': q[0] }, [String(ACI[q[0]])]), q[1]); }); if (y >= 0) k.append(CX.el('i', {}, [s.slice(y)])); });
  }

  CX.register('robot-kol', function () {
    var kap = $('#rk-sahne'), yk = $('#yk'), sahne = null, oyun = null, aciliyor = false; if (!kap || !yk) return;
    kodYaz(); document.addEventListener('cx:lang', CX.safe('rk-kod', kodYaz));
    $('#rk-kopya').addEventListener('click', function () { var t = kod().replace(/\u0001(\w+)\u0002/g, function (m, k) { return ACI[k]; }), d = this, tamam = function () { d.textContent = CX.pick({ tr: 'Kopyalandı', en: 'Copied' }); setTimeout(function () { d.textContent = CX.pick({ tr: 'Kodu kopyala', en: 'Copy the code' }); }, 1800); }, sec = function () { var r = document.createRange(); r.selectNodeContents($('#rk-kod')); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(tamam, sec); else sec(); });

    /* ---------- Model ---------- */
    function kaydir(k, v) { var g = $('#rk-' + k), o = g.parentNode.querySelector('output'), b = $('#rk-kod [data-aci="' + k + '"]'); ACI[k] = Math.round(v); g.value = v; o.textContent = ACI[k] + '°'; if (b) { b.textContent = ACI[k]; b.classList.add('yeni'); clearTimeout(b.z); b.z = setTimeout(function () { b.classList.remove('yeni'); }, 60); } }
    CX.$$('[data-servo]').forEach(function (g) { g.addEventListener('input', function () { kaydir(g.dataset.servo, sahne ? sahne.ayar(g.dataset.servo, +g.value) : +g.value); }); });
    function basili(d, v) { d.setAttribute('aria-pressed', String(v)); }
    $('#rk-ayir').addEventListener('click', function () { var v = this.getAttribute('aria-pressed') !== 'true'; basili(this, v); if (sahne) sahne.ayir(v); });
    $('#rk-bagla').addEventListener('click', function () { var v = this.getAttribute('aria-pressed') !== 'true'; basili(this, v); if (sahne) sahne.bagla(v); });
    $('#rk-sifir').addEventListener('click', function () { if (!sahne) return; sahne.sifirla(); var a = sahne.ayarlar(); Object.keys(a).forEach(function (k) { kaydir(k, a[k]); }); basili($('#rk-ayir'), false); sahne.ayir(false); sec(null); });
    function sec(k) { CX.$$('[data-parca]').forEach(function (b) { basili(b, b.dataset.parca === k); }); if (sahne) sahne.sec(k); }
    CX.$$('[data-parca]').forEach(function (b) { b.addEventListener('click', function () { sec(b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.parca); }); });
    $('#rk-yakin').addEventListener('click', function () { if (sahne) sahne.yakin(.82); }); $('#rk-uzak').addEventListener('click', function () { if (sahne) sahne.yakin(1.22); });
    function yok() { var p = $('#rk-bekle'); p.hidden = false; p.classList.add('gorsel'); p.removeAttribute('data-i18n'); p.textContent = ''; p.append(CX.el('img', { src: 'img/robot-kol.jpg', alt: '', width: 1280, height: 720 }), CX.pick({ tr: '3D model bu tarayıcıda açılamadı. Güncel bir tarayıcıyla yeniden deneyebilirsin.', en: 'The 3D model could not open in this browser. Please try an up-to-date browser.' })); CX.$$('.rk-yakin button, .rk-dg button, [data-servo], [data-parca]').forEach(function (b) { b.disabled = true; }); }
    function modelKur() {
      if (sahne || modelKur.b) return; modelKur.b = true; if (!webgl()) { yok(); return; }
      yukle(MODEL).then(function () { sahne = new window.KolSahne.Sahne(kap, { ad: function (s) { $('#rk-parca').textContent = s; } }); CX.kolSahne = sahne; var t = sahne.tuval, et = function () { t.setAttribute('aria-label', CX.pick({ tr: 'Robot kolun 3D modeli. Sürükleyerek ya da yön tuşlarıyla döndür.', en: '3D model of the robot arm. Drag or use the arrow keys to rotate.' })); }; et(); document.addEventListener('cx:lang', et); $('#rk-bekle').hidden = true; Object.keys(ACI).forEach(function (k) { kaydir(k, sahne.ayar(k, ACI[k])); }); if ($('#rk-ayir').getAttribute('aria-pressed') === 'true') sahne.ayir(true); if ($('#rk-bagla').getAttribute('aria-pressed') === 'true') sahne.bagla(true); }).catch(function (e) { console.warn('[robot-kol]', e); yok(); });
    }
    if ('IntersectionObserver' in window) { var g = new IntersectionObserver(function (l) { if (l[0].isIntersecting) { g.disconnect(); modelKur(); } }, { rootMargin: '500px' }); g.observe(kap); } else modelKur();

    /* ---------- Simülasyon ---------- */
    var donus = null, itildi = false;
    function arka(v) { CX.$$('body > header, body > main, body > footer').forEach(function (e) { e.inert = v; }); }   // açıkken Tab arkadaki sayfaya geçmesin
    function ac() {
      if (aciliyor || (oyun && oyun.acik)) return; if (!webgl()) { if (CX.toast) CX.toast(CX.pick({ tr: 'Simülasyon için WebGL2 destekleyen bir tarayıcı gerekiyor.', en: 'The simulation needs a browser with WebGL2.' })); return; }
      aciliyor = true; donus = document.activeElement; yk.hidden = false; arka(true); document.documentElement.classList.add('yk-acik'); document.dispatchEvent(new CustomEvent('cx:visibility', { detail: false })); if (sahne) sahne.dur = true;
      var p = yk.querySelector('.yk-yuk'); if (!p) { p = CX.el('p', { class: 'yk-yuk', role: 'status' }); yk.append(p); } p.hidden = false; p.textContent = CX.pick({ tr: 'Şehir kuruluyor', en: 'Building the city' }); try { history.pushState({ yk: 1 }, ''); itildi = true; } catch (e) { itildi = false; }
      yukle(SIM).then(function () { return new Promise(function (r) { requestAnimationFrame(function () { setTimeout(r, 30); }); }); }).then(function () { if (yk.hidden) { aciliyor = false; return; } if (!oyun) { oyun = CX.kolOyun = new window.KolOyun.Oyun(yk); oyun.kapandi = kapat; } p.hidden = true; oyun.ac(oyun.harita); aciliyor = false; yk.focus({ preventScroll: true }); }).catch(function (e) { console.warn('[robot-kol]', e); aciliyor = false; kapat(); if (CX.toast) CX.toast(CX.pick({ tr: 'Simülasyon açılamadı. Sayfayı yenileyip tekrar dene.', en: 'The simulation could not start. Refresh the page and try again.' })); });
    }
    function kapat() { if (yk.hidden) return; yk.hidden = true; arka(false); document.documentElement.classList.remove('yk-acik'); document.dispatchEvent(new CustomEvent('cx:visibility', { detail: !document.hidden })); if (sahne) { sahne.dur = false; sahne.uyan(); } if (itildi) { itildi = false; history.back(); } if (donus && donus.focus) donus.focus({ preventScroll: true }); }
    window.addEventListener('popstate', function () { if (!yk.hidden) { itildi = false; if (oyun && oyun.acik) oyun.kapat(); else kapat(); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && aciliyor) kapat(); });
    CX.$$('[data-sim]').forEach(function (b) { b.addEventListener('click', ac); });
    if (location.hash === '#basla') { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* dosyadan açılmış olabilir */ } ac(); }
  });
})();
