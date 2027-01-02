/* ==========================================================================
   SON EMİR: uzay filminin başlatıcısı (CX.uzay)
   - Film dosyaları (js/uzay/*, film/*) yalnızca komut verilince indirilir.
   - Ses izni, komutun yazıldığı ya da düğmeye basıldığı anda alınır.
   - Kullanıcının seçtiği şarkı yalnızca bu cihazda (IndexedDB) saklanır,
     hiçbir yere gönderilmez; film sonraki açılışlarda onunla başlar.
   ========================================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX) return;
  var busy = false, mod = null, VER = '?v=20270104b';

  function supported() {
    try { var c = document.createElement('canvas'), g = c.getContext('webgl2'); if (!g) return false; var ok = !!g.getExtension('EXT_color_buffer_float') || !!g.getExtension('EXT_color_buffer_half_float'); var l = g.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); return ok && typeof DecompressionStream === 'function'; } catch (e) { return false; }
  }
  /* ---- Bu cihazda saklanan şarkı ---- */
  var KEY = 'cx_uzay_sarki', MAX = 80 * 1048576, kept = null, loading = null;
  function db(mode, fn) {
    return new Promise(function (ok, no) {
      if (!window.indexedDB) { no(new Error('idb')); return; }
      var q = indexedDB.open('cx-uzay', 1);
      q.onupgradeneeded = function () { q.result.createObjectStore('sarki'); };
      q.onerror = q.onblocked = function () { no(q.error || new Error('idb')); };
      q.onsuccess = function () {
        try {
          var d = q.result, t = d.transaction('sarki', mode), r = fn(t.objectStore('sarki'));
          t.oncomplete = function () { d.close(); ok(r && r.result); };
          t.onerror = t.onabort = function () { d.close(); no(t.error || new Error('idb')); };
        } catch (e) { no(e); }
      };
    });
  }
  function mark(v) { try { if (v) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch (e) { /* depolama kapalı */ } }
  function marked() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function load() {
    if (kept || !marked()) return Promise.resolve(kept);
    loading = loading || db('readonly', function (s) { return s.get('secili'); }).then(function (r) { kept = r && r.veri ? r : null; if (!kept) mark(false); return kept; }, function () { return null; }).then(function (r) { loading = null; return r; });
    return loading;
  }
  var song = {
    /** dosyayı bu cihaza kaydeder; çözülen değer: kaydedildi mi */
    save: function (f) {
      if (!f || f.size > MAX) return Promise.resolve(false);
      return f.arrayBuffer().then(function (b) {
        var r = { ad: String(f.name || '').slice(0, 120), veri: new Blob([b], { type: f.type || 'audio/mpeg' }) };
        return db('readwrite', function (s) { return s.put(r, 'secili'); }).then(function () { kept = r; mark(true); return true; });
      }).catch(function () { return false; });
    },
    clear: function () { var had = !!kept || marked(); kept = null; mark(false); return db('readwrite', function (s) { return s.delete('secili'); }).then(function () { return had; }, function () { return had; }); },
    has: function () { return !!kept || marked(); },
    name: function () { return kept ? kept.ad : ''; }
  };
  load();

  /** o: { file, onSong(ad), onProgress(oran, ad), onStart, onEnd(atlandı), onError(tür), origin:[x,y] } */
  function play(o) {
    o = o || {};
    if (CX.canli) { CX.canliAc('#guncellemeler'); return false; }
    if (busy) return false;
    if (!supported()) { if (o.onError) o.onError('webgl'); return false; }
    busy = true;
    var audio = null, ctx = null, started = false, AC = window.AudioContext || window.webkitAudioContext;
    var own = AC && (o.file || song.has());
    if (own) { ctx = new AC(); if (ctx.resume) ctx.resume(); }
    else {
      audio = new Audio(); audio.preload = 'auto'; audio.src = 'audio/film/turumuz-icin.mp3'; audio.volume = 0;
      var a = audio.play(), hush = function () { audio.pause(); try { audio.currentTime = 0; } catch (e) { /* henüz konumlanamıyor */ } audio.volume = 1; };
      if (a && a.then) a.then(hush, function () { audio.volume = 1; }); else hush();
    }
    if (CX.calVoice) CX.calVoice.stop();
    Promise.all([mod || import('./uzay/film.js' + VER), o.file || !own ? null : load()]).then(function (q) {
      var m = mod = q[0], file = own ? o.file || (q[1] && q[1].veri) || null : null;
      if (own && !file && ctx.close) { ctx.close(); ctx = null; } // kayıt okunamadı: özgün müzik
      if (o.onSong) o.onSong(file ? (o.file ? o.file.name : q[1].ad) : '');
      return m.oyna({
        dil: document.documentElement.lang === 'en' ? 'en' : 'tr', sakin: CX.reduced, dosya: file, baglam: ctx, oge: audio, merkez: o.origin,
        say: function (p, n) { if (o.onProgress) o.onProgress(p, n); if (p >= 1 && !started) { started = true; if (o.onStart) o.onStart(); } },
        bitti: function (skipped) { busy = false; if (o.onEnd) CX.safe('uzay-end', o.onEnd)(skipped); }
      });
    }).then(function (ok) { if (!ok) busy = false; }, function (e) {
      busy = false; if (window.console) console.warn('[CX:uzay]', e);
      if (o.onError) o.onError('load');
    });
    return true;
  }
  CX.uzay = { play: play, song: song, active: function () { return busy; }, stop: function () { if (mod) mod.kumanda.dur(); }, info: function () { return mod && mod.kumanda.bilgi(); }, seek: function (t) { if (mod) mod.kumanda.git(t); } };
})();
