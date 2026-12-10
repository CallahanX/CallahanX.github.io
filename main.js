/* ==========================================================
   CALLAHAN PORTFOLYO v3 - main.js
   Doğukan Özkan | Vanilla JS (ES6+)
   Modüller: konsol imzası, nav, saat, reveal+scramble, spotlight,
   tilt, kod yağmuru, yazı efekti, ses motoru (Web Audio),
   siber optik lens, terminal, komut paleti, Firebase formu
   ========================================================== */

/* ----------------------------------------------------------
   FIREBASE REALTIME DATABASE (skorlar + mesajlar)
   Sonunda "/" olmasın. Boş/yanlış bırakırsan skorlar tarayıcıda
   (localStorage) tutulur, mesaj formu hata verir.
   ---------------------------------------------------------- */
const FIREBASE_DB_URL = "https://calllahan-default-rtdb.europe-west1.firebasedatabase.app";

(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const rand = (a, b) => Math.random() * (b - a) + a;
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const GH_USER = 'CallahanX';
  const EMAIL = 'dknozkn@gmail.com';
  const GITHUB_URL = 'https://github.com/CallahanX';
  const LINKEDIN_URL = 'https://www.linkedin.com/in/do%C4%9Fukan-%C3%B6zkan-a53174336';

  const App = { term: null };      // paletin terminale erişimi için
  const mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

  /* ----------------------------------------------------------
     0. ORTAK VERİ + AĞ YARDIMCILARI
     ---------------------------------------------------------- */
  const DATA = {
    projeler: [
      { ad: 'Görme Engelliler İçin Akıllı Baston (TÜBİTAK 2209-A)', aciklama: 'ESP32, lazer mesafe sensörü ve Bluetooth ses modülü tabanlı baston [Geliştirme Aşamasında]' },
      { ad: 'CallahanOS Interactive Web & Terminal', aciklama: 'Vanilla JS, Canvas, Web Audio API ve Firebase liderlik tablosu [Canlı]' },
      { ad: 'Sistem, C & Bulut Lab', aciklama: 'C algoritmaları, Ubuntu CLI bash scriptleri, AWS (EC2, S3) pratikleri' }
    ],
    yetenekler: {
      'Diller': 'C, HTML5, CSS3, JavaScript',
      'Bulut & Sistem': 'Linux (Ubuntu CLI), AWS (EC2, S3)',
      'Araçlar': 'Git & GitHub'
    },
    sertifikalar: [
      '2027 Türkiye Siber Vatan Programı',
      'Türk Dünyası Genç Turizm Elçileri ve Kültürel Diplomasi Akademisi (100 saat)',
      'KOSGEB Geleneksel ve İleri Girişimcilik Eğitimi Sertifikaları'
    ],
    egitim: [
      'OSTİM Teknik Üniversitesi - Bilgisayar Programcılığı (1. Sınıf)',
      'OSTİM Şehit Alper Zor MTAL - Elektrik-Elektronik / Haberleşme Teknolojisi'
    ],
    iletisim: [
      ['LinkedIn', 'linkedin.com/in/doğukan-özkan-a53174336'],
      ['GitHub', 'github.com/CallahanX'],
      ['E-posta', EMAIL]
    ],
    // GitHub API erişilemezse / tek repo dönerse gösterilen yerel özetler
    yerelRepolar: [
      { ad: 'portfolio (CallahanOS)', dil: 'JavaScript', aciklama: 'Bu site: terminal, optik lens, Web Audio, Firebase.' },
      { ad: 'akilli-baston', dil: 'C/C++ (ESP32)', aciklama: 'TÜBİTAK 2209-A, geliştirme aşamasında.' },
      { ad: 'sistem-c-bulut-lab', dil: 'C / Bash', aciklama: 'C algoritmaları, bash scriptleri, AWS EC2 & S3 notları.' }
    ]
  };

  const cloudOn = () => typeof FIREBASE_DB_URL === 'string' && /^https:\/\//.test(FIREBASE_DB_URL);
  const dbBase = () => FIREBASE_DB_URL.replace(/\/+$/, '');

  async function fetchJSON(url, opts, timeout = 8000) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeout);
    try {
      const r = await fetch(url, Object.assign({}, opts, { signal: ctrl.signal }));
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally { clearTimeout(t); }
  }

  let toastTimer = 0;
  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }
  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e2) { /* yoksay */ }
      ta.remove();
    }
    toast((label || 'Metin') + ' kopyalandı');
  }

  /* ----------------------------------------------------------
     1. KONSOL EASTER EGG (F12)
     ---------------------------------------------------------- */
  function consoleSignature() {
    const art = String.raw`
  ____    _    _     _        _    _   _    _    _   _
 / ___|  / \  | |   | |      / \  | | | |  / \  | \ | |
| |     / _ \ | |   | |     / _ \ | |_| | / _ \ |  \| |
| |___ / ___ \| |___| |___ / ___ \|  _  |/ ___ \| |\  |
 \____/_/   \_\_____|_____/_/   \_\_| |_/_/   \_\_| \_|
`;
    console.log('%c' + art, 'color:#FF1E42;font-family:monospace;font-weight:bold;');
    console.log('%c> SYSTEM.ONLINE', 'color:#00F0FF;font-family:monospace;font-size:14px;font-weight:bold;');
    console.log('%cDoğukan Özkan (Callahan) %c| Web & Bulut (AWS) Geliştirici Adayı',
      'color:#fff;background:#E60023;padding:3px 8px;font-family:monospace;font-weight:bold;',
      'color:#00F0FF;font-family:monospace;');
    console.log('%cKonsolu açtığına göre kodu merak ediyorsun. Bu iyi bir işaret. 😉\nconst callahan = true;',
      'color:#8b8e9a;font-family:monospace;');
  }

  /* ----------------------------------------------------------
     2. NAV, YIL, SAAT
     ---------------------------------------------------------- */
  function initNav() {
    const toggle = $('#nav-toggle');
    const links = $('#nav-links');
    if (toggle && links) {
      const close = () => {
        links.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.textContent = '☰';
      };
      toggle.addEventListener('click', () => {
        const open = links.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(open));
        toggle.textContent = open ? '✕' : '☰';
      });
      links.addEventListener('click', e => { if (e.target.closest('a')) close(); });
    }
    const anchors = $$('.nav-links a[href^="#"]');
    const targets = anchors.map(a => $(a.getAttribute('href'))).filter(Boolean);
    if (anchors.length && targets.length && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(en => {
          if (en.isIntersecting) {
            anchors.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id));
          }
        });
      }, { rootMargin: '-40% 0px -55% 0px' });
      targets.forEach(t => io.observe(t));
    }
    const openBtn = $('#open-palette');
    if (openBtn) openBtn.addEventListener('click', () => Palette.open());
  }

  function initYear() {
    const y = $('#year');
    if (y) y.textContent = new Date().getFullYear();
  }

  function initClock() {
    const el = $('#clock');
    if (!el) return;
    const fmt = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    const tick = () => { el.textContent = fmt.format(new Date()); };
    tick();
    setInterval(tick, 1000);
  }

  /* ----------------------------------------------------------
     3. TEXT SCRAMBLE + REVEAL
     ---------------------------------------------------------- */
  const GLYPHS = '01/#$%&';
  const origText = new WeakMap();

  function scramble(el) {
    if (!el) return;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) {
      if (n.nodeValue.trim()) nodes.push(n);
    }
    nodes.forEach(t => { if (!origText.has(t)) origText.set(t, t.nodeValue); });
    const restore = () => nodes.forEach(t => { t.nodeValue = origText.get(t); });
    if (reduceMotion) { restore(); return; }
    if (el._scr) cancelAnimationFrame(el._scr);
    const total = nodes.reduce((s, t) => s + origText.get(t).length, 0);
    const start = performance.now();
    const dur = clamp(total * 32, 500, 1100);
    const step = now => {
      const t = clamp((now - start) / dur, 0, 1);
      const reveal = Math.floor(t * total);
      let idx = 0;
      nodes.forEach(node => {
        let out = '';
        for (const ch of origText.get(node)) {
          out += (idx < reveal || /\s/.test(ch)) ? ch : pick(GLYPHS);
          idx++;
        }
        node.nodeValue = out;
      });
      if (t < 1) el._scr = requestAnimationFrame(step);
      else restore();
    };
    el._scr = requestAnimationFrame(step);
  }

  function initReveal() {
    const items = $$('.reveal');
    if (!items.length) return;
    if (!('IntersectionObserver' in window) || reduceMotion) {
      items.forEach(i => i.classList.add('visible'));
      return;
    }
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add('visible');
          $$('[data-scramble]', en.target).forEach(scramble);
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach(i => io.observe(i));
  }

  /* ----------------------------------------------------------
     4. SPOTLIGHT BORDER + 3D TILT
     ---------------------------------------------------------- */
  function initFX() {
    const cards = $$('.card');
    let raf = 0, px = 0, py = 0;
    document.addEventListener('pointermove', e => {
      px = e.clientX;
      py = e.clientY;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const rects = cards.map(c => c.getBoundingClientRect());   // önce oku
        cards.forEach((c, i) => {                                  // sonra yaz
          c.style.setProperty('--mx', (px - rects[i].left) + 'px');
          c.style.setProperty('--my', (py - rects[i].top) + 'px');
        });
      });
    }, { passive: true });

    if (reduceMotion || !window.matchMedia('(hover: hover)').matches) return;
    $$('.tilt').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  }

  /* ----------------------------------------------------------
     5. HUD: FARE KOORDİNATLARI
     ---------------------------------------------------------- */
  function initHUD() {
    const hx = $('#hud-x');
    const hy = $('#hud-y');
    const update = (x, y) => {
      mouse.x = x;
      mouse.y = y;
      if (hx) hx.textContent = String(Math.round(x)).padStart(4, '0');
      if (hy) hy.textContent = String(Math.round(y)).padStart(4, '0');
    };
    window.addEventListener('pointermove', e => update(e.clientX, e.clientY), { passive: true });
    window.addEventListener('touchmove', e => {
      const t = e.touches[0];
      if (t) update(t.clientX, t.clientY);
    }, { passive: true });
    update(mouse.x, mouse.y);
  }

  /* ----------------------------------------------------------
     6. KOD YAĞMURU (düşük opaklık, okunabilirliği bozmaz)
     ---------------------------------------------------------- */
  function initCodeRain() {
    const canvas = $('#code-rain');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const SNIPPETS = [
      '<h1>', '</div>', '#include <stdio.h>', 'aws s3 sync', 'sudo apt update',
      'const callahan = true;', '<html>', '0x00F0FF', '</body>', '<section>',
      'int main(void) {', 'return 0;', 'git commit -m "init"', 'ssh -i key.pem ec2-user',
      'aws ec2 describe-instances', 'chmod 755 deploy.sh', 'let eye = "open";',
      'display: grid;', 'addEventListener', 'printf("Merhaba");',
      'IAM::Role', 'git push origin main', 'ls -la /var/www', '#!/bin/bash'
    ];
    const COLORS = ['#E60023', '#FF1E42', '#00F0FF'];
    let w = 0, h = 0, drops = [], rafId = 0;

    function newDrop(initial) {
      const size = pick([12, 13, 14]);
      const lines = Math.floor(rand(3, 6));
      return {
        x: rand(0, Math.max(w - 160, 10)),
        y: initial ? rand(-h * 0.2, h) : -lines * size * 1.6 - rand(0, 200),
        speed: rand(0.3, 1.0),
        size,
        color: pick(COLORS),
        lines: Array.from({ length: lines }, () => pick(SNIPPETS))
      };
    }
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drops = Array.from({ length: clamp(Math.floor(w / 90), 6, 18) }, () => newDrop(true));
    }
    function draw() {
      ctx.clearRect(0, 0, w, h);
      for (const d of drops) {
        const lh = d.size * 1.6;
        ctx.font = `${d.size}px "JetBrains Mono", monospace`;
        ctx.textBaseline = 'top';
        d.lines.forEach((txt, i) => {
          const isHead = i === d.lines.length - 1;
          ctx.globalAlpha = isHead ? 1 : 0.25 + ((i + 1) / d.lines.length) * 0.5;
          ctx.fillStyle = isHead ? '#ffffff' : d.color;
          ctx.fillText(txt, d.x, d.y + i * lh);
        });
        ctx.globalAlpha = 1;
        if (!reduceMotion) d.y += d.speed;
        if (d.y > h + 20) Object.assign(d, newDrop(false));
      }
    }
    function loop() {
      rafId = 0;
      draw();
      if (!document.hidden && !reduceMotion) rafId = requestAnimationFrame(loop);
    }
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !rafId && !reduceMotion) rafId = requestAnimationFrame(loop); });
    resize();
    if (reduceMotion) draw(); else rafId = requestAnimationFrame(loop);
  }

  /* ----------------------------------------------------------
     7. YAZI MAKİNESİ (Hero)
     ---------------------------------------------------------- */
  function initTyping() {
    const el = $('#typing-text');
    if (!el) return;
    const phrases = [
      'Bilgisayar Programcılığı Öğrencisi',
      'Web & Bulut (AWS) Geliştirici Adayı',
      'Computer Programming Student',
      'const callahan = true;'
    ];
    if (reduceMotion) { el.textContent = phrases[0]; return; }
    let p = 0, c = 0, deleting = false;
    function step() {
      const text = phrases[p];
      el.textContent = text.slice(0, c);
      let delay = deleting ? 28 : 65;
      if (!deleting && c === text.length) { deleting = true; delay = 1600; }
      else if (deleting && c === 0) { deleting = false; p = (p + 1) % phrases.length; delay = 400; }
      c += deleting ? -1 : 1;
      setTimeout(step, delay);
    }
    step();
  }

  /* ----------------------------------------------------------
     8. SES MOTORU (Web Audio API: müzik analizi + sentetik efektler)
     ---------------------------------------------------------- */
  const Sound = {
    TRACKS: [1, 2, 3, 4].map(i => `music/track${i}.mp3`),
    ctx: null, master: null, analyser: null, freq: null,
    el: null, hasSource: false,
    current: 0, playing: false, muted: false, sfxOn: false, silent: 0,
    say() {},            // terminal, mesaj yazdırmak için üzerine yazar
    _lv: { bass: 0, bars: new Array(8).fill(0) },

    ensure() {
      if (this.ctx) return true;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 1;
        this.master.connect(this.ctx.destination);
        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 256;
        this.analyser.smoothingTimeConstant = 0.78;
        this.freq = new Uint8Array(this.analyser.frequencyBinCount);
        this.analyser.connect(this.master);
        return true;
      } catch (e) { this.ctx = null; return false; }
    },
    resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },

    setMuted(m) {
      this.muted = m;
      if (this.master) this.master.gain.value = m ? 0 : 1;
      if (this.el && !this.hasSource) this.el.muted = m;
      const btn = $('#mute-btn');
      if (btn) {
        btn.setAttribute('aria-pressed', String(m));
        btn.setAttribute('aria-label', m ? 'Sesi aç' : 'Sesi kapat');
      }
    },
    toggleMute() { this.setMuted(!this.muted); toast(this.muted ? 'Ses kapalı' : 'Ses açık'); },

    /* ---- Müzik ---- */
    _wire() {
      if (this.el) return;
      const a = new Audio();
      a.preload = 'auto';
      a.addEventListener('playing', () => { this.playing = true; this.say(`[Çalıyor]: Track ${this.current + 1}`, 'ok'); Eye.refreshStatus(); });
      a.addEventListener('pause', () => { this.playing = false; Eye.refreshStatus(); });
      a.addEventListener('ended', () => { this.playing = false; this.say(`[Bitti]: Track ${this.current + 1}`, 'dim'); this.play((this.current + 1) % this.TRACKS.length); });
      a.addEventListener('error', () => {
        this.playing = false;
        this.say(`Ses dosyası bulunamadı (${this.TRACKS[this.current]} kontrol edin)`, 'err');
        Eye.refreshStatus();
      });
      this.el = a;
    },
    play(i) {
      this.ensure();
      this.resume();
      this._wire();
      // file:// altında medya kaynağı "cross-origin" sayılır ve sessize düşer; bu yüzden bağlanmaz.
      if (this.ctx && !this.hasSource && location.protocol !== 'file:') {
        try {
          const src = this.ctx.createMediaElementSource(this.el);
          src.connect(this.analyser);
          this.hasSource = true;
        } catch (e) { /* element doğrudan çalar */ }
      }
      this.el.muted = this.hasSource ? false : this.muted;
      this.current = i;
      this.silent = 0;
      this.el.src = this.TRACKS[i];
      const p = this.el.play();
      if (p && p.catch) {
        p.catch(err => {
          if (err && err.name === 'NotAllowedError') this.say('Tarayıcı sesi engelledi. Sayfaya bir kez tıklayıp tekrar dene.', 'err');
        });
      }
    },
    resumeOrPlay() {
      if (this.el && this.el.src && this.el.paused) { this.resume(); this.el.play().catch(() => {}); }
      else this.play(this.current);
    },
    pause() { if (this.el && !this.el.paused) { this.el.pause(); return true; } return false; },
    stop() {
      if (!this.el || (!this.playing && this.el.paused && this.el.currentTime === 0)) return false;
      this.el.pause();
      this.el.currentTime = 0;
      this.playing = false;
      Eye.refreshStatus();
      return true;
    },

    /* ---- Analiz: bas enerjisi + 8 bantlık spektrum ---- */
    sample(now) {
      const out = this._lv;
      if (!this.playing) {
        out.bass *= 0.9;
        if (out.bass < 0.01) out.bass = 0;
        for (let i = 0; i < 8; i++) out.bars[i] *= 0.88;
        return out;
      }
      let real = false;
      let bass = 0;
      const bars = out.bars;
      if (this.analyser && this.hasSource) {
        this.analyser.getByteFrequencyData(this.freq);
        let sum = 0;
        for (let i = 0; i < this.freq.length; i++) sum += this.freq[i];
        if (sum > 0) {
          real = true;
          this.silent = 0;
          let b = 0;
          for (let i = 1; i <= 5; i++) b += this.freq[i];
          bass = Math.pow(b / 5 / 255, 1.4);
          for (let i = 0; i < 8; i++) {
            let s = 0;
            for (let j = 0; j < 8; j++) s += this.freq[i * 8 + j];
            bars[i] += (s / 8 / 255 - bars[i]) * 0.5;
          }
        } else this.silent++;
      }
      if (!real && (!this.hasSource || this.silent > 45)) {
        // Yedek: analiz erişilemiyorsa (ör. file://) sentetik nabız
        const t = now / 1000;
        const phase = (t * 2) % 1;
        bass = 0.2 + 0.7 * Math.exp(-phase * 5);
        for (let i = 0; i < 8; i++) bars[i] += ((0.2 + 0.6 * Math.abs(Math.sin(t * 3 + i * 1.3))) * (0.6 + bass * 0.5) - bars[i]) * 0.3;
      }
      out.bass += (bass - out.bass) * 0.5;
      return out;
    },

    /* ---- Sentetik efektler (harici dosya yok) ---- */
    tone(freq, dur = 0.04, type = 'square', gain = 0.04, force = false) {
      if (!force && !this.sfxOn) return;
      if (!this.ensure()) return;
      this.resume();
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + dur + 0.02);
    },
    shutter() {
      this.tone(1400, 0.03, 'square', 0.05, true);
      setTimeout(() => this.tone(520, 0.06, 'triangle', 0.05, true), 90);
    },
    siren() {
      if (!this.ensure()) return;
      this.resume();
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      for (let i = 0; i < 6; i++) o.frequency.setValueAtTime(i % 2 ? 880 : 620, t + i * 0.23);
      g.gain.setValueAtTime(0.05, t);
      g.gain.linearRampToValueAtTime(0.0001, t + 1.4);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + 1.45);
    }
  };

  /* ----------------------------------------------------------
     9. SİBER OPTİK LENS (yay fiziği, diyafram, ses senkronu, modlar)
     ---------------------------------------------------------- */
  const Eye = {
    card: null, statusEl: null, mode: 'normal',
    lock: 0, blinkUntil: 0, shutter: 0, codeTimer: 0, _rndCode: null,

    refreshStatus() {
      if (!this.statusEl) return;
      let s = 'TRACKING';
      if (this.mode === 'hack') s = 'INTRUSION DETECTED';
      else if (this.mode === 'matrix') s = 'MATRIX LINK';
      else if (Sound.playing) s = 'AUDIO SYNC';
      this.statusEl.textContent = s;
    },
    setMode(m) {
      if (!this.card) return;
      this.mode = m;
      this.card.classList.toggle('mode-matrix', m === 'matrix');
      this.card.classList.toggle('mode-hack', m === 'hack');
      this.lock = m === 'hack' ? 0.55 : 0;
      clearInterval(this.codeTimer);
      if (m === 'matrix' && this._rndCode) this.codeTimer = setInterval(this._rndCode, 90);
      this.refreshStatus();
    },
    blink(ms = 150) { this.blinkUntil = performance.now() + ms; },
    glitch() {
      if (!this.card) return;
      this.card.classList.remove('glitch-hit');
      void this.card.offsetWidth;
      this.card.classList.add('glitch-hit');
      setTimeout(() => this.card.classList.remove('glitch-hit'), 600);
    }
  };

  function initEye() {
    const svg = $('#cyber-eye');
    const card = $('#optik');
    const iris = $('#iris');
    if (!svg || !card || !iris) return;
    Eye.card = card;
    Eye.statusEl = $('#eye-status');

    const pupil = $('#pupil');
    const halo = $('#iris-halo');
    const bladesG = $('#eye-blades');
    const ticksG = $('#eye-ticks');
    const fibersG = $('#iris-fibers');
    const codeG = $('#pupil-code');
    const bars = $$('#spectrum i');
    const NS = 'http://www.w3.org/2000/svg';
    const mk = (tag, attrs) => {
      const e = document.createElementNS(NS, tag);
      Object.keys(attrs).forEach(k => e.setAttribute(k, attrs[k]));
      return e;
    };
    const polar = (r, deg) => {
      const a = deg * Math.PI / 180;
      return [120 + Math.sin(a) * r, 120 - Math.cos(a) * r];
    };

    // Derece çizgileri
    for (let i = 0; i < 72; i++) {
      const major = i % 6 === 0;
      const [x1, y1] = polar(major ? 100 : 103, i * 5);
      const [x2, y2] = polar(108, i * 5);
      ticksG.appendChild(mk('line', {
        x1: x1.toFixed(2), y1: y1.toFixed(2), x2: x2.toFixed(2), y2: y2.toFixed(2),
        class: 'e-stroke', 'stroke-width': major ? 1.4 : 0.7, opacity: major ? 0.9 : 0.45
      }));
    }
    // Iris lifleri
    for (let i = 0; i < 28; i++) {
      const [x1, y1] = polar(17, i * (360 / 28));
      const [x2, y2] = polar(29, i * (360 / 28) + 3);
      fibersG.appendChild(mk('line', {
        x1: x1.toFixed(2), y1: y1.toFixed(2), x2: x2.toFixed(2), y2: y2.toFixed(2),
        class: 'e-stroke', 'stroke-width': 0.7, opacity: 0.5
      }));
    }
    // Diyafram kanatçıkları
    const blades = [];
    for (let i = 0; i < 6; i++) {
      const g = mk('g', {});
      g.appendChild(mk('polygon', { points: '92,54 148,54 140,76 100,76', class: 'blade' }));
      g.appendChild(mk('circle', { cx: 120, cy: 62, r: 1.6, class: 'blade-dot' }));
      bladesG.appendChild(g);
      blades.push(g);
    }
    // Göz bebeği içi kod akışı (matrix modu)
    const codeText = mk('text', { x: 120, y: 98, 'text-anchor': 'middle', 'font-size': 7, 'font-family': 'monospace', class: 'e-fill' });
    const spans = [];
    for (let i = 0; i < 9; i++) {
      const ts = mk('tspan', { x: 120, dy: 7 });
      codeText.appendChild(ts);
      spans.push(ts);
    }
    codeG.appendChild(codeText);
    Eye._rndCode = () => spans.forEach(ts => { ts.textContent = Array.from({ length: 3 }, () => pick('01')).join(' '); });
    Eye._rndCode();

    // Yay fiziği
    const MAX = 11;
    const REACH = 260;
    const pos = { x: 0, y: 0 };
    const vel = { x: 0, y: 0 };
    const STIFFNESS = 0.14;
    const DAMPING = 0.72;
    const PUPIL_EXTRA = 0.12;
    let onScreen = true;
    let lastSh = -1;

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => { onScreen = es[0].isIntersecting; }).observe(card);
    }

    function frame(now) {
      requestAnimationFrame(frame);
      if (!onScreen || document.hidden) return;

      const r = svg.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const tx = clamp((mouse.x - cx) / REACH, -1, 1) * MAX;
      const ty = clamp((mouse.y - cy) / REACH, -1, 1) * MAX;
      vel.x += (tx - pos.x) * STIFFNESS;
      vel.y += (ty - pos.y) * STIFFNESS;
      vel.x *= DAMPING;
      vel.y *= DAMPING;
      pos.x += vel.x;
      pos.y += vel.y;
      const m = Math.hypot(pos.x / MAX, pos.y / MAX);
      if (m > 1) { pos.x /= m; pos.y /= m; }

      // Ses analizi: iris çapı, parlaklık, spektrum
      const lv = Sound.sample(now);
      const s = 1 + lv.bass * 0.22;
      iris.setAttribute('transform', `translate(${pos.x.toFixed(2)} ${pos.y.toFixed(2)}) translate(120 120) scale(${s.toFixed(3)}) translate(-120 -120)`);
      if (pupil) pupil.setAttribute('transform', `translate(${(pos.x * PUPIL_EXTRA).toFixed(2)} ${(pos.y * PUPIL_EXTRA).toFixed(2)})`);
      if (halo) halo.setAttribute('opacity', (0.15 + lv.bass * 0.7).toFixed(2));
      for (let i = 0; i < bars.length; i++) bars[i].style.height = Math.round(12 + clamp(lv.bars[i], 0, 1) * 88) + '%';

      // Diyafram (deklanşör / hack kilidi)
      const target = Eye.lock || (now < Eye.blinkUntil ? 1 : 0);
      Eye.shutter += (target - Eye.shutter) * 0.38;
      if (Math.abs(Eye.shutter - lastSh) > 0.003) {
        lastSh = Eye.shutter;
        const d = (Eye.shutter * 40).toFixed(2);
        blades.forEach((g, i) => g.setAttribute('transform', `rotate(${i * 60} 120 120) translate(0 ${d})`));
      }
    }
    requestAnimationFrame(frame);

    // Rastgele göz kırpma
    function scheduleBlink() {
      setTimeout(() => {
        if (Eye.mode !== 'hack') Eye.blink(140);
        if (Math.random() < 0.25) setTimeout(() => { if (Eye.mode !== 'hack') Eye.blink(140); }, 300);
        scheduleBlink();
      }, rand(2600, 5600));
    }
    if (!reduceMotion) scheduleBlink();

    // Tıklama: deklanşör
    const btn = $('#eye-btn');
    if (btn) btn.addEventListener('click', () => {
      Eye.blink(240);
      Sound.shutter();
    });
    Eye.refreshStatus();
  }

  /* ----------------------------------------------------------
     10. MİNİ TERMİNAL
     ---------------------------------------------------------- */
  function initTerminal() {
    const body = $('#term-body');
    const out = $('#term-output');
    const input = $('#term-input');
    const ps1 = $('.ps1', body || document);
    const inputRow = $('.term-input-row', body || document);
    if (!body || !out || !input || !ps1 || !inputRow) return;

    const PS1_HTML = ps1.innerHTML;
    const history = [];
    let hIndex = 0;
    let mode = 'normal';   // normal | guess | snake | typing | nick | matrix | htop
    let busy = false;

    /* ---------- Yardımcılar ---------- */
    function print(text = '', cls = '') {
      const line = document.createElement('div');
      line.className = 'term-line' + (cls ? ' ' + cls : '');
      line.textContent = text;
      out.appendChild(line);
      return line;
    }
    const printLines = (lines, cls = '') => lines.forEach(l => print(l, cls));
    function scrollDown() { body.scrollTop = body.scrollHeight; }
    function echo(label, text) {
      const line = print('', 'cmd');
      const p = document.createElement('span');
      p.className = 'p';
      p.textContent = label + ' ';
      line.appendChild(p);
      line.appendChild(document.createTextNode(text));
    }
    function setMode(m, label) {
      mode = m;
      if (label) ps1.textContent = label; else ps1.innerHTML = PS1_HTML;
      input.removeAttribute('maxlength');
      input.classList.remove('bad');
      if (m === 'nick') input.maxLength = 12;
    }
    function printSeq(lines, delay, done) {
      busy = true;
      let i = 0;
      const next = () => {
        if (i >= lines.length) { busy = false; if (done) done(); scrollDown(); return; }
        const [txt, cls] = lines[i++];
        print(txt, cls);
        scrollDown();
        setTimeout(next, delay);
      };
      next();
    }
    const isCmdExit = t => ['cikis', 'çıkış', 'q', 'exit'].includes(t.trim().toLowerCase());
    function hideInput() { inputRow.style.display = 'none'; input.blur(); }
    function showInput() { inputRow.style.display = ''; }

    Sound.say = (t, c) => { print(t, c); scrollDown(); };

    /* ---------- Sanal dosya sistemi ---------- */
    const FILES = {
      'ozgecmis.txt': [
        '=== OZGECMIS ===',
        'Ad          : Doğukan Özkan (Callahan)',
        'Unvan       : Bilgisayar Programcılığı Öğrencisi | Web & Bulut (AWS) Geliştirici Adayı',
        'Üniversite  : OSTİM Teknik Üniversitesi - Bilgisayar Programcılığı (1. Sınıf)',
        'Lise        : OSTİM Şehit Alper Zor MTAL - Elektrik-Elektronik / Haberleşme Teknolojisi',
        'Program     : 2027 Türkiye Siber Vatan Programı',
        'Proje       : Görme Engelliler İçin Akıllı Baston (TÜBİTAK 2209-A)',
        'Felsefe     : Teoride kalma, ellerini kodla kirlet.'
      ],
      'hedefler.log': [
        '[INFO] Hedefler yükleniyor...',
        '[GOAL] Web ve bulut (AWS) geliştirici olmak',
        '[WIP ] Akıllı Baston prototipini ESP32 ile geliştirmek',
        '[TODO] AWS (EC2, S3) üzerinde gerçek projeler yayınlamak',
        '[TODO] 2027 Siber Vatan Programı için hazırlanmak',
        '[INFO] Durum: öğrenmeye ve üretmeye devam ediyor.'
      ],
      'sistem_bilgisi.sh': [
        '#!/bin/bash',
        '# sistem_bilgisi.sh - Callahan sanal sistem raporu',
        'echo "Kullanıcı : callahan"',
        'echo "Diller    : C, HTML5, CSS3, JavaScript"',
        'echo "Bulut     : AWS (EC2, S3)"',
        'echo "Kahve     : kritik seviyede"',
        'echo "Bug       : 0 (henüz bakmadım)"',
        'exit 0'
      ],
      'gizli_not.txt': [
        '*** GİZLİ NOT ***',
        'Tebrikler, gizli dosyayı buldun! 🕵️',
        'Buraya kadar geldiysen merak eden, kurcalayan biri olduğunu biliyorum. İyi geliştiriciler böyle olur.',
        'Ödül: Bir kahve ısmarlama hakkı. LinkedIn veya e-posta ile ulaş, "gizli_not" de, hakkını kullan. ☕',
        'Bonus: F12 ile konsolu da açtın mı? Orada da bir imza bırakmıştım.',
        'P.S. "sudo rm -rf /" yazma. Denedim, yaramadı.'
      ]
    };

    /* ---------- neofetch ---------- */
    const NF_ART = [
      '       .-""""""""""-.       ',
      '    .-\'   .--------.   \'-.    ',
      '  .\'     /   .--.   \\     \'.  ',
      ' <      |   ( () )   |      > ',
      '  \'.     \\   \'--\'   /     .\'  ',
      '    \'-.   \'--------\'   .-\'    ',
      '       \'-..........-\'       '
    ];
    function artFragment(art) {
      const frag = document.createDocumentFragment();
      art.forEach(line => {
        let buf = '', cur = null;
        const flush = () => {
          if (!buf) return;
          const s = document.createElement('span');
          s.className = cur;
          s.textContent = buf;
          frag.appendChild(s);
          buf = '';
        };
        for (const ch of line) {
          const c = '()O@'.includes(ch) ? 'u' : 'p';
          if (c !== cur) { flush(); cur = c; }
          buf += ch;
        }
        flush();
        frag.appendChild(document.createTextNode('\n'));
      });
      return frag;
    }
    function neofetch() {
      const wrap = document.createElement('div');
      wrap.className = 'term-line neofetch';
      const art = document.createElement('pre');
      art.className = 'nf-art';
      art.appendChild(artFragment(NF_ART));
      const info = document.createElement('div');
      info.className = 'nf-info';
      const title = document.createElement('div');
      title.className = 'nf-title';
      title.textContent = 'callahan@portfolio';
      const sep = document.createElement('div');
      sep.className = 'nf-sep';
      sep.textContent = '------------------';
      info.appendChild(title);
      info.appendChild(sep);
      [
        ['OS', 'CallahanOS v3.0'],
        ['Host', 'OSTİM Teknik BTMYO'],
        ['Kernel', 'C / Linux / AWS'],
        ['Shell', 'callahan-sh'],
        ['Audio', Sound.sfxOn ? 'Web Audio (sfx: on)' : 'Web Audio (sfx: off)'],
        ['Uptime', 'Aktif']
      ].forEach(([k, v]) => {
        const d = document.createElement('div');
        const ks = document.createElement('span');
        ks.className = 'nf-k';
        ks.textContent = k + ': ';
        const vs = document.createElement('span');
        vs.className = 'nf-v';
        vs.textContent = v;
        d.appendChild(ks);
        d.appendChild(vs);
        info.appendChild(d);
      });
      const colors = document.createElement('div');
      colors.className = 'nf-colors';
      ['#E60023', '#FF1E42', '#00F0FF', '#19c37d', '#ffb020', '#ffffff'].forEach(c => {
        const b = document.createElement('span');
        b.style.background = c;
        colors.appendChild(b);
      });
      info.appendChild(colors);
      wrap.appendChild(art);
      wrap.appendChild(info);
      out.appendChild(wrap);
    }

    /* ---------- matrix (6 sn, göz de neon yeşile kilitlenir) ---------- */
    function matrix() {
      mode = 'matrix';
      busy = true;
      input.disabled = true;
      hideInput();
      Eye.setMode('matrix');
      const cv = document.createElement('canvas');
      cv.className = 'term-matrix';
      out.appendChild(cv);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = Math.max(out.clientWidth, 200);
      const cssH = 220;
      cv.width = cssW * dpr;
      cv.height = cssH * dpr;
      const ctx = cv.getContext('2d');
      ctx.scale(dpr, dpr);
      const fs = 14;
      const cols = Math.floor(cssW / fs);
      const drops = Array.from({ length: cols }, () => Math.random() * -20);
      const chars = '01{}<>/;$#=+*ABCDEFx';
      ctx.fillStyle = '#07080b';
      ctx.fillRect(0, 0, cssW, cssH);
      scrollDown();
      const timer = setInterval(() => {
        ctx.fillStyle = 'rgba(7,8,11,.14)';
        ctx.fillRect(0, 0, cssW, cssH);
        ctx.font = fs + 'px "JetBrains Mono", monospace';
        for (let i = 0; i < cols; i++) {
          const x = i * fs;
          const y = drops[i] * fs;
          ctx.fillStyle = '#00FF9C';
          ctx.fillText(pick(chars), x, y - fs);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(pick(chars), x, y);
          if (y > cssH && Math.random() > 0.96) drops[i] = 0;
          drops[i] += 1;
        }
      }, 55);
      setTimeout(() => {
        clearInterval(timer);
        cv.remove();
        input.disabled = false;
        showInput();
        busy = false;
        setMode('normal');
        Eye.setMode('normal');
        print('[matrix] bağlantı kesildi. Normal moda dönüldü.', 'dim');
        input.focus();
        scrollDown();
      }, 6000);
    }

    /* ---------- hack ---------- */
    let alertTimer = null;
    function randomIP() {
      const oct = () => 1 + Math.floor(Math.random() * 254);
      let first;
      do { first = 11 + Math.floor(Math.random() * 213); } while (first === 127);
      return `${first}.${oct()}.${oct()}.${oct()}`;
    }
    function hackAlert() {
      const bar = n => '[' + '#'.repeat(n) + '.'.repeat(10 - n) + ']';
      clearTimeout(alertTimer);
      Eye.setMode('hack');
      Eye.glitch();
      Sound.siren();
      printSeq([
        ['[!] YETKİSİZ ERİŞİM GİRİŞİMİ TESPİT EDİLDİ!', 'err'],
        ['[!] IP adresiniz loglandı: ' + randomIP(), 'err'],
        ['[*] Nöbetçiye bildirim gönderiliyor... ' + bar(3), 'dim'],
        ['[*] Nöbetçiye bildirim gönderiliyor... ' + bar(7), 'dim'],
        ['[*] Nöbetçiye bildirim gönderiliyor... ' + bar(10) + ' SALDIRI BAŞLADI!', 'err'],
        ['[✔] Şaka lan şaka gül diye :)', 'ok']
      ], 1100, () => {
        alertTimer = setTimeout(() => Eye.setMode('normal'), 1500);
      });
    }

    /* ---------- Müzik ---------- */
    function musicList() {
      print('Müzik Çalar:', 'info');
      Sound.TRACKS.forEach((t, i) => print(`  [${i + 1}] Track ${i + 1}  (${t})`));
      print('Komutlar: play [1-4] · pause · stop · next · prev · music', 'dim');
    }

    /* ---------- Sayı tahmin oyunu ---------- */
    let secret = 0, tries = 0;
    function startGuess() {
      secret = 1 + Math.floor(Math.random() * 100);
      tries = 0;
      print('Sayı Tahmin Oyunu: 1 ile 100 arasında bir sayı tuttum. Bil bakalım!', 'info');
      print('Çıkmak için: cikis veya q', 'dim');
      setMode('guess', 'tahmin>');
    }
    function handleGuess(v) {
      if (isCmdExit(v)) {
        print(`Oyundan çıkıldı. Tuttuğum sayı ${secret} idi.`, 'dim');
        setMode('normal');
        return;
      }
      const t = v.trim();
      if (!/^\d+$/.test(t) || Number(t) < 1 || Number(t) > 100) {
        print('Lütfen 1 ile 100 arasında bir sayı gir.', 'err');
        return;
      }
      const n = Number(t);
      tries++;
      if (n < secret) print('Daha büyük ▲', 'info');
      else if (n > secret) print('Daha küçük ▼', 'info');
      else {
        print(`Tebrikler! ${tries} denemede bildin!`, 'ok');
        Sound.tone(880, 0.12, 'triangle', 0.05);
        setMode('normal');
      }
    }

    /* ---------- Snake ---------- */
    let snakeBest = 0;
    function startSnake() {
      const W = 26, H = 14;
      let snake, dir, nextDir, food, score, over, timer;
      const info = document.createElement('div');
      info.className = 'term-line info';
      const screen = document.createElement('pre');
      screen.className = 'term-screen';
      const quit = document.createElement('button');
      quit.type = 'button';
      quit.className = 'term-mini-btn';
      quit.textContent = 'Çık (Q)';
      out.appendChild(info);
      out.appendChild(screen);
      out.appendChild(quit);
      mode = 'snake';
      hideInput();

      function placeFood() {
        do {
          food = { x: Math.floor(Math.random() * W), y: Math.floor(Math.random() * H) };
        } while (snake.some(s => s.x === food.x && s.y === food.y));
      }
      function reset() {
        snake = [{ x: 8, y: 7 }, { x: 7, y: 7 }, { x: 6, y: 7 }];
        dir = { x: 1, y: 0 };
        nextDir = dir;
        score = 0;
        over = false;
        placeFood();
        draw();
        loop();
      }
      function draw() {
        const rows = ['<span class="sn-w">' + '#'.repeat(W + 2) + '</span>'];
        for (let y = 0; y < H; y++) {
          let row = '<span class="sn-w">#</span>';
          for (let x = 0; x < W; x++) {
            if (snake[0].x === x && snake[0].y === y) row += '<span class="sn-h">O</span>';
            else if (snake.some(s => s.x === x && s.y === y)) row += '<span class="sn-s">O</span>';
            else if (food.x === x && food.y === y) row += '<span class="sn-f">*</span>';
            else row += ' ';
          }
          rows.push(row + '<span class="sn-w">#</span>');
        }
        rows.push('<span class="sn-w">' + '#'.repeat(W + 2) + '</span>');
        screen.innerHTML = rows.join('\n');
        if (over) {
          info.className = 'term-line err';
          info.textContent = `OYUN BİTTİ!  Skor: ${score}  En yüksek: ${snakeBest}  —  R: yeniden, Q: çık`;
        } else {
          info.className = 'term-line info';
          info.textContent = `SKOR: ${score}   EN YÜKSEK: ${snakeBest}   [WASD / Ok tuşları]  [Q / ESC: çık]`;
        }
        scrollDown();
      }
      function tick() {
        dir = nextDir;
        const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
        const eating = head.x === food.x && head.y === food.y;
        const bodyCells = eating ? snake : snake.slice(0, -1);
        if (head.x < 0 || head.y < 0 || head.x >= W || head.y >= H || bodyCells.some(s => s.x === head.x && s.y === head.y)) {
          over = true;
          snakeBest = Math.max(snakeBest, score);
          Sound.tone(140, 0.25, 'sawtooth', 0.05);
          draw();
          return;
        }
        snake.unshift(head);
        if (eating) { score++; snakeBest = Math.max(snakeBest, score); Sound.tone(740, 0.05, 'square', 0.04); placeFood(); } else snake.pop();
        draw();
      }
      function loop() {
        clearTimeout(timer);
        if (over) return;
        tick();
        if (!over) timer = setTimeout(loop, Math.max(60, 140 - score * 4));
      }
      function exit() {
        clearTimeout(timer);
        document.removeEventListener('keydown', onKey, true);
        info.remove(); screen.remove(); quit.remove();
        showInput();
        setMode('normal');
        print(`Snake kapatıldı. Skor: ${score}  En yüksek: ${snakeBest}`, 'dim');
        input.focus();
        scrollDown();
      }
      function setDir(x, y) {
        if (over) return;
        if (x === -dir.x && y === -dir.y) return;
        nextDir = { x, y };
      }
      const KEYS = {
        arrowup: [0, -1], w: [0, -1],
        arrowdown: [0, 1], s: [0, 1],
        arrowleft: [-1, 0], a: [-1, 0],
        arrowright: [1, 0], d: [1, 0]
      };
      function onKey(e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const k = e.key.toLowerCase();
        if (hasOwn(KEYS, k)) { e.preventDefault(); setDir(...KEYS[k]); }
        else if (k === 'q' || k === 'escape') { e.preventDefault(); exit(); }
        else if ((k === 'r' || k === 'enter') && over) { e.preventDefault(); reset(); }
        else if (k === ' ') e.preventDefault();
      }
      document.addEventListener('keydown', onKey, true);
      quit.addEventListener('click', exit);

      let tx = 0, ty = 0;
      screen.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
      screen.addEventListener('touchend', e => {
        const dx = e.changedTouches[0].clientX - tx;
        const dy = e.changedTouches[0].clientY - ty;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) { if (over) reset(); return; }
        if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 1 : -1, 0); else setDir(0, dy > 0 ? 1 : -1);
      }, { passive: true });

      reset();
    }

    /* ---------- htop (simüle ASCII telemetri) ---------- */
    function startHtop() {
      mode = 'htop';
      hideInput();
      const info = document.createElement('div');
      info.className = 'term-line info';
      info.textContent = 'htop · AWS EC2 telemetrisi SİMÜLE EDİLMİŞTİR (gerçek sunucu verisi değil) · [Q / ESC: çık]';
      const screen = document.createElement('pre');
      screen.className = 'term-screen htop';
      const quit = document.createElement('button');
      quit.type = 'button';
      quit.className = 'term-mini-btn';
      quit.textContent = 'Çık (Q)';
      out.appendChild(info);
      out.appendChild(screen);
      out.appendChild(quit);

      const t0 = Date.now();
      const cpu = [0.2, 0.35, 0.15, 0.4];
      let mem = 0.38, netIn = 12, netOut = 3;
      const PROCS = [
        ['node', 'ec2-user'], ['nginx', 'www-data'], ['sshd', 'root'], ['aws-agent', 'root'],
        ['s3-sync', 'ec2-user'], ['bash', 'callahan'], ['cron', 'root'], ['systemd', 'root']
      ].map(([cmd, user], i) => ({ pid: 1000 + i * 137, cmd, user, cpu: rand(0, 8), mem: rand(0.2, 6) }));

      const bar = (v, w, label) => {
        const n = Math.round(clamp(v, 0, 1) * w);
        return '[' + '|'.repeat(n) + ' '.repeat(w - n) + ' ' + label + ']';
      };
      function render() {
        for (let i = 0; i < cpu.length; i++) cpu[i] = clamp(cpu[i] + rand(-0.12, 0.12), 0.03, 0.97);
        mem = clamp(mem + rand(-0.02, 0.02), 0.25, 0.8);
        netIn = clamp(netIn + rand(-4, 4), 1, 90);
        netOut = clamp(netOut + rand(-2, 2), 0.5, 40);
        PROCS.forEach(p => { p.cpu = clamp(p.cpu + rand(-2.5, 2.5), 0, 60); p.mem = clamp(p.mem + rand(-0.2, 0.2), 0.1, 12); });
        const up = Math.floor((Date.now() - t0) / 1000) + 86400 * 3 + 3600 * 7;
        const hh = String(Math.floor(up / 3600) % 24).padStart(2, '0');
        const mm = String(Math.floor(up / 60) % 60).padStart(2, '0');
        const ss = String(up % 60).padStart(2, '0');
        const lines = [
          ` callahan-ec2   t3.micro · eu-central-1 · up ${Math.floor(up / 86400)}d ${hh}:${mm}:${ss}`,
          ''
        ];
        cpu.forEach((c, i) => lines.push(` CPU${i} ${bar(c, 28, (c * 100).toFixed(1).padStart(5) + '%')}`));
        lines.push(` Mem  ${bar(mem, 28, Math.round(mem * 1024) + '/1024MB')}`);
        lines.push(` Net  ↓ ${netIn.toFixed(1)} KB/s   ↑ ${netOut.toFixed(1)} KB/s`);
        lines.push('');
        lines.push('  PID USER       CPU%  MEM%  COMMAND');
        PROCS.slice().sort((a, b) => b.cpu - a.cpu).forEach(p => {
          lines.push(`${String(p.pid).padStart(5)} ${p.user.padEnd(10)} ${p.cpu.toFixed(1).padStart(5)} ${p.mem.toFixed(1).padStart(5)}  ${p.cmd}`);
        });
        screen.textContent = lines.join('\n');
        scrollDown();
      }
      render();
      const timer = setInterval(render, 900);

      function exit() {
        clearInterval(timer);
        document.removeEventListener('keydown', onKey, true);
        info.remove(); screen.remove(); quit.remove();
        showInput();
        setMode('normal');
        print('htop kapatıldı.', 'dim');
        input.focus();
        scrollDown();
      }
      function onKey(e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const k = e.key.toLowerCase();
        if (k === 'q' || k === 'escape') { e.preventDefault(); exit(); }
      }
      document.addEventListener('keydown', onKey, true);
      quit.addEventListener('click', exit);
    }

    /* ---------- Kripto araçları (Web Crypto) ---------- */
    async function sha256(text) {
      if (!window.crypto || !crypto.subtle) throw new Error('Web Crypto API bu bağlamda yok (HTTPS veya localhost gerekir).');
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    function b64enc(s) {
      let bin = '';
      new TextEncoder().encode(s).forEach(b => { bin += String.fromCharCode(b); });
      return btoa(bin);
    }
    function b64dec(s) {
      const bin = atob(s.trim());
      return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
    }
    const rot13 = s => s.replace(/[a-z]/gi, c => {
      const base = c <= 'Z' ? 65 : 97;
      return String.fromCharCode((c.charCodeAt(0) - base + 13) % 26 + base);
    });
    const MAX_TEXT = 500;

    async function hashCmd(text) {
      if (!text) { print('Kullanım: hash <metin>', 'err'); return; }
      if (text.length > MAX_TEXT) { print(`Metin en fazla ${MAX_TEXT} karakter olabilir.`, 'err'); return; }
      busy = true;
      try {
        print('SHA-256 : ' + await sha256(text), 'ok');
      } catch (e) { print(e.message, 'err'); }
      busy = false;
      scrollDown();
    }
    async function cipherCmd(args, rest) {
      if (!rest) { print('Kullanım: cipher <metin>   |   cipher -d <base64>', 'err'); return; }
      busy = true;
      try {
        if (args[0] === '-d') {
          const payload = rest.replace(/^-d\s*/i, '');
          if (!payload) { print('Kullanım: cipher -d <base64>', 'err'); }
          else print('Base64 çözüldü : ' + b64dec(payload), 'ok');
        } else {
          if (rest.length > MAX_TEXT) { print(`Metin en fazla ${MAX_TEXT} karakter olabilir.`, 'err'); }
          else {
            print('Base64  : ' + b64enc(rest), 'ok');
            print('ROT13   : ' + rot13(rest), 'ok');
            print('SHA-256 : ' + await sha256(rest), 'ok');
          }
        }
      } catch (e) {
        print('İşlem başarısız: ' + (e.name === 'InvalidCharacterError' ? 'geçersiz Base64' : e.message), 'err');
      }
      busy = false;
      scrollDown();
    }

    /* ---------- traceroute (simülasyon) ---------- */
    function tracerouteCmd(args) {
      const target = (args[0] || '').trim();
      if (!target) { print('Kullanım: traceroute <hedef>', 'err'); return; }
      if (!/^[A-Za-z0-9.-]{1,60}$/.test(target)) { print('Geçersiz hedef (harf, rakam, nokta, tire).', 'err'); return; }
      const n = 6 + Math.floor(Math.random() * 4);
      const seq = [[`traceroute to ${target} (${randomIP()}), 30 hops max  [SİMÜLASYON]`, 'info']];
      let base = 1;
      for (let i = 1; i <= n; i++) {
        base += rand(1, 14);
        const ms = () => (base + rand(-0.6, 1.8)).toFixed(1).padStart(5);
        const last = i === n;
        const host = i === 1 ? '192.168.1.1 (gateway)' : last ? target : randomIP();
        const packet = '·'.repeat(i - 1) + '●' + '·'.repeat(n - i);
        seq.push([`${String(i).padStart(2)}  ${host.padEnd(24)} ${ms()} ms ${ms()} ms ${ms()} ms  ${packet}`, last ? 'ok' : '']);
      }
      seq.push(['Hedefe ulaşıldı. (Veriler rastgele üretilmiştir.)', 'dim']);
      printSeq(seq, 260);
    }

    /* ---------- github / repos ---------- */
    let ghCache = null;
    async function githubCmd() {
      busy = true;
      print('GitHub API sorgulanıyor...', 'dim');
      let repos = ghCache;
      let note = '';
      if (!repos) {
        try {
          const data = await fetchJSON(`https://api.github.com/users/${GH_USER}/repos?per_page=100&sort=updated`);
          repos = Array.isArray(data) ? data.filter(r => !r.fork) : [];
          ghCache = repos;
        } catch (e) {
          note = /403|429/.test(e.message) ? 'GitHub API hız limiti' : 'GitHub API erişilemedi';
        }
      }
      if (repos && repos.length) {
        print(`github.com/${GH_USER} · ${repos.length} repo`, 'info');
        print('Ad                      | Dil          | Güncelleme | ★', 'info');
        print('------------------------+--------------+------------+---');
        repos.slice(0, 12).forEach(r => {
          const d = r.pushed_at ? new Date(r.pushed_at).toLocaleDateString('tr-TR') : '-';
          print(`${String(r.name).slice(0, 23).padEnd(23)} | ${String(r.language || '-').slice(0, 12).padEnd(12)} | ${d.padEnd(10)} | ${r.stargazers_count}`);
          if (r.description) print('  ' + String(r.description).slice(0, 80), 'dim');
        });
      }
      if (!repos || repos.length <= 1) {
        if (note) print(note + ': yerel proje özetleri gösteriliyor.', 'err');
        else print('Tek repo bulundu, yerel proje özetleriyle zenginleştirildi:', 'dim');
        DATA.yerelRepolar.forEach(r => {
          print(`  ▸ ${r.ad}  [${r.dil}]  (yerel özet)`, 'ok');
          print('      ' + r.aciklama, 'dim');
        });
      }
      print('Profil: ' + GITHUB_URL, 'dim');
      busy = false;
      scrollDown();
    }

    /* ---------- Hız testi & liderlik tablosu ---------- */
    const SENTENCES = [
      'sudo apt update && sudo apt upgrade -y',
      'aws s3 sync ./site s3://callahan-media --delete',
      '#include <stdio.h> int main(void) { printf("Merhaba"); return 0; }',
      'git add . && git commit -m "init" && git push origin main',
      'chmod 755 deploy.sh && ./deploy.sh',
      'for (int i = 0; i < 10; i++) { sum += i; }',
      'ssh -i key.pem ec2-user@127.0.0.1',
      'ls -la /var/www/html | grep index',
      'const callahan = { role: "developer", cloud: "aws" };',
      'document.querySelector("#eye").addEventListener("click", blink);',
      'aws ec2 describe-instances --region eu-central-1',
      'gcc main.c -o main && ./main'
    ];
    const MAX_WPM = 220;
    const MIN_ACCURACY = 90;
    let target = '', startTime = 0, lastLen = 0, pending = null;

    function lev(a, b) {
      const m = a.length, n = b.length;
      let prev = Array.from({ length: n + 1 }, (_, j) => j);
      for (let i = 1; i <= m; i++) {
        const cur = [i];
        for (let j = 1; j <= n; j++) {
          cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
        prev = cur;
      }
      return prev[n];
    }
    function startTyping() {
      target = pick(SENTENCES);
      startTime = 0;
      lastLen = 0;
      print('HIZ TESTİ: Aşağıdaki metni olabildiğince hızlı ve doğru yaz, bitince Enter\'a bas.', 'info');
      print('İlk tuşa bastığında süre başlar. Yapıştırma engelli. Çıkmak için: cikis', 'dim');
      print(target, 'typing-target');
      setMode('typing', 'yaz>');
    }
    function abortTyping(msg) {
      input.value = '';
      print(msg, 'err');
      setMode('normal');
    }
    function finishTyping(v) {
      if (isCmdExit(v)) { print('Hız testi iptal edildi.', 'dim'); setMode('normal'); return; }
      if (!startTime || !v.length) { print('Önce yazmaya başla :)', 'err'); return; }
      const elapsed = (performance.now() - startTime) / 1000;
      const dist = lev(v, target);
      const acc = Math.max(0, Math.round((1 - dist / Math.max(target.length, v.length)) * 100));
      const correct = Math.max(0, Math.max(target.length, v.length) - dist);
      const wpm = Math.round((correct / 5) / (elapsed / 60));
      echo('yaz>', v);
      setMode('normal');
      if (elapsed < 0.8 || wpm > MAX_WPM) {
        print(`⚠ Sonuç reddedildi: ${wpm} WPM insanüstü bir hız (limit ${MAX_WPM}). Hile koruması devrede.`, 'err');
        return;
      }
      print(`Süre: ${elapsed.toFixed(1)} sn  |  WPM: ${wpm}  |  Doğruluk: %${acc}`, 'ok');
      if (acc < MIN_ACCURACY) {
        print(`Doğruluk %${MIN_ACCURACY} altında, skor kaydedilmez. Tekrar dene: hiz`, 'dim');
        return;
      }
      pending = { wpm, acc };
      print('Skor tablosuna girmek için takma ad yaz (maks 12 karakter, boş bırakırsan kayıt atlanır):', 'info');
      setMode('nick', 'takma ad>');
    }
    function handleNick(v) {
      const nick = v.trim();
      if (!nick) {
        print('Kayıt atlandı.', 'dim');
        pending = null;
        setMode('normal');
        return;
      }
      if (!/^[\p{L}\p{N}_.-]{1,12}$/u.test(nick)) {
        print('Takma ad sadece harf, rakam, _ . - içerebilir (1-12 karakter).', 'err');
        return;
      }
      const entry = { nick, wpm: pending.wpm, acc: pending.acc, date: Date.now() };
      pending = null;
      setMode('normal');
      saveScore(entry);
    }

    const LS_KEY = 'callahan_scores';
    const validScore = s => s && typeof s.nick === 'string' && typeof s.wpm === 'number';
    function readLocal() {
      try { const a = JSON.parse(localStorage.getItem(LS_KEY) || '[]'); return Array.isArray(a) ? a.filter(validScore) : []; }
      catch (e) { return []; }
    }
    function writeLocal(entry) {
      try {
        const a = readLocal();
        a.push(entry);
        localStorage.setItem(LS_KEY, JSON.stringify(a));
        return true;
      } catch (e) { return false; }
    }
    async function saveScore(entry) {
      busy = true;
      print('Skor kaydediliyor...', 'dim');
      let where = 'yerel yedek';
      let warn = '';
      if (cloudOn()) {
        try {
          await fetchJSON(dbBase() + '/scores.json', { method: 'POST', body: JSON.stringify(entry) });
          where = 'bulut (Firebase)';
        } catch (e) {
          warn = 'Buluta ulaşılamadı, skor yerel yedeğe yazıldı.';
          writeLocal(entry);
        }
      } else {
        writeLocal(entry);
      }
      print(`✔ Skor kaydedildi [${where}]: ${entry.nick} - ${entry.wpm} WPM`, 'ok');
      if (warn) print(warn, 'err');
      print('Sıralamayı görmek için: skorlar', 'dim');
      busy = false;
      scrollDown();
    }
    async function showScores() {
      busy = true;
      print('Skorlar getiriliyor...', 'dim');
      let list = [];
      let source = 'yerel yedek (FIREBASE_DB_URL boş)';
      if (cloudOn()) {
        try {
          let data;
          try { data = await fetchJSON(dbBase() + '/scores.json?orderBy=%22wpm%22&limitToLast=10'); }
          catch (e) { data = await fetchJSON(dbBase() + '/scores.json'); }
          list = Object.values(data || {}).filter(validScore);
          source = 'bulut (Firebase)';
        } catch (e) {
          list = readLocal();
          source = 'yerel yedek (buluta ulaşılamadı)';
        }
      } else {
        list = readLocal();
      }
      list.sort((a, b) => b.wpm - a.wpm || (a.date || 0) - (b.date || 0));
      list = list.slice(0, 10);
      if (!list.length) {
        print('Henüz skor yok. İlk sen ol: hiz', 'dim');
      } else {
        print('LİDERLİK TABLOSU - İlk 10 (WPM)', 'info');
        print('Sıra | Kullanıcı     | WPM  | Tarih', 'info');
        print('-----+---------------+------+-----------');
        list.forEach((s, i) => {
          const d = s.date ? new Date(s.date).toLocaleDateString('tr-TR') : '-';
          print(`${String(i + 1).padEnd(4)} | ${String(s.nick).slice(0, 12).padEnd(13)} | ${String(Math.round(s.wpm)).padEnd(4)} | ${d}`, i === 0 ? 'ok' : '');
        });
        print('Kaynak: ' + source, 'dim');
      }
      busy = false;
      scrollDown();
    }

    /* ---------- Komutlar ---------- */
    const row = (c, d) => print('  ' + c.padEnd(18) + '- ' + d);
    const commands = {
      help() {
        print('╔═ BİLGİ ═══════════════════════════════', 'info');
        [
          ['help', 'bu yardım menüsü'],
          ['hakkimda', 'kısa tanıtım'],
          ['projeler', 'projelerimi listeler'],
          ['yetenekler', 'teknik yetenekler'],
          ['sertifikalar', 'program ve sertifikalar'],
          ['egitim', 'eğitim bilgilerim'],
          ['iletisim', 'sosyal medya ve e-posta'],
          ['github / repos', 'GitHub repoları (canlı API)'],
          ['whoami / tarih', 'kullanıcı / sistem tarihi']
        ].forEach(([c, d]) => row(c, d));
        print('╠═ SİSTEM ══════════════════════════════', 'info');
        [
          ['ls / cat <dosya>', 'sanal dosyalar'],
          ['neofetch', 'sistem bilgisi'],
          ['htop', 'ASCII CPU/RAM/EC2 monitörü (q: çık)'],
          ['hash <metin>', 'SHA-256 özeti'],
          ['cipher <metin>', 'Base64 + ROT13 + SHA-256 (-d: çöz)'],
          ['traceroute <hedef>', 'ağ paketi izleme simülasyonu'],
          ['matrix', 'göz + terminal matrix modu'],
          ['hack', 'sakın deneme 😈'],
          ['sound on/off', 'klavye geri bildirim sesleri'],
          ['clear', 'ekranı temizler']
        ].forEach(([c, d]) => row(c, d));
        print('╠═ MÜZİK ═══════════════════════════════', 'info');
        [
          ['music / liste', 'parça listesi'],
          ['play [1-4]', 'parçayı çal'],
          ['pause / stop', 'duraklat / durdur'],
          ['next / prev', 'sonraki / önceki parça']
        ].forEach(([c, d]) => row(c, d));
        print('╠═ OYUNLAR & SIRALAMA ══════════════════', 'info');
        [
          ['sayi', 'sayı tahmin oyunu'],
          ['snake', 'yılan oyunu (WASD / ok tuşları)'],
          ['hiz', 'yazma hızı testi (WPM)'],
          ['skorlar', 'ilk 10 liderlik tablosu']
        ].forEach(([c, d]) => row(c, d));
        print('╚═══════════════════════════════════════', 'info');
        print('İpucu: ↑ / ↓ geçmiş, Tab tamamlama, Ctrl+K komut paleti.', 'dim');
      },
      projeler() {
        print('Projeler:', 'info');
        DATA.projeler.forEach((p, i) => {
          print(`  [${i + 1}] ${p.ad}`, 'ok');
          print('      ' + p.aciklama, 'dim');
        });
      },
      yetenekler() {
        print('Teknik Yetenekler:', 'info');
        Object.entries(DATA.yetenekler).forEach(([k, v]) => print('  ' + k.padEnd(16) + ': ' + v));
      },
      sertifikalar() {
        print('Başarılar & Sertifikalar:', 'info');
        DATA.sertifikalar.forEach(s => print('  ✔ ' + s, 'ok'));
      },
      egitim() {
        print('Eğitim:', 'info');
        DATA.egitim.forEach(e => print('  ▸ ' + e, 'ok'));
      },
      iletisim() {
        print('İletişim:', 'info');
        DATA.iletisim.forEach(([k, v]) => print('  ' + k.padEnd(10) + ': ' + v));
      },
      hakkimda() {
        print('Doğukan Özkan (Callahan)', 'info');
        print('Bilgisayar Programcılığı Öğrencisi | Web & Bulut (AWS) Geliştirici Adayı');
        print('OSTİM Teknik Üniversitesi - Bilişim Teknolojileri MYO', 'dim');
      },
      whoami() { print('callahan', 'ok'); },
      tarih() { print(new Date().toLocaleString('tr-TR')); },
      clear() { out.innerHTML = ''; },
      pwd() { print('/home/callahan'); },
      ls(args) {
        const names = Object.keys(FILES);
        if (args.some(a => /^-\w*l/.test(a))) {
          names.forEach(n => {
            const size = FILES[n].join('\n').length;
            print(`-rw-r--r-- 1 callahan callahan ${String(size).padStart(5)} ${n}`, n.endsWith('.sh') ? 'info' : 'ok');
          });
        } else {
          print(names.join('   '), 'ok');
        }
      },
      cat(args) {
        if (!args.length) { print('cat: dosya adı eksik. Kullanım: cat <dosya_adi>', 'err'); return; }
        const name = args[0].replace(/^\.\//, '');
        if (hasOwn(FILES, name)) printLines(FILES[name]);
        else print(`cat: ${args[0]}: Dosya bulunamadı`, 'err');
      },
      neofetch() { neofetch(); },
      matrix() { matrix(); },
      hack() { hackAlert(); },
      github() { githubCmd(); },
      htop() { startHtop(); },
      hash(args, rest) { hashCmd(rest); },
      cipher(args, rest) { cipherCmd(args, rest); },
      traceroute(args) { tracerouteCmd(args); },
      sound(args) {
        const a = (args[0] || '').toLowerCase();
        if (a === 'on') {
          Sound.sfxOn = true;
          Sound.ensure();
          Sound.resume();
          Sound.tone(880, 0.08, 'triangle', 0.05);
          print('Terminal sesleri: AÇIK (Web Audio osilatörleri)', 'ok');
        } else if (a === 'off') {
          Sound.sfxOn = false;
          print('Terminal sesleri: KAPALI', 'info');
        } else {
          print(`Terminal sesleri: ${Sound.sfxOn ? 'AÇIK' : 'KAPALI'}. Kullanım: sound on | sound off`, 'dim');
        }
      },
      music() { musicList(); },
      liste() { musicList(); },
      play(args) {
        if (!args.length) { Sound.resumeOrPlay(); return; }
        const n = Number(args[0]);
        if (!Number.isInteger(n) || n < 1 || n > Sound.TRACKS.length) { print('Geçersiz parça. Kullanım: play 1 … play 4', 'err'); return; }
        Sound.play(n - 1);
      },
      pause() {
        if (Sound.pause()) print(`[Duraklatıldı]: Track ${Sound.current + 1}`, 'info');
        else print('Şu an çalan bir müzik yok.', 'dim');
      },
      stop() {
        if (Sound.stop()) print('[Durduruldu]', 'info');
        else print('Şu an çalan bir müzik yok.', 'dim');
      },
      next() { Sound.play((Sound.current + 1) % Sound.TRACKS.length); },
      prev() { Sound.play((Sound.current - 1 + Sound.TRACKS.length) % Sound.TRACKS.length); },
      sayi() { startGuess(); },
      snake() { startSnake(); },
      hiz() { startTyping(); },
      skorlar() { showScores(); }
    };
    commands['hakkımda'] = commands.hakkimda;
    commands.repos = commands.github;
    commands.date = commands.tarih;
    commands['eğitim'] = commands.egitim;
    commands['iletişim'] = commands.iletisim;
    commands.sayı = commands.sayi;
    commands.hız = commands.hiz;

    function run(raw) {
      const cmd = raw.trim();
      echo('callahan@portfolio:~$', cmd);
      if (!cmd) return;
      history.push(cmd);
      hIndex = history.length;

      const norm = cmd.toLowerCase().replace(/\s+/g, ' ');
      const key = norm.split(' ')[0];
      const args = cmd.split(/\s+/).slice(1);
      const sp = cmd.search(/\s/);
      const rest = sp === -1 ? '' : cmd.slice(sp + 1).trim();

      if (/^(sudo )?rm -(rf|fr) \/\*?( --no-preserve-root)?$/.test(norm)) { hackAlert(); return; }
      if (hasOwn(commands, key)) {
        commands[key](args, rest);
      } else if (key === 'sudo') {
        print('callahan zaten sudoers dosyasında... ama bu komuta izin yok. 😎', 'err');
      } else if (key === 'exit') {
        print('Çıkış yok. Buradan sadece daha fazla kod yazmaya geçilir.', 'dim');
      } else {
        print(`komut bulunamadı: ${cmd}`, 'err');
        print("'help' yazarak komutları görebilirsin.", 'dim');
        Sound.tone(180, 0.12, 'sawtooth', 0.04);
      }
    }

    function dispatch(v) {
      if (mode === 'normal') { run(v); return; }
      if (mode === 'guess') { echo('tahmin>', v); handleGuess(v); return; }
      if (mode === 'typing') { finishTyping(v); return; }
      if (mode === 'nick') { echo('takma ad>', v); handleNick(v); }
    }

    // Paletin / hazır butonların kullanacağı API
    App.term = {
      idle: () => mode === 'normal' && !busy,
      exec(cmd) {
        if (!App.term.idle()) return false;
        run(cmd);
        scrollDown();
        return true;
      }
    };

    // Açılış mesajı
    print('Callahan Terminal v3.0 — hoş geldin!', 'info');
    print("Komutlar için 'help' yaz. Yeni: github, htop, hash, cipher, traceroute, sound, play 1-4", 'dim');
    print('');

    input.addEventListener('keydown', e => {
      if (mode === 'snake' || mode === 'matrix' || mode === 'htop') return;
      if (e.key === 'Enter') {
        if (busy) return;
        if (mode === 'typing' && e.isTrusted === false) { abortTyping('⚠ Otomatik giriş algılandı, test iptal.'); return; }
        Sound.tone(520, 0.05, 'square', 0.04);
        const v = input.value;
        input.value = '';
        dispatch(v);
        scrollDown();
      } else if (mode === 'normal') {
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (hIndex > 0) { hIndex--; input.value = history[hIndex]; }
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (hIndex < history.length - 1) { hIndex++; input.value = history[hIndex]; }
          else { hIndex = history.length; input.value = ''; }
        } else if (e.key === 'Tab') {
          e.preventDefault();
          const v = input.value.toLowerCase();
          if (!v) return;
          const match = Object.keys(commands).find(c => c.startsWith(v));
          if (match) input.value = match;
        } else if (e.key.toLowerCase() === 'l' && e.ctrlKey) {
          e.preventDefault();
          commands.clear();
        }
      }
    });

    input.addEventListener('paste', e => {
      if (mode === 'typing') { e.preventDefault(); abortTyping('⚠ Yapıştırma girişimi algılandı, test iptal edildi.'); }
    });
    input.addEventListener('drop', e => {
      if (mode === 'typing') { e.preventDefault(); abortTyping('⚠ Sürükle-bırak algılandı, test iptal edildi.'); }
    });
    input.addEventListener('input', e => {
      Sound.tone(1800 + Math.random() * 300, 0.015, 'square', 0.02);
      if (mode !== 'typing') return;
      if (e.isTrusted === false || e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop' || input.value.length - lastLen > 3) {
        abortTyping('⚠ Toplu giriş algılandı (yapıştırma?), test iptal edildi.');
        return;
      }
      lastLen = input.value.length;
      if (!input.value.length) startTime = 0;
      else if (!startTime) startTime = performance.now();
      input.classList.toggle('bad', !target.startsWith(input.value));
    });

    body.addEventListener('click', () => {
      if (mode === 'snake' || mode === 'matrix' || mode === 'htop') return;
      input.focus();
    });

    $$('.term-hints button[data-cmd]').forEach(btn => {
      btn.addEventListener('click', () => { App.term.exec(btn.dataset.cmd); });
    });
  }

  /* ----------------------------------------------------------
     11. KOMUT PALETİ (Ctrl+K / Cmd+K)
     ---------------------------------------------------------- */
  const Palette = (() => {
    let overlay, input, list, items = [], shown = [], sel = 0, lastFocus = null;

    function goTo(id) {
      const el = document.getElementById(id);
      if (!el) return;
      el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      setTimeout(() => $$('[data-scramble]', el).forEach(scramble), reduceMotion ? 0 : 350);
    }
    function runTerm(cmd) {
      goTo('terminal');
      setTimeout(() => {
        if (!App.term || !App.term.exec(cmd)) toast('Terminal meşgul, önce mevcut işlemi bitir');
      }, reduceMotion ? 0 : 600);
    }

    function build() {
      const nav = (label, id) => ({ g: 'Git', label, act: () => goTo(id) });
      const term = (label, cmd) => ({ g: 'Terminal', label, act: () => runTerm(cmd) });
      items = [
        nav('Ana Sayfa', 'hero'), nav('Şu An', 'now'), nav('Projeler', 'projeler'),
        nav('Optik Sensör', 'optik'), nav('Yetenekler', 'yetenekler'), nav('Eğitim & Başarılar', 'egitim'),
        nav('Terminal', 'terminal'), nav('İletişim Formu', 'iletisim'), nav('Bağlantılar', 'baglantilar'),
        { g: 'Kopyala', label: 'E-posta adresini kopyala', act: () => copyText(EMAIL, 'E-posta') },
        { g: 'Kopyala', label: 'GitHub bağlantısını kopyala', act: () => copyText(GITHUB_URL, 'GitHub bağlantısı') },
        { g: 'Kopyala', label: 'LinkedIn bağlantısını kopyala', act: () => copyText(LINKEDIN_URL, 'LinkedIn bağlantısı') },
        { g: 'Aç', label: 'GitHub profilini aç', act: () => window.open(GITHUB_URL, '_blank', 'noopener') },
        { g: 'Aç', label: 'LinkedIn profilini aç', act: () => window.open(LINKEDIN_URL, '_blank', 'noopener') },
        term('hack', 'hack'), term('matrix', 'matrix'),
        term('play 1', 'play 1'), term('play 2', 'play 2'), term('play 3', 'play 3'), term('play 4', 'play 4'),
        term('stop (müziği durdur)', 'stop'),
        term('snake', 'snake'), term('github', 'github'), term('htop', 'htop'),
        term('hiz (yazma testi)', 'hiz'), term('skorlar', 'skorlar'), term('neofetch', 'neofetch'),
        { g: 'Ses', label: 'Sesi aç / kapat', act: () => Sound.toggleMute() }
      ];
    }

    function render() {
      const q = input.value.trim().toLowerCase();
      shown = items.filter(it => !q || (it.g + ' ' + it.label).toLowerCase().includes(q));
      sel = clamp(sel, 0, Math.max(shown.length - 1, 0));
      list.textContent = '';
      if (!shown.length) {
        const li = document.createElement('li');
        li.className = 'palette-empty';
        li.textContent = 'Sonuç yok.';
        list.appendChild(li);
        input.removeAttribute('aria-activedescendant');
        return;
      }
      shown.forEach((it, i) => {
        const li = document.createElement('li');
        li.id = 'pal-' + i;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', String(i === sel));
        const a = document.createElement('span');
        a.textContent = it.label;
        const b = document.createElement('small');
        b.textContent = it.g;
        li.appendChild(a);
        li.appendChild(b);
        li.addEventListener('click', () => choose(i));
        li.addEventListener('mousemove', () => { if (sel !== i) { sel = i; mark(); } });
        list.appendChild(li);
      });
      input.setAttribute('aria-activedescendant', 'pal-' + sel);
    }
    function mark() {
      $$('li[role="option"]', list).forEach((li, i) => li.setAttribute('aria-selected', String(i === sel)));
      input.setAttribute('aria-activedescendant', 'pal-' + sel);
      const cur = $('#pal-' + sel);
      if (cur) cur.scrollIntoView({ block: 'nearest' });
    }
    function choose(i) {
      const it = shown[i];
      if (!it) return;
      close();
      setTimeout(it.act, 60);
    }
    function open() {
      if (!overlay) return;
      lastFocus = document.activeElement;
      overlay.hidden = false;
      input.value = '';
      sel = 0;
      render();
      input.focus();
    }
    function close() {
      if (!overlay || overlay.hidden) return;
      overlay.hidden = true;
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    function init() {
      overlay = $('#palette');
      input = $('#palette-input');
      list = $('#palette-list');
      if (!overlay || !input || !list) return;
      build();
      input.addEventListener('input', () => { sel = 0; render(); });
      input.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown') { e.preventDefault(); if (shown.length) { sel = (sel + 1) % shown.length; mark(); } }
        else if (e.key === 'ArrowUp') { e.preventDefault(); if (shown.length) { sel = (sel - 1 + shown.length) % shown.length; mark(); } }
        else if (e.key === 'Enter') { e.preventDefault(); choose(sel); }
        else if (e.key === 'Escape') { e.preventDefault(); close(); }
        else if (e.key === 'Tab') { e.preventDefault(); }
      });
      overlay.addEventListener('mousedown', e => { if (e.target === overlay) close(); });
      document.addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
          e.preventDefault();
          if (overlay.hidden) open(); else close();
        }
      });
    }
    return { init, open, close };
  })();

  /* ----------------------------------------------------------
     12. KOPYALA BUTONLARI + SES BUTONU
     ---------------------------------------------------------- */
  function initMisc() {
    $$('.copy-btn[data-copy]').forEach(btn => {
      btn.addEventListener('click', () => copyText(btn.dataset.copy, btn.getAttribute('aria-label').replace(/ (bağlantısını|adresini) kopyala$/, '')));
    });
    const mute = $('#mute-btn');
    if (mute) mute.addEventListener('click', () => Sound.toggleMute());
  }

  /* ----------------------------------------------------------
     13. İLETİŞİM FORMU: canlı doğrulama + Firebase /messages.json
     ---------------------------------------------------------- */
  function initForm() {
    const form = $('#contact-form');
    if (!form) return;

    const status = $('#form-status');
    const counter = $('#char-count');
    const sendBtn = $('#send-btn');
    const RL_KEY = 'callahan_msg_ts';
    const RL_MS = 60000;
    const SUBJECTS = { proje: 'Proje / İş Birliği', staj: 'Staj / İş Fırsatı', soru: 'Soru', diger: 'Diğer' };

    const fields = {
      name: {
        el: $('#name'),
        check: v => {
          const t = v.trim();
          if (!t) return 'Ad soyad zorunludur.';
          if (t.length < 3) return 'En az 3 karakter girin.';
          if (!/^[A-Za-zÇĞİÖŞÜçğıöşü\s'.-]+$/.test(t)) return 'Sadece harf kullanın.';
          if (t.split(/\s+/).length < 2) return 'Lütfen ad ve soyadı birlikte yazın.';
          return '';
        },
        ok: 'Harika.'
      },
      email: {
        el: $('#email'),
        check: v => {
          const t = v.trim();
          if (!t) return 'E-posta zorunludur.';
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t)) return 'Geçerli bir e-posta girin (örn. ad@site.com).';
          return '';
        },
        ok: 'E-posta geçerli.'
      },
      subject: {
        el: $('#subject'),
        check: v => (v ? '' : 'Lütfen bir konu seçin.'),
        ok: 'Konu seçildi.'
      },
      message: {
        el: $('#message'),
        check: v => {
          const t = v.trim();
          if (!t) return 'Mesaj boş olamaz.';
          if (t.length < 10) return `En az 10 karakter yazın (${t.length}/10).`;
          return '';
        },
        ok: 'Mesaj hazır.'
      }
    };

    function validate(key, force = false) {
      const f = fields[key];
      const group = f.el.closest('.form-group');
      const msg = $('.field-msg', group);
      if (!force && f.el.value === '' && !f.touched) return true;
      const err = f.check(f.el.value);
      group.classList.toggle('invalid', !!err);
      group.classList.toggle('valid', !err);
      msg.textContent = err || '✔ ' + f.ok;
      return !err;
    }
    function setStatus(text, kind) {
      status.className = 'form-status show ' + kind;
      status.textContent = text;
    }

    Object.keys(fields).forEach(key => {
      const f = fields[key];
      f.touched = false;
      const evt = f.el.tagName === 'SELECT' ? 'change' : 'input';
      f.el.addEventListener(evt, () => {
        f.touched = true;
        validate(key);
        if (key === 'message' && counter) counter.textContent = `${f.el.value.length} / 500`;
      });
      f.el.addEventListener('blur', () => { f.touched = true; validate(key); });
    });

    form.addEventListener('submit', async e => {
      e.preventDefault();
      status.className = 'form-status';
      let allValid = true;
      let firstInvalid = null;
      Object.keys(fields).forEach(key => {
        fields[key].touched = true;
        const ok = validate(key, true);
        if (!ok && !firstInvalid) firstInvalid = fields[key].el;
        allValid = allValid && ok;
      });
      if (!allValid) {
        setStatus('✖ Lütfen işaretli alanları düzeltin.', 'error');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const name = fields.name.el.value.trim();
      const firstName = name.split(/\s+/)[0];

      // Honeypot: botlar doldurur; sessizce başarılı gibi davran
      if ($('#website') && $('#website').value) {
        setStatus(`✔ Teşekkürler ${firstName}! Mesajın alındı.`, 'success');
        form.reset();
        return;
      }
      // Basit hız sınırı (istemci tarafı)
      let last = 0;
      try { last = Number(localStorage.getItem(RL_KEY) || 0); } catch (err) { /* yoksay */ }
      if (Date.now() - last < RL_MS) {
        setStatus('⏳ Çok hızlı gönderiyorsun. Bir dakika sonra tekrar dene.', 'error');
        return;
      }
      if (!cloudOn()) {
        setStatus(`✖ Mesaj servisi yapılandırılmamış. Lütfen ${EMAIL} adresine yaz.`, 'error');
        return;
      }

      const payload = {
        name,
        email: fields.email.el.value.trim(),
        subject: SUBJECTS[fields.subject.el.value] || fields.subject.el.value,
        message: fields.message.el.value.trim(),
        date: Date.now()
      };

      sendBtn.disabled = true;
      setStatus('Gönderiliyor...', 'pending');
      try {
        await fetchJSON(dbBase() + '/messages.json', { method: 'POST', body: JSON.stringify(payload) });
        try { localStorage.setItem(RL_KEY, String(Date.now())); } catch (err) { /* yoksay */ }
        setStatus(`✔ Teşekkürler ${firstName}! Mesajın kaydedildi, en kısa sürede dönüş yapacağım.`, 'success');
        form.reset();
        Object.values(fields).forEach(f => {
          f.touched = false;
          const g = f.el.closest('.form-group');
          g.classList.remove('valid', 'invalid');
          $('.field-msg', g).textContent = '';
        });
        if (counter) counter.textContent = '0 / 500';
      } catch (err) {
        setStatus(`✖ Gönderilemedi (${err.message}). Lütfen ${EMAIL} adresine yaz.`, 'error');
      } finally {
        sendBtn.disabled = false;
      }
    });
  }

  /* ----------------------------------------------------------
     BAŞLAT
     ---------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    consoleSignature();
    initYear();
    initClock();
    initNav();
    initHUD();
    initCodeRain();
    initEye();
    initTyping();
    initTerminal();
    Palette.init();
    initMisc();
    initForm();
    initFX();
    initReveal();
  });
})();
