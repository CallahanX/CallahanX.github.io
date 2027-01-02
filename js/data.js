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
       En yenisi en üstte. "Yeni" etiketi, tarihten sonraki 7 gün boyunca kendiliğinden görünür.
       href: gidilecek sayfa ya da bölüm · action: 'cal' asistan panelini açar, 'zifir' CAL vs ZİFİR filmini başlatır */
    updates: [
      { date: '2027-01-02', action: 'cal',
        title: { tr: 'CAL artık nano parçalardan kurulu', en: 'CAL is now built from nano plates' },
        text: { tr: 'Gözü yer değiştirirken parçalanıp yeniden birleşiyor. Bölüm düğmeleri, asistan paneli ve terminal de aynı sürüyle kuruluyor.', en: 'Its eye breaks apart and reassembles as it moves. Section buttons, the assistant panel and the terminal are built by the same swarm.' },
        cta: { tr: "CAL'a sor", en: 'Ask CAL' } },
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
        cta: { tr: "CAL'a sor", en: 'Ask CAL' } },
      { date: '2026-12-20', href: '#baston',
        title: { tr: 'Akıllı Baston teknik özeti', en: 'Smart Cane datasheet' },
        text: { tr: 'Tasarım hedefleri ve mesafeye göre uyarı grafiği eklendi.', en: 'Design targets and the distance-to-alert chart were added.' },
        cta: { tr: 'Özete git', en: 'Go to the datasheet' } }
    ],

    /* ---------- Amiral Defence: ana vitrin ----------
       Ekran görüntülerini /img klasörüne koyup screenshots dizisine ekleyin:
       { src: 'img/amiral-1.webp', alt: { tr: '...', en: '...' } }
       Köşeli parantezli metinler yer tutucudur, gerçek bilgilerle değiştirin. */
    amiral: {
      title: 'Amiral Defence',
      kicker: { tr: 'Ana Vitrin · Web Mimarisi', en: 'Flagship · Web Architecture' },
      status: { tr: 'Canlı Sandbox', en: 'Live Sandbox' },
      statusKind: 'live', // 'dev' | 'live' | 'rd'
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
