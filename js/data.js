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
      article: LINKEDIN + '/recent-activity/articles/',
      // Sertifika bazlı doğrudan bağlantılar (boş bırakılırsa linkedinCerts kullanılır)
      certSiberVatan: '',
      certBtkGit: '',
      certBtkRisk: '',
      certKosgeb: '',
      certTurizm: ''
    },

    /* ---------- İletişim formu servisi ----------
       provider: 'firebase'  → mevcut Firebase Realtime DB (/messages.json)
       provider: 'web3forms' → web3formsKey alanına erişim anahtarınızı girin
       Servis değiştirirken index.html içindeki CSP connect-src satırını da güncelleyin. */
    form: {
      provider: 'firebase',
      firebaseUrl: 'https://calllahan-default-rtdb.europe-west1.firebasedatabase.app',
      web3formsUrl: 'https://api.web3forms.com/submit',
      web3formsKey: '',
      timeoutMs: 9000
    },

    /* ---------- Amiral Defence: ana vitrin ----------
       Ekran görüntülerini /img klasörüne koyup screenshots dizisine ekleyin:
       { src: 'img/amiral-1.webp', alt: { tr: '...', en: '...' } }
       Köşeli parantezli metinler yer tutucudur, gerçek bilgilerle değiştirin. */
    amiral: {
      title: 'Amiral Defence',
      kicker: { tr: 'Ana Vitrin · Web Mimarisi', en: 'Flagship · Web Architecture' },
      status: { tr: 'Geliştiriliyor', en: 'In Development' },
      statusKind: 'dev', // 'dev' | 'live' | 'rd'
      summary: {
        tr: '[Projenin bir-iki cümlelik özeti: ne çözdüğü, kimin için yapıldığı ve sizin rolünüz.]',
        en: '[One or two sentence summary: what it solves, who it is for and your role.]'
      },
      architecture: [
        { tr: '[Mimari yaklaşım 1, örn. sayfa ve bileşen yapısı]', en: '[Architecture point 1, e.g. page and component structure]' },
        { tr: '[Mimari yaklaşım 2, örn. barındırma ve dağıtım]', en: '[Architecture point 2, e.g. hosting and deployment]' },
        { tr: '[Mimari yaklaşım 3, örn. güvenlik / performans kararları]', en: '[Architecture point 3, e.g. security / performance decisions]' }
      ],
      design: [
        { tr: '[Tasarım detayı 1, örn. tipografi ve renk sistemi]', en: '[Design detail 1, e.g. typography and colour system]' },
        { tr: '[Tasarım detayı 2, örn. özel etkileşimler]', en: '[Design detail 2, e.g. custom interactions]' },
        { tr: '[Tasarım detayı 3, örn. mobil uyum]', en: '[Design detail 3, e.g. responsive behaviour]' }
      ],
      tech: ['HTML5', 'CSS3', 'JavaScript'],
      screenshots: [],
      liveUrl: '',
      sourceUrl: 'https://github.com/CallahanX'
    }
  };
})();
