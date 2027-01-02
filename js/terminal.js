/* ==========================================================
   CALLAHAN // terminal.js — CallahanOS mini terminal
   - Sayfanın üstünde bir pencere: üst bardaki düğme, Ctrl+J, CAL,
     komut paleti ya da #terminal bağlantısı açar; Esc kapatır.
   - Güvenlik: tüm girdi/çıktı textContent ile basılır, innerHTML
     hiçbir yerde kullanılmaz. Girdi uzunluğu ve karakter seti
     sınırlandırılır.
   - Çıktılar daktilo efektiyle yazılır; tıklama veya tuşa basma
     yazımı anında tamamlar.
   - clear: tarama (sweep) + solma animasyonuyla temizler.
   - hiz: güvenlik / ağ / Linux komutları yazma hızı testi
     (WPM + doğruluk).
   - Dil değişince tüm geçmiş seçili dilde yeniden çizilir.
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.register) return;

  var L = function (o) { return CX.pick(o); };
  var SIM = function () { return [CX.t('term.sim'), 'dim']; };

  /* ---------- Komut tanımları ----------
     Her komut, seçili dile göre [metin, sınıf] satırları üreten
     bir fonksiyon döndürür. */
  var CMDS = {
    help: {
      desc: { tr: 'komut listesini gösterir', en: 'lists available commands' },
      out: function () {
        var lines = [[L({ tr: 'Kullanılabilir komutlar:', en: 'Available commands:' }), 'head']];
        ORDER.forEach(function (k) {
          var name = k === 'aws' ? 'aws s3 ls' : k === 'cal' ? 'cal <soru>' : k;
          var pad = name; while (pad.length < 12) pad += ' ';
          lines.push(['  ' + pad + L(CMDS[k].desc), '']);
        });
        lines.push(['', '']);
        lines.push([L({ tr: 'İpucu: Tab ile tamamla, ↑/↓ ile geçmişte gezin.', en: 'Tip: Tab to complete, ↑/↓ to browse history.' }), 'dim']);
        return lines;
      }
    },
    whoami: {
      desc: { tr: 'kısa profil', en: 'short profile' },
      out: function () {
        return [
          ['Doğukan Özkan (callahan)', 'head'],
          [L({ tr: 'Rol      : Bilgisayar Programcılığı Öğrencisi · OSTİM Teknik Üniversitesi', en: 'Role     : Computer Programming Student · OSTİM Technical University' }), ''],
          [L({ tr: 'Altyapı  : Elektrik-Elektronik ve Haberleşme · Ustalık Belgesi', en: 'Base     : Electrical-Electronics & Communication · Master Craftsman Cert.' }), ''],
          [L({ tr: 'Saha     : 2x savunma sanayii stajı (UDEA Elektronik, CS Savunma)', en: 'Field    : 2x defence industry internships (UDEA Electronics, CS Defence)' }), ''],
          [L({ tr: 'Program  : Türkiye Siber Vatan 2027', en: 'Programme: Türkiye Cyber Homeland 2027' }), ''],
          [L({ tr: 'Odak     : ağ güvenliği, Linux, AWS, gömülü sistemler', en: 'Focus    : network security, Linux, AWS, embedded systems' }), ''],
          [L({ tr: 'Konum    : Ankara, TR', en: 'Location : Ankara, TR' }), '']
        ];
      }
    },
    udea: {
      desc: { tr: 'UDEA Elektronik stajı', en: 'UDEA Electronics internship' },
      out: function () {
        return [
          ['[ UDEA ELEKTRONİK ]', 'head'],
          [L({ tr: '› Kolaboratif robot (cobot) kollu üretim hücreleri', en: '› Production cells with collaborative robot (cobot) arms' }), ''],
          [L({ tr: '› Görüntü işleme kameralı otomatik PCB test ve taşıma hatları', en: '› Automated PCB test and handling lines with machine vision' }), ''],
          [L({ tr: '› Kurumsal iş akışı, teknik doküman okuma, ekip sorumluluğu', en: '› Corporate workflow, technical documentation, team responsibility' }), ''],
          [L({ tr: 'Kazanım: otomasyon ve makine görüşü sistemlerinin üretimdeki kurgusu.', en: 'Takeaway: how automation and machine vision are designed into production.' }), 'info']
        ];
      }
    },
    cssavunma: {
      desc: { tr: 'CS Savunma ve Havacılık stajı', en: 'CS Defence & Aerospace internship' },
      out: function () {
        return [
          ['[ CS SAVUNMA VE HAVACILIK ]', 'head'],
          [L({ tr: '› IPC/WHMA-A-620: veri, güç, fiber ve RF kablo ağaçları', en: '› IPC/WHMA-A-620: data, power, fibre and RF wire harnesses' }), ''],
          [L({ tr: '› IPC-A-610: ESD korumalı alanda el dizgiciliği ve lehimleme', en: '› IPC-A-610: hand assembly and soldering in an ESD-protected area' }), ''],
          [L({ tr: '› Otomatik kablo kesme/uç açma, DMC sıkma, mikroskop altında lehim kontrolü', en: '› Automatic wire cut/strip, DMC crimping, microscope solder inspection' }), ''],
          [L({ tr: '› Çekme testi ve yüksek gerilim izolasyon (DC/AC Hipot) testleri', en: '› Pull testing and high-voltage insulation (DC/AC Hipot) testing' }), ''],
          [L({ tr: 'Kazanım: sıfır hata toleransı, ölçerek doğrulama, kök neden analizi.', en: 'Takeaway: zero-defect tolerance, verification by measurement, root cause analysis.' }), 'info']
        ];
      }
    },
    arduino: {
      desc: { tr: 'gömülü sistem geçmişi', en: 'embedded systems background' },
      out: function () {
        return [
          ['[ ARDUINO & EMBEDDED ]', 'head'],
          [L({ tr: '01 Akıllı ev otomasyonu   sensör tabanlı aydınlatma/cihaz kontrolü', en: '01 Smart home automation  sensor-based lighting/appliance control' }), ''],
          [L({ tr: '02 Robot kol              servo ile çok eksenli konum kontrolü', en: '02 Robot arm              multi-axis position control with servos' }), ''],
          [L({ tr: '03 Otonom araç            mesafe sensörüyle engel algılama', en: '03 Autonomous vehicle     obstacle detection with a distance sensor' }), '']
        ];
      }
    },
    sibervatan: {
      desc: { tr: 'Siber Vatan 2027 programı', en: 'Cyber Homeland 2027 programme' },
      out: function () {
        return [
          ['[ TÜRKİYE SİBER VATAN 2027 ]', 'head'],
          [L({ tr: 'Kurum : Ankara Kalkınma Ajansı', en: 'Body  : Ankara Development Agency' }), ''],
          [L({ tr: 'Odak  : siber güvenlik eğitimi ve yetkinlik gelişimi', en: 'Focus : cyber security training and skills development' }), ''],
          [L({ tr: "Detay : 'Eğitim & Sertifikalar' sayfası", en: "More  : 'Education & Certificates' page" }), 'info']
        ];
      }
    },
    amiral: {
      desc: { tr: 'Amiral Defence vitrin projesi', en: 'Amiral Defence flagship project' },
      out: function () {
        var d = (CX.data && CX.data.amiral) || {};
        var lines = [['[ ' + String(d.title || 'AMIRAL DEFENCE').toUpperCase() + ' ]', 'head'],
          [L({ tr: 'Durum : ', en: 'Status: ' }) + L(d.status), 'warn'],
          [L(d.summary), '']];
        (d.architecture || []).forEach(function (a) { lines.push(['› ' + L(a), '']); });
        if (d.tech && d.tech.length) lines.push(['Stack : ' + d.tech.join(' · '), 'info']);
        return lines;
      }
    },
    grid: {
      desc: { tr: 'GRID girişim fikri (geliştiriliyor)', en: 'GRID startup idea (in development)' },
      out: function () {
        return [
          ['[ GRID · ' + L({ tr: 'GİRİŞİM FİKRİ', en: 'STARTUP IDEA' }) + ' ]', 'head'],
          [L({ tr: 'Durum : Geliştirme aşamasında, henüz aktif değil', en: 'Status: In development, not active yet' }), 'warn'],
          [L({ tr: 'Fikir : Online otomobil fuarı ve araç oylama platformu, pilot bölge Ankara', en: 'Idea  : Online car show and car voting platform, pilot region Ankara' }), ''],
          ['Stack : React · TypeScript · Vite · Supabase', 'info']
        ];
      }
    },
    baston: {
      desc: { tr: 'TÜBİTAK 2209-A Akıllı Baston', en: 'TÜBİTAK 2209-A Smart Cane' },
      out: function () {
        return [
          ['[ TÜBİTAK 2209-A · ' + L({ tr: 'AKILLI BASTON', en: 'SMART CANE' }) + ' ]', 'head'],
          [L({ tr: 'Durum : Şu an durdu (tasarım aşamasında)', en: 'Status: Currently on hold (design stage)' }), 'warn'],
          [L({ tr: 'Rol   : Proje ve yazılım geliştirme', en: 'Role  : Project and software development' }), ''],
          [L({ tr: 'Akış  : [Ultrasonik Sensör] -> [Mikrodenetleyici] -> [Bluetooth Sesli Uyarı]', en: 'Flow  : [Ultrasonic Sensor] -> [Microcontroller] -> [Bluetooth Voice Alert]' }), 'info']
        ];
      }
    },
    aws: {
      desc: { tr: 'S3 kovalarını listeler (simülasyon)', en: 'lists S3 buckets (simulation)' },
      out: function (args) {
        if (isFilm('aws', args)) {
          return [
            ['StartInstances: i-07be52d0a91f4c8e2 (zifir)', 'info'],
            [L({ tr: 'UYARI  bu örnek karantinada. Neden: kendi kendine çalışmaya başladı.', en: 'WARNING  this instance is quarantined. Reason: it started running by itself.' }), 'warn'],
            ['stopped -> pending -> running', 'err'],
            [L({ tr: 'Kısa film: 2 dk 26 sn, sesli. Ani parlama ve patlama içerir.', en: 'Short film: 2 min 26 s, with sound. Contains flashes and explosions.' }), 'dim']
          ];
        }
        if (isUzayClear('aws', args)) return [];
        if (isUzay('aws', args)) {
          return [
            ['GroundStation: ReserveContact  satellite=callahan-1  region=orbit-1', 'info'],
            [L({ tr: 'Bağlantı penceresi açık. Son Emir görevi hazırlanıyor.', en: 'Contact window is open. Preparing mission The Last Order.' }), ''],
            [L({ tr: 'Kısa film: 3 dk 36 sn, sesli. Savaş sahnesi, ani parlama ve patlama içerir.', en: 'Short film: 3 min 36 s, with sound. Contains war scenes, flashes and explosions.' }), 'dim']
          ];
        }
        if (args.join(' ') !== 's3 ls') {
          return [
            [L({ tr: 'kullanım: aws s3 ls  ·  aws uzay start  ·  aws zifir start', en: 'usage: aws s3 ls  ·  aws uzay start  ·  aws zifir start' }), 'warn'],
            [L({ tr: 'aws uzay start --mp3: filmi kendi şarkınla izle, bu cihaz şarkını hatırlar  ·  aws uzay sil: şarkıyı unut', en: 'aws uzay start --mp3: watch the film with your own song, this device remembers it  ·  aws uzay clear: forget the song' }), 'dim'],
            [L({ tr: "sanal sunucular için 'ec2'", en: "use 'ec2' for instances" }), 'dim']
          ];
        }
        return [
          ['2025-09-14 21:04:11  callahan-portfolio-static', ''],
          ['2025-10-02 10:22:47  callahan-lab-backups', ''],
          ['2025-11-18 16:40:03  callahan-access-logs', ''],
          [L({ tr: 'Tüm kovalar: Block Public Access = açık · SSE-S3 şifreleme · versiyonlama', en: 'All buckets: Block Public Access = on · SSE-S3 encryption · versioning' }), 'ok'],
          SIM()
        ];
      }
    },
    ec2: {
      desc: { tr: 'EC2 örneklerini gösterir (simülasyon)', en: 'shows EC2 instances (simulation)' },
      out: function () {
        return [
          ['INSTANCE-ID            TYPE       STATE     AZ             NAME', 'head'],
          ['i-0c4f1a9e7b2d36a15    t2.micro   running   eu-central-1a  callahan-web', ''],
          ['i-07be52d0a91f4c8e2    t3.micro   stopped   eu-central-1b  zifir', 'dim'],
          [L({ tr: 'Güvenlik grubu: 22/tcp yalnızca yönetici IP · 443/tcp açık · IMDSv2 zorunlu', en: 'Security group: 22/tcp admin IP only · 443/tcp open · IMDSv2 enforced' }), 'ok'],
          SIM()
        ];
      }
    },
    nmap: {
      desc: { tr: 'lab ağında servis taraması (simülasyon)', en: 'service scan on a lab network (simulation)' },
      out: function () {
        return [
          ['Starting Nmap 7.95 · target: lab-host (192.168.56.10)', 'info'],
          ['PORT     STATE    SERVICE  VERSION', 'head'],
          ['22/tcp   open     ssh      OpenSSH 9.6p1 Ubuntu', ''],
          ['80/tcp   closed   http', 'dim'],
          ['443/tcp  open     https    nginx 1.24.0', ''],
          ['3306/tcp filtered mysql', 'warn'],
          [L({ tr: 'Not: Tarama yalnızca izinli/kendi laboratuvar ortamında yapılır.', en: 'Note: scans are run only on authorised / own lab environments.' }), 'dim'],
          SIM()
        ];
      }
    },
    traceroute: {
      desc: { tr: 'ağ yolu izleme (simülasyon)', en: 'network path trace (simulation)' },
      out: function () {
        return [
          ['traceroute to aws.amazon.com, 30 hops max', 'info'],
          [' 1  gateway (192.168.1.1)        1.12 ms', ''],
          [' 2  10.24.0.1                    6.48 ms', ''],
          [' 3  isp-core.ank.tr              9.87 ms', ''],
          [' 4  ix.ist.tr                   14.32 ms', ''],
          [' 5  * * *', 'dim'],
          [' 6  fra-edge.amazon.com         41.06 ms', ''],
          [' 7  aws.amazon.com              43.71 ms', 'ok'],
          SIM()
        ];
      }
    },
    htop: {
      desc: { tr: 'portföy süreçleri anlık görüntüsü', en: 'snapshot of portfolio processes' },
      out: function () {
        var mem = (performance && performance.memory) ? (performance.memory.usedJSHeapSize / 1048576).toFixed(1) + ' MB' : 'n/a';
        return [
          ['Tasks: 6 · Load: 0.12 0.08 0.05 · JS heap: ' + mem, 'info'],
          ['  PID  NAME            STATE    NOTE', 'head'],
          ['  101  core.js         running  ' + L({ tr: 'modül başlatıcı', en: 'module bootstrap' }), ''],
          ['  102  i18n.js         running  ' + L({ tr: 'dil: ', en: 'lang: ' }) + CX.i18n.lang.toUpperCase(), ''],
          ['  103  sensor.js       ' + (document.hidden ? 'paused ' : 'running') + '  rAF + lerp', ''],
          ['  104  terminal.js     running  ' + L({ tr: 'bu oturum', en: 'this session' }), ''],
          ['  105  form.js         idle     honeypot · rate-limit', ''],
          ['  106  home.js         idle     ' + L({ tr: 'metodoloji, vitrin', en: 'methodology, showcase' }), '']
        ];
      }
    },
    cal: {
      desc: { tr: "CAL'a soru sor (örn. cal stajların neler)", en: 'ask CAL (e.g. cal what internships)' },
      out: function (args) {
        var q = args.join(' ').trim();
        if (!q) return [[L({ tr: 'kullanım: cal <soru>   örn. cal stajların neler', en: 'usage: cal <question>   e.g. cal where did you study' }), 'warn']];
        var hit = CX.cal && CX.cal.match ? CX.cal.match(q) : null;
        return [['CAL › ' + (CX.cal ? CX.cal.answer(q) : '…'), hit ? 'info' : 'warn']];
      }
    },
    uzay: {
      desc: { tr: 'SON EMİR kısa filmi (aws uzay start)', en: 'THE LAST ORDER short film (aws uzay start)' },
      out: function (args) { return CMDS.aws.out(['uzay', isUzayClear('uzay', args || []) ? 'sil' : 'start']); }
    },
    zifir: {
      desc: { tr: 'CAL vs ZİFİR kısa filmi (aws zifir start)', en: 'CAL vs ZİFİR short film (aws zifir start)' },
      out: function () { return CMDS.aws.out(['zifir', 'start']); }
    },
    hiz: {
      desc: { tr: 'güvenlik komutları yazma hızı testi', en: 'security command typing speed test' },
      out: null // özel mod
    },
    clear: {
      desc: { tr: 'ekranı temizler', en: 'clears the screen' },
      out: null
    },
    exit: {
      desc: { tr: 'terminali kapatır', en: 'closes the terminal' },
      out: null
    }
  };
  var ORDER = ['help', 'cal', 'whoami', 'udea', 'cssavunma', 'arduino', 'sibervatan', 'amiral', 'grid', 'baston', 'aws', 'ec2', 'nmap', 'traceroute', 'htop', 'uzay', 'zifir', 'hiz', 'clear', 'exit'];
  var CHIPS = ['help', 'whoami', 'udea', 'cssavunma', 'arduino', 'sibervatan', 'amiral', 'grid', 'baston', 'aws s3 ls', 'aws uzay start', 'aws zifir start', 'ec2', 'nmap', 'traceroute', 'htop', 'hiz', 'clear'];

  // Yılbaşı döneminde (js/yilbasi.js) yılın adıyla bir komut eklenir: "2027"
  var YB = CX.yilbasi && CX.yilbasi.mevsim ? String(CX.yilbasi.yil) : '';
  if (YB) {
    CMDS[YB] = {
      desc: { tr: 'yeni yıl kutlaması', en: 'new year celebration' },
      out: function () {
        if (!CX.yilbasi.acik) return [[L({ tr: 'Yılbaşı teması kapalı. Girişteki düğmeden açabilirsin.', en: 'The New Year theme is off. Turn it on from the button at the top.' }), 'warn']];
        setTimeout(function () { CX.yilbasi.goster(); }, 1500);
        return [['$ systemctl start yeni-yil@' + YB, 'dim'], [L({ tr: 'Gökyüzü hazırlanıyor...', en: 'Preparing the sky...' }), 'ok']];
      }
    };
    ORDER.splice(ORDER.indexOf('clear'), 0, YB); CHIPS.unshift(YB);
  }

  var HIZ_POOL = [
    'nmap -sV -p 22,80,443 10.0.0.5',
    'sudo ufw allow 443/tcp',
    'tshark -i eth0 -f "tcp port 443"',
    'chmod 600 ~/.ssh/id_ed25519',
    'aws s3 sync ./site s3://callahan-static --delete',
    'grep -i "failed password" /var/log/auth.log',
    'ss -tulpn | grep LISTEN',
    'openssl s_client -connect example.com:443',
    'sudo systemctl restart nginx',
    'traceroute -n 8.8.8.8',
    'sudo iptables -A INPUT -p tcp --dport 23 -j DROP',
    'ssh -i key.pem ubuntu@10.0.1.24',
    'dig +short example.com MX',
    'curl -I https://example.com',
    'sudo tail -f /var/log/syslog',
    'sha256sum firmware.bin'
  ];
  var HIZ_ROUNDS = 5;
  var HIZ_KEY = 'cx_hiz_best';

  /** Film komutu mu? "aws zifir start" ya da kısaca "zifir" */
  function isFilm(name, args) {
    return name === 'zifir' || name === 'zifır' || (name === 'aws' && /^zifir( start)?$/i.test(args.join(' ')));
  }

  /** Uzay filmi: "aws uzay start", kısaca "uzay"; --mp3 ile kullanıcının kendi şarkısı */
  function isUzay(name, args) {
    var a = args.join(' ').toLowerCase();
    return (name === 'uzay' && /^(start)?( ?--(mp3|muzik|müzik))?$/.test(a)) || (name === 'aws' && /^uzay( start)?( --(mp3|muzik|müzik))?$/.test(a));
  }

  /** "aws uzay sil": bu cihazda saklanan şarkıyı unut */
  function isUzayClear(name, args) {
    var a = args.join(' ').toLowerCase();
    return (name === 'uzay' && /^(sil|clear)$/.test(a)) || (name === 'aws' && /^uzay (sil|clear)$/.test(a));
  }

  /** Levenshtein mesafesi: doğruluk hesabı için */
  function lev(a, b) {
    var m = a.length, n = b.length, prev = [], cur = [], i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur = [i];
      for (j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }
  /** Kontrol karakterlerini atar, uzunluğu sınırlar. */
  function cleanInput(s) {
    return String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e]/g, '').slice(0, 120);
  }

  CX.register('terminal', function () {
    var body = CX.$('#term-body');
    var out = CX.$('#term-out');
    var input = CX.$('#term-input');
    var sweep = CX.$('#term-sweep');
    var chips = CX.$('#term-chips');
    var mode = CX.$('#term-mode');
    var win = CX.$('#terminal');
    if (!win || !body || !out || !input) return;

    var entries = [];       // { kind: 'cmd'|'out', text?, fn? }
    var queue = [];         // yazılmayı bekleyen satırlar
    var typing = null;      // { node, text, i }
    var typeTimer = 0;
    var history = [];
    var hIdx = -1;
    var clearing = false;
    var hiz = null;
    var started = false;
    var winOpen = false;    // pencere açık mı
    var hideTimer = 0;
    var lastFocus = null;
    var touch = window.matchMedia('(hover: none) and (pointer: coarse)');

    /* ---- Çizim ---- */
    function scrollEnd() { body.scrollTop = body.scrollHeight; }
    function cmdLine(text) {
      return CX.el('div', { class: 'ln cmd' }, [CX.el('span', { class: 'ps', text: 'callahan@callahanos:~$ ' }), document.createTextNode(text)]);
    }
    function lineNode(cls) { return CX.el('div', { class: 'ln' + (cls ? ' ' + cls : '') }); }

    function pump() {
      typeTimer = 0;
      if (!typing) {
        var next = queue.shift();
        if (!next) return;
        var node = lineNode(next[1]);
        out.appendChild(node);
        typing = { node: node, text: String(next[0]), i: 0 };
      }
      var step = Math.max(2, Math.ceil(typing.text.length / 28));
      typing.i = Math.min(typing.text.length, typing.i + step);
      typing.node.textContent = typing.text.slice(0, typing.i);
      if (typing.i >= typing.text.length) typing = null;
      scrollEnd();
      typeTimer = setTimeout(pump, typing ? 14 : 30);
    }
    function finishTyping() {
      clearTimeout(typeTimer); typeTimer = 0;
      if (typing) { typing.node.textContent = typing.text; typing = null; }
      while (queue.length) { var l = queue.shift(); var n = lineNode(l[1]); n.textContent = String(l[0]); out.appendChild(n); }
      scrollEnd();
    }
    function isTyping() { return !!typing || queue.length > 0; }

    function emit(lines, instant) {
      if (CX.reduced || instant) {
        lines.forEach(function (l) { var n = lineNode(l[1]); n.textContent = String(l[0]); out.appendChild(n); });
        scrollEnd();
        return;
      }
      Array.prototype.push.apply(queue, lines);
      if (!typeTimer && !typing) pump();
    }

    function addOut(fn, instant) {
      var entry = { kind: 'out', fn: fn };
      entries.push(entry);
      var lines = [];
      try { lines = fn() || []; } catch (e) { lines = [['error: ' + (e && e.message ? e.message : 'unknown'), 'err']]; }
      emit(lines, instant);
    }
    function addCmd(text) {
      finishTyping();
      entries.push({ kind: 'cmd', text: text });
      out.appendChild(cmdLine(text));
      scrollEnd();
    }
    function rerenderAll() {
      finishTyping();
      out.textContent = '';
      entries.forEach(function (e) {
        if (e.kind === 'cmd') out.appendChild(cmdLine(e.text));
        else {
          var lines = [];
          try { lines = e.fn() || []; } catch (er) { lines = []; }
          lines.forEach(function (l) { var n = lineNode(l[1]); n.textContent = String(l[0]); out.appendChild(n); });
        }
      });
      scrollEnd();
    }

    /* ---- clear: tarama animasyonu ---- */
    function doClear() {
      if (clearing) return;
      finishTyping();
      clearing = true;
      var done = function () {
        out.textContent = '';
        out.classList.remove('fading');
        entries = [];
        if (sweep) sweep.classList.remove('run');
        clearing = false;
        if (winOpen && !touch.matches) input.focus({ preventScroll: true });
      };
      if (CX.reduced || !sweep) { done(); return; }
      out.classList.add('fading');
      sweep.classList.remove('run'); void sweep.offsetWidth; sweep.classList.add('run');
      setTimeout(done, 440);
    }

    /* ---- hiz: yazma hızı testi ---- */
    function setMode(text, on) { if (mode) { mode.textContent = text; mode.classList.toggle('on', !!on); } }
    function hizStart() {
      var pool = HIZ_POOL.slice();
      for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
      hiz = { list: pool.slice(0, HIZ_ROUNDS), round: 0, t0: 0, results: [] };
      addOut(function () {
        return [
          [L({ tr: '[ HIZ TESTİ · güvenlik / ağ / Linux komutları ]', en: '[ SPEED TEST · security / network / Linux commands ]' }), 'head'],
          [L({ tr: HIZ_ROUNDS + ' komut gelecek. Gösterilen komutu birebir yazıp Enter\'a basın. Süre ilk tuşta başlar.', en: HIZ_ROUNDS + ' commands are coming. Type each one exactly and press Enter. Timing starts on the first key.' }), ''],
          [L({ tr: "Çıkmak için Esc veya 'q'.", en: "Press Esc or type 'q' to quit." }), 'dim']
        ];
      });
      hizNext();
    }
    function hizNext() {
      var r = hiz.round;
      var target = hiz.list[r];
      setMode(L({ tr: 'HIZ TESTİ ', en: 'SPEED TEST ' }) + (r + 1) + '/' + HIZ_ROUNDS, true);
      hiz.t0 = 0;
      addOut(function () { return [['[' + (r + 1) + '/' + HIZ_ROUNDS + '] ' + target, 'target']]; });
    }
    function hizSubmit(typed) {
      var target = hiz.list[hiz.round];
      var ms = hiz.t0 ? Math.max(performance.now() - hiz.t0, 300) : 0;
      var dist = lev(typed, target);
      var acc = Math.max(0, 1 - dist / Math.max(target.length, typed.length, 1));
      var wpm = ms ? (typed.length / 5) / (ms / 60000) : 0;
      var res = { wpm: wpm, acc: acc, ms: ms };
      hiz.results.push(res);
      addCmd(typed || ' ');
      addOut(function () {
        return [[(res.acc === 1 ? '✓ ' : '✗ ') + Math.round(res.wpm) + ' WPM · ' + L({ tr: 'doğruluk', en: 'accuracy' }) + ' ' + Math.round(res.acc * 100) + '% · ' + (res.ms / 1000).toFixed(2) + ' s', res.acc === 1 ? 'ok' : 'warn']];
      }, true);
      hiz.round++;
      if (hiz.round < HIZ_ROUNDS) hizNext();
      else hizEnd(false);
    }
    function hizEnd(aborted) {
      var rs = hiz ? hiz.results : [];
      hiz = null;
      setMode('bash', false);
      if (aborted || !rs.length) {
        addOut(function () { return [[L({ tr: 'Test iptal edildi.', en: 'Test cancelled.' }), 'dim']]; });
        return;
      }
      var avgW = rs.reduce(function (s, r) { return s + r.wpm; }, 0) / rs.length;
      var avgA = rs.reduce(function (s, r) { return s + r.acc; }, 0) / rs.length;
      var score = Math.round(avgW * avgA);
      var best = 0;
      try { best = Number(localStorage.getItem(HIZ_KEY) || 0) || 0; } catch (e) { /* yoksay */ }
      var isBest = score > best;
      if (isBest) { try { localStorage.setItem(HIZ_KEY, String(score)); } catch (e) { /* yoksay */ } }
      var prevBest = best;
      addOut(function () {
        return [
          ['────────────────────────────────', 'dim'],
          [L({ tr: 'Ortalama hız   : ', en: 'Average speed  : ' }) + Math.round(avgW) + ' WPM', 'head'],
          [L({ tr: 'Ortalama doğr. : ', en: 'Avg. accuracy  : ' }) + Math.round(avgA * 100) + '%', 'head'],
          [L({ tr: 'Skor (WPM×doğr): ', en: 'Score (WPM×acc): ' }) + score + (isBest ? L({ tr: '  · yeni kişisel rekor', en: '  · new personal best' }) : L({ tr: '  · rekor: ', en: '  · best: ' }) + prevBest), isBest ? 'ok' : 'info']
        ];
      });
    }

    /* ---- Komut çalıştırma ---- */
    function run(raw, opts) {
      var text = cleanInput(raw).trim();
      if (clearing) return;
      if (hiz) { // test modunda girdi doğrudan değerlendirilir
        if (text.toLowerCase() === 'q' || text.toLowerCase() === 'exit') { addCmd(text); hizEnd(true); return; }
        hizSubmit(cleanInput(raw).replace(/^\s+|\s+$/g, ''));
        return;
      }
      if (!text) { addCmd(''); return; }
      if (!opts || !opts.noHistory) { history.push(text); if (history.length > 50) history.shift(); }
      hIdx = -1;
      var parts = text.split(/\s+/);
      var name = parts[0].toLowerCase();
      var args = parts.slice(1);
      if (name === 'clear' || name === 'cls') { doClear(); return; }
      addCmd(text);
      if (name === 'exit' || name === 'quit') { close(); return; }
      if (name === 'hiz' || name === 'hız') { hizStart(); return; }
      var cmd = Object.prototype.hasOwnProperty.call(CMDS, name) ? CMDS[name] : null;
      if (!cmd || !cmd.out) {
        addOut(function () { return [[CX.t('term.notFound', { cmd: name.slice(0, 40) }), 'err']]; });
        return;
      }
      if (CX.canli && (isFilm(name, args) || isUzay(name, args))) {   // teslim kopyası: film dosyaları yok
        addOut(function () { return [[L({ tr: 'Bu, sitenin küçük teslim kopyası. Film canlı sitede açılıyor: ', en: 'This is the small submission copy of the site. The film opens on the live site: ' }) + CX.canli, 'info']]; });
        CX.canliAc('#guncellemeler'); return;
      }
      addOut(function () { return cmd.out(args); });
      if (isFilm(name, args)) startFilm();
      if (isUzayClear(name, args)) clearUzay();
      if (isUzay(name, args)) startUzay(/--/.test(args.join(' ')));
    }

    /* ---- CAL vs ZİFİR: satırlar okunacak kadar beklenir, sonra film başlar ---- */
    var filmTimer = 0;
    function startFilm() {
      if (!CX.film || filmTimer || CX.film.active()) return;
      filmTimer = setTimeout(function () {
        filmTimer = 0;
        var back = winOpen;
        CX.film.play({
          onEnd: function (skipped) {
            if (back) open();
            addOut(function () {
              return [
                [skipped ? L({ tr: 'CAL: Film durduruldu. Sistem kararlı.', en: 'CAL: Film stopped. System stable.' }) : L({ tr: 'ULTRON: Sistem temizlendi. Kayıp veri: 0.', en: 'ULTRON: System cleansed. Data lost: 0.' }), 'ok'],
                ['i-07be52d0a91f4c8e2 (zifir)   running -> stopped', 'dim']
              ];
            });
          }
        });
      }, 3200);
    }

    /* ---- SON EMİR: gerçek yükleme çubuğu, sonra sayfa uzaya açılır ---- */
    function startUzay(own) {
      if (!CX.uzay || CX.uzay.active() || filmTimer || (CX.film && CX.film.active())) return;
      if (own) {
        var pick = CX.el('input', { type: 'file', accept: 'audio/*,.mp3', hidden: true });
        pick.addEventListener('change', CX.safe('uzay-file', function () { var f = pick.files && pick.files[0]; pick.remove(); if (f) { CX.uzay.song.save(f); launchUzay(f); } }));
        document.body.appendChild(pick); pick.click();
        addOut(function () { return [[L({ tr: 'Bir şarkı seç. Dosya hiçbir yere yüklenmez; yalnızca bu cihazda saklanır ve film bundan sonra onunla açılır.', en: 'Choose a song. The file is not uploaded anywhere; it is kept only on this device and the film will open with it from now on.' }), 'info']]; });
        return;
      }
      launchUzay(null);
    }
    function clearUzay() {
      if (!CX.uzay) return;
      CX.uzay.song.clear().then(function (had) {
        addOut(function () { return [[had ? L({ tr: 'Kayıtlı şarkı bu cihazdan silindi. Film özgün müziğiyle açılacak.', en: 'The saved song was removed from this device. The film will open with its original score.' }) : L({ tr: 'Bu cihazda kayıtlı şarkı yok. Film zaten özgün müziğiyle açılıyor.', en: 'There is no saved song on this device. The film already opens with its original score.' }), had ? 'ok' : 'dim']]; });
        scrollEnd();
      });
    }
    function launchUzay(file) {
      var st = { p: 0, n: '', done: false }, back = false;
      var bar = function () { var k = Math.round(st.p * 24), s = ''; for (var i = 0; i < 24; i++) s += i < k ? '█' : '░'; return s + '  ' + Math.round(st.p * 100) + '%' + (st.done ? '' : '  ' + st.n); };
      var paint = function () { var n = out.querySelector('[data-live]'); if (n) n.textContent = bar(); };
      var shown = false, line = function () { if (shown) return; shown = true; addOut(function () { return [[bar(), 'info']]; }, true); var l = out.lastElementChild; if (l) l.setAttribute('data-live', '1'); scrollEnd(); };
      var r = body.getBoundingClientRect();
      var ok = CX.uzay.play({
        file: file, origin: [r.left + r.width * 0.35, Math.min(window.innerHeight * 0.9, Math.max(window.innerHeight * 0.1, r.top + r.height * 0.6))],
        onSong: function (ad) { st.s = ad; },
        onProgress: function (p, n) { st.p = p; st.n = n; if (!isTyping()) line(); if (shown) paint(); },
        onStart: function () { back = winOpen; line(); st.done = true; paint(); var l = out.querySelector('[data-live]'); if (l) l.removeAttribute('data-live'); addOut(function () { return [[L({ tr: 'Bağlantı kuruldu. Yerçekimi kapatılıyor.', en: 'Link established. Switching gravity off.' }), 'ok']].concat(st.s ? [[L({ tr: 'Şarkı: ', en: 'Song: ' }) + st.s, 'dim']] : []); }, true); },
        onEnd: function (skipped) {
          if (back) open();
          addOut(function () {
            return [
              [skipped ? L({ tr: 'Görev iptal edildi. Yerçekimi geri geldi.', en: 'Mission aborted. Gravity restored.' }) : L({ tr: 'Görev tamamlandı. Geriye kalan: bir soru.', en: 'Mission complete. What remains: one question.' }), skipped ? 'warn' : 'ok'],
              ['callahan-1   contact: CLOSED', 'dim']
            ].concat(st.s ? [[CX.uzay.song.has() ? L({ tr: 'Bu cihaz şarkını hatırlıyor. Unutması için "aws uzay sil" yaz.', en: 'This device remembers your song. Type "aws uzay clear" to forget it.' }) : L({ tr: 'Şarkı bu cihaza kaydedilemedi, bir dahaki sefere yeniden seçmen gerekecek.', en: 'The song could not be saved on this device, you will need to choose it again next time.' }), 'dim']] : []);
          });
        },
        onError: function (k) {
          addOut(function () { return [[k === 'webgl' ? L({ tr: 'Bu tarayıcı filmi çizemiyor (WebGL 2 gerekli). Güncel bir tarayıcıyla dene.', en: 'This browser cannot draw the film (WebGL 2 is required). Try an up to date browser.' }) : st.s ? L({ tr: 'Film başlatılamadı. Şarkı dosyası açılamıyor olabilir; "aws uzay start --mp3" ile başka bir dosya seç ya da "aws uzay sil" yaz.', en: 'The film could not start. The song file may be unreadable; choose another file with "aws uzay start --mp3" or type "aws uzay clear".' }) : L({ tr: 'Film yüklenemedi. Bağlantını kontrol edip yeniden dene.', en: 'The film could not be loaded. Check your connection and try again.' }), 'err']]; });
        }
      });
      if (!ok) return;
    }

    function complete() {
      var v = input.value.toLowerCase();
      if (!v) return;
      var names = CHIPS.filter(function (c) { return c.indexOf(v) === 0; });
      if (names.length === 1) input.value = names[0];
      else if (names.length > 1) {
        addCmd(input.value);
        addOut(function () { return [[names.join('   '), 'dim']]; }, true);
      }
    }

    /* ---- Olaylar ---- */
    input.addEventListener('keydown', CX.safe('term-key', function (e) {
      if (isTyping() && e.key !== 'Enter' && e.key.length === 1) finishTyping(); // tuşla tamamla, harf yine yazılır
      if (e.key === 'Enter') {
        e.preventDefault();
        if (isTyping()) finishTyping();
        var v = input.value; input.value = '';
        run(v);
      } else if (e.key === 'Escape') {
        if (hiz) { e.preventDefault(); addCmd('^C'); hizEnd(true); }
        else if (isTyping()) { e.preventDefault(); finishTyping(); }
      } else if (e.key === 'ArrowUp' && !hiz) {
        if (!history.length) return;
        e.preventDefault();
        hIdx = hIdx < 0 ? history.length - 1 : Math.max(0, hIdx - 1);
        input.value = history[hIdx];
      } else if (e.key === 'ArrowDown' && !hiz) {
        if (hIdx < 0) return;
        e.preventDefault();
        hIdx = hIdx + 1;
        if (hIdx >= history.length) { hIdx = -1; input.value = ''; } else input.value = history[hIdx];
      } else if (e.key === 'Tab' && !hiz && !e.shiftKey && input.value) { // boşken Tab düğmelere geçer
        e.preventDefault(); complete();
      } else if (e.key.toLowerCase() === 'l' && e.ctrlKey) {
        e.preventDefault(); doClear();
      }
    }));
    input.addEventListener('input', function () {
      if (hiz && !hiz.t0 && input.value.length) hiz.t0 = performance.now();
    });
    body.addEventListener('click', function () {
      if (isTyping()) finishTyping();
      var sel = window.getSelection && window.getSelection();
      if (!sel || String(sel) === '') input.focus({ preventScroll: true });
    });

    if (chips) {
      CHIPS.forEach(function (c) {
        var b = CX.el('button', { type: 'button', class: c === 'hiz' || c === 'aws uzay start' || c === 'aws zifir start' ? 'hl' : '', text: c });
        b.addEventListener('click', CX.safe('term-chip', function () {
          if (hiz && c !== 'clear') { hizEnd(true); }
          run(c);
          if (!touch.matches || c === 'hiz') input.focus({ preventScroll: true }); // telefonda klavye çıktıyı örtmesin
        }));
        chips.appendChild(b);
      });
    }

    function welcome() {
      if (started) return;
      started = true;
      addOut(function () { return [[CX.t('term.welcome1'), 'head'], [CX.t('term.welcome2'), 'dim'], ['', '']]; });
    }
    document.addEventListener('cx:lang', CX.safe('term-lang', function () {
      rerenderAll();
      if (hiz) setMode(L({ tr: 'HIZ TESTİ ', en: 'SPEED TEST ' }) + (hiz.round + 1) + '/' + HIZ_ROUNDS, true);
    }));

    /* ---- Pencere: üst bardaki düğme, Ctrl+J, CAL, komut paleti, #terminal bağlantıları ---- */
    function syncButtons() { CX.$$('[data-open-terminal]').forEach(function (b) { b.setAttribute('aria-expanded', winOpen ? 'true' : 'false'); }); }
    function behind(off) { CX.$$('#main, .site-footer, .sensor-wrap').forEach(function (n) { n.inert = off; }); }
    function onStage() { var c = document.documentElement.classList; return c.contains('film-on') || c.contains('uz-on') || c.contains('yb-gosteri'); }
    function fit() { // ekran klavyesi açılınca pencere onun üstünde kalır
      var vv = window.visualViewport, h = winOpen && vv && vv.scale < 1.02 ? Math.round(window.innerHeight - vv.height - vv.offsetTop) : 0;
      win.style.bottom = h > 0 ? h + 'px' : '';
      if (winOpen) scrollEnd();
    }
    function open() {
      if (onStage()) return;
      if (!winOpen) {
        document.dispatchEvent(new CustomEvent('cx:overlay')); // açık öteki panelleri kapat
        lastFocus = document.activeElement;
        winOpen = true;
        clearTimeout(hideTimer);
        win.hidden = false; void win.offsetWidth; win.classList.add('open');
        // Pencere, açan düğmeden çıkan nano parçalarla kurulur (js/nano.js)
        var kutu = CX.$('.terminal', win), dg = CX.$('[data-open-terminal]'), dr = dg && dg.getBoundingClientRect();
        if (CX.nano && dr && dr.width) { kutu.classList.add('nano-kur'); if (!CX.nano.kur(kutu, { from: [dr.left + dr.width / 2, dr.top + dr.height / 2], end: function () { kutu.classList.remove('nano-kur'); } })) kutu.classList.remove('nano-kur'); }
        behind(true); syncButtons(); fit(); welcome();
      }
      (touch.matches ? win : input).focus({ preventScroll: true });
    }
    function close(keepFocus) {
      if (!winOpen) return;
      winOpen = false;
      if (filmTimer) { clearTimeout(filmTimer); filmTimer = 0; } // film daha başlamadıysa başlamasın
      if (hiz) { addCmd('^C'); hizEnd(true); }
      finishTyping();
      win.classList.remove('open'); behind(false); syncButtons();
      hideTimer = setTimeout(function () { win.hidden = true; fit(); }, CX.reduced ? 0 : 220);
      if (keepFocus) return;
      var to = lastFocus && lastFocus !== document.body && document.contains(lastFocus) && lastFocus.getClientRects().length ? lastFocus : CX.$('[data-open-terminal]');
      if (to) to.focus({ preventScroll: true });
    }
    function toggle() { if (winOpen) close(); else open(); }

    CX.$$('[data-open-terminal]').forEach(function (b) { b.addEventListener('click', CX.safe('term-open', toggle)); });
    CX.$$('[data-close-terminal]', win).forEach(function (b) { b.addEventListener('click', function () { close(); }); });
    win.addEventListener('mousedown', function (e) { if (e.target === win) { e.preventDefault(); close(); } });
    win.addEventListener('wheel', function (e) { // arkadaki sayfa kaymasın
      if (!e.ctrlKey && !(body.contains(e.target) && body.scrollHeight > body.clientHeight)) e.preventDefault();
    }, { passive: false });
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a) return;
      if (a.getAttribute('href') === '#terminal') { e.preventDefault(); open(); }
      else if (winOpen && a.closest('.site-header')) close(true);
    });
    document.addEventListener('keydown', function (e) {
      if (winOpen && e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); close(); }
    });
    document.addEventListener('cx:overlay', function () { close(true); });
    if (window.visualViewport) { window.visualViewport.addEventListener('resize', fit); window.visualViewport.addEventListener('scroll', fit); }
    function fromHash() {
      if (location.hash !== '#terminal') return;
      window.history.replaceState(window.history.state, '', location.pathname + location.search);
      open();
    }
    window.addEventListener('hashchange', fromHash);

    CX.terminal = { open: open, close: close, toggle: toggle, run: function (c) { open(); run(c); } };
    fromHash();
  });
})();
