/* ==========================================================
   CALLAHAN // yilbasi.js — Yılbaşı teması: takvim ve anahtar
   Bu küçük dosya her sayfada durur; tarih uygun değilse hiçbir
   şey yüklemez. Uygunsa css/yilbasi.css ve js/yilbasi-sahne.js iner.
   - Tema her yıl BAS günü kendiliğinden açılır, BIT günü sonunda kapanır
   - Ziyaretçi kapatırsa tercihi bu cihazda saklanır
   - Denemek için adresin sonuna: ?yilbasi=1 (tarihe bakmadan aç),
     ?yilbasi=gece (gece yarısına 15 saniye kala), ?yilbasi=ocak (1 Ocak)
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.register) return;

  var BAS = [12, 15], BIT = [1, 6];          // [ay, gün], ikisi de dahil
  var VER = '?v=20261230a', KEY = 'cx_yilbasi';

  var zorla = '', kayma = 0, bugun = new Date();
  try { zorla = new URLSearchParams(location.search).get('yilbasi') || ''; } catch (e) { zorla = ''; }
  if (zorla === 'gece') kayma = new Date(bugun.getFullYear() + 1, 0, 1).getTime() - 15000 - bugun.getTime();
  if (zorla === 'ocak') kayma = new Date(bugun.getFullYear() + 1, 0, 1, 10).getTime() - bugun.getTime();

  function saat() { return Date.now() + kayma; }
  function mevsim(d) {
    var g = (d.getMonth() + 1) * 100 + d.getDate();
    return g >= BAS[0] * 100 + BAS[1] || g <= BIT[0] * 100 + BIT[1];
  }
  function kapali() { try { return localStorage.getItem(KEY) === '0'; } catch (e) { return false; } }
  function yaz(v) { try { if (v) localStorage.removeItem(KEY); else localStorage.setItem(KEY, '0'); } catch (e) { /* yoksay */ } }

  var d = new Date(saat()), istendi = false;
  var Y = CX.yilbasi = {
    mevsim: !!zorla || mevsim(d),
    saat: saat,
    yil: d.getMonth() === 0 ? d.getFullYear() : d.getFullYear() + 1,   // kutlanan yıl
    ver: VER,
    acik: false,
    sahne: null,                                                      // yilbasi-sahne.js doldurur
    ac: function () { yaz(true); yukle(); },
    kapat: function () { yaz(false); if (Y.sahne) Y.sahne.sok(); Y.acik = false; dugme(); }
  };
  if (!Y.mevsim) return;

  function yukle() {
    Y.acik = true;
    if (Y.sahne) { Y.sahne.kur(); return; }
    if (istendi) return;
    istendi = true;
    var css = CX.el('link', { rel: 'stylesheet', href: 'css/yilbasi.css' + VER }), js = CX.el('script', { src: 'js/yilbasi-sahne.js' + VER });
    css.addEventListener('load', function () { document.body.appendChild(js); });
    document.head.appendChild(css);
  }

  /** Tema kapalıyken girişte küçük bir "aç" düğmesi durur. */
  function dugme() {
    var yer = CX.$('.hero-sensor'), ad = { tr: 'Yılbaşı temasını aç', en: 'Turn on the New Year theme' };
    if (!yer || CX.$('#yb-ac')) return;
    var b = CX.el('button', { type: 'button', id: 'yb-ac', class: 'btn btn-ghost btn-sm', text: CX.pick(ad) });
    b.addEventListener('click', function () { b.remove(); Y.ac(); });
    document.addEventListener('cx:lang', function () { b.textContent = CX.pick(ad); });
    yer.appendChild(b);
  }

  CX.register('yilbasi', function () { if (!kapali() || zorla) yukle(); else dugme(); });
})();
