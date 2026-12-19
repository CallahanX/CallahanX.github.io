/* ==========================================================
   CALLAHAN // cal-fx.js — CAL için Web Audio katmanı
   - Hazır ses dosyasını (audio/cal/<dil>/<id>.mp3) canlı efektle çalar.
   - Karanlık tarzda konuşurken çok kısık bir uğultu üretir (dosya yok).
   - AudioContext yalnızca kullanıcı tıklayınca açılır (unlock).
   - Ses durunca bütün düğümler durdurulup bağlantıları kesilir.
   Not: speechSynthesis çıkışı Web Audio'dan geçmez; ona efekt yok.
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX = window.CX || {};
  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null, cache = {}, impulse = null, noiseBuf = null;
  var play = null;   // { nodes, srcs, done } — çalan dosya
  var drone = null;  // { nodes, out } — arka plan katmanı
  var fading = [];   // sönmekte olan arka plan katmanları (yeni ses gelince hemen kapatılır)

  /** Yalnızca tıklama/gönderme içinden çağrılır */
  function unlock() {
    if (!AC) return false;
    try {
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') ctx.resume();
    } catch (e) { ctx = null; }
    return !!ctx;
  }
  function ready() { return !!ctx && ctx.state !== 'closed'; }

  function kill(list) {
    list.forEach(function (n) {
      try { if (n.stop) n.stop(); } catch (e) { /* zaten durmuş */ }
      try { n.disconnect(); } catch (e) { /* yoksay */ }
    });
  }
  function idle() {
    // Sekme gizliyse ve çalan bir şey yoksa bağlamı askıya al (tıklamayla yeniden açılır)
    if (ctx && document.hidden && !play && !drone && !fading.length && ctx.state === 'running') { try { ctx.suspend(); } catch (e) { /* yoksay */ } }
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) { stopAll(); setTimeout(idle, 120); } });

  /* ---------- Kısa karanlık yankı: kodla üretilen 1.6 sn impulse ---------- */
  function getImpulse() {
    if (impulse) return impulse;
    var len = Math.round(ctx.sampleRate * 1.6), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c), lp = 0;
      for (var i = 0; i < len; i++) {
        lp += ((Math.random() * 2 - 1) - lp) * 0.35;          // tizi yumuşat: koyu kuyruk
        d[i] = lp * Math.pow(1 - i / len, 3);
      }
    }
    return (impulse = buf);
  }
  function getNoise() {
    if (noiseBuf) return noiseBuf;
    var len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return (noiseBuf = buf);
  }
  function biquad(type, f, q, g) {
    var b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f;
    if (q) b.Q.value = q; if (g) b.gain.value = g;
    return b;
  }
  function gain(v) { var g = ctx.createGain(); g.gain.value = v; return g; }
  function limiter() {
    var c = ctx.createDynamicsCompressor();
    c.threshold.value = -20; c.knee.value = 10; c.ratio.value = 8; c.attack.value = 0.004; c.release.value = 0.25;
    return c;
  }

  /* ---------- Dosya çalma ---------- */
  function decode(ab) {
    return new Promise(function (res, rej) {
      var p = ctx.decodeAudioData(ab, res, rej);
      if (p && p.then) p.then(res, rej);
    });
  }
  function load(url) {
    if (cache[url]) return Promise.resolve(cache[url]);
    return fetch(url, { credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw new Error('ses dosyası yok'); return r.arrayBuffer(); })
      .then(decode)
      .then(function (b) { cache[url] = b; return b; });
  }
  function stopFile() { if (play) { var p = play; play = null; p.done = true; kill(p.srcs.concat(p.nodes)); } }

  /**
   * url'deki dosyayı çalar. dark: Karanlık efekt zinciri; değilse temiz (yalnızca sıkıştırıcı).
   * cb: { onStart, onEnd, onError }. Dönen nesnenin cancel() yöntemi vardır.
   */
  function playFile(url, dark, cb) {
    stopFile();
    var me = { nodes: [], srcs: [], done: false };
    play = me;
    load(url).then(function (buf) {
      if (me.done || play !== me) return;
      if (ctx.state !== 'running') throw new Error('ses bağlamı kapalı');   // → tarayıcı sesine geç
      var N = me.nodes, out = limiter(), master = gain(0.9);
      out.connect(master); master.connect(ctx.destination); N.push(out, master);
      var input = gain(1); N.push(input);
      var s1 = ctx.createBufferSource(); s1.buffer = buf; me.srcs.push(s1);
      if (dark) {
        s1.playbackRate.value = 0.86;                               // daha kalın ve yavaş
        var s2 = ctx.createBufferSource(); s2.buffer = buf; s2.playbackRate.value = 0.84;
        var dl = ctx.createDelay(0.1); dl.delayTime.value = 0.025;  // 25 ms gecikmeli ikinci katman
        var g2 = gain(0.18);
        s2.connect(dl); dl.connect(g2); g2.connect(input); me.srcs.push(s2); N.push(dl, g2);
        // 45 Hz halka modülasyonu, karışım %12
        var dry = gain(0.88), ring = gain(0), ringMix = gain(0.12), osc = ctx.createOscillator();
        osc.frequency.value = 45; osc.connect(ring.gain); me.srcs.push(osc);
        input.connect(dry); input.connect(ring); ring.connect(ringMix);
        var lp = biquad('lowpass', 3800, 0.7), low = biquad('peaking', 120, 0.9, 4);
        dry.connect(lp); ringMix.connect(lp); lp.connect(low);
        // kısa karanlık yankı, karışım %18
        var rvDry = gain(0.82), rv = ctx.createConvolver(), rvWet = gain(0.18);
        rv.buffer = getImpulse();
        low.connect(rvDry); rvDry.connect(out); low.connect(rv); rv.connect(rvWet); rvWet.connect(out);
        N.push(dry, ring, ringMix, lp, low, rvDry, rv, rvWet);
      } else {
        input.connect(out);
      }
      s1.connect(input);
      s1.onended = function () {
        if (me.done) return;
        // yankı kuyruğu sönsün, sonra her şeyi kapat
        setTimeout(function () { if (play === me) { play = null; me.done = true; kill(me.srcs.concat(me.nodes)); idle(); } }, dark ? 600 : 50);
        if (cb.onEnd) cb.onEnd();
      };
      var t = ctx.currentTime + 0.02;
      me.srcs.forEach(function (s) { s.start(t); });
      if (cb.onStart) cb.onStart();
    }).catch(function () {
      if (me.done || play !== me) return;
      play = null; me.done = true; kill(me.srcs.concat(me.nodes));
      if (cb.onError) cb.onError();
    });
    return { cancel: function () { if (play === me) stopFile(); } };
  }

  /* ---------- Arka plan: 48 Hz + 50.5 Hz (yavaş titreşim) + kısık filtreli gürültü ---------- */
  function droneOn() {
    if (!ready() || drone) return;
    var t = ctx.currentTime, N = [];
    var out = gain(0);                                    // toplam en fazla 0.05
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.05, t + 0.6);
    out.connect(ctx.destination);
    var o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g1 = gain(0.4), g2 = gain(0.4);
    o1.frequency.value = 48; o2.frequency.value = 50.5;
    o1.connect(g1); o2.connect(g2); g1.connect(out); g2.connect(out);
    var nz = ctx.createBufferSource(); nz.buffer = getNoise(); nz.loop = true;
    var nf = biquad('lowpass', 420, 0.5), ng = gain(0.2);
    nz.connect(nf); nf.connect(ng); ng.connect(out);
    [o1, o2, nz].forEach(function (s) { s.start(t); });
    N.push(o1, o2, nz, g1, g2, nf, ng, out);
    drone = { nodes: N, out: out };
  }
  /** fade: ms cinsinden sönme (doğal bitişte 900, Durdur'da çok kısa) */
  function droneOff(fade) {
    if (!drone) return;
    var d = drone; drone = null;
    fadeOut(d, fade);
  }
  function fadeOut(d, fade) {
    var t = ctx.currentTime, sec = Math.max(0.03, (fade || 0) / 1000);
    try { d.out.gain.cancelScheduledValues(t); d.out.gain.setValueAtTime(d.out.gain.value, t); d.out.gain.linearRampToValueAtTime(0, t + sec); } catch (e) { /* yoksay */ }
    if (fading.indexOf(d) < 0) fading.push(d);
    clearTimeout(d.timer);
    d.timer = setTimeout(function () { kill(d.nodes); fading.splice(fading.indexOf(d), 1); idle(); }, sec * 1000 + 40);
  }

  function stopAll() {
    stopFile();
    if (drone) droneOff(30);
    fading.slice().forEach(function (d) { fadeOut(d, 30); });   // sönmekte olan katman da hemen susar
  }

  CX.calFx = {
    supported: !!AC,
    unlock: unlock,
    ready: ready,
    playFile: playFile,
    droneOn: droneOn,
    droneOff: droneOff,
    stopAll: stopAll
  };
})();
