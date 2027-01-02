/* ==========================================================
   CALLAHAN // data.js
   İçerik ve bağlantıların TEK kaynağı. Linkleri, form servisini
   ve Amiral Defence vitrin içeriğini buradan düzenleyin.
   Çift dilli alanlar { tr: '...', en: '...' } biçimindedir.
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX = window.CX || {};

  var LINKEDIN = 'https://www.linkedin.com/in/do%C4%9Fukan-%C3%B6zkan-a53174336';

  CX.data = {
    /* ---------- Bağlantılar (HTML'de data-link="anahtar" ile kullanılır) ---------- */
    links: {
      github: 'https://github.com/CallahanX',
      linkedin: LINKEDIN,
      email: 'mailto:dknozkn@gmail.com',
      // LinkedIn sertifikalar sayfası (tüm sertifika butonlarının varsayılan hedefi)
      linkedinCerts: LINKEDIN + '/details/certifications/',
      // "Kablodan Koda" makalesi: makalenin kendi URL'si varsa buraya yapıştırın
      // "Kablodan Koda" makalesinin LinkedIn adresi (makale.html sonundaki buton)
      article: LINKEDIN + '/recent-activity/articles/',
      // Sertifika bazlı doğrudan bağlantılar (boş bırakılırsa linkedinCerts kullanılır)
      certSiberVatan: '',
      certBtkGit: '',
      certBtkRisk: '',
      certKosgeb: '',
      certTurizm: ''
    },

    /* ---------- İletişim formu servisi ----------
       Supabase'deki "iletisim" fonksiyonu (kaynağı: supabase/functions/iletisim).
       Adres değişirse index.html içindeki CSP connect-src satırını da güncelleyin. */
    form: {
      url: 'https://kyjenttmcasrqzsgiona.supabase.co/functions/v1/iletisim',
      timeoutMs: 15000
    },

    /* ---------- Yeni Güncellemeler listesi ----------
       En yenisi en üstte. İlk dördü görünür, kalanı sayfadaki düğmeyle açılır.
       href: gidilecek sayfa ya da bölüm · action: 'cal' asistan panelini açar, 'zifir' CAL vs ZİFİR filmini başlatır, 'dalga' uzayda nano dalga başlatır, 'yenile' ekrandaki gezegeni baştan kurar */
    updates: [
      { date: '2027-01-02', href: 'robot-kol.html',
        title: { tr: 'Robot Kol yıkım simülasyonu', en: 'Robot Arm demolition simulation' },
        text: { tr: 'Pleksi robot kolun 3D modelini parçalarına ayır, servolarını oynat. Sonra balyozu, testereyi ya da roketi tak ve şehri yık.', en: 'Take the 3D model of the acrylic robot arm apart and move its servos. Then fit the hammer, the saw or the rocket and bring the city down.' },
        cta: { tr: 'Robot Kol\'u aç', en: 'Open the Robot Arm' } },
      { date: '2027-01-02', href: 'akilli-ev.html',
        title: { tr: 'Akıllı Ev 3D simülasyonu', en: 'Smart Home 3D simulation' },
        text: { tr: 'Arduino akıllı evi tarayıcıda dene: arabayı garaja sok, gaz kaçır, ışık şovunu başlat. Kod sanal bir Arduino UNO üzerinde çalışıyor.', en: 'Try the Arduino smart home in your browser: drive the car into the garage, leak some gas, start the light show. The code runs on a virtual Arduino UNO.' },
        cta: { tr: 'Simülasyonu aç', en: 'Open the simulation' } },
      { date: '2027-01-02', action: 'yenile',
        title: { tr: 'Gezegenler baştan kuruluyor', en: 'Planets rebuild themselves' },
        text: { tr: 'Ekrandaki gezegen arada bir bütünüyle nano parçacıklara dağılıyor, sonra çekirdeğinden başlayıp yeniden oluşuyor. Beklemeden görmek için düğmeye bas.', en: 'Every so often the whole planet on screen scatters into nano particles, then forms again from its core outwards. Press the button to see it right away.' },
        cta: { tr: 'Şimdi yenile', en: 'Rebuild now' } },
      { date: '2027-01-02', action: 'dalga',
        title: { tr: 'Site tasarımı yenilendi', en: 'The site has a new design' },
        text: { tr: 'Uzay artık bütün sayfanın arkasında. Boş bir yere tıkla: gezegenler ve yıldızlar nano plakalara ayrılıp dalgalanır.', en: 'Space now runs behind the whole page. Click an empty spot: planets and stars break into nano plates and ripple.' },
        cta: { tr: 'Dalgayı başlat', en: 'Start a ripple' } },
      { date: '2027-01-02', action: 'terminal',
        title: { tr: 'Terminal artık her yerden açılıyor', en: 'The terminal now opens from anywhere' },
        text: { tr: "Üst bardaki düğmeye ya da Ctrl+J'ye bas, istersen CAL'a \"terminali aç\" de.", en: 'Press the button in the top bar or Ctrl+J, or just tell CAL to "open the terminal".' },
        cta: { tr: 'Terminali aç', en: 'Open the terminal' } },
      { date: '2026-12-30', href: '#hero',
        title: { tr: 'Uzay arka planı canlandı', en: 'The space background came alive' },
        text: { tr: "Dünya'dan galaksinin merkezine giderken bir gözün arka planda olsun, orada bir şeyler oluyor.", en: 'Keep an eye on the background on your way from Earth to the centre of the galaxy. Things happen out there.' },
        cta: { tr: "Dünya'dan başla", en: 'Start from Earth' } },
      { date: '2026-12-28', action: 'zifir',
        title: { tr: 'CAL vs ZİFİR kısa filmi', en: 'CAL vs ZİFİR short film' },
        text: { tr: 'Site çöküyor ve CAL uzay boşluğunda ZİFİR ile karşı karşıya kalıyor. 2 dakika 26 saniye, sesli.', en: 'The site crashes and CAL comes face to face with ZİFİR in empty space. 2 minutes 26 seconds, with sound.' },
        cta: { tr: 'Filmi izle', en: 'Watch the film' } },
      { date: '2026-12-28', href: 'grid.html',
        title: { tr: 'GRID simülasyonu', en: 'GRID simulation' },
        text: { tr: 'Araç oylama platformunun çalışan halini site içinde dene.', en: 'Try the working version of the car voting platform inside the site.' },
        cta: { tr: 'Simülasyonu aç', en: 'Open the simulation' } },
      { date: '2026-12-26', href: 'grid-projesi.html',
        title: { tr: 'GRID girişim fikri', en: 'The GRID venture idea' },
        text: { tr: 'Online otomobil fuarı fikrinin hikâyesi, ekranları ve mimarisi.', en: 'The story, screens and architecture of the online car show idea.' },
        cta: { tr: 'Projeyi incele', en: 'View the project' } },
      { date: '2026-12-20', action: 'cal',
        title: { tr: 'CAL artık sesli', en: 'CAL now speaks' },
        text: { tr: 'Sitenin asistanı iki farklı sesle konuşuyor, hangisi olacağını sen seçiyorsun.', en: 'The site assistant speaks Turkish in two different voices, and you choose which one.' },
        cta: { tr: "CAL'a sor", en: 'Ask CAL' } }
    ],

    /* ---------- Amiral Defence ----------
       Ekran görüntüsü: screenshots dizisinin ilk kaydı.
       Köşeli parantezli metinler yer tutucudur, gerçek bilgilerle değiştirin. */
    amiral: {
      title: 'Amiral Defence',
      kicker: { tr: 'Web sitesi konsepti', en: 'Website concept' },
      summary: {
        tr: 'Kurgusal bir savunma ve havacılık şirketi (KALKAN) için geliştirilmiş, teknik ve kurumsal bir web sitesi konsepti. Kaydırdıkça katmanlarına ayrılan elektro-optik hedefleme podu ve etkileşimli mühendislik modülleri içerir.',
        en: 'A technical, corporate website concept for a fictional defence and aerospace company (KALKAN). Features an electro-optical targeting pod that separates into layers on scroll and interactive engineering modules.'
      },
      architecture: [
        { tr: 'Framework\'süz, tek sayfa Vanilla JS mimarisi (ES modülleri)', en: 'Framework-free single-page Vanilla JS architecture (ES modules)' },
        { tr: 'Three.js dinamik import ile yüklenir; erişilemezse 2D görünüme düşer', en: 'Three.js loaded via dynamic import, with a 2D fallback if unavailable' },
        { tr: 'TR / EN dil desteği ve erişilebilir ARIA etiketleri', en: 'TR / EN language support and accessible ARIA labels' }
      ],
      design: [
        { tr: 'Kaydırmaya bağlı exploded view: beş malzeme katmanı', en: 'Scroll-driven exploded view: five material layers' },
        { tr: 'Termal kamera HUD önizlemesi ve malzeme mikro-yapı laboratuvarı', en: 'Thermal camera HUD preview and material micro-structure lab' },
        { tr: 'Filtrelenebilir ürün kataloğu, menzil simülatörü, tedarik formu', en: 'Filterable product catalogue, range simulator, procurement form' }
      ],
      tech: ['JavaScript (ES Modules)', 'Three.js', 'HTML5', 'CSS3', 'i18n TR/EN'],
      screenshots: [
        { src: 'img/amiral-1.jpg', alt: { tr: 'Amiral Defence ana ekranı', en: 'Amiral Defence hero screen' } }
      ],
      // Site içi canlı önizleme sayfası (proje: /projects/amiral-defence/)
      liveUrl: 'amiral.html',
      sourceUrl: 'https://github.com/CallahanX/callahanx.github.io/tree/main/projects/amiral-defence'
    }
  };
})();
