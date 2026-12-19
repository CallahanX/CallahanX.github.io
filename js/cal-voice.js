/* ==========================================================
   CALLAHAN // cal-voice.js — CAL seslendirme
   Yalnızca tarayıcının kendi sesi (window.speechSynthesis).
   Dış servis, anahtar, kütüphane yok. Varsayılan KAPALI.
   - Ses sitenin diliyle aynı olmalı; o dilde ses yoksa okunmaz.
   - Uzun metin cümlelere bölünüp sırayla okunur.
   - Okunuş sözlüğü yalnızca okunan metni değiştirir.
   - Her yeni okuma eskisini iptal eder (üst üste binme yok).
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX = window.CX || {};
  var synth = window.speechSynthesis;
  var KEY_ON = 'cx_cal_voice', KEY_RATE = 'cx_cal_rate';
  var RATES = { slow: 0.85, normal: 1, fast: 1.2 };
  var voices = [];
  var token = 0;          // her okuma/iptalde artar; eski geri çağrılar yok sayılır
  var speaking = false;
  var listeners = [];

  function load() { try { voices = synth ? synth.getVoices() || [] : []; } catch (e) { voices = []; } emit('voices'); }
  if (synth) {
    load();
    if (!voices.length && synth.addEventListener) synth.addEventListener('voiceschanged', load);
    else if (!voices.length) synth.onvoiceschanged = load;
  }
  function emit(type) { listeners.forEach(function (fn) { try { fn(type); } catch (e) { /* yoksay */ } }); }

  function read(key, def) { try { return localStorage.getItem(key) || def; } catch (e) { return def; } }
  function write(key, v) { try { localStorage.setItem(key, v); } catch (e) { /* yoksay */ } }

  /** Dile uygun ses: önce Natural/Online/Google adlılar, sonra o dildeki ilk ses. Yoksa null. */
  function pick(lang) {
    var want = lang === 'en' ? /^en[-_](us|gb)/i : /^tr/i;
    var list = voices.filter(function (v) { return want.test(v.lang || ''); });
    if (!list.length && lang === 'en') list = voices.filter(function (v) { return /^en/i.test(v.lang || ''); });
    if (!list.length) return null;
    var best = list.filter(function (v) { return /natural|online|google/i.test(v.name || ''); });
    return best[0] || list[0];
  }

  /** Okunuş sözlüğü + sembol/URL temizliği (ekrandaki metne dokunmaz) */
  function pronounce(text, lang) {
    var t = String(text || '');
    t = t.replace(/https?:\/\/\S+|www\.\S+/gi, ' ');
    if (lang === 'tr') {
      t = t.replace(/IPC\/WHMA-A-620/g, 'I P C altı yüz yirmi standardı')
           .replace(/IPC-A-610/g, 'I P C A altı yüz on standardı')
           .replace(/\bCAL\b/g, 'Kal');
    } else {
      t = t.replace(/IPC\/WHMA-A-620/g, 'I P C W H M A A six twenty')
           .replace(/IPC-A-610/g, 'I P C A six ten')
           .replace(/\bCAL\b/g, 'Cal');
    }
    t = t.replace(/\bUDEA\b/g, 'Udea')
         .replace(/\bAWS\b/g, 'A W S').replace(/\bEC2\b/g, 'E C 2').replace(/\bS3\b/g, 'S 3')
         .replace(/\bPCB\b/g, 'P C B').replace(/\bESD\b/g, 'E S D')
         .replace(/\/\/|[>·•\/|]/g, ' , ').replace(/\s+,/g, ',').replace(/(,\s*)+/g, ', ')
         .replace(/\s{2,}/g, ' ');
    return t.trim().replace(/^,\s*/, '');
  }
  function sentences(t) {
    // (lookbehind kullanılmaz: eski Safari sürümlerinde sözdizimi hatası verir)
    return (t.match(/[^.!?…\n]+[.!?…]*/g) || []).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 1; });
  }

  function stop() {
    token++;
    var was = speaking;
    speaking = false;
    try { if (synth && (synth.speaking || synth.pending)) synth.cancel(); } catch (e) { /* yoksay */ }
    if (was) emit('end');
  }

  /**
   * Metni okur. cb: { onStart, onBoundary, onEnd }. Ses yoksa false döner.
   * onBoundary olayı gelmeyen tarayıcılarda sabit, sakin bir nabız üretilir.
   */
  function speak(text, lang, cb) {
    cb = cb || {};
    stop();
    var voice = pick(lang);
    if (!synth || !voice) return false;
    var parts = sentences(pronounce(text, lang));
    if (!parts.length) return false;
    var my = ++token;
    var i = 0, gotBoundary = false, pulseTimer = 0;
    speaking = true;
    emit('start');
    if (cb.onStart) cb.onStart();
    var fallback = setTimeout(function () {
      if (my !== token || gotBoundary || !cb.onBoundary) return;
      pulseTimer = setInterval(function () { if (my !== token) { clearInterval(pulseTimer); return; } cb.onBoundary(); }, 420);
    }, 700);
    function finish() {
      clearTimeout(fallback); clearInterval(pulseTimer);
      if (my !== token) return;
      speaking = false;
      emit('end');
      if (cb.onEnd) cb.onEnd();
    }
    function next() {
      if (my !== token) return;
      if (i >= parts.length) { finish(); return; }
      var u = new SpeechSynthesisUtterance(parts[i++]);
      u.voice = voice; u.lang = voice.lang; u.rate = RATES[read(KEY_RATE, 'normal')] || 1; u.pitch = 0.9;
      u.onboundary = function (e) {
        if (my !== token) return;
        if (!e || e.name === undefined || e.name === 'word') { gotBoundary = true; clearInterval(pulseTimer); if (cb.onBoundary) cb.onBoundary(); }
      };
      u.onend = next;
      u.onerror = function (e) { if (e && (e.error === 'interrupted' || e.error === 'canceled')) return; next(); };
      synth.speak(u);
    }
    // cancel() hemen ardından speak() bazı Chrome sürümlerinde yutulur: kısa bir gecikme
    setTimeout(next, 60);
    return true;
  }

  CX.calVoice = {
    supported: !!synth,
    available: function (lang) { return !!pick(lang); },
    enabled: function () { return read(KEY_ON, '0') === '1'; },
    setEnabled: function (on) { write(KEY_ON, on ? '1' : '0'); if (!on) stop(); emit('state'); },
    rate: function () { return read(KEY_RATE, 'normal'); },
    setRate: function (r) { if (RATES[r]) { write(KEY_RATE, r); emit('state'); } },
    speaking: function () { return speaking; },
    speak: speak,
    stop: stop,
    on: function (fn) { listeners.push(fn); },
    pronounce: pronounce
  };

  // Ses şu anlarda hemen durur: dil değişimi, Esc, sekme gizlenmesi, sayfadan çıkış
  document.addEventListener('cx:lang', stop);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && speaking) stop(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
  window.addEventListener('pagehide', stop);
  window.addEventListener('beforeunload', stop);
})();
