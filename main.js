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
    // İmleci takip eden yumuşak ışık halosu (kutusuz düzende tüm sayfa için)
    const root = document.documentElement;
    let raf = 0;
    let px = window.innerWidth / 2;
    let py = window.innerHeight * 0.3;
    window.addEventListener('pointermove', e => {
      px = e.clientX;
      py = e.clientY;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        root.style.setProperty('--mx', px + 'px');
        root.style.setProperty('--my', py + 'px');
      });
    }, { passive: true });
  }

  /* ----------------------------------------------------------
     DOCK: kaydırınca kompakt, boş köşeye süzülen göz
     ---------------------------------------------------------- */
  function initDock() {
    try {
      const v = parseFloat(localStorage.getItem('callahan_vol'));
      if (!isNaN(v)) Sound.volume = clamp(v, 0, 1);
    } catch (e) { /* yoksay */ }

    const onScroll = () => document.body.classList.toggle('scrolled', window.scrollY > 120);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* --- Gezgin göz: içeriği kapatmayan en boş köşeye süzülür, fare yaklaşınca kaçar --- */
    const dock = $('#optik');
    if (!dock) return;
    const M = 14, HEAD = 74;
    const SLOTS = ['br', 'tr', 'bl', 'tl', 'mr', 'ml'];
    const TEXT_SEL = 'h1,h2,h3,h4,p,li,label,input,textarea,pre,.btn,.term-body,.proj-idx,.hero-meta,.badge,.status-badge,.sec-head';
    let cur = 'br', lastMove = 0, timer = 0, fleeCount = 0, lastFlee = 0, holdUntil = 0;

    function coords(slot, w, h) {
      const vw = window.innerWidth, vh = window.innerHeight;
      const l = M, r = Math.max(M, vw - w - M), t = HEAD, b = Math.max(t, vh - h - M);
      const mid = Math.max(t, (vh - h) / 2);
      return { tl: [l, t], tr: [r, t], bl: [l, b], br: [r, b], ml: [l, mid], mr: [r, mid] }[slot];
    }
    function rects() {
      const vh = window.innerHeight, vw = window.innerWidth, out = [];
      document.querySelectorAll(TEXT_SEL).forEach(el => {
        if (dock.contains(el) || el.closest('.site-header')) return;
        const r = el.getBoundingClientRect();
        if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) return;
        out.push(r);
      });
      return out;
    }
    function score(slot, w, h, list) {
      const [x, y] = coords(slot, w, h);
      let s = 0;
      for (const r of list) {
        const ox = Math.min(x + w + 8, r.right) - Math.max(x - 8, r.left);
        const oy = Math.min(y + h + 8, r.bottom) - Math.max(y - 8, r.top);
        if (ox > 0 && oy > 0) s += ox * oy;
      }
      return s;
    }
    function place(slot) {
      const w = dock.offsetWidth, h = dock.offsetHeight;
      const [x, y] = coords(slot, w, h);
      dock.style.left = Math.round(x) + 'px';
      dock.style.top = Math.round(y) + 'px';
      cur = slot;
    }
    function best(exclude, pointer) {
      const w = dock.offsetWidth, h = dock.offsetHeight, list = rects();
      let pick = null, min = Infinity;
      SLOTS.forEach(s => {
        if (s === exclude) return;
        let sc = score(s, w, h, list);
        if (pointer) {
          const [x, y] = coords(s, w, h);
          if (pointer.x > x - 90 && pointer.x < x + w + 90 && pointer.y > y - 90 && pointer.y < y + h + 90) sc += 1e9;
        }
        if (sc < min) { min = sc; pick = s; }
      });
      return { slot: pick, score: min, list, w, h };
    }
    function evaluate() {
      if (document.hidden || document.body.classList.contains('game-open')) return;
      const w = dock.offsetWidth, h = dock.offsetHeight;
      const here = score(cur, w, h, rects());
      if (here < 600) { place(cur); return; }       // bulunduğu yer yeterince boş
      const b = best(cur);
      if (b.slot && b.score + 1500 < here) place(b.slot); else place(cur);
    }
    const schedule = () => { clearTimeout(timer); timer = setTimeout(evaluate, 180); };

    place(cur);
    requestAnimationFrame(() => { evaluate(); requestAnimationFrame(() => dock.classList.add('dock-ready')); });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', () => { place(cur); schedule(); }, { passive: true });
    const btn = $('#eye-btn');
    if (btn) btn.addEventListener('transitionend', e => { if (e.propertyName === 'width') { place(cur); schedule(); } });
    setInterval(() => { if (!document.hidden) evaluate(); }, 2000);

    // Fare yaklaşınca (tıklama değil) başka köşeye kaç; dokunmatikte devre dışı
    window.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch' || document.body.classList.contains('game-open')) return;
      const now = performance.now();
      if (now - lastMove < 900 || now < holdUntil) return;
      const [x, y] = [parseFloat(dock.style.left) || 0, parseFloat(dock.style.top) || 0];
      const w = dock.offsetWidth, h = dock.offsetHeight, P = 34;
      if (e.clientX > x - P && e.clientX < x + w + P && e.clientY > y - P && e.clientY < y + h + P) {
        const b = best(cur, { x: e.clientX, y: e.clientY });
        if (b.slot) {
          lastMove = now;
          place(b.slot);
          // Art arda 2 kaçıştan sonra ~4 sn sabit kal: kullanıcı üstüne tıklayabilsin
          if (now - lastFlee > 6000) fleeCount = 0;
          lastFlee = now;
          if (++fleeCount >= 2) { holdUntil = now + 4500; fleeCount = 0; }
        }
      }
    }, { passive: true });
  }

  /* ----------------------------------------------------------
     5. HUD: FARE TAKİBİ (göz bu değerleri okur)
     ---------------------------------------------------------- */
  function initHUD() {
    const update = (x, y) => {
      mouse.x = x;
      mouse.y = y;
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
      drops = Array.from({ length: clamp(Math.floor(w / 60), 10, 30) }, () => newDrop(true));
    }
    function draw() {
      ctx.clearRect(0, 0, w, h);
      for (const d of drops) {
        const lh = d.size * 1.6;
        ctx.font = `${d.size}px "JetBrains Mono", monospace`;
        ctx.textBaseline = 'top';
        d.lines.forEach((txt, i) => {
          const isHead = i === d.lines.length - 1;
          ctx.globalAlpha = isHead ? 1 : 0.4 + ((i + 1) / d.lines.length) * 0.55;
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
    TRACKS: [1, 2, 3].map(i => `music/track${i}.mp3`),
    ctx: null, master: null, analyser: null, freq: null,
    el: null, hasSource: false,
    current: 0, playing: false, muted: false, sfxOn: false, silent: 0, volume: 0.7,
    noFiles: false,      // mp3 bulunamadıysa true: Web Audio synth kullanılır
    synth: { on: false, paused: false, timer: 0, step: 0, next: 0, t0: 0, pos: 0, bus: null, noise: null, cfg: null },
    SYNTH: [
      { name: 'Neon Drift', root: 57, bpm: 84, prog: [[0, 0], [-4, 1], [3, 1], [-2, 1]] },
      { name: 'Dead Signal', root: 50, bpm: 72, prog: [[0, 0], [-4, 1], [3, 1], [-2, 1]] },
      { name: 'Black ICE', root: 52, bpm: 96, prog: [[0, 0], [-4, 1], [-2, 1], [-5, 0]] }
    ],
    say() {},            // terminal, mesaj yazdırmak için üzerine yazar
    _lv: { bass: 0, bars: new Array(8).fill(0) },

    ensure() {
      if (this.ctx) return true;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : this.volume;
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

    /* ---- Ses seviyesi / sessize alma ---- */
    applyVolume() {
      const g = this.muted ? 0 : this.volume;
      if (this.master) this.master.gain.value = g;
      if (this.el) {
        // Analiz grafiğine bağlıysa seviyeyi master kontrol eder; değilse doğrudan element.
        this.el.volume = this.hasSource ? 1 : this.volume;
        this.el.muted = this.hasSource ? false : this.muted;
      }
    },
    setVolume(v) {
      this.volume = clamp(v, 0, 1);
      if (this.muted && this.volume > 0) this.muted = false;
      try { localStorage.setItem('callahan_vol', String(this.volume)); } catch (e) { /* yoksay */ }
      this.applyVolume();
    },
    setMuted(m) {
      this.muted = m;
      this.applyVolume();
    },
    toggleMute() { this.setMuted(!this.muted); toast(this.muted ? 'Ses kapalı' : 'Ses açık'); },

    /* ---- Müzik ---- */
    _wire() {
      if (this.el) return;
      const a = new Audio();
      a.preload = 'auto';
      a.addEventListener('playing', () => { this.playing = true; this.say(`[Çalıyor]: Track ${this.current + 1}`, 'ok'); Eye.refreshStatus(); });
      a.addEventListener('pause', () => { if (this.synth.on) return; this.playing = false; Eye.refreshStatus(); });
      a.addEventListener('ended', () => { this.playing = false; this.say(`[Bitti]: Track ${this.current + 1}`, 'dim'); this.play((this.current + 1) % this.TRACKS.length); });
      a.addEventListener('error', () => {
        if (this.synth.on) return;
        // mp3 yok / çözülemedi: hata vermek yerine Web Audio ambient synth devreye girer
        this.noFiles = true;
        this.say(`${this.TRACKS[this.current]} bulunamadı → Web Audio cyber-ambient synth çalıyor.`, 'info');
        this.startSynth(this.current);
      });
      this.el = a;
    },
    play(i) {
      this.ensure();
      this.resume();
      if (this.synth.on) this.stopSynth();
      if (this.noFiles) { this.startSynth(i); return; }
      this._wire();
      // file:// altında medya kaynağı "cross-origin" sayılır ve sessize düşer; bu yüzden bağlanmaz.
      if (this.ctx && !this.hasSource && location.protocol !== 'file:') {
        try {
          const src = this.ctx.createMediaElementSource(this.el);
          src.connect(this.analyser);
          this.hasSource = true;
        } catch (e) { /* element doğrudan çalar */ }
      }
      this.applyVolume();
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
      if (this.synth.on) {
        if (this.synth.paused) this.resumeSynth();
        else if (!this.playing) this.startSynth(this.current);
        return;
      }
      if (this.el && this.el.src && this.el.paused) { this.resume(); this.el.play().catch(() => {}); }
      else this.play(this.current);
    },
    togglePlay() {
      if (this.synth.on) { if (this.playing) this.pause(); else this.resumeOrPlay(); return; }
      if (this.el && this.el.src && !this.el.paused) this.pause();
      else this.resumeOrPlay();
    },
    next() { this.play((this.current + 1) % this.TRACKS.length); },
    prev() { this.play((this.current - 1 + this.TRACKS.length) % this.TRACKS.length); },
    pause() {
      if (this.synth.on) { if (!this.playing) return false; this.pauseSynth(); return true; }
      if (this.el && !this.el.paused) { this.el.pause(); return true; }
      return false;
    },
    stop() {
      if (this.synth.on) { this.stopSynth(); return true; }
      if (!this.el || (!this.playing && this.el.paused && this.el.currentTime === 0)) return false;
      this.el.pause();
      this.el.currentTime = 0;
      this.playing = false;
      Eye.refreshStatus();
      return true;
    },

    /* ---- mp3 yoksa: üretken cyber-ambient synth (Web Audio) ---- */
    status() {
      const s = this.synth;
      if (s.on) {
        const cfg = s.cfg, loop = 64 * 15 / cfg.bpm;
        const cur = this.playing && this.ctx ? Math.max(0, (this.ctx.currentTime - s.t0) % loop) : s.pos;
        return { synth: true, playing: this.playing, started: true, cur, dur: loop };
      }
      const el = this.el;
      return {
        synth: false,
        playing: !!(el && this.playing && !el.paused),
        started: !!(el && el.src && el.currentTime > 0 && !el.ended),
        cur: el ? el.currentTime : 0,
        dur: el ? el.duration : NaN
      };
    },
    label() { return this.synth.on ? `synth: ${this.synth.cfg.name}` : this.TRACKS[this.current]; },
    startSynth(i) {
      if (!this.ensure()) { this.say('Web Audio kullanılamıyor.', 'err'); return; }
      this.resume();
      const s = this.synth;
      if (this.el) { try { this.el.pause(); } catch (e) { /* yoksay */ } }
      if (s.timer) clearInterval(s.timer);
      this.current = i;
      s.cfg = this.SYNTH[i % this.SYNTH.length];
      s.on = true; s.paused = false; s.step = 0; s.pos = 0;
      if (!s.noise) {
        const len = this.ctx.sampleRate * 0.2;
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let k = 0; k < len; k++) d[k] = Math.random() * 2 - 1;
        s.noise = buf;
      }
      s.bus = this.ctx.createGain();
      s.bus.gain.value = 0.55;
      s.bus.connect(this.analyser);
      s.next = s.t0 = this.ctx.currentTime + 0.08;
      s.timer = setInterval(() => this._synthTick(), 50);
      this.playing = true;
      Eye.refreshStatus();
    },
    _synthTick() {
      const s = this.synth, stepDur = 15 / s.cfg.bpm;
      while (s.next < this.ctx.currentTime + 0.25) {
        this._synthStep(s.step, s.next, stepDur);
        s.next += stepDur;
        s.step++;
      }
    },
    _note(type, midi, t, dur, gain, opts = {}) {
      const ctx = this.ctx, bus = this.synth.bus;
      const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = type;
      o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
      if (opts.detune) o.detune.value = opts.detune;
      f.type = 'lowpass';
      f.frequency.value = opts.cutoff || 900;
      const a = opts.attack || 0.01, r = opts.release || 0.2;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + a);
      g.gain.setValueAtTime(gain, t + Math.max(a, dur - r));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(f); f.connect(g); g.connect(bus);
      o.start(t);
      o.stop(t + dur + 0.05);
    },
    _synthStep(step, t, stepDur) {
      const s = this.synth, cfg = s.cfg, ctx = this.ctx;
      const b = step % 16, chord = cfg.prog[Math.floor(step / 16) % cfg.prog.length];
      const base = cfg.root + chord[0];
      const iv = chord[1] ? [0, 4, 7] : [0, 3, 7];
      if (b === 0) {   // pad: yavaş açılan, hafif detune'lu akor
        const dur = stepDur * 16;
        iv.forEach((n, k) => {
          this._note('sawtooth', base + 12 + n, t, dur, 0.018, { attack: 1.4, release: 1.6, cutoff: 650, detune: k * 5 - 5 });
          this._note('triangle', base + n, t, dur, 0.03, { attack: 1.0, release: 1.4, cutoff: 500 });
        });
      }
      if (b % 4 === 0) {   // yumuşak kick (göz bas nabzı için)
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(130, t);
        o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
        g.gain.setValueAtTime(0.22, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
        o.connect(g); g.connect(s.bus);
        o.start(t); o.stop(t + 0.3);
      }
      if (b % 8 === 0 || b === 6 || b === 14) this._note('triangle', base - 12, t, stepDur * 3, 0.12, { cutoff: 380, release: 0.12 });
      if (b % 4 === 2) {   // hi-hat
        const n = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
        n.buffer = s.noise;
        f.type = 'highpass'; f.frequency.value = 7000;
        g.gain.setValueAtTime(0.025, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
        n.connect(f); f.connect(g); g.connect(s.bus);
        n.start(t); n.stop(t + 0.06);
      }
      if (b % 2 === 0 && (step * 7) % 5 !== 0) {   // arp: pentatonik pluck
        const seq = [0, 1, 2, 1, 2, 1, 0, 2];
        const n = iv[seq[(b / 2) % 8] % 3] + (b % 8 === 4 ? 24 : 12);
        this._note('triangle', base + n, t, stepDur * 2.6, 0.045, { cutoff: 2200, release: 0.3 });
      }
    },
    pauseSynth() {
      const s = this.synth;
      if (!s.on || !this.playing) return;
      clearInterval(s.timer); s.timer = 0;
      s.pos = Math.max(0, (this.ctx.currentTime - s.t0) % (64 * 15 / s.cfg.bpm));
      s.bus.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.05);
      s.paused = true;
      this.playing = false;
      Eye.refreshStatus();
    },
    resumeSynth() {
      const s = this.synth;
      if (!s.on || !s.paused) return;
      this.resume();
      const now = this.ctx.currentTime, stepDur = 15 / s.cfg.bpm;
      s.bus.gain.cancelScheduledValues(now);
      s.bus.gain.setTargetAtTime(0.55, now, 0.05);
      s.t0 = now - s.pos;
      s.step = Math.round(s.pos / stepDur);
      s.next = now + 0.06;
      s.timer = setInterval(() => this._synthTick(), 50);
      s.paused = false;
      this.playing = true;
      Eye.refreshStatus();
    },
    stopSynth() {
      const s = this.synth;
      if (!s.on) return;
      clearInterval(s.timer); s.timer = 0;
      const bus = s.bus;
      if (bus && this.ctx) {
        bus.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
        setTimeout(() => { try { bus.disconnect(); } catch (e) { /* yoksay */ } }, 600);
      }
      s.on = false; s.paused = false; s.pos = 0; s.bus = null;
      this.playing = false;
      Eye.refreshStatus();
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
      if (this.analyser && (this.hasSource || this.synth.on)) {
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
            bars[i] += (Math.min(1, s / 8 / 255 * (this.synth.on ? 3.4 : 1)) - bars[i]) * 0.5;
          }
        } else this.silent++;
      }
      if (!real && ((!this.hasSource && !this.synth.on) || this.silent > 45)) {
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
    kick: 0, lock: 0, blinkUntil: 0, shutter: 0, codeTimer: 0, _rndCode: null,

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
    const rings = $('#eye-rings');
    const halo = $('#iris-halo');
    const bladesG = $('#eye-blades');
    const ticksG = $('#eye-ticks');
    const fibersG = $('#iris-fibers');
    const codeG = $('#pupil-code');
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
    for (let i = 0; i < 36; i++) {
      const major = i % 3 === 0;
      const [x1, y1] = polar(major ? 100 : 103, i * 10);
      const [x2, y2] = polar(108, i * 10);
      ticksG.appendChild(mk('line', {
        x1: x1.toFixed(2), y1: y1.toFixed(2), x2: x2.toFixed(2), y2: y2.toFixed(2),
        class: 'e-stroke', 'stroke-width': major ? 1.4 : 0.7, opacity: major ? 0.9 : 0.45
      }));
    }
    // Iris lifleri
    for (let i = 0; i < 14; i++) {
      const [x1, y1] = polar(17, i * (360 / 14));
      const [x2, y2] = polar(29, i * (360 / 14) + 5);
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
      Eye.kick *= 0.9;
      const beat = clamp(lv.bass + Eye.kick, 0, 1.5);
      const s = 1 + beat * 0.22;
      if (rings) rings.setAttribute('transform', `translate(120 120) scale(${(1 + beat * 0.07).toFixed(3)}) translate(-120 -120)`);
      card.style.setProperty('--beat', beat.toFixed(2));
      iris.setAttribute('transform', `translate(${pos.x.toFixed(2)} ${pos.y.toFixed(2)}) translate(120 120) scale(${s.toFixed(3)}) translate(-120 -120)`);
      if (pupil) pupil.setAttribute('transform', `translate(${(pos.x * PUPIL_EXTRA).toFixed(2)} ${(pos.y * PUPIL_EXTRA).toFixed(2)})`);
      if (halo) halo.setAttribute('opacity', clamp(0.15 + beat * 0.7, 0, 1).toFixed(2));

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
    let purging = false;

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
        'Proje       : Görme Engelliler İçin Akıllı Baston (TÜBİTAK 2209-A)'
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
    const NF_ART = String.raw`
       .-~~~~~~~~~~~-.
    .-'   .-=====-.   '-.
   /    .'  ( @ )  '.    \
  <    :    '---'    :    >
   \    '.         .'    /
    '-.   '-.___.-'   .-'
       '-._________.-'
          |/\    /\|
          '  \__/  '
`.split('\n').filter(l => l.trim());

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
        ['OS', 'CallahanOS v2.6'],
        ['Host', 'OSTİM Teknik BTMYO'],
        ['Kernel', 'C / Linux / AWS'],
        ['Focus', 'Cyber Security & Embedded'],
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

    /* ---------- matrix: tam ekran Canvas katmanı (ESC / Ctrl+C / dokun: çık) ---------- */
    function matrix() {
      mode = 'matrix';
      busy = true;
      hideInput();
      Eye.setMode('matrix');

      const cv = document.createElement('canvas');
      cv.className = 'matrix-overlay';
      cv.setAttribute('aria-hidden', 'true');
      const hint = document.createElement('div');
      hint.className = 'matrix-hint';
      hint.textContent = 'MATRIX LINK · ESC / Ctrl+C / dokun: çık';
      document.body.appendChild(cv);
      document.body.appendChild(hint);
      const ctx = cv.getContext('2d');
      const CH = '01{}<>/;$#=+*ABCDEFx|\\%&';
      const FS = 16;
      let w = 0, h = 0, cols = 0, drops = [], speeds = [], raf = 0, done = false;
      let last = performance.now();

      function size() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = window.innerWidth;
        h = window.innerHeight;
        cv.width = Math.floor(w * dpr);
        cv.height = Math.floor(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, w, h);
        cols = Math.ceil(w / FS);
        drops = Array.from({ length: cols }, () => rand(-40, 0));
        speeds = Array.from({ length: cols }, () => rand(0.35, 1.6));   // her sütunun hızı farklı
      }
      size();

      function frame(now) {
        if (done) return;
        raf = requestAnimationFrame(frame);
        const dt = Math.min((now - last) / 16.67, 3);
        last = now;
        ctx.fillStyle = 'rgba(0,0,0,.09)';
        ctx.fillRect(0, 0, w, h);
        ctx.font = FS + 'px "JetBrains Mono", monospace';
        ctx.textBaseline = 'top';
        for (let i = 0; i < cols; i++) {
          const x = i * FS;
          const prevRow = Math.floor(drops[i]);
          drops[i] += speeds[i] * dt * 0.5;
          const row = Math.floor(drops[i]);
          if (row !== prevRow && prevRow >= 0) {
            ctx.fillStyle = '#00ff9c';
            ctx.fillText(pick(CH), x, prevRow * FS);
          }
          if (row >= 0) {
            const g = Math.random();
            if (g < 0.012) {                       // kırmızı / mavi glitch karakter
              const c = g < 0.006 ? '#ff1e38' : '#00f0ff';
              ctx.shadowColor = c;
              ctx.shadowBlur = 12;
              ctx.fillStyle = c;
            } else {
              ctx.fillStyle = '#ffffff';
            }
            ctx.fillText(pick(CH), x, row * FS);
            ctx.shadowBlur = 0;
          }
          if (row * FS > h && Math.random() > 0.975) {
            drops[i] = rand(-20, 0);
            speeds[i] = rand(0.35, 1.6);
          }
        }
      }

      function exit() {
        if (done) return;
        done = true;
        cancelAnimationFrame(raf);
        document.removeEventListener('keydown', onKey, true);
        window.removeEventListener('resize', size);
        cv.remove();
        hint.remove();
        showInput();
        busy = false;
        setMode('normal');
        Eye.setMode('normal');
        print('[matrix] bağlantı kesildi. Normal moda dönüldü.', 'dim');
        input.focus();
        scrollDown();
      }
      function onKey(e) {
        if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c')) {
          e.preventDefault();
          e.stopPropagation();
          exit();
        }
      }
      document.addEventListener('keydown', onKey, true);
      window.addEventListener('resize', size);
      cv.addEventListener('pointerdown', exit);
      raf = requestAnimationFrame(frame);
    }

    /* ---------- hack / breach: tam ekran alarm + brute-force + ACCESS GRANTED ---------- */
    let alertTimer = null;

    function randomIP() {
      const oct = () => 1 + Math.floor(Math.random() * 254);
      let first;
      do { first = 11 + Math.floor(Math.random() * 213); } while (first === 127);
      return `${first}.${oct()}.${oct()}.${oct()}`;
    }

    function hackAlert() {
      if (busy) return;
      busy = true;
      clearTimeout(alertTimer);
      const overlay = $('#alert-overlay');
      if (overlay) overlay.classList.add('on');
      Eye.setMode('hack');
      Eye.glitch();
      Sound.siren();
      print('[!] YETKİSİZ ERİŞİM GİRİŞİMİ TESPİT EDİLDİ!', 'err');
      print('[!] IP adresiniz loglandı: ' + randomIP(), 'err');
      const line = print('', 'err');
      const SECRET = 'C4ll@h4n#2026';
      const GLY = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%&*';
      let locked = 0, tries = 0, tick = 0;
      scrollDown();

      const timer = setInterval(() => {
        tick++;
        tries += 1 + Math.floor(Math.random() * 9000);
        if (tick % 5 === 0 && locked < SECRET.length) locked++;
        let s = SECRET.slice(0, locked);
        for (let i = locked; i < SECRET.length; i++) s += pick(GLY);
        const bar = '#'.repeat(Math.round(locked / SECRET.length * 10)).padEnd(10, '.');
        line.textContent = `[BRUTE-FORCE] ${s}  deneme: ${tries.toLocaleString('tr-TR')}  [${bar}]`;
        scrollDown();
        if (locked >= SECRET.length) { clearInterval(timer); finish(); }
      }, 55);

      function finish() {
        line.className = 'term-line ok';
        line.textContent = `[BRUTE-FORCE] ${SECRET}  → anahtar çözüldü`;
        print('[✔] ACCESS GRANTED', 'ok');
        print('[✔] Şaka lan şaka gül diye :)', 'ok');
        scrollDown();
        alertTimer = setTimeout(() => {
          if (overlay) overlay.classList.remove('on');
          Eye.setMode('normal');
          busy = false;
          scrollDown();
        }, 2200);
      }
    }

    /* ---------- Müzik ---------- */
    const EQ = '▁▂▃▄▅▆▇█';
    const meter = (frac, n) => {
      const f = Math.round(clamp(frac, 0, 1) * n);
      return '█'.repeat(f) + '░'.repeat(n - f);
    };
    const mmss = s => (isFinite(s) && s >= 0) ? `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '--:--';
    function npState() {
      const st = Sound.status();
      return { st, isPlaying: st.playing, state: st.playing ? '▶ Çalıyor' : (st.started ? '❚❚ Duraklatıldı' : '■ Durdu') };
    }
    function npTime() {
      const { st } = npState();
      return `  Süre    : ${mmss(st.cur)} / ${mmss(st.dur)}${st.synth ? ' ⟳' : ''}  [${meter(isFinite(st.dur) && st.dur > 0 ? st.cur / st.dur : 0, 20)}]`;
    }
    function npEq() {
      const lv = Sound.sample(performance.now());
      return '  EQ      : ' + lv.bars.map(v => EQ[clamp(Math.round(v * 7), 0, 7)]).join(' ');
    }
    function volLine() {
      const pct = Math.round(Sound.volume * 100);
      return `  Ses     : [${meter(Sound.volume, 10)}] ${pct}%${Sound.muted ? '  (SESSİZ)' : ''}`;
    }
    function nowPlaying() {
      const { isPlaying, state } = npState();
      print('♪ NOW PLAYING', 'info');
      print(`  Parça   : Track ${Sound.current + 1}/${Sound.TRACKS.length}  (${Sound.label()})`);
      print(`  Durum   : ${state}`, isPlaying ? 'ok' : 'dim');
      const vl = print(volLine());
      const tl = print(npTime(), 'info');
      const el = print(npEq(), 'info');
      if (isPlaying && !reduceMotion) {
        // Çalarken süre ve ekolayzer satırları ~8 sn canlı güncellenir
        const t0 = Date.now();
        const iv = setInterval(() => {
          if (!el.isConnected || Date.now() - t0 > 8000) { clearInterval(iv); return; }
          tl.textContent = npTime();
          el.textContent = npEq();
          vl.textContent = volLine();
        }, 250);
      }
    }
    function musicList() {
      print('Müzik Çalar:', 'info');
      Sound.TRACKS.forEach((t, i) => print(`  [${i + 1}] Track ${i + 1}  (${t})`));
      print('');
      nowPlaying();
      print('Komutlar: play [1-3] · pause · stop · next · prev · vol <0-100> · mute · unmute · nowplaying', 'dim');
    }
    function setVol(args) {
      if (!args.length) { print(volLine().trim(), 'info'); return; }
      const raw = args[0];
      let n = Number(raw.replace(/^[+-]/, ''));
      if (!raw || !/^[+-]?\d{1,3}$/.test(raw) || n > 100) { print('Kullanım: vol <0-100>  (örn. vol 40, vol +10, vol -10)', 'err'); return; }
      if (/^[+-]/.test(raw)) n = Math.round(Sound.volume * 100) + (raw[0] === '-' ? -n : n);
      Sound.setVolume(clamp(n, 0, 100) / 100);
      print(volLine().trim(), 'ok');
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

    /* ---------- Arcade oyunlar (arcade.js) + skor tabloları ---------- */
    const GAME_TITLES = { snake: 'CYBER SNAKE', invaders: 'SPACE BREACH' };

    function launchGame(name) {
      if (!window.CallahanArcade) { print('Oyun modülü yüklenemedi (arcade.js bulunamadı).', 'err'); return; }
      const title = GAME_TITLES[name];
      mode = 'game';
      busy = true;
      hideInput();
      print(`${title} başlatılıyor… (Esc: çık)`, 'info');
      window.CallahanArcade.start(name, {
        sfx: (f, d, t, g) => Sound.tone(f, d, t, g, true),
        kick: v => { Eye.kick = Math.max(Eye.kick, v); },
        glitch: () => Eye.glitch(),
        onExit: res => {
          showInput();
          busy = false;
          setMode('normal');
          print(`${title} kapatıldı. Skor: ${res.score}  Rekor: ${res.best}`, 'dim');
          if (res.score > 0 && res.newBest) {
            print('Yeni kişisel rekor! Skor tablosuna girmek için takma ad yaz (maks 12 karakter, boş bırakırsan atlanır):', 'info');
            pending = { game: name, score: res.score };
            setMode('nick', 'takma ad>');
          }
          input.focus();
          scrollDown();
        }
      });
    }

    const LS_ARCADE = g => 'callahan_arcade_' + g;
    const validArcade = s => s && typeof s.nick === 'string' && typeof s.score === 'number';
    function readLocalArcade(game) {
      try { const a = JSON.parse(localStorage.getItem(LS_ARCADE(game)) || '[]'); return Array.isArray(a) ? a.filter(validArcade) : []; }
      catch (e) { return []; }
    }
    function writeLocalArcade(game, entry) {
      try {
        const a = readLocalArcade(game);
        a.push(entry);
        localStorage.setItem(LS_ARCADE(game), JSON.stringify(a));
      } catch (e) { /* yoksay */ }
    }
    async function saveArcadeScore(game, nick, score) {
      busy = true;
      const entry = { nick, score: Math.round(score), date: Date.now() };
      print('Skor kaydediliyor...', 'dim');
      let where = 'yerel yedek';
      let warn = '';
      if (cloudOn() && entry.score > 0 && entry.score < 1000000) {
        try {
          await fetchJSON(dbBase() + `/arcade/${game}.json`, { method: 'POST', body: JSON.stringify(entry) });
          where = 'bulut (Firebase)';
        } catch (e) {
          warn = 'Buluta ulaşılamadı, skor yerel yedeğe yazıldı.';
          writeLocalArcade(game, entry);
        }
      } else {
        writeLocalArcade(game, entry);
      }
      print(`✔ Skor kaydedildi [${where}]: ${nick} - ${entry.score} puan (${GAME_TITLES[game]})`, 'ok');
      if (warn) print(warn, 'err');
      print(`Sıralamayı görmek için: skorlar ${game}`, 'dim');
      busy = false;
      scrollDown();
    }
    async function showArcade(game) {
      busy = true;
      print(`${GAME_TITLES[game]} skorları getiriliyor...`, 'dim');
      let list = [];
      let source = 'yerel yedek (FIREBASE_DB_URL boş)';
      if (cloudOn()) {
        try {
          let data;
          try { data = await fetchJSON(dbBase() + `/arcade/${game}.json?orderBy=%22score%22&limitToLast=10`); }
          catch (e) { data = await fetchJSON(dbBase() + `/arcade/${game}.json`); }
          list = Object.values(data || {}).filter(validArcade);
          source = 'bulut (Firebase)';
        } catch (e) {
          list = readLocalArcade(game);
          source = 'yerel yedek (buluta ulaşılamadı)';
        }
      } else {
        list = readLocalArcade(game);
      }
      list.sort((a, b) => b.score - a.score || (a.date || 0) - (b.date || 0));
      list = list.slice(0, 10);
      if (!list.length) {
        print(`Henüz skor yok. İlk sen ol: ${game}`, 'dim');
      } else {
        print(`${GAME_TITLES[game]} — İLK 10`, 'info');
        print('Sıra | Kullanıcı     | Skor   | Tarih', 'info');
        print('-----+---------------+--------+-----------');
        list.forEach((s, i) => {
          const d = s.date ? new Date(s.date).toLocaleDateString('tr-TR') : '-';
          print(`${String(i + 1).padEnd(4)} | ${String(s.nick).slice(0, 12).padEnd(13)} | ${String(Math.round(s.score)).padEnd(6)} | ${d}`, i === 0 ? 'ok' : '');
        });
        print('Kaynak: ' + source, 'dim');
      }
      busy = false;
      scrollDown();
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
      if (pending.game) {
        const g = pending.game, sc = pending.score;
        pending = null;
        setMode('normal');
        saveArcadeScore(g, nick, sc);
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

    /* ---------- AWS & ağ simülasyonları (veriler örnektir, gerçek kaynak sorgulanmaz) ---------- */
    const BUCKET = 'callahan-dev-storage-2026';
    const SESSION_T0 = Date.now();
    const EC2_IP = `3.${70 + Math.floor(Math.random() * 120)}.${1 + Math.floor(Math.random() * 250)}.${1 + Math.floor(Math.random() * 250)}`;

    function table(head, rows) {
      const w = head.map((h, i) => Math.max(h.length, ...rows.map(r => String(r[i]).length)));
      const bar = (l, m, r) => l + w.map(n => '─'.repeat(n + 2)).join(m) + r;
      const line = cells => '│' + cells.map((c, i) => ' ' + String(c).padEnd(w[i]) + ' ').join('│') + '│';
      return [bar('┌', '┬', '┐'), line(head), bar('├', '┼', '┤'), ...rows.map(line), bar('└', '┴', '┘')];
    }
    function fmtBytes(n) {
      if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MiB';
      if (n >= 1024) return (n / 1024).toFixed(1) + ' KiB';
      return n + ' B';
    }

    function awsS3Ls() {
      const files = [
        ['2026-11-02 14:21:07', 1284, 'README.md'],
        ['2026-11-18 09:12:44', 733, 'hedefler.log'],
        ['2026-11-18 09:12:44', 412, 'sistem_bilgisi.sh'],
        ['2026-11-21 17:03:10', 214830, 'resume-dogukan-ozkan.pdf'],
        ['2026-12-01 23:48:51', 4821990, 'site-backup-2026-12.zip']
      ];
      print(`s3://${BUCKET}  [simülasyon]`, 'info');
      ['backups/', 'music/', 'site/'].forEach(p => print(' '.repeat(31) + 'PRE ' + p, 'dim'));
      let total = 0;
      files.forEach(([d, s, n]) => {
        total += s;
        print(`${d} ${String(s).padStart(10)} ${n}`);
      });
      print('');
      print(`Total Objects: ${files.length}   Total Size: ${total} bytes (${fmtBytes(total)})`, 'dim');
    }

    function awsEc2() {
      const up = Math.floor((Date.now() - SESSION_T0) / 1000) + 12 * 86400 + 4 * 3600 + 17 * 60;
      const d = Math.floor(up / 86400);
      const hh = String(Math.floor(up / 3600) % 24).padStart(2, '0');
      const mm = String(Math.floor(up / 60) % 60).padStart(2, '0');
      const ss = String(up % 60).padStart(2, '0');
      print('aws ec2 describe-instances --region eu-central-1  [simülasyon]', 'info');
      table(
        ['InstanceId', 'Type', 'State', 'AZ', 'Public IP', 'Uptime'],
        [['i-0callahan2026', 't3.micro', 'running', 'eu-central-1a', EC2_IP, `${d}d ${hh}:${mm}:${ss}`]]
      ).forEach(l => print(l, 'ok'));
    }

    function awsStatus() {
      const used = 13.42, credit = 200;
      const n = Math.round(used / credit * 20);
      print('AWS durum özeti — eu-central-1  [simülasyon]', 'info');
      print('  EC2   i-0callahan2026        ● running      status checks 2/2 passed', 'ok');
      print(`  S3    ${BUCKET}  ● available    5 nesne`, 'ok');
      print('  IAM   callahan-admin         ● MFA aktif', 'ok');
      print('');
      print('Maliyet & kredi', 'info');
      print(`  Kredi kullanımı : $${used.toFixed(2)} / $${credit.toFixed(2)}  [${'#'.repeat(n).padEnd(20, '.')}]`);
      print('  Bu ay tahmini   : $0.87  (Free Tier kapsamında)');
      print('  Bakiye          : $' + (credit - used).toFixed(2));
      print('');
      print('SAĞLIK: ALL SYSTEMS OPERATIONAL', 'ok');
    }

    function awsCmd(args) {
      const a = args.map(x => x.toLowerCase());
      if (a[0] === 's3' && a[1] === 'ls') {
        const target = args[2];
        if (target && !target.startsWith('-') && target.replace(/\/+$/, '') !== 's3://' + BUCKET) {
          print(`An error occurred (NoSuchBucket) when calling the ListObjectsV2 operation: ${target.slice(0, 60)}`, 'err');
          return;
        }
        awsS3Ls();
      } else if (a[0] === 'ec2' && a[1] === 'describe-instances') {
        awsEc2();
      } else if (a[0] === 'status') {
        awsStatus();
      } else {
        print('Kullanım:', 'err');
        print('  aws s3 ls                    bucket içeriği');
        print('  aws ec2 describe-instances   sunucu durumu');
        print('  aws status                   altyapı sağlığı ve maliyet');
      }
    }

    function nmapCmd(args) {
      const tgt = args.filter(a => !a.startsWith('-'))[0] || 'callahan.dev';
      if (!/^[A-Za-z0-9.-]{1,60}$/.test(tgt)) { print('Geçersiz hedef (harf, rakam, nokta, tire).', 'err'); return; }
      const ip = randomIP();
      const open = [
        ['22/tcp', 'ssh', 'OpenSSH 8.9p1 Ubuntu 3ubuntu0.7'],
        ['80/tcp', 'http', 'nginx 1.24.0'],
        ['443/tcp', 'https', 'nginx 1.24.0 (TLS 1.3)'],
        ['8080/tcp', 'http-proxy', 'Squid http proxy 5.7']
      ];
      const seq = [
        ['Starting Nmap 7.94 ( https://nmap.org )  [SİMÜLASYON]', 'info'],
        [`Nmap scan report for ${tgt} (${ip})`, ''],
        ['Host is up (0.012s latency).', 'dim'],
        ['Initiating SYN Stealth Scan  [###.......] 30%', 'dim'],
        ['Initiating SYN Stealth Scan  [######....] 60%', 'dim'],
        ['Initiating SYN Stealth Scan  [##########] 100%', 'dim'],
        ['PORT       STATE SERVICE     VERSION', 'info']
      ];
      open.forEach(([p, s, v]) => seq.push([`${p.padEnd(10)} open  ${s.padEnd(11)} ${v}`, 'ok']));
      seq.push(['Service detection performed. 1 IP address (1 host up) scanned in 3.42 seconds', 'dim']);
      seq.push(['Gerçek bir tarama yapılmadı; çıktı örnektir.', 'dim']);
      printSeq(seq, 320);
    }

    /* ---------- Komutlar ---------- */
    const row = (c, d) => print('  ' + c.padEnd(27) + '- ' + d);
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
          ['whoami / tarih', 'kullanıcı / sistem tarihi']
        ].forEach(([c, d]) => row(c, d));
        print('╠═ BULUT & AĞ ══════════════════════════', 'info');
        [
          ['aws s3 ls', 'S3 bucket içeriği (simülasyon)'],
          ['aws ec2 describe-instances', 'EC2 durumu (simülasyon)'],
          ['aws status', 'altyapı sağlığı + maliyet özeti'],
          ['nmap -sV <hedef>', 'port tarama animasyonu'],
          ['traceroute <hedef>', 'ağ paketi izleme simülasyonu'],
          ['github / repos', 'GitHub repoları (canlı API)']
        ].forEach(([c, d]) => row(c, d));
        print('╠═ SİBER & SİSTEM ══════════════════════', 'info');
        [
          ['hack / breach', 'sakın deneme 😈 (tam ekran alarm)'],
          ['matrix', 'tam ekran matrix (Esc / Ctrl+C: çık)'],
          ['neofetch', 'sistem bilgisi'],
          ['htop', 'ASCII CPU/RAM/EC2 monitörü (q: çık)'],
          ['hash <metin>', 'SHA-256 özeti'],
          ['cipher <metin>', 'Base64 + ROT13 + SHA-256 (-d: çöz)'],
          ['ls / cat <dosya>', 'sanal dosyalar'],
          ['sound on/off', 'klavye geri bildirim sesleri'],
          ['clear', 'ekranı temizler']
        ].forEach(([c, d]) => row(c, d));
        print('╠═ MÜZİK ═══════════════════════════════', 'info');
        [
          ['music / nowplaying', 'parça listesi + çalan parça, EQ'],
          ['play [1-3]', 'parçayı çal'],
          ['pause / stop', 'duraklat / durdur'],
          ['next / prev', 'sonraki / önceki parça'],
          ['vol <0-100>', 'ses seviyesi (+10 / -10 de olur)'],
          ['mute / unmute', 'sesi kapat / aç']
        ].forEach(([c, d]) => row(c, d));
        print('╠═ OYUNLAR & SIRALAMA ══════════════════', 'info');
        [
          ['snake', 'Cyber Snake (kombo, firewall, power-up)'],
          ['invaders / game', 'Space Breach (dalgalar, kalkan)'],
          ['sayi', 'sayı tahmin oyunu'],
          ['hiz', 'yazma hızı testi (WPM)'],
          ['skorlar [snake|invaders]', 'ilk 10 liderlik tablosu']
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
      clear() {
        const snap = Array.from(out.children);
        if (!snap.length || purging) return;
        if (reduceMotion) { snap.forEach(n => n.remove()); return; }
        purging = true;
        const tail = snap.slice(-30);
        snap.slice(0, -30).forEach(n => n.remove());
        tail.forEach((n, i) => { n.style.animationDelay = (i * 5) + 'ms'; n.classList.add('purge'); });
        const lab = print('[PURGING BUFFER...]', 'purge-label');
        scrollDown();
        setTimeout(() => {
          tail.forEach(n => n.remove());
          lab.remove();
          purging = false;
          body.scrollTop = 0;
          input.focus();
        }, 340);
      },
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
      aws(args) { awsCmd(args); },
      nmap(args) { nmapCmd(args); },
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
      nowplaying() { nowPlaying(); },
      vol(args) { setVol(args); },
      mute() { Sound.setMuted(true); print('Ses kapatıldı. (unmute ile aç)', 'info'); },
      unmute() { Sound.setMuted(false); print('Ses açıldı. ' + volLine().trim(), 'ok'); },
      play(args) {
        if (!args.length) { Sound.resumeOrPlay(); return; }
        const n = Number(args[0]);
        if (!Number.isInteger(n) || n < 1 || n > Sound.TRACKS.length) { print(`Geçersiz parça. Kullanım: play 1 … play ${Sound.TRACKS.length}`, 'err'); return; }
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
      snake() { launchGame('snake'); },
      invaders() { launchGame('invaders'); },
      game() { launchGame('invaders'); },
      hiz() { startTyping(); },
      skorlar(args) {
        const g = (args[0] || '').toLowerCase();
        if (g === 'snake' || g === 'invaders') showArcade(g); else showScores();
      }
    };
    commands['hakkımda'] = commands.hakkimda;
    commands.repos = commands.github;
    commands.breach = commands.hack;
    commands.volume = commands.vol;
    commands.np = commands.nowplaying;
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
    print('CallahanOS v2.6 — hoş geldin!', 'info');
    print("Komutlar için 'help' yaz. Müzik: play 1, vol 50, nowplaying · Yeni: aws, nmap, invaders", 'dim');
    print('');

    input.addEventListener('keydown', e => {
      if (['snake', 'game', 'matrix', 'htop'].includes(mode)) return;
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
      if (['snake', 'game', 'matrix', 'htop'].includes(mode)) return;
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
        nav('Yetenekler', 'yetenekler'), nav('Eğitim & Başarılar', 'egitim'),
        nav('Terminal', 'terminal'), nav('İletişim Formu', 'iletisim'), nav('Bağlantılar', 'baglantilar'),
        { g: 'Kopyala', label: 'E-posta adresini kopyala', act: () => copyText(EMAIL, 'E-posta') },
        { g: 'Kopyala', label: 'GitHub bağlantısını kopyala', act: () => copyText(GITHUB_URL, 'GitHub bağlantısı') },
        { g: 'Kopyala', label: 'LinkedIn bağlantısını kopyala', act: () => copyText(LINKEDIN_URL, 'LinkedIn bağlantısı') },
        { g: 'Aç', label: 'GitHub profilini aç', act: () => window.open(GITHUB_URL, '_blank', 'noopener') },
        { g: 'Aç', label: 'LinkedIn profilini aç', act: () => window.open(LINKEDIN_URL, '_blank', 'noopener') },
        term('hack', 'hack'), term('breach', 'breach'), term('matrix', 'matrix'),
        term('play 1', 'play 1'), term('play 2', 'play 2'), term('play 3', 'play 3'),
        term('stop (müziği durdur)', 'stop'), term('nowplaying', 'nowplaying'), term('vol 50', 'vol 50'), term('mute', 'mute'),
        term('snake', 'snake'), term('invaders', 'invaders'), term('aws s3 ls', 'aws s3 ls'), term('aws status', 'aws status'), term('nmap', 'nmap -sV callahan.dev'), term('github', 'github'), term('htop', 'htop'),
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
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !document.body.classList.contains('game-open')) {
          e.preventDefault();
          if (overlay.hidden) open(); else close();
        }
      });
    }
    return { init, open, close };
  })();

  /* ----------------------------------------------------------
     12. KOPYALA BUTONLARI
     ---------------------------------------------------------- */
  function initMisc() {
    $$('.copy-btn[data-copy]').forEach(btn => {
      btn.addEventListener('click', () => copyText(btn.dataset.copy, btn.getAttribute('aria-label').replace(/ (bağlantısını|adresini) kopyala$/, '')));
    });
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
    initDock();
    initTyping();
    initTerminal();
    Palette.init();
    initMisc();
    initForm();
    initFX();
    initReveal();
  });
})();
