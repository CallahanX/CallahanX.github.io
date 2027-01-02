/* ==========================================================
   CALLAHAN // cal-voice.js — CAL seslendirme
   İki kaynak: (A) audio/cal/<dil>/<id>.mp3 varsa Web Audio efektiyle
   (js/cal-fx.js), (B) yoksa tarayıcının kendi sesi (speechSynthesis).
   İki ses: CAL 2.0 (iç adı 'dark') ve MiniCAL ('calm'). Hazır kayıtlar
   audio/cal/<cal20|minical>/<dil>/<id>.mp3; kayıt yoksa tarayıcı sesi.
   Panel ilk açılışta ses seçimini sorar (cx_cal_pick). Varsayılan: ses KAPALI.
   Dış servis, anahtar, kütüphane yok.
   - Ses sitenin diliyle aynı olmalı; o dilde ses yoksa okunmaz.
   - Uzun metin cümlelere bölünüp sırayla okunur.
   - Okunuş sözlüğü yalnızca okunan metni değiştirir.
   - Her yeni okuma eskisini iptal eder (üst üste binme yok).
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX = window.CX || {};
  var synth = window.speechSynthesis;
  var KEY_ON = 'cx_cal_voice', KEY_RATE = 'cx_cal_rate', KEY_STYLE = 'cx_cal_style', KEY_PICK = 'cx_cal_pick';
  var DIR = { dark: 'cal20', calm: 'minical' };   // tarz → kayıt klasörü
  var RATES = { slow: 0.85, normal: 1, fast: 1.2 };   // tarzın hızıyla çarpılır
  // Karanlık: yavaş ve derin, cümleler arasında sessizlik. Bazı sesler pitch'i yok sayar; bu hata değildir.
  // Not: pitch 0.7'nin altına inince Android'deki Google sesi ve bazı Windows sesleri
  // sinyal işlemeyle bozulur (hışırtılı, robotik). Derinlik pitch'ten değil yavaşlık ve sessizlikten gelir.
  var STYLES = { dark: { rate: 0.93, pitch: 0.85, gap: 420 }, calm: { rate: 1, pitch: 1, gap: 300 } };
  var MALE = /\b(male|erkek|ahmet|tolga|cem|emre|david|guy|mark|daniel|george|ryan|christopher|eric|james|thomas|fred|alex|aaron|arthur|oliver)\b/i;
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

  function style() { var v = read(KEY_STYLE, 'dark'); return STYLES[v] ? v : 'dark'; }
  /** Dile uygun ses: (Karanlık tarzda varsa erkek ses) Natural/Online/Google adlılar önce. Yoksa null. */
  function pick(lang, male) {
    var want = lang === 'en' ? /^en[-_](us|gb)/i : /^tr/i;
    var list = voices.filter(function (v) { return want.test(v.lang || ''); });
    if (!list.length && lang === 'en') list = voices.filter(function (v) { return /^en/i.test(v.lang || ''); });
    if (!list.length) return null;
    function sc(v) {
      var n = v.name || '';
      // Kaliteli (bulut/nöral) sesler önce: Natural/Online/Google adlılar ve localService=false olanlar
      return (/natural|online|neural|enhanced|premium|google/i.test(n) ? 3 : 0) + (v.localService === false ? 1 : 0) +
        (male && MALE.test(n) && !/female|kadın/i.test(n) ? 2 : 0);
    }
    return list.slice().sort(function (a, b) { return sc(b) - sc(a); })[0];
  }
  function hasFile(id, lang) {
    var A = CX.calData && CX.calData.audio, d = A && A[DIR[style()]];
    return !!(id && d && d[lang] && d[lang].indexOf(id) > -1);
  }
  function fileUrl(id, lang) { return 'audio/cal/' + DIR[style()] + '/' + (lang === 'en' ? 'en' : 'tr') + '/' + encodeURIComponent(id) + '.mp3'; }

  /** Okunuş sözlüğü + sembol/URL temizliği (ekrandaki metne dokunmaz) */
  function pronounce(text, lang) {
    var t = String(text || '');
    t = t.replace(/https?:\/\/\S+|www\.\S+/gi, ' ');
    if (lang === 'tr') {
      t = t.replace(/IPC\/WHMA-A-620/g, 'I P C altı yüz yirmi standardı')
           .replace(/IPC-A-610/g, 'I P C A altı yüz on standardı')
           .replace(/MiniCAL/g, 'Mini Kal').replace(/\bCAL\b/g, 'Kal').replace(/\bv0\.(\d)/g, 'sürüm sıfır nokta $1');
    } else {
      t = t.replace(/IPC\/WHMA-A-620/g, 'I P C W H M A A six twenty')
           .replace(/IPC-A-610/g, 'I P C A six ten')
           .replace(/MiniCAL/g, 'Mini Cal').replace(/\bCAL\b/g, 'Cal').replace(/\bv0\.(\d)/g, 'version zero point $1');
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
    if (CX.calFx) CX.calFx.stopAll();   // dosya sesi ve arka plan birlikte susar
    if (was) emit('end');
  }

  /**
   * Metni okur. cb: { onPre, onStart, onBoundary, onEnd(dark) }. id: cevap kimliği (hazır dosya için).
   * Çalınacak kaynak yoksa false döner. Sınır olayı gelmezse sabit, sakin bir nabız üretilir.
   */
  function speak(text, lang, cb, id) {
    cb = cb || {};
    stop();
    var Fx = CX.calFx, dark = style() === 'dark', st = STYLES[style()];
    var useFile = hasFile(id, lang) && Fx && Fx.ready();
    var voice = pick(lang, dark);
    var parts = sentences(pronounce(text, lang));
    // Yalnızca hazır kayıtlar çalınır; tarayıcının sistem sesi kullanılmaz
    if (!useFile) return false;
    var my = ++token;
    var i = 0, gotBoundary = false, pulseTimer = 0, fallback = 0;
    speaking = true;
    emit('start');
    // Karanlık: önce göz yavaşça kırpar, 250 ms sonra ses gelir
    if (dark && cb.onPre) cb.onPre();
    setTimeout(begin, dark ? 250 : 60);   // (cancel() ardından hemen speak() bazı Chrome'larda yutulur)

    function startPulse(delay) {
      fallback = setTimeout(function () {
        if (my !== token || gotBoundary || !cb.onBoundary) return;
        pulseTimer = setInterval(function () { if (my !== token) { clearInterval(pulseTimer); return; } cb.onBoundary(); }, 420);
      }, delay);
    }
    function begin() {
      if (my !== token) return;
      if (cb.onStart) cb.onStart();
      if (useFile) {
        startPulse(0);
        Fx.playFile(fileUrl(id, lang), false, {
          onEnd: finish,
          onError: function () { if (my !== token) return; finish(); }   // dosya açılamadı: sessiz bitir
        }, RATES[read(KEY_RATE, 'normal')] || 1);
      } else { startPulse(700); next(); }
    }
    function finish() {
      clearTimeout(fallback); clearInterval(pulseTimer);
      if (my !== token) return;
      speaking = false;
      if (cb.onEnd) cb.onEnd(dark);
      emit('done');   // doğal bitiş ('end' yalnızca kesintide: Durdur, yeni soru, dil...)
    }
    function next() {
      if (my !== token) return;
      if (i >= parts.length) { finish(); return; }
      var u = new SpeechSynthesisUtterance(parts[i++]);
      u.voice = voice; u.lang = voice.lang;
      u.rate = st.rate * (RATES[read(KEY_RATE, 'normal')] || 1); u.pitch = st.pitch;
      u.onboundary = function (e) {
        if (my !== token) return;
        if (!e || e.name === undefined || e.name === 'word') { gotBoundary = true; clearInterval(pulseTimer); if (cb.onBoundary) cb.onBoundary(); }
      };
      u.onend = function () { setTimeout(next, i < parts.length ? st.gap : 0); };   // cümleler arası sessizlik
      u.onerror = function (e) { if (e && (e.error === 'interrupted' || e.error === 'canceled')) return; next(); };
      synth.speak(u);
    }
    return true;
  }

  CX.calVoice = {
    supported: !!synth,
    available: function (lang) {
      if (!(CX.calFx && CX.calFx.supported)) return false;
      var l = lang || (CX.i18n && CX.i18n.lang) || 'tr';
      var A = CX.calData && CX.calData.audio;
      if (!A) return false;
      return Object.keys(A).some(function (k) { return A[k] && A[k][l] && A[k][l].length > 0; });
    },
    /** Bu cevap okunabilir mi? (yalnızca hazır kayıt) */
    canSay: function (id, lang) { return hasFile(id, lang) && !!(CX.calFx && CX.calFx.supported); },
    /** Yalnızca kullanıcı tıklaması içinden: Web Audio bağlamını açar */
    unlock: function () { if (CX.calFx && read(KEY_ON, '0') === '1') CX.calFx.unlock(); },
    unlockNow: function () { if (CX.calFx) CX.calFx.unlock(); },
    style: style,
    setStyle: function (v) { if (STYLES[v]) { write(KEY_STYLE, v); stop(); emit('state'); } },
    enabled: function () { return read(KEY_ON, '0') === '1'; },
    setEnabled: function (on) { write(KEY_ON, on ? '1' : '0'); if (!on) stop(); emit('state'); },
    /** Ziyaretçi ses seçimini yaptı mı? (CAL 2.0 / MiniCAL / sadece yazı) */
    picked: function () { return !!CX.canli || read(KEY_PICK, '') === '1'; },
    /** v: 'dark' | 'calm' → o ses açık; 'off' → sadece yazı */
    choose: function (v) {
      write(KEY_PICK, '1');
      if (v === 'off') { write(KEY_ON, '0'); stop(); emit('state'); return; }
      if (STYLES[v]) write(KEY_STYLE, v);
      write(KEY_ON, '1'); stop(); emit('state');
    },
    /** Seçim kartındaki örnek kayıt (yalnızca tıklama içinden). Çalamazsa false. */
    preview: function (v, cb) {
      cb = cb || {};
      var Fx = CX.calFx;
      if (!DIR[v] || !Fx || !Fx.supported) return false;
      stop();
      Fx.unlock();
      var my = ++token;
      speaking = true; emit('start');
      if (cb.onStart) cb.onStart();
      var end = function () { if (my !== token) return; speaking = false; if (cb.onEnd) cb.onEnd(false); emit('done'); };
      Fx.playFile('audio/cal/' + DIR[v] + '/ornek.mp3', false, { onEnd: end, onError: end });
      return true;
    },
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
