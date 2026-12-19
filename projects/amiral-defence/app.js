/* =========================================================
   KALKAN SAVUNMA & AEROSPACE — Kurumsal Platform
   app.js — Tam Etkileşim, Exploded View & Simülasyon Motoru
   ========================================================= */
(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  let lang = "tr";

  /* =========================================================
     1. ÇİFT DİL SÖZLÜĞÜ (TR / EN)
     ========================================================= */
  const I18N = {
    tr: {
      "strip.loc": "ANKARA TEKNOKENT & SİNCAN HAVACILIK OSB",
      "strip.cert": "MIL-STD-810H / AS9100D SERTİFİKALI",
      "strip.status": "SİSTEM DURUMU:",
      "strip.op": "OPERASYONEL",
      "strip.link": "VERİ BAĞI: AES-256 ● AKTİF",
      "strip.uptime": "ÇALIŞMA SÜRESİ: 99.998%",
      "nav.systems": "Sistemler",
      "nav.k900": "K-900 Kesit Analizi",
      "nav.materials": "Malzeme Bilimi",
      "nav.sim": "Simülasyon & Test",
      "nav.rnd": "Ar-Ge & Kariyer",
      "nav.cta": "Taktik Brifing Talebi",
      "hero.meta1": "TIER-1 SAVUNMA & HAVACILIK",
      "hero.t1": "GÖRÜNMEYENİ TESPİT ET.",
      "hero.t2": "HAKİMİYETİ KUR.",
      "hero.sub": "Hava, kara ve uzay platformları için yeni nesil çok spektrumlu elektro-optik sistemler, otonom sürü zekası ve radyasyona dayanıklı elektronik harp mimarileri.",
      "hero.cta1": "K-900 Kesit Analizini Başlat",
      "hero.cta2": "Sistem Kataloğu",
      "hero.s1": "Uçta yapay zeka",
      "hero.s2": "Teşhis menzili",
      "hero.s3": "Stabilizasyon",
      "hero.s4": "Çalışma aralığı",
      "hero.scroll": "KAYDIR",
      "hud.title": "CANLI HEDEFLEME ÖNİZLEMESİ",
      "hud.nv": "GECE",
      "hud.zoom": "ZOOM",
      "hud.lock": "HEDEFE KİLİTLEN",
      "hud.locked": "KİLİTLENDİ [TRK]",
      "hud.status": "DURUM",
      "hud.scan": "TARANIYOR",
      "hud.track": "AKTİF TAKİP",
      "k.tag": "Amiral Gemisi Ürün · K-900",
      "k.title": "ATMACA-GÖZÜ Elektro-Optik Hedefleme Podu",
      "k.lead": "Sayfayı kaydırdıkça K-900 beş iç malzeme katmanına ayrılır. Her katmanın malzeme bileşimi, termal/mekanik dayanımı ve mühendislik notu sağ panelde canlı güncellenir. Dilerseniz doğrudan katman butonlarıyla odaklanın.",
      "k.layers": "KATMAN İNDEKSİ",
      "k.explode": "AYRIŞMA",
      "k.hud1": "PATLATILMIŞ GÖRÜNÜM",
      "k.hud2": "BİRİM: MİLİMETRE",
      "m.tag": "İleri Malzeme Laboratuvarı",
      "m.title": "Malzeme Bilimi & Mikro-Yapı Analizi",
      "m.lead": "K-900 ve diğer platformlarda kullanılan dört kritik ileri malzemeyi atomik ölçekten makro dayanıma kadar karşılaştırın. Tüm değerler, referans 4340 alaşımlı çelik ile normalize edilmiştir.",
      "s.tag": "Savunma Platformu Çözümleri",
      "s.title": "Çok Alanlı Sistem Kataloğu",
      "s.lead": "Hava, kara ve elektromanyetik spektrumda görev yapan entegre platformlar. Her sistemin teknik şartnamesi; boyut çizimi, arayüz protokolleri ve uyumluluk matrisiyle birlikte görüntülenebilir.",
      "sim.tag": "Saha Performansı",
      "sim.title": "K-900 Menzil Simülatörü",
      "sim.lead": "Hava koşulunu, hedef tipini ve platform irtifasını seçin. Johnson kriterleri ve atmosferik sönümleme modeline göre tespit, teşhis ve tanımlama menzilleri anlık hesaplanır.",
      "sim.weather": "HAVA KOŞULU",
      "sim.target": "HEDEF TİPİ",
      "sim.alt": "PLATFORM İRTİFASI",
      "sim.plot": "MENZİL KONİSİ",
      "sim.det": "TESPİT MENZİLİ",
      "sim.rec": "TEŞHİS MENZİLİ",
      "sim.idn": "TANIMLAMA MENZİLİ",
      "sim.snr": "SİNYAL-GÜRÜLTÜ ORANI",
      "t.tag": "Çevresel Test Altyapısı",
      "t.title": "Her Sistem, Sahadan Önce Laboratuvarda Savaşır.",
      "t.lead": "Sincan Havacılık OSB yerleşkesindeki 12.000 m² akredite test merkezimizde her ürün MIL-STD-810H ve MIL-STD-461G prosedürlerine göre nitelendirilir.",
      "t.c4": "Bilgi Güvenliği",
      "t.c5": "Çevresel Uygunluk",
      "r.tag": "Ar-Ge & Kariyer",
      "r.title": "Geleceğin Sensörlerini Birlikte Tasarlayalım.",
      "r.lead": "Fotonik, kriyojenik sensörler, gömülü yapay zeka ve radyasyona dayanıklı elektronik alanlarında çalışan mühendislik ekiplerimize katılın.",
      "r.s1": "Ar-Ge mühendisi",
      "r.s2": "Cirodan Ar-Ge payı",
      "r.s3": "Tescilli patent & faydalı model",
      "r.s4": "Üniversite iş birliği projesi",
      "c.tag": "Güvenli İletişim Portalı",
      "c.title": "Kurumsal & Askeri Tedarik Başvurusu",
      "c.lead": "Talebiniz uçtan uca şifrelenir ve yalnızca yetkili program yöneticileri tarafından görüntülenir. Taktik brifing talepleri 48 saat içinde yanıtlanır.",
      "c.i1": "Uçtan Uca Şifreleme",
      "c.i1s": "AES-256-GCM · TLS 1.3 · Kurumsal PKI imzalı oturum",
      "c.i2": "Ankara Merkez Kampüs",
      "c.i2s": "Teknokent Yerleşkesi, Çankaya / Ankara",
      "c.i3": "Program Yönetim Ofisi",
      "c.fh": "TALEP FORMU · KLK-PRC-01",
      "c.org": "KURUM / BAKANLIK / FİRMA ADI",
      "c.name": "YETKİLİ AD SOYAD",
      "c.mail": "KURUMSAL E-POSTA",
      "c.type": "KURUM TİPİ",
      "c.clr": "GÜVENLİK KLERANSI",
      "c.sel": "Seçiniz…",
      "c.t1": "Bakanlık / Kuvvet Komutanlığı",
      "c.t2": "Kamu Kurumu / Ajans",
      "c.t3": "Savunma Sanayii Firması",
      "c.t4": "Uluslararası Müttefik Kurum",
      "c.l1": "Hizmete Özel",
      "c.l2": "Gizli",
      "c.l3": "Çok Gizli",
      "c.scope": "PROJE KAPSAMI",
      "c.msg": "ŞİFRELİ TALEP ÖZETİ",
      "c.msgph": "Operasyonel ihtiyaç, platform entegrasyonu ve tahmini adet bilgisini yazın…",
      "c.req": "Bu alan zorunludur",
      "c.mailerr": "Geçerli bir e-posta girin",
      "c.selerr": "Lütfen seçim yapın",
      "c.msgerr": "En az 20 karakter girin",
      "c.note": "Gönderim, 5201 sayılı Kanun ve ilgili güvenlik mevzuatı kapsamında kayıt altına alınır.",
      "c.send": "Şifrele & Gönder",
      "c.ok": "Talebiniz Güvenli Kanaldan Alındı",
      "c.okp": "Bu takip kodunu saklayın. Program Yönetim Ofisimiz 48 saat içinde kurumsal kanal üzerinden sizinle iletişime geçecektir.",
      "c.new": "Yeni Talep Oluştur",
      "f.about": "KALKAN Savunma & Aerospace Sistemleri A.Ş.; elektro-optik, elektronik harp ve otonom sistemler alanında Tier-1 entegratör.",
      "f.h1": "MERKEZ KAMPÜS",
      "f.a1": "Teknokent Yerleşkesi, Ar-Ge Blok C<br>Çankaya / ANKARA",
      "f.h2": "ÜRETİM & TEST",
      "f.a2": "Sincan Havacılık OSB, 4. Cadde No: 12<br>Sincan / ANKARA",
      "f.h3": "SİSTEMLER",
      "f.h4": "KURUMSAL",
      "f.l1": "Test Altyapısı",
      "f.l2": "Ar-Ge & Kariyer",
      "f.l3": "Tedarik Başvurusu",
      "f.l4": "Malzeme Bilimi",
      "f.concept": "Konsept tasarım — şirket, ürün verileri ve sertifika numaraları temsilidir.",
      "c.scopeerr": "En az bir kapsam seçin",
      "sim.min": "5.000 ft",
      "sim.max": "40.000 ft",
      "a.menu": "Menü",
      "a.main": "Ana menü",
      "a.scroll": "Aşağı kaydır",
      "a.hud": "Canlı Hedefleme HUD Önizlemesi",
      "a.hudcv": "Hedefleme görüntüsü — tıklayarak hedefe kilitlenin",
      "a.sensor": "Sensör modu",
      "a.pod": "K-900 elektro-optik pod patlatılmış görünüm çizimi",
      "a.micro": "Mikro-yapı görüntüsü",
      "a.radar": "Menzil grafiği",
      "a.filter": "Kategori filtresi",
      "a.strip": "Sistem durumu",
      "a.close": "Kapat",
      "doc.title": "KALKAN Savunma & Aerospace — K-900 Atmaca-Gözü",
      "k.drag": "SÜRÜKLEYEREK DÖNDÜRÜN",
      "a.pod3d": "K-900 elektro-optik pod 3D patlatılmış görünüm",
      "a.mat3d": "3D PBR malzeme test küresi",
      "k.drag360": "360° İNCELEME · SÜRÜKLE / YAKINLAŞTIR"
    },
    en: {
      "strip.loc": "ANKARA TEKNOKENT & SINCAN AEROSPACE OIZ",
      "strip.cert": "MIL-STD-810H / AS9100D CERTIFIED",
      "strip.status": "SYSTEM STATUS:",
      "strip.op": "OPERATIONAL",
      "strip.link": "DATALINK: AES-256 ● ACTIVE",
      "strip.uptime": "AVAILABILITY: 99.998%",
      "nav.systems": "Systems",
      "nav.k900": "K-900 Section Analysis",
      "nav.materials": "Material Science",
      "nav.sim": "Simulation & Test",
      "nav.rnd": "R&D & Careers",
      "nav.cta": "Request Tactical Briefing",
      "hero.meta1": "TIER-1 DEFENSE & AEROSPACE",
      "hero.t1": "DETECT THE UNSEEN.",
      "hero.t2": "COMMAND THE DOMAIN.",
      "hero.sub": "Next-generation multi-spectral electro-optical systems, autonomous swarm intelligence, and radiation-hardened electronic warfare architectures for air, land, and space platforms.",
      "hero.cta1": "Launch K-900 Cutaway",
      "hero.cta2": "System Catalog",
      "hero.s1": "Edge AI compute",
      "hero.s2": "Recognition range",
      "hero.s3": "Stabilization",
      "hero.s4": "Operating envelope",
      "hero.scroll": "SCROLL",
      "hud.title": "LIVE TARGETING PREVIEW",
      "hud.nv": "NIGHT",
      "hud.zoom": "ZOOM",
      "hud.lock": "LOCK TARGET",
      "hud.locked": "LOCKED [TRK]",
      "hud.status": "STATE",
      "hud.scan": "SCANNING",
      "hud.track": "ACTIVE TRACK",
      "k.tag": "Flagship System · K-900",
      "k.title": "ATMACA-EYE Electro-Optical Targeting Pod",
      "k.lead": "As you scroll, the K-900 separates into five internal material layers. Material composition, thermal/mechanical ratings, and engineering notes update live on the right panel.",
      "k.layers": "LAYER INDEX",
      "k.explode": "SEPARATION",
      "k.hud1": "EXPLODED VIEW",
      "k.hud2": "UNIT: MILLIMETERS",
      "m.tag": "Advanced Materials Lab",
      "m.title": "Material Science & Microstructure Analysis",
      "m.lead": "Compare four mission-critical materials used in K-900 from atomic lattice to macro strength. All metrics are normalized against reference 4340 alloy steel.",
      "s.tag": "Defense Platform Solutions",
      "s.title": "Multi-Domain System Catalog",
      "s.lead": "Integrated platforms operating across air, land, and electromagnetic spectrum. Open any datasheet for dimensional drawings, interface protocols, and compliance matrices.",
      "sim.tag": "Field Performance",
      "sim.title": "K-900 Range Simulator",
      "sim.lead": "Select weather conditions, target class, and platform altitude. Detection, recognition, and identification ranges compute in real time via Johnson criteria and atmospheric attenuation.",
      "sim.weather": "WEATHER CONDITION",
      "sim.target": "TARGET CLASS",
      "sim.alt": "PLATFORM ALTITUDE",
      "sim.plot": "RANGE CONE",
      "sim.det": "DETECTION RANGE",
      "sim.rec": "RECOGNITION RANGE",
      "sim.idn": "IDENTIFICATION RANGE",
      "sim.snr": "SIGNAL-TO-NOISE RATIO",
      "t.tag": "Environmental Test Facility",
      "t.title": "Every System Fights in the Lab Before the Field.",
      "t.lead": "At our 12,000 m² accredited test center in Sincan Aerospace OIZ, every unit is qualified against MIL-STD-810H and MIL-STD-461G procedures.",
      "t.c4": "Information Security",
      "t.c5": "Environmental Compliance",
      "r.tag": "R&D & Careers",
      "r.title": "Engineer Next-Generation Sensors With Us.",
      "r.lead": "Join our engineering teams working across photonics, cryogenic detectors, embedded AI, and radiation-tolerant avionics.",
      "r.s1": "R&D engineers",
      "r.s2": "Revenue reinvested in R&D",
      "r.s3": "Granted patents & utility models",
      "r.s4": "University joint R&D programs",
      "c.tag": "Secure Communication Portal",
      "c.title": "Institutional & Defense Procurement",
      "c.lead": "Your submission is end-to-end encrypted and accessible solely to cleared program managers. Tactical briefing requests receive response within 48 hours.",
      "c.i1": "End-to-End Encryption",
      "c.i1s": "AES-256-GCM · TLS 1.3 · Enterprise PKI signed session",
      "c.i2": "Ankara Main Campus",
      "c.i2s": "Teknokent Campus, Çankaya / Ankara",
      "c.i3": "Program Management Office",
      "c.fh": "REQUEST FORM · KLK-PRC-01",
      "c.org": "INSTITUTION / MINISTRY / COMPANY",
      "c.name": "AUTHORIZED REPRESENTATIVE",
      "c.mail": "CORPORATE EMAIL",
      "c.type": "ORGANIZATION TYPE",
      "c.clr": "SECURITY CLEARANCE",
      "c.sel": "Select…",
      "c.t1": "Ministry / Armed Forces Command",
      "c.t2": "Public Agency / Authority",
      "c.t3": "Defense Industry Contractor",
      "c.t4": "Allied International Entity",
      "c.l1": "Restricted",
      "c.l2": "Confidential",
      "c.l3": "Secret",
      "c.scope": "PROJECT SCOPE",
      "c.msg": "ENCRYPTED REQUEST SUMMARY",
      "c.msgph": "Specify operational requirements, platform integration, and estimated quantity…",
      "c.req": "This field is required",
      "c.mailerr": "Enter a valid corporate email",
      "c.selerr": "Please select an option",
      "c.msgerr": "Enter at least 20 characters",
      "c.note": "Submissions are logged under Defense Industry Security regulations.",
      "c.send": "Encrypt & Transmit",
      "c.ok": "Request Received via Secure Channel",
      "c.okp": "Retain this tracking code. Our Program Management Office will contact you via official channels within 48 hours.",
      "c.new": "Create New Request",
      "f.about": "KALKAN Defense & Aerospace Systems Inc.; Tier-1 integrator in electro-optics, electronic warfare, and autonomous platforms.",
      "f.h1": "HEADQUARTERS",
      "f.a1": "Teknokent Campus, R&D Block C<br>Çankaya / ANKARA",
      "f.h2": "PRODUCTION & TEST",
      "f.a2": "Sincan Aerospace OIZ, 4th St. No: 12<br>Sincan / ANKARA",
      "f.h3": "SYSTEMS",
      "f.h4": "CORPORATE",
      "f.l1": "Test Infrastructure",
      "f.l2": "R&D & Careers",
      "f.l3": "Procurement Portal",
      "f.l4": "Material Science",
      "f.concept": "Concept showcase — company, product metrics, and certificate IDs are representative.",
      "c.scopeerr": "Select at least one scope",
      "sim.min": "5,000 ft",
      "sim.max": "40,000 ft",
      "a.menu": "Menu",
      "a.main": "Main menu",
      "a.scroll": "Scroll down",
      "a.hud": "Live Targeting HUD Preview",
      "a.hudcv": "Targeting view — click to lock on target",
      "a.sensor": "Sensor mode",
      "a.pod": "K-900 electro-optical pod exploded view drawing",
      "a.micro": "Microstructure image",
      "a.radar": "Range chart",
      "a.filter": "Category filter",
      "a.strip": "System status",
      "a.close": "Close",
      "doc.title": "KALKAN Defense & Aerospace — K-900 Atmaca-Eye",
      "k.drag": "DRAG TO ROTATE",
      "a.pod3d": "K-900 electro-optical pod 3D exploded view",
      "a.mat3d": "3D PBR material shader ball",
      "k.drag360": "360° INSPECTION · DRAG / ZOOM"
    }
  };

  /* =========================================================
     2. K-900 5 KATMAN VERİ SETİ
     ========================================================= */
  const LAYERS = [
    {
      id: "L1",
      range: "0% – 20%",
      tr: {
        short: "Dış Gövde & RAM",
        title: "Bütünleşik Sistem & Aerodinamik Kabuk",
        mat: "Havacılık Sınıfı Ti-6Al-4V Titanyum-Alüminyum Alaşımı + Çok Katmanlı Radar Soğurucu Kaplama (RAM)",
        comp: [
          ["Titanyum (Ti)", 89.4],
          ["Alüminyum (Al)", 6.1],
          ["Vanadyum (V)", 4.0],
          ["RAM Poliüretan Matris", 0.5]
        ],
        specs: [
          ["Çekme Dayanımı", "950 MPa"],
          ["Çalışma Sıcaklığı", "−55°C / +85°C"],
          ["RCS Azaltım Oranı", "−24 dBsm"],
          ["Toplam Pod Kütlesi", "184 kg"]
        ],
        note: "Süpersonik akış altında sürtünme ısınmasını ve radar geri yansımasını minimize etmek üzere vakum ark ergitme (VAR) titanyum bloklardan 5 eksenli CNC ile tek parça işlenmiştir."
      },
      en: {
        short: "Outer Shell & RAM",
        title: "Integrated System & Aerodynamic Shell",
        mat: "Aerospace Grade Ti-6Al-4V Titanium Alloy + Multi-Layer Radar Absorbent Coating (RAM)",
        comp: [
          ["Titanium (Ti)", 89.4],
          ["Aluminum (Al)", 6.1],
          ["Vanadium (V)", 4.0],
          ["RAM Polyurethane Matrix", 0.5]
        ],
        specs: [
          ["Tensile Strength", "950 MPa"],
          ["Operating Temp", "−55°C / +85°C"],
          ["RCS Reduction", "−24 dBsm"],
          ["Total Pod Mass", "184 kg"]
        ],
        note: "5-axis CNC machined from vacuum-arc remelted (VAR) titanium billets to minimize supersonic aerodynamic heating and radar cross-section signature."
      }
    },
    {
      id: "L2",
      range: "20% – 40%",
      tr: {
        short: "Safir Optik Küre",
        title: "Monokristal Safir Optik Pencere",
        mat: "Sentetik Monokristal Safir (Al₂O₃) + Elmas Benzeri Karbon (DLC) Anti-Reflektif Kaplama",
        comp: [
          ["Alfa-Alümina (Al₂O₃)", 98.8],
          ["DLC Karbon Katmanı", 0.7],
          ["Toryum-Serbest AR", 0.5]
        ],
        specs: [
          ["Mohs Sertlik", "9.0 / 10"],
          ["3–12 µm Geçirgenlik", "%99.4"],
          ["Partikül Darbe Direnci", "Mach 1.8"],
          ["Yüzey Pürüzlülüğü", "< 0.8 nm RMS"]
        ],
        note: "Kyropoulos kristal büyütme yöntemiyle üretilen monokristal safir küre; çöl kumu, dolu ve yüksek hızlı yağmur erozyonuna karşı cam optiklere kıyasla 14 kat daha yüksek yüzey sertliği sunar."
      },
      en: {
        short: "Sapphire Dome",
        title: "Monocrystalline Sapphire Optical Window",
        mat: "Synthetic Monocrystalline Sapphire (Al₂O₃) + Diamond-Like Carbon (DLC) AR Coating",
        comp: [
          ["Alpha-Alumina (Al₂O₃)", 98.8],
          ["DLC Carbon Layer", 0.7],
          ["Thorium-Free AR", 0.5]
        ],
        specs: [
          ["Mohs Hardness", "9.0 / 10"],
          ["3–12 µm Transmittance", "99.4%"],
          ["Particulate Erosion", "Mach 1.8"],
          ["Surface Roughness", "< 0.8 nm RMS"]
        ],
        note: "Grown via the Kyropoulos crystal method, the monocrystalline sapphire dome delivers 14× higher surface hardness than conventional IR glass against sand and rain erosion."
      }
    },
    {
      id: "L3",
      range: "40% – 60%",
      tr: {
        short: "4 Eksenli Gimbal",
        title: "4 Eksenli Fiber-Optik Jiroskopik Gimbal",
        mat: "Berilyum-Bakır (CuBe2) Fırçasız Tork Motorları & Kapalı Çevrim Fiber-Optik Jiroskop (FOG)",
        comp: [
          ["Bakır (Cu)", 97.9],
          ["Berilyum (Be)", 1.9],
          ["Kobalt/Nikel", 0.2]
        ],
        specs: [
          ["Stabilizasyon Hassasiyeti", "< 1.5 µrad"],
          ["Maksimum G-Yükü", "+9G / −3G"],
          ["Azimut Dönüşü", "360° Sürekli"],
          ["Açısal İvme", "120°/sn²"]
        ],
        note: "Dış kaba eksen ve iç hassas piezo-destekli eksen mimarisi; platform şiddetli türbülans ve yüksek G manevraları altındayken 45 km mesafedeki hedefi piksel kayması olmadan kilitli tutar."
      },
      en: {
        short: "4-Axis Gimbal",
        title: "4-Axis Fiber-Optic Gyroscopic Gimbal",
        mat: "Beryllium-Copper (CuBe2) Brushless Torque Motors & Closed-Loop Fiber-Optic Gyro (FOG)",
        comp: [
          ["Copper (Cu)", 97.9],
          ["Beryllium (Be)", 1.9],
          ["Cobalt/Nickel", 0.2]
        ],
        specs: [
          ["LOS Stabilization", "< 1.5 µrad"],
          ["Max G-Load", "+9G / −3G"],
          ["Azimuth Travel", "360° Continuous"],
          ["Angular Accel", "120°/s²"]
        ],
        note: "Dual-stage coarse/fine stabilization maintains sub-pixel line-of-sight lock at 45 km standoff range even during +9G evasive maneuvers."
      }
    },
    {
      id: "L4",
      range: "60% – 80%",
      tr: {
        short: "MWIR & Lazer Çekirdek",
        title: "Kriyojenik MWIR Termal Sensör & Lazer İşaretleyici",
        mat: "Cıva-Kadmiyum-Tellür (HgCdTe / MCT) Sensör Dizini + Nd:YAG 1064 nm Lazer Diyot",
        comp: [
          ["HgCdTe Dedektör Matrisi", 42.0],
          ["Germanyum / ZnSe Optik", 34.0],
          ["Nd:YAG Lazer Kristali", 16.0],
          ["Helyum Stirling Devresi", 8.0]
        ],
        specs: [
          ["Kriyojenik Sıcaklık", "77 K (−196°C)"],
          ["Termal Çözünürlük", "1280 × 1024 HD"],
          ["NETD Hassasiyeti", "< 18 mK"],
          ["Lazer İşaretleme Menzili", "45 km"]
        ],
        note: "Kapalı çevrim lineer Stirling mikro-soğutucu sensör çekirdeğini 4 dakikanın altında 77 Kelvin'e indirir; yoğun sis, duman ve gece koşullarında yüksek kontrastlı termal görüntü üretir."
      },
      en: {
        short: "MWIR & Laser Core",
        title: "Cryogenic MWIR Thermal Core & Laser Designator",
        mat: "Mercury-Cadmium-Telluride (HgCdTe / MCT) FPA + Nd:YAG 1064 nm Laser Diode",
        comp: [
          ["HgCdTe Detector Array", 42.0],
          ["Germanium / ZnSe Optics", 34.0],
          ["Nd:YAG Laser Crystal", 16.0],
          ["Helium Stirling Loop", 8.0]
        ],
        specs: [
          ["Cryogenic Temp", "77 K (−196°C)"],
          ["Thermal Resolution", "1280 × 1024 HD"],
          ["Thermal NETD", "< 18 mK"],
          ["Laser Designation", "45 km"]
        ],
        note: "Closed-loop linear Stirling micro-cooler brings the MCT focal plane array to 77 K in under 4 minutes, resolving sub-20 mK thermal signatures through haze and darkness."
      }
    },
    {
      id: "L5",
      range: "80% – 100%",
      tr: {
        short: "KalkanCore YZ & EH",
        title: "Radyasyona Dayanıklı Yapay Zeka & EH Kartı",
        mat: "Altın Kaplamalı Alüminyum Nitrür (AlN) Seramik PCB + Radyasyona Dayanıklı FPGA/NPU",
        comp: [
          ["Alüminyum Nitrür (AlN)", 68.0],
          ["Radyasyon Korumalı Silisyum", 21.0],
          ["Altın (Au) İletken Yollar", 7.5],
          ["Kriptografik ASIC", 3.5]
        ],
        specs: [
          ["Uçta YZ İşlem Gücü", "140 TOPS"],
          ["Sınıflandırma Gecikmesi", "< 8.3 ms"],
          ["Eşzamanlı Hedef Takibi", "64 Hedef"],
          ["EMC Uyumluluğu", "MIL-STD-461G"]
        ],
        note: "Yüksek ısıl iletkenliğe sahip AlN seramik alt tabaka üzerine dizilen KalkanCore SoC; saniyede 120 karede otonom hedef tanıma yapar ve GPS/veri bağı karıştırmasına karşı atlamalı frekansla çalışır."
      },
      en: {
        short: "KalkanCore AI & EW",
        title: "Radiation-Hardened AI & Electronic Warfare Board",
        mat: "Gold-Plated Aluminum Nitride (AlN) Ceramic PCB + Rad-Hard FPGA/NPU",
        comp: [
          ["Aluminum Nitride (AlN)", 68.0],
          ["Rad-Hard Silicon", 21.0],
          ["Gold (Au) Interconnects", 7.5],
          ["Cryptographic ASIC", 3.5]
        ],
        specs: [
          ["Edge AI Compute", "140 TOPS"],
          ["Classification Latency", "< 8.3 ms"],
          ["Multi-Target Track", "64 Targets"],
          ["EMC Compliance", "MIL-STD-461G"]
        ],
        note: "Mounted on high-thermal-conductivity AlN ceramic substrate, KalkanCore SoC classifies 64 targets at 120 fps while maintaining frequency-hopping anti-jam telemetry."
      }
    }
  ];

  /* =========================================================
     3. MALZEME BİLİMİ LABORATUVARI VERİLERİ
     ========================================================= */
  const MATERIALS = [
    {
      code: "MAT-01 · GRADE 5",
      codeEn: "MAT-01 · GRADE 5",
      formula: "Ti-6Al-4V (UNS R56400)",
      sem: "SEM · 2500×",
      phase: "α+β LAMELLAR",
      scale: "10 µm",
      type: "ti",
      tr: {
        tab: "Ti-6Al-4V Titanyum",
        name: "Ti-6Al-4V Grade 5 Havacılık Titanyumu",
        desc: "Yüksek özgül mukavemet, korozyon bağışıklığı ve +400°C'ye kadar sürünme direnci sağlayan çift fazlı (alfa-beta) havacılık alaşımı.",
        props: [
          ["YOĞUNLUK", "4.43", "g/cm³"],
          ["ERİME NOKTASI", "1660", "°C"],
          ["ISIL İLETKENLİK", "6.7", "W/m·K"],
          ["AKMA DAYANIMI", "880", "MPa"]
        ],
        cmp: [
          ["Özgül Mukavemet / Ağırlık Oranı", 94, 48, "+96%"],
          ["Tuz Sisi & Korozyon Direnci", 98, 34, "+188%"],
          ["Yüksek Sıcaklık Yorulma Dayanımı", 86, 52, "+65%"]
        ],
        uses: ["K-900 Dış Gövde", "NATO 14\" Pylon Bağlantısı", "Gövde İçi Basınç Perdesi"]
      },
      en: {
        tab: "Ti-6Al-4V Titanium",
        name: "Ti-6Al-4V Grade 5 Aerospace Titanium",
        desc: "Dual-phase alpha-beta aerospace alloy delivering superior specific strength, corrosion immunity, and creep resistance up to +400°C.",
        props: [
          ["DENSITY", "4.43", "g/cm³"],
          ["MELTING POINT", "1660", "°C"],
          ["THERMAL COND.", "6.7", "W/m·K"],
          ["YIELD STRENGTH", "880", "MPa"]
        ],
        cmp: [
          ["Specific Strength-to-Weight Ratio", 94, 48, "+96%"],
          ["Salt-Fog & Corrosion Resistance", 98, 34, "+188%"],
          ["Elevated Fatigue Endurance", 86, 52, "+65%"]
        ],
        uses: ["K-900 Outer Airframe", "NATO 14\" Lug Mounts", "Internal Bulkhead"]
      }
    },
    {
      code: "MAT-02 · OPTİK KRİSTAL",
      codeEn: "MAT-02 · OPTICAL CRYSTAL",
      formula: "α-Al₂O₃ (Monocrystalline)",
      sem: "TEM · 15000×",
      phase: "TRIGONAL R3̄c",
      scale: "2 µm",
      type: "sapphire",
      tr: {
        tab: "Monokristal Safir",
        name: "Sentetik Monokristal Safir Optik",
        desc: "UV'den orta dalga kızılötesine (0.15–5.5 µm) geniş geçirgenlik bandı ve elmastan sonra en yüksek çizilme direncine sahip kristal pencere.",
        props: [
          ["YOĞUNLUK", "3.98", "g/cm³"],
          ["ERİME NOKTASI", "2053", "°C"],
          ["ISIL İLETKENLİK", "27.2", "W/m·K"],
          ["BASMA DAYANIMI", "2000", "MPa"]
        ],
        cmp: [
          ["Yüzey Çizilme & Erozyon Direnci", 99, 45, "+120%"],
          ["MWIR Optik Geçirgenlik Kararlılığı", 96, 12, "OPTİK"],
          ["Termal Şok Dayanımı", 88, 50, "+76%"]
        ],
        uses: ["K-900 Küresel Kubbe", "Lazer Çıkış Penceresi", "Hipersonik Sensör Camı"]
      },
      en: {
        tab: "Monocrystalline Sapphire",
        name: "Synthetic Monocrystalline Sapphire Optic",
        desc: "Broadband optical crystal spanning UV to MWIR (0.15–5.5 µm) with hardness second only to diamond.",
        props: [
          ["DENSITY", "3.98", "g/cm³"],
          ["MELTING POINT", "2053", "°C"],
          ["THERMAL COND.", "27.2", "W/m·K"],
          ["COMPRESSIVE STR.", "2000", "MPa"]
        ],
        cmp: [
          ["Surface Scratch & Erosion Resistance", 99, 45, "+120%"],
          ["MWIR Optical Transmission Stability", 96, 12, "OPTICAL"],
          ["Thermal Shock Endurance", 88, 50, "+76%"]
        ],
        uses: ["K-900 Spherical Dome", "Laser Exit Aperture", "Hypersonic Sensor Window"]
      }
    },
    {
      code: "MAT-03 · SERAMİK SUBSTRAT",
      codeEn: "MAT-03 · CERAMIC SUBSTRATE",
      formula: "AlN (Hexagonal Wurtzite)",
      sem: "SEM · 5000×",
      phase: "WURTZITE 2H",
      scale: "5 µm",
      type: "aln",
      tr: {
        tab: "Alüminyum Nitrür (AlN)",
        name: "Alüminyum Nitrür Seramik PCB Substratı",
        desc: "Elektriksel olarak tam yalıtkan kalırken alüminyum metale yakın ısıl iletkenlik sunan, yüksek güçlü YZ ve RF modülleri için seramik devre altlığı.",
        props: [
          ["YOĞUNLUK", "3.26", "g/cm³"],
          ["AYRIŞMA SIC.", "2200", "°C"],
          ["ISIL İLETKENLİK", "180", "W/m·K"],
          ["EĞİLME DAYANIMI", "340", "MPa"]
        ],
        cmp: [
          ["Isı Dağıtım Hızı (FR-4 / Çelik Ref.)", 95, 38, "+150%"],
          ["Dielektrik İzolasyon Gerilimi", 97, 20, "17 kV/mm"],
          ["Silisyum Çip Termal Genleşme Uyumu", 92, 41, "4.5 ppm/K"]
        ],
        uses: ["KalkanCore 140 TOPS PCB", "GaN RF Güç Amplifikatörü", "Kriyojenik Ara Bağlantı"]
      },
      en: {
        tab: "Aluminum Nitride (AlN)",
        name: "Aluminum Nitride Ceramic PCB Substrate",
        desc: "Dielectric ceramic substrate offering near-metallic thermal conductivity for high-density edge AI and GaN RF power stages.",
        props: [
          ["DENSITY", "3.26", "g/cm³"],
          ["DECOMP. TEMP", "2200", "°C"],
          ["THERMAL COND.", "180", "W/m·K"],
          ["FLEXURAL STR.", "340", "MPa"]
        ],
        cmp: [
          ["Heat Dissipation Rate", 95, 38, "+150%"],
          ["Dielectric Breakdown Strength", 97, 20, "17 kV/mm"],
          ["Silicon CTE Match", 92, 41, "4.5 ppm/K"]
        ],
        uses: ["KalkanCore 140 TOPS PCB", "GaN RF Power Amp", "Cryogenic Interposer"]
      }
    },
    {
      code: "MAT-04 · TERMAL KOMPOZİT",
      codeEn: "MAT-04 · THERMAL COMPOSITE",
      formula: "C/C-SiC (3D Woven Matrix)",
      sem: "BSE · 1200×",
      phase: "3D ORTHOGONAL",
      scale: "20 µm",
      type: "carbon",
      tr: {
        tab: "Karbon-Karbon Kompozit",
        name: "3D Örgülü Karbon-Karbon Termal Kompozit",
        desc: "Çok eksenli karbon fiber dokumanın kimyasal buhar infiltrasyonu ile güçlendirilmesiyle elde edilen ultra hafif yapısal ve termal kalkan.",
        props: [
          ["YOĞUNLUK", "1.82", "g/cm³"],
          ["SÜBLİMASYON", "3650", "°C"],
          ["ISIL İLETKENLİK", "115", "W/m·K"],
          ["ÇEKME DAYANIMI", "520", "MPa"]
        ],
        cmp: [
          ["Ağırlık Tasarrufu (Çeliğe Kıyasla)", 97, 23, "−77% KÜTLE"],
          ["Aşırı Isı Şoku Kararlılığı", 99, 30, "+230%"],
          ["Boyutsal Kararlılık (Sıfır Genleşme)", 95, 35, "0.6 ppm/K"]
        ],
        uses: ["Optik Bank Şasisi", "Lazer Soğutma Manifoldu", "Termal İzolasyon Halkası"]
      },
      en: {
        tab: "Carbon-Carbon Composite",
        name: "3D Woven Carbon-Carbon Thermal Composite",
        desc: "Ultra-lightweight structural and thermal barrier reinforced via chemical vapor infiltration of multi-axial carbon fiber preforms.",
        props: [
          ["DENSITY", "1.82", "g/cm³"],
          ["SUBLIMATION", "3650", "°C"],
          ["THERMAL COND.", "115", "W/m·K"],
          ["TENSILE STR.", "520", "MPa"]
        ],
        cmp: [
          ["Mass Reduction vs. Steel", 97, 23, "−77% MASS"],
          ["Extreme Thermal Shock Stability", 99, 30, "+230%"],
          ["Dimensional Stability (Near-Zero CTE)", 95, 35, "0.6 ppm/K"]
        ],
        uses: ["Optical Bench Chassis", "Laser Cooling Manifold", "Thermal Isolation Ring"]
      }
    }
  ];

  /* =========================================================
     4. SAVUNMA SİSTEMLERİ KATALOĞU
     ========================================================= */
  const SYSTEMS = [
    {
      id: "KLK-DS-K900-2026-R4",
      cat: "air",
      trl: "TRL-9 · SERİ ÜRETİM",
      trlEn: "TRL-9 · SERIAL PRODUCTION",
      code: "K-900 ATMACA-GÖZÜ",
      tr: {
        catName: "HAVA PLATFORMLARI",
        sub: "Çok Spektrumlu EO/IR & Lazer Hedefleme Podu",
        desc: "SİHA ve savaş uçakları için 77K kriyojenik MWIR termal, 4K gündüz kamerası ve 45 km lazer işaretleyiciyi tek aerodinamik gövdede birleştirir.",
        mini: [["MENZİL", "45 km"], ["AĞIRLIK", "184 kg"], ["HASSASİYET", "<1.5 µrad"]],
        table: [
          ["Termal Sensör Bandı", "3.0 – 5.0 µm MWIR (1280×1024)"],
          ["Lazer Dalga Boyu", "1064 nm & 1550 nm Göz Korumalı"],
          ["Güç Tüketimi", "420 W Nominal / 680 W Pik (28V DC)"],
          ["Boyutlar (U × Çap)", "2240 mm × Ø 380 mm"],
          ["Uyumluluk Standartları", "MIL-STD-810H, MIL-STD-461G, AS9100D"]
        ]
      },
      en: {
        catName: "AIR PLATFORMS",
        sub: "Multi-Spectral EO/IR & Laser Targeting Pod",
        desc: "Combines 77K cryogenic MWIR thermal, 4K daylight HDTV, and 45 km laser designator in a single low-RCS airframe for UCAVs and fighters.",
        mini: [["RANGE", "45 km"], ["MASS", "184 kg"], ["STABILITY", "<1.5 µrad"]],
        table: [
          ["Thermal Spectral Band", "3.0 – 5.0 µm MWIR (1280×1024)"],
          ["Laser Wavelength", "1064 nm & 1550 nm Eye-Safe"],
          ["Power Consumption", "420 W Nominal / 680 W Peak (28V DC)"],
          ["Dimensions (L × Dia)", "2240 mm × Ø 380 mm"],
          ["Compliance Standards", "MIL-STD-810H, MIL-STD-461G, AS9100D"]
        ]
      },
      pins: [
        ["MIL-STD-1553B", "Çift yedekli aviyonik veri yolu", "Dual-redundant avionics data bus"],
        ["STANAG 4586", "İHA kontrol istasyonu tam uyumu", "Full UAV control-station interoperability"],
        ["SMPTE 292M HD-SDI", "Sıkıştırmasız 1080p60 dijital video", "Uncompressed 1080p60 digital video"],
        ["MIL-DTL-38999", "28V DC güç ve ayrık tetik arayüzü", "28V DC power & discrete trigger interface"]
      ],
      svg: `<g stroke="#38BDF8" fill="none" stroke-width="1.4">
        <path d="M55 110 L250 110 C272 110 288 122 292 135 C288 148 272 160 250 160 L55 160 Z" fill="rgba(56,189,248,.08)"/>
        <circle cx="55" cy="135" r="25" fill="rgba(245,158,11,.14)" stroke="#F59E0B"/>
        <circle cx="55" cy="135" r="11" stroke="#38BDF8"/>
        <path d="M125 110 L138 92 L205 92 L218 110" stroke="#94a3b8"/>
        <line x1="15" y1="135" x2="310" y2="135" stroke-dasharray="6 4" stroke="#475569"/>
      </g>`
    },
    {
      id: "KLK-DS-EW400-2026-R2",
      cat: "ew",
      trl: "TRL-8 · KALİFİKASYON",
      trlEn: "TRL-8 · QUALIFICATION",
      code: "BORA-EW",
      tr: {
        catName: "ELEKTRONİK HARP",
        sub: "AESA Tabanlı Elektronik Destek & Taarruz Podu",
        desc: "0.5–40 GHz spektrumunda radar tehditlerini milisaniyeler içinde tespit edip galyum nitrür (GaN) aktif faz dizili antenlerle yönlendirilmiş karıştırma uygular.",
        mini: [["FREKANS", "0.5–40 GHz"], ["TEPKİ", "< 12 ms"], ["ERP GÜCÜ", "18 kW"]],
        table: [
          ["Frekans Kapsamı", "0.5 GHz – 40 GHz (A-K Bantları)"],
          ["Verici Mimarisi", "Katı Hal GaN AESA Faz Dizili"],
          ["DRFM Hafızası", "16-bit Dijital RF Hafıza, 2 GHz Anlık Bant"],
          ["Soğutma Tipi", "Kapalı Çevrim Sıvı + Ram-Air Isı Eşanjörü"],
          ["Uyumluluk Standartları", "MIL-STD-461G, MIL-STD-704F"]
        ]
      },
      en: {
        catName: "ELECTRONIC WARFARE",
        sub: "AESA-Based Electronic Support & Attack Pod",
        desc: "Intercepts emitters across 0.5–40 GHz in milliseconds and executes directional DRFM jamming via Gallium Nitride (GaN) active phased arrays.",
        mini: [["SPECTRUM", "0.5–40 GHz"], ["RESPONSE", "< 12 ms"], ["ERP", "18 kW"]],
        table: [
          ["Frequency Coverage", "0.5 GHz – 40 GHz (Bands A–K)"],
          ["Transmitter Arch.", "Solid-State GaN AESA Phased Array"],
          ["DRFM Memory", "16-bit Digital RF Memory, 2 GHz IBW"],
          ["Cooling", "Closed-Loop Liquid + Ram-Air Heat Exchanger"],
          ["Compliance Standards", "MIL-STD-461G, MIL-STD-704F"]
        ]
      },
      pins: [
        ["ARINC 818", "Yüksek hızlı fiber optik sensör veriyolu", "High-speed fiber-optic sensor bus"],
        ["MIL-STD-1760", "Akıllı istasyon arayüz standardı", "Smart store interface standard"],
        ["10GbE SFP+", "Gerçek zamanlı spektrum veri akışı", "Real-time spectrum data streaming"],
        ["GPS-M / PPS", "Nanosaniye zaman senkronizasyonu", "Nanosecond time synchronization"]
      ],
      svg: `<g stroke="#38BDF8" fill="none" stroke-width="1.4">
        <rect x="65" y="108" width="190" height="54" rx="27" fill="rgba(56,189,248,.08)"/>
        <path d="M35 118 Q18 135 35 152 M25 108 Q4 135 25 162" stroke="#F59E0B"/>
        <path d="M285 118 Q302 135 285 152 M295 108 Q316 135 295 162" stroke="#F59E0B"/>
        <g stroke="#7dd3fc"><line x1="115" y1="118" x2="115" y2="152"/><line x1="145" y1="118" x2="145" y2="152"/><line x1="175" y1="118" x2="175" y2="152"/><line x1="205" y1="118" x2="205" y2="152"/></g>
      </g>`
    },
    {
      id: "KLK-DS-UGV7-2026-R1",
      cat: "land",
      trl: "TRL-9 · SAHADA AKTİF",
      trlEn: "TRL-9 · FIELDED",
      code: "PARS-X UGV",
      tr: {
        catName: "OTONOM KARA SİSTEMLERİ",
        sub: "6×6 Hibrit-Elektrik İnsansız Kara Aracı",
        desc: "GNSS olmayan meskun mahal ve engebeli arazide 3D LiDAR + stereo termal SLAM algoritmalarıyla otonom keşif, lojistik ve sensör taşıma görevi icra eder.",
        mini: [["FAYDALI YÜK", "650 kg"], ["MENZİL", "140 km"], ["SESSİZ MOD", "4 saat"]],
        table: [
          ["Tahrik Sistemi", "6×6 Bağımsız Tekerlek İçi Elektrik + Dizel Jeneratör"],
          ["Otonomi Seviyesi", "GPS-Bağımsız 3D LiDAR + EO/IR SLAM"],
          ["Faydalı Yük Kapasitesi", "650 kg Modüler Picatinny / NATO Ray Platformu"],
          ["Koruma Seviyesi", "STANAG 4569 Seviye 2 Balistik & IP67"],
          ["Haberleşme", "MANET Mesh Kriptolu Ağ (15 km NLOS)"]
        ]
      },
      en: {
        catName: "AUTONOMOUS GROUND",
        sub: "6×6 Hybrid-Electric Unmanned Ground Vehicle",
        desc: "Executes autonomous reconnaissance, logistics, and sensor transport in GNSS-denied urban and rough terrain via 3D LiDAR + stereo thermal SLAM.",
        mini: [["PAYLOAD", "650 kg"], ["RANGE", "140 km"], ["SILENT", "4 hrs"]],
        table: [
          ["Drivetrain", "6×6 In-Hub Electric Motors + Diesel Range Extender"],
          ["Autonomy Stack", "GPS-Denied 3D LiDAR + EO/IR SLAM"],
          ["Payload Capacity", "650 kg Modular NATO Rail Deck"],
          ["Protection Rating", "STANAG 4569 Level 2 & IP67"],
          ["Comms Link", "MANET Encrypted Mesh (15 km NLOS)"]
        ]
      },
      pins: [
        ["CAN-FD / J1939", "Gerçek zamanlı şasi ve tork kontrolü", "Real-time chassis & torque control"],
        ["ROS2-MIL", "Deterministik otonomi ara katmanı", "Deterministic autonomy middleware"],
        ["STANAG 4586", "Çoklu araç sürü komuta uyumu", "Multi-vehicle swarm command interoperability"],
        ["24V / 48V AUX", "Faydalı yük güç dağıtım barası", "Payload power distribution bus"]
      ],
      svg: `<g stroke="#38BDF8" fill="none" stroke-width="1.4">
        <path d="M70 135 L95 105 L215 105 L245 135 Z" fill="rgba(56,189,248,.08)"/>
        <rect x="135" y="88" width="42" height="17" rx="3" stroke="#F59E0B"/>
        <circle cx="95" cy="148" r="18" fill="#07090E"/><circle cx="160" cy="148" r="18" fill="#07090E"/><circle cx="225" cy="148" r="18" fill="#07090E"/>
        <circle cx="95" cy="148" r="7" stroke="#F59E0B"/><circle cx="160" cy="148" r="7" stroke="#F59E0B"/><circle cx="225" cy="148" r="7" stroke="#F59E0B"/>
      </g>`
    },
    {
      id: "KLK-DS-C2AI-2026-R3",
      cat: "c2",
      trl: "TRL-9 · OPERASYONEL",
      trlEn: "TRL-9 · OPERATIONAL",
      code: "GÖKKUBBE C2",
      tr: {
        catName: "KOMUTA KONTROL YAZILIMI",
        sub: "Yapay Zeka Destekli Çok Katmanlı Sensör Füzyon Ağı",
        desc: "Hava, kara ve deniz platformlarından gelen radar, EO/IR ve elektronik istihbarat akışlarını tek ortak harekat resminde (COP) birleştirir.",
        mini: [["FÜZYON HIZI", "< 15 ms"], ["DÜĞÜM", "512+"], ["MİMARİ", "Zero-Trust"]],
        table: [
          ["Veri Füzyon Kapasitesi", "512+ Eşzamanlı Sensör & Platform Düğümü"],
          ["Karar Destek Motoru", "Dağıtık Çok Etmenli Tehdit Önceliklendirme"],
          ["Taktik Veri Linkleri", "Link-16, Link-22, JREAP-C, Millî Taktik Link"],
          ["Siber Güvenlik", "FIPS 140-3 Seviye 3 Donanım Kripto & Zero-Trust"],
          ["Dağıtım Modeli", "Taktik Uç Sunucu / Hava Boşluklu (Air-Gapped) Bulut"]
        ]
      },
      en: {
        catName: "COMMAND & CONTROL",
        sub: "AI-Driven Multi-Domain Sensor Fusion Network",
        desc: "Fuses radar, EO/IR, and SIGINT feeds from air, land, and maritime assets into a single low-latency Common Operating Picture (COP).",
        mini: [["LATENCY", "< 15 ms"], ["NODES", "512+"], ["SECURITY", "Zero-Trust"]],
        table: [
          ["Fusion Capacity", "512+ Concurrent Sensor & Platform Nodes"],
          ["Decision Engine", "Distributed Multi-Agent Threat Prioritization"],
          ["Tactical Data Links", "Link-16, Link-22, JREAP-C, National TDL"],
          ["Cyber Assurance", "FIPS 140-3 Level 3 HSM & Zero-Trust Mesh"],
          ["Deployment", "Tactical Edge Server / Air-Gapped Cloud"]
        ]
      },
      pins: [
        ["STANAG 5516", "Taktik veri mesajlaşma protokolü", "Tactical data messaging protocol"],
        ["DDS / RTPS", "Düşük gecikmeli dağıtık veri dağıtımı", "Low-latency distributed data service"],
        ["OGC WMS/3D", "3B sayısal arazi ve katman servisi", "3D digital terrain & layer service"],
        ["PKCS#11 HSM", "Donanım tabanlı anahtar yönetimi", "Hardware-based key management"]
      ],
      svg: `<g stroke="#38BDF8" fill="none" stroke-width="1.4">
        <circle cx="160" cy="135" r="44" stroke-dasharray="4 4"/>
        <circle cx="160" cy="135" r="22" fill="rgba(56,189,248,.12)"/>
        <circle cx="160" cy="135" r="6" fill="#F59E0B" stroke="none"/>
        <circle cx="95" cy="95" r="7" fill="#07090E" stroke="#F59E0B"/>
        <circle cx="225" cy="95" r="7" fill="#07090E" stroke="#F59E0B"/>
        <circle cx="95" cy="175" r="7" fill="#07090E" stroke="#38BDF8"/>
        <circle cx="225" cy="175" r="7" fill="#07090E" stroke="#38BDF8"/>
        <line x1="101" y1="99" x2="144" y2="125"/><line x1="219" y1="99" x2="176" y2="125"/>
        <line x1="101" y1="171" x2="144" y2="145"/><line x1="219" y1="171" x2="176" y2="145"/>
      </g>`
    },
    {
      id: "KLK-DS-SWM9-2026-R1",
      cat: "air",
      trl: "TRL-8 · SAHA TESTİ",
      trlEn: "TRL-8 · FIELD TRIALS",
      code: "ALPAGU-SÜRÜ",
      tr: {
        catName: "HAVA PLATFORMLARI",
        sub: "Otonom Sürü Zekası & Dağıtık Keşif Podu",
        desc: "Merkezi yer istasyonu bağlantısı kesilse dahi 24 adede kadar mini İHA'nın görev paylaşımı yapmasını sağlayan dağıtık görüş-tabanlı sürü modülü.",
        mini: [["SÜRÜ BOYUTU", "24 İHA"], ["AĞIRLIK", "1.4 kg"], ["GÜÇ", "18 W"]],
        table: [
          ["Sürü Kapasitesi", "24 Düğüm Dinamik Lider Seçimli Mesh"],
          ["Görsel Navigasyon", "VIO (Visual-Inertial Odometry) GPS-Bağımsız"],
          ["Haberleşme Bandı", "UWB + L-Bant Düşük Yakalanma Olasılıklı (LPI)"],
          ["Ağırlık & Hacim", "1.4 kg / 110 × 85 × 42 mm"],
          ["Uyumluluk Standartları", "MIL-STD-810H, DO-178C DAL-B"]
        ]
      },
      en: {
        catName: "AIR PLATFORMS",
        sub: "Autonomous Swarm Intelligence & Distributed Recon Pod",
        desc: "Enables up to 24 micro-UAVs to dynamically allocate tasks without ground-station link via distributed vision-based swarm autonomy.",
        mini: [["SWARM SIZE", "24 UAV"], ["MASS", "1.4 kg"], ["POWER", "18 W"]],
        table: [
          ["Swarm Scale", "24-Node Dynamic Leader-Election Mesh"],
          ["Visual Navigation", "GPS-Denied Visual-Inertial Odometry"],
          ["Comms Waveform", "UWB + L-Band Low Probability of Intercept"],
          ["Mass & Envelope", "1.4 kg / 110 × 85 × 42 mm"],
          ["Compliance Standards", "MIL-STD-810H, DO-178C DAL-B"]
        ]
      },
      pins: [
        ["MAVLink-SEC", "AES-256 şifreli uçuş kontrol arayüzü", "AES-256 encrypted flight-control interface"],
        ["MIPI CSI-2", "Çift global-shutter kamera girişi", "Dual global-shutter camera input"],
        ["UWB-TOF", "Santimetre hassasiyetli sürü mesafe ölçümü", "Centimeter-accurate swarm ranging"],
        ["12V–28V WIDE", "Geniş giriş aralıklı aviyonik besleme", "Wide-input avionics power supply"]
      ],
      svg: `<g stroke="#38BDF8" fill="none" stroke-width="1.4">
        <polygon points="160,92 178,118 142,118" fill="rgba(245,158,11,.15)" stroke="#F59E0B"/>
        <polygon points="105,142 120,164 90,164" fill="rgba(56,189,248,.12)"/>
        <polygon points="215,142 230,164 200,164" fill="rgba(56,189,248,.12)"/>
        <path d="M150 118 L112 142 M170 118 L208 142 M120 156 L200 156" stroke-dasharray="4 3"/>
      </g>`
    },
    {
      id: "KLK-DS-RAD3-2026-R2",
      cat: "ew",
      trl: "TRL-9 · SERİ ÜRETİM",
      trlEn: "TRL-9 · SERIAL PRODUCTION",
      code: "KALKAN-RWR",
      tr: {
        catName: "ELEKTRONİK HARP",
        sub: "Dijital Radar İkaz Alıcısı (RWR) & Lazer İkaz",
        desc: "360° tam küresel kapsama ile darbeli doppler radarları ve lazer mesafe ölçer aydınlatmalarını 0.5° yön bulma hassasiyetiyle anında ikaz eder.",
        mini: [["DOA HASSASİYET", "0.5° RMS"], ["BANT", "2–18 GHz"], ["AĞIRLIK", "9.2 kg"]],
        table: [
          ["Yön Bulma (DOA) Hassasiyeti", "0.5° RMS İnterferometrik Anten Dizisi"],
          ["Tehdit Kütüphanesi", "16.000+ Programlanabilir Radar İmzası"],
          ["Lazer İkaz Spektrumu", "0.8 µm – 1.7 µm 4-Kadran Dedektör"],
          ["Karşı Tedbir Tetikleme", "Chaff/Flare Dispenser Otomatik Arayüzü"],
          ["Uyumluluk Standartları", "MIL-STD-810H, MIL-STD-461G"]
        ]
      },
      en: {
        catName: "ELECTRONIC WARFARE",
        sub: "Digital Radar Warning Receiver (RWR) & Laser Warner",
        desc: "Provides 360° spherical coverage to classify pulse-Doppler radars and laser rangefinders with 0.5° RMS direction-of-arrival accuracy.",
        mini: [["DOA ACCURACY", "0.5° RMS"], ["BAND", "2–18 GHz"], ["MASS", "9.2 kg"]],
        table: [
          ["DOA Accuracy", "0.5° RMS Interferometric Array"],
          ["Threat Library", "16,000+ Field-Programmable Emitter Signatures"],
          ["Laser Warning Band", "0.8 µm – 1.7 µm Quad-Cell Detector"],
          ["CMDS Integration", "Automated Chaff/Flare Dispenser Bus"],
          ["Compliance Standards", "MIL-STD-810H, MIL-STD-461G"]
        ]
      },
      pins: [
        ["MIL-STD-1553B", "Kokpit MFD tehdit semboloji çıkışı", "Cockpit MFD threat symbology output"],
        ["RS-422-CMDS", "Karşı tedbir atım sistemi tetik hattı", "Countermeasure dispenser trigger line"],
        ["RF-COAX SMA", "4× Faz uyumlu anten giriş portu", "4× phase-matched antenna input port"],
        ["ZEROIZE-PIN", "Acil durum kripto anahtar silme hattı", "Emergency crypto key zeroize line"]
      ],
      svg: `<g stroke="#38BDF8" fill="none" stroke-width="1.4">
        <circle cx="160" cy="135" r="52" stroke-opacity=".35"/>
        <circle cx="160" cy="135" r="32" stroke-opacity=".6"/>
        <path d="M160 135 L198 100" stroke="#F59E0B" stroke-width="2"/>
        <circle cx="198" cy="100" r="4" fill="#ef4444" stroke="none"/>
        <path d="M188 92 A22 22 0 0 1 208 112" stroke="#ef4444"/>
      </g>`
    }
  ];

  /* =========================================================
     5. DİĞER VERİLER (SİMÜLATÖR, TEST, AR-GE, İLETİŞİM)
     ========================================================= */
  const WEATHERS = [
    { id: "clear", icon: "i-sun", mult: 1.0, snr: 34, tr: "Açık Hava", en: "Clear Sky" },
    { id: "fog", icon: "i-fog", mult: 0.68, snr: 23, tr: "Yoğun Sis / Pus", en: "Dense Fog / Haze" },
    { id: "night", icon: "i-moon", mult: 0.92, snr: 31, tr: "Zifiri Karanlık", en: "Zero-Lux Night" },
    { id: "jam", icon: "i-jam", mult: 0.78, snr: 19, tr: "EH Karıştırma", en: "EW Jamming" }
  ];

  const TARGETS = [
    { id: "armor", icon: "i-tank", base: 64, tr: "Zırhlı Araç", en: "Armored Vehicle" },
    { id: "uav", icon: "i-drone", base: 46, tr: "İHA / Drone", en: "UAV / Drone" },
    { id: "ship", icon: "i-ship", base: 92, tr: "Deniz Platformu", en: "Naval Vessel" }
  ];

  const LABS = [
    {
      code: "LAB-01 · VIBRATION",
      tr: { title: "Çok Eksenli Titreşim & Şok", desc: "Süpersonik uçuş ve top atışı şok profillerini simüle eden 120 kN elektrodinamik sarsıcı sistemi.", specs: [["Frekans", "5 – 3.000 Hz"], ["Maks. İvme", "100 g Pik"], ["Standart", "MIL-STD-810H 514.8"]] },
      en: { title: "Multi-Axis Vibration & Shock", desc: "120 kN electrodynamic shaker replicating supersonic buffet and gunfire shock profiles.", specs: [["Frequency", "5 – 3,000 Hz"], ["Peak Accel", "100 g Peak"], ["Standard", "MIL-STD-810H 514.8"]] },
      svg: `<svg viewBox="0 0 280 120"><path d="M10 60 Q35 20 60 60 T110 60 T160 60 T210 60 T270 60" fill="none" stroke="#38BDF8" stroke-width="2"/><path d="M10 60 Q35 95 60 60 T110 60 T160 60 T210 60 T270 60" fill="none" stroke="#F59E0B" stroke-width="1.4" stroke-dasharray="4 3"/></svg>`
    },
    {
      code: "LAB-02 · THERMAL",
      tr: { title: "Termal Şok & İrtifa Odası", desc: "50.000 ft vakum basıncı altında dakikada 25°C sıcaklık değişimi uygulayan iklimlendirme kabini.", specs: [["Sıcaklık", "−70°C / +180°C"], ["Vakum İrtifa", "70.000 ft"], ["Standart", "MIL-STD-810H 503.7"]] },
      en: { title: "Thermal Shock & Altitude Chamber", desc: "Environmental chamber applying 25°C/min thermal ramps under 50,000 ft vacuum pressure.", specs: [["Temperature", "−70°C / +180°C"], ["Altitude", "70,000 ft"], ["Standard", "MIL-STD-810H 503.7"]] },
      svg: `<svg viewBox="0 0 280 120"><rect x="60" y="20" width="160" height="80" rx="8" fill="none" stroke="#38BDF8" stroke-width="1.6"/><path d="M85 75 L120 40 L155 75 L195 35" fill="none" stroke="#F59E0B" stroke-width="2"/></svg>`
    },
    {
      code: "LAB-03 · EMI / EMC",
      tr: { title: "Tam Yankısız EMI/EMC Odası", desc: "Yüksek yoğunluklu elektromanyetik alan (HIRF) ve yıldırım darbesi bağışıklık testleri için ferrit kaplı oda.", specs: [["Frekans", "10 kHz – 40 GHz"], ["Alan Şiddeti", "200 V/m"], ["Standart", "MIL-STD-461G"]] },
      en: { title: "Full Anechoic EMI/EMC Chamber", desc: "Ferrite-lined chamber for High-Intensity Radiated Fields (HIRF) and indirect lightning immunity.", specs: [["Frequency", "10 kHz – 40 GHz"], ["Field Strength", "200 V/m"], ["Standard", "MIL-STD-461G"]] },
      svg: `<svg viewBox="0 0 280 120"><polygon points="40,20 70,40 40,60 70,80 40,100" fill="none" stroke="#38BDF8" stroke-width="1.5"/><polygon points="240,20 210,40 240,60 210,80 240,100" fill="none" stroke="#38BDF8" stroke-width="1.5"/><circle cx="140" cy="60" r="24" fill="none" stroke="#F59E0B" stroke-width="1.8" stroke-dasharray="5 3"/></svg>`
    },
    {
      code: "LAB-04 · CORROSION",
      tr: { title: "Tuz Sisi & Kum/Toz Tüneli", desc: "Deniz platformları ve çöl operasyonları için aşındırıcı tuz spreyi ve silika partikül rüzgar tüneli.", specs: [["Tuz Kons.", "%5 NaCl Sis"], ["Partikül Hızı", "29 m/sn"], ["Standart", "MIL-STD-810H 509.7"]] },
      en: { title: "Salt Fog & Sand/Dust Tunnel", desc: "Corrosive salt-fog and high-velocity silica particulate tunnel for maritime and desert readiness.", specs: [["Salinity", "5% NaCl Fog"], ["Particle Vel.", "29 m/s"], ["Standard", "MIL-STD-810H 509.7"]] },
      svg: `<svg viewBox="0 0 280 120"><g fill="#38BDF8"><circle cx="70" cy="40" r="2"/><circle cx="110" cy="70" r="2"/><circle cx="150" cy="35" r="2.5"/><circle cx="190" cy="75" r="2"/><circle cx="220" cy="50" r="2"/></g><path d="M30 60 H250" stroke="#F59E0B" stroke-width="1.5" stroke-dasharray="8 6"/></svg>`
    }
  ];

  const JOBS = [
    { id: "RND-EO-01", tr: { title: "Kıdemli Elektro-Optik Sistem Mühendisi", meta: "ANKARA TEKNOKENT · TAM ZAMANLI · 5+ YIL" }, en: { title: "Senior Electro-Optical Systems Engineer", meta: "ANKARA TEKNOKENT · FULL-TIME · 5+ YRS" } },
    { id: "RND-AI-04", tr: { title: "Gömülü Yapay Zeka & FPGA Mimarı", meta: "SİNCAN HAVACILIK OSB · TAM ZAMANLI · 3+ YIL" }, en: { title: "Embedded AI & FPGA Architect", meta: "SINCAN AEROSPACE OIZ · FULL-TIME · 3+ YRS" } },
    { id: "RND-EW-07", tr: { title: "RF / Mikrodalga & GaN Amplifikatör Tasarımcısı", meta: "ANKARA TEKNOKENT · TAM ZAMANLI · 4+ YIL" }, en: { title: "RF / Microwave & GaN Amplifier Designer", meta: "ANKARA TEKNOKENT · FULL-TIME · 4+ YRS" } },
    { id: "RND-ST-12", tr: { title: "Aday Mühendislik & Ar-Ge Staj Programı (2026)", meta: "ANKARA · ÜNİVERSİTE 3./4. SINIF & ÖNLİSANS" }, en: { title: "Candidate Engineering & R&D Internship (2026)", meta: "ANKARA · UNDERGRADUATE & ASSOCIATE" } }
  ];

  const SCOPES = [
    { id: "k900", tr: "K-900 EO/IR Pod", en: "K-900 EO/IR Pod" },
    { id: "ew", tr: "Elektronik Harp", en: "Electronic Warfare" },
    { id: "ugv", tr: "Otonom Kara Aracı", en: "Autonomous UGV" },
    { id: "c2", tr: "Komuta Kontrol", en: "C2 Sensor Fusion" },
    { id: "custom", tr: "Özel Ar-Ge Geliştirme", en: "Custom R&D" }
  ];

  /* =========================================================
     YARDIMCILAR
     ========================================================= */
  const SVG_NS = "http://www.w3.org/2000/svg";
  const t = key => (I18N[lang] && I18N[lang][key] !== undefined ? I18N[lang][key] : I18N.tr[key]);
  const numLocale = () => (lang === "tr" ? "tr-TR" : "en-US");
  const escapeHtml = str =>
    String(str).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

  // Ekranda görünmeyen canvas döngülerini durdurmak için görünürlük takibi
  const watchVisibility = (el, cb) => {
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      cb(true);
      return;
    }
    new IntersectionObserver(entries => entries.forEach(en => cb(en.isIntersecting)), { rootMargin: "120px 0px" }).observe(el);
  };

  // Element boyutu değiştiğinde (font yüklenmesi, grid değişimi, DPR) canvas'ı yeniden boyutlandır
  const watchResize = (el, cb) => {
    if (!el) return;
    if ("ResizeObserver" in window) new ResizeObserver(() => cb()).observe(el);
    else window.addEventListener("resize", cb);
  };

  // applyLanguage() tarafından çağrılan HUD dil senkronizasyonu (initHeroAndHud içinde atanır)
  let syncHudLang = () => {};

  /* =========================================================
     6. ÜST ŞERİT, SAAT, NAVBAR & MOBİL MENÜ
     ========================================================= */
  function initChrome() {
    const track = $("#stripTrack");
    if (track && !track.dataset.cloned) {
      track.dataset.cloned = "1";
      // Kesintisiz marquee için içerik çoğaltılır; kopya ekran okuyuculardan gizlenir
      const clone = document.createElement("span");
      clone.style.display = "contents";
      clone.setAttribute("aria-hidden", "true");
      clone.innerHTML = track.innerHTML;
      track.appendChild(clone);
    }

    $$(".js-year").forEach(el => (el.textContent = String(new Date().getFullYear())));

    const tickUtc = () => {
      const d = new Date();
      const s = d.toISOString().slice(11, 19);
      $$(".js-utc").forEach(el => (el.textContent = s));
      const dbm = (-71.4 + Math.sin(d.getSeconds() * 0.4) * 0.3).toFixed(1) + " dBm";
      $$(".js-sat").forEach(el => (el.textContent = dbm));
    };
    tickUtc();
    setInterval(tickUtc, 1000);

    const nav = $("#nav");
    const burger = $("#burger");
    if (burger && nav) {
      const closeMenu = () => {
        nav.classList.remove("open");
        burger.setAttribute("aria-expanded", "false");
      };
      burger.addEventListener("click", () => {
        const open = nav.classList.toggle("open");
        burger.setAttribute("aria-expanded", String(open));
      });
      $$("#navLinks a").forEach(a => a.addEventListener("click", closeMenu));
      document.addEventListener("keydown", e => {
        if (e.key === "Escape" && nav.classList.contains("open")) closeMenu();
      });
    }

    // Aktif bölüm takibi (rAF ile kısıtlanmış)
    const links = $$("#navLinks a");
    const secs = links.map(a => $(a.getAttribute("href"))).filter(Boolean);
    let navQueued = false;
    const onNavScroll = () => {
      navQueued = false;
      const y = window.scrollY + 140;
      let cur = "";
      secs.forEach(s => {
        if (s.getBoundingClientRect().top + window.scrollY <= y) cur = "#" + s.id;
      });
      links.forEach(a => a.classList.toggle("on", a.getAttribute("href") === cur));
    };
    window.addEventListener(
      "scroll",
      () => {
        if (!navQueued) {
          navQueued = true;
          requestAnimationFrame(onNavScroll);
        }
      },
      { passive: true }
    );
    onNavScroll();
  }

  /* =========================================================
     7. HERO RADAR CANVAS & CANLI HEDEFLEME HUD
     ========================================================= */
  function initHeroAndHud() {
    // Arka plan radar & koordinat gridi
    const bg = $("#heroBg");
    if (bg) {
      const ctx = bg.getContext("2d");
      let mx = 0.5, my = 0.45, ang = 0;
      let bw = 0, bh = 0;
      let running = false;
      let visible = true;

      window.addEventListener(
        "pointermove",
        e => {
          mx = e.clientX / window.innerWidth;
          my = e.clientY / window.innerHeight;
        },
        { passive: true }
      );

      const resizeBg = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        bw = bg.clientWidth;
        bh = bg.clientHeight;
        bg.width = Math.max(1, Math.round(bw * dpr));
        bg.height = Math.max(1, Math.round(bh * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resizeBg();
      watchResize(bg, resizeBg);

      const drawBg = () => {
        if (!visible) {
          running = false;
          return;
        }
        const w = bw, h = bh;
        ctx.clearRect(0, 0, w, h);
        const cx = w * (0.68 + (mx - 0.5) * 0.06);
        const cy = h * (0.48 + (my - 0.5) * 0.06);

        ctx.strokeStyle = "rgba(56,189,248,0.08)";
        ctx.lineWidth = 1;
        for (let r = 90; r < Math.max(w, h) * 0.85; r += 110) {
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Tarama çizgisi
        ang += 0.008;
        const len = Math.max(w, h);
        const ex = cx + Math.cos(ang) * len, ey = cy + Math.sin(ang) * len;
        const g = ctx.createLinearGradient(cx, cy, ex, ey);
        g.addColorStop(0, "rgba(56,189,248,0.28)");
        g.addColorStop(1, "rgba(56,189,248,0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        requestAnimationFrame(drawBg);
      };
      watchVisibility(bg, v => {
        visible = v;
        if (v && !running) {
          running = true;
          requestAnimationFrame(drawBg);
        }
      });
      if (!running) {
        running = true;
        requestAnimationFrame(drawBg);
      }
    }

    // Canlı Hedefleme HUD
    const hc = $("#hudCanvas");
    if (!hc) return;
    const hctx = hc.getContext("2d");
    let mode = "eo";
    let zoom = 4.0;
    let locked = false;
    let tx = 0.56, ty = 0.46;
    let tm = 0;
    let hw = 0, hh = 0;
    let hudRunning = false;
    let hudVisible = true;

    const zoomEl = $("#zoom");
    const zoomOut = $("#zoomOut");
    const lockBtn = $("#lockBtn");
    const hudState = $("#hudState");
    const hudRng = $("#hudRng");
    const hudAz = $("#hudAz");
    const hudEl = $("#hudEl");

    const updateRangeStyle = inp => {
      const pct = ((inp.value - inp.min) / (inp.max - inp.min)) * 100;
      inp.style.setProperty("--v", pct + "%");
    };

    if (zoomEl) {
      zoom = parseFloat(zoomEl.value) || 4;
      updateRangeStyle(zoomEl);
      zoomEl.addEventListener("input", () => {
        zoom = parseFloat(zoomEl.value);
        if (zoomOut) zoomOut.textContent = zoom.toFixed(1) + "×";
        updateRangeStyle(zoomEl);
      });
    }

    const segBtns = $$(".hud-ctrl .seg button");
    segBtns.forEach(btn => {
      btn.setAttribute("aria-pressed", String(btn.classList.contains("on")));
      btn.addEventListener("click", () => {
        segBtns.forEach(b => {
          b.classList.toggle("on", b === btn);
          b.setAttribute("aria-pressed", String(b === btn));
        });
        mode = btn.dataset.mode;
      });
    });

    const syncLockUI = () => {
      if (lockBtn) {
        lockBtn.classList.toggle("on", locked);
        lockBtn.setAttribute("aria-pressed", String(locked));
        lockBtn.textContent = locked ? t("hud.locked") : t("hud.lock");
      }
      if (hudState) {
        hudState.textContent = locked ? t("hud.track") : t("hud.scan");
        hudState.style.color = locked ? "#F59E0B" : "#38BDF8";
      }
    };
    syncHudLang = syncLockUI;
    syncLockUI();

    if (lockBtn) {
      lockBtn.addEventListener("click", () => {
        locked = !locked;
        syncLockUI();
      });
    }

    hc.addEventListener("click", e => {
      const r = hc.getBoundingClientRect();
      tx = clamp((e.clientX - r.left) / r.width, 0.15, 0.85);
      ty = clamp((e.clientY - r.top) / r.height, 0.18, 0.82);
      locked = true;
      syncLockUI();
    });

    const resizeHud = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      hw = hc.clientWidth;
      hh = hc.clientHeight;
      hc.width = Math.max(1, Math.round(hw * dpr));
      hc.height = Math.max(1, Math.round(hh * dpr));
      hctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeHud();
    watchResize(hc, resizeHud);

    const PAL = {
      ir: { bg1: "#090b10", bg2: "#1b2230", fg: "#f8fafc", hot: "#F59E0B", grid: "rgba(248,250,252,0.14)" },
      nv: { bg1: "#021409", bg2: "#082914", fg: "#4ade80", hot: "#bbf7d0", grid: "rgba(74,222,128,0.16)" },
      eo: { bg1: "#07111d", bg2: "#102438", fg: "#38BDF8", hot: "#F59E0B", grid: "rgba(56,189,248,0.15)" }
    };
    let lastTele = 0;

    const drawHud = now => {
      if (!hudVisible) {
        hudRunning = false;
        return;
      }
      tm += 0.016;
      const w = hw, h = hh;
      const pal = PAL[mode] || PAL.eo;

      const grad = hctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, pal.bg1);
      grad.addColorStop(1, pal.bg2);
      hctx.fillStyle = grad;
      hctx.fillRect(0, 0, w, h);

      // Topografik arazi konturları (zoom ile ölçeklenir)
      hctx.save();
      hctx.translate(w / 2, h / 2);
      const sc = 0.75 + zoom * 0.08;
      hctx.scale(sc, sc);
      hctx.translate(-w / 2, -h / 2);

      hctx.strokeStyle = pal.grid;
      hctx.lineWidth = 1;
      for (let i = 0; i < 6; i++) {
        hctx.beginPath();
        const baseY = h * (0.28 + i * 0.11);
        for (let x = -40; x <= w + 40; x += 24) {
          const y = baseY + Math.sin(x * 0.012 + i * 1.3 + tm * 0.25) * 14 + Math.cos(x * 0.025 - i) * 7;
          if (x === -40) hctx.moveTo(x, y);
          else hctx.lineTo(x, y);
        }
        hctx.stroke();
      }

      // Hareketli hedef silüeti
      if (!locked) {
        tx = 0.52 + Math.sin(tm * 0.55) * 0.16;
        ty = 0.48 + Math.cos(tm * 0.42) * 0.1;
      }
      const px = w * tx, py = h * ty;

      // Hedef termal/optik izi
      const gr = mode === "ir" ? 26 : 18;
      const glow = hctx.createRadialGradient(px, py, 2, px, py, gr);
      glow.addColorStop(0, pal.hot);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      hctx.fillStyle = glow;
      hctx.beginPath();
      hctx.arc(px, py, gr, 0, Math.PI * 2);
      hctx.fill();

      hctx.fillStyle = pal.fg;
      hctx.fillRect(px - 11, py - 4, 22, 8);
      hctx.fillRect(px - 5, py - 8, 10, 4);
      hctx.restore();

      // Takip karesi: kilitliyken hedefin ekrandaki (zoom ölçekli) konumunu izler
      const sx = w / 2 + (px - w / 2) * sc;
      const sy = h / 2 + (py - h / 2) * sc;
      const cx = locked ? sx : w * 0.5;
      const cy = locked ? sy : h * 0.5;
      const box = locked ? 34 : 46 + Math.sin(tm * 3) * 4;

      hctx.strokeStyle = locked ? "#F59E0B" : pal.fg;
      hctx.lineWidth = 1.6;
      const c = 10;
      [
        [cx - box, cy - box, 1, 1],
        [cx + box, cy - box, -1, 1],
        [cx - box, cy + box, 1, -1],
        [cx + box, cy + box, -1, -1]
      ].forEach(([x, y, dx, dy]) => {
        hctx.beginPath();
        hctx.moveTo(x + dx * c, y);
        hctx.lineTo(x, y);
        hctx.lineTo(x, y + dy * c);
        hctx.stroke();
      });

      // Merkez artı
      hctx.strokeStyle = pal.fg;
      hctx.beginPath();
      hctx.moveTo(w / 2 - 14, h / 2);
      hctx.lineTo(w / 2 - 4, h / 2);
      hctx.moveTo(w / 2 + 4, h / 2);
      hctx.lineTo(w / 2 + 14, h / 2);
      hctx.moveTo(w / 2, h / 2 - 14);
      hctx.lineTo(w / 2, h / 2 - 4);
      hctx.moveTo(w / 2, h / 2 + 4);
      hctx.lineTo(w / 2, h / 2 + 14);
      hctx.stroke();

      // Telemetri değerleri (DOM yazımı ~10 Hz ile sınırlı)
      if (now - lastTele > 100) {
        lastTele = now;
        if (hudRng) hudRng.textContent = (14.8 / (0.8 + zoom * 0.06) + Math.sin(tm) * 0.12).toFixed(2) + " km";
        if (hudAz) hudAz.textContent = (214.6 + Math.sin(tm * 0.5) * 3.4).toFixed(1) + "°";
        if (hudEl) hudEl.textContent = (-12.3 + Math.cos(tm * 0.4) * 1.1).toFixed(1) + "°";
      }

      requestAnimationFrame(drawHud);
    };
    watchVisibility(hc, v => {
      hudVisible = v;
      if (v && !hudRunning) {
        hudRunning = true;
        requestAnimationFrame(drawHud);
      }
    });
    if (!hudRunning) {
      hudRunning = true;
      requestAnimationFrame(drawHud);
    }
  }

  /* =========================================================
     8. K-900 SCROLL-DRIVEN PATLATILMIŞ GÖRÜNÜM (EXPLODED VIEW)
     ========================================================= */
  let activeLayer = 0;

  function populatePodDetails() {
    // Eksen çizgileri
    const ticks = $("#axisTicks");
    if (ticks && !ticks.children.length) {
      for (let x = 40; x <= 960; x += 40) {
        const major = x % 120 === 0;
        const l = document.createElementNS(SVG_NS, "line");
        l.setAttribute("x1", x);
        l.setAttribute("x2", x);
        l.setAttribute("y1", major ? 303 : 307);
        l.setAttribute("y2", major ? 317 : 313);
        ticks.appendChild(l);
      }
    }

    // Perçinler
    $$(".rivets").forEach(g => {
      if (g.children.length) return;
      const y = g.dataset.y || 230;
      for (let x = 324; x <= 780; x += 26) {
        const c = document.createElementNS(SVG_NS, "circle");
        c.setAttribute("cx", x);
        c.setAttribute("cy", y);
        c.setAttribute("r", "1.3");
        c.setAttribute("fill", "#0f172a");
        c.setAttribute("fill-opacity", ".4");
        g.appendChild(c);
      }
    });

    // PCB altın devre yolları
    const traces = $("#traces");
    const flow = $("#tracesFlow");
    if (traces && !traces.children.length) {
      const paths = [
        "M12 20 H66 L74 28",
        "M12 44 H70",
        "M12 68 H64 L72 60",
        "M122 32 H132",
        "M122 52 H132",
        "M172 32 H180",
        "M96 70 V82 H184"
      ];
      paths.forEach(d => {
        const p1 = document.createElementNS(SVG_NS, "path");
        p1.setAttribute("d", d);
        traces.appendChild(p1);
        if (flow) {
          const p2 = document.createElementNS(SVG_NS, "path");
          p2.setAttribute("d", d);
          flow.appendChild(p2);
        }
      });
    }

    // Soğutucu kanatçıklar & FOG halkaları
    const fins = $("#finLines");
    if (fins && !fins.children.length) {
      for (let x = 8; x <= 202; x += 10) {
        const l = document.createElementNS(SVG_NS, "line");
        l.setAttribute("x1", x);
        l.setAttribute("x2", x);
        l.setAttribute("y1", 2);
        l.setAttribute("y2", 14);
        fins.appendChild(l);
      }
    }

    const stir = $("#stirFins");
    if (stir && !stir.children.length) {
      for (let x = 496; x <= 530; x += 6) {
        const l = document.createElementNS(SVG_NS, "line");
        l.setAttribute("x1", x);
        l.setAttribute("x2", x);
        l.setAttribute("y1", 278);
        l.setAttribute("y2", 342);
        stir.appendChild(l);
      }
    }

    const fog = $("#fogRings");
    if (fog && !fog.children.length) {
      [16, 22, 28].forEach((r, idx) => {
        const c = document.createElementNS(SVG_NS, "circle");
        c.setAttribute("cx", 262);
        c.setAttribute("cy", 310);
        c.setAttribute("r", r);
        c.setAttribute("stroke-width", "1.1");
        c.setAttribute("stroke-dasharray", idx % 2 ? "8 5" : "14 4");
        fog.appendChild(c);
      });
    }
  }

  // Katman butonuna tıklanınca ilgili ayrışma oranına kaydır
  function scrollToLayer(idx) {
    const track = $("#kTrack");
    if (!track) return;
    // offsetTop, offsetParent (section#k900) göreli olduğu için belge koordinatı getBoundingClientRect ile alınır
    const trackTop = track.getBoundingClientRect().top + window.scrollY;
    const maxScroll = Math.max(0, track.offsetHeight - window.innerHeight);
    const targetRatio = (idx + 0.5) / LAYERS.length;
    window.scrollTo({ top: trackTop + maxScroll * targetRatio, behavior: "smooth" });
  }

  function renderK900Steps() {
    const box = $("#kSteps");
    if (!box) return;
    const prog = $(".k-prog", box);
    $$(".k-step", box).forEach(el => el.remove());

    LAYERS.forEach((L, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "k-step" + (idx === activeLayer ? " on" : "") + (idx < activeLayer ? " passed" : "");
      btn.dataset.idx = idx;
      btn.setAttribute("aria-current", idx === activeLayer ? "step" : "false");
      btn.innerHTML = `<span class="n">${L.id}</span><span class="t">${L[lang].short}</span><span class="r">${L.range}</span>`;
      btn.addEventListener("click", () => scrollToLayer(idx));
      box.insertBefore(btn, prog);
    });

    // SVG içindeki callout başlıklarını güncelle
    $$(".cl-t").forEach(el => {
      const k = Number(el.dataset.k);
      if (LAYERS[k]) el.textContent = LAYERS[k][lang].title;
    });
    fitCallouts();
    if (G3D.pod) G3D.pod.setTitles();
  }

  // Callout kutularını metin uzunluğuna göre boyutlandır ve parçanın en uç patlatma konumunda
  // bile viewBox (0–1000) içinde kalacak şekilde yatayda kaydır. Uzun TR/EN başlıklar kutudan taşıyordu.
  const CALLOUT_MAX_SHIFT = [26, -135, -58, 38, 145];
  function fitCallouts() {
    $$("#podSvg .callout").forEach(g => {
      const c = Number(g.dataset.c);
      const rect = $("rect", g);
      const texts = $$("text", g);
      if (!rect || !texts.length) return;
      if (!g.dataset.x0) g.dataset.x0 = rect.getAttribute("x");
      const baseX = Number(g.dataset.x0);
      let textW = 0;
      texts.forEach(tx => {
        try {
          textW = Math.max(textW, tx.getComputedTextLength());
        } catch (e) {
          /* render edilmemiş SVG'de ölçüm yapılamaz */
        }
      });
      if (!textW) return;
      const w = Math.max(Number(rect.getAttribute("width")) || 0, Math.ceil(textW + 32));
      const shift = CALLOUT_MAX_SHIFT[c] || 0;
      const minX = 4 - Math.min(0, shift);
      const maxX = 996 - Math.max(0, shift) - w;
      const x = clamp(baseX, minX, Math.max(minX, maxX));
      rect.setAttribute("width", w);
      rect.setAttribute("x", x.toFixed(1));
      texts.forEach(tx => tx.setAttribute("x", (x + 16).toFixed(1)));
    });
  }

  function renderK900Panel(idx) {
    const panel = $("#kPanel");
    if (!panel) return;
    const L = LAYERS[idx];
    const d = L[lang];
    const hComp = lang === "tr" ? "MALZEME BİLEŞİMİ" : "MATERIAL COMPOSITION";
    const hSpec = lang === "tr" ? "MEKANİK & TERMAL DAYANIM" : "MECHANICAL & THERMAL RATINGS";
    const hNote = lang === "tr" ? "MÜHENDİSLİK NOTU" : "ENGINEERING NOTE";
    const fmtPct = v => (lang === "tr" ? "%" + v.toFixed(1) : v.toFixed(1) + "%");

    panel.innerHTML = `
      <div class="kp-anim">
        <div class="kp-code"><span>${L.id} / 05</span><span>${L.range}</span></div>
        <h3 class="kp-title">${d.title}</h3>
        <div class="kp-mat">${d.mat}</div>
        <div class="kp-h"><span>${hComp}</span><span>% WT</span></div>
        <div class="kp-bars">
          ${d.comp
            .map(
              ([name, pct]) => `
            <div class="kp-bar">
              <div class="row"><span>${name}</span><span>${fmtPct(pct)}</span></div>
              <div class="tr"><i style="width:${pct}%"></i></div>
            </div>`
            )
            .join("")}
        </div>
        <div class="kp-h"><span>${hSpec}</span><span>MIL-STD-810H</span></div>
        <table class="kp-table">
          <tbody>
            ${d.specs.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join("")}
          </tbody>
        </table>
        <div class="kp-h"><span>${hNote}</span><span>REV.F</span></div>
        <div class="kp-note"><b>CAD / DWG KLK-K900</b>${d.note}</div>
      </div>
    `;
  }

  // Odak köşebentleri (#bracket) için her katmanın SVG kullanıcı koordinatlarındaki temel kutusu
  // ve patlatma ilerlemesine (e1, e2) göre kayması.
  const BRACKET_BOXES = [
    (e1, e2) => ({ x0: 296 + e2 * 26, x1: 900 + e2 * 26, y0: 164 - e1 * 128, y1: 456 + e1 * 128 }), // L1 kabuk (iki yarı)
    (e1, e2) => ({ x0: 172 - e2 * 135, x1: 316 - e2 * 135, y0: 216, y1: 404 }), // L2 safir kubbe
    (e1, e2) => ({ x0: 194 - e2 * 58, x1: 318 - e2 * 58, y0: 220, y1: 400 }), // L3 gimbal
    (e1, e2) => ({ x0: 326 + e2 * 38, x1: 554 + e2 * 38, y0: 252, y1: 384 }), // L4 termal çekirdek
    (e1, e2) => ({ x0: 548 + e2 * 145, x1: 832 + e2 * 145, y0: 258, y1: 372 }) // L5 YZ/EH kartı
  ];

  function initExplodedView() {
    populatePodDetails();
    renderK900Steps();
    renderK900Panel(activeLayer);

    const track = $("#kTrack");
    const pShellTop = $("#pShellTop");
    const pShellBot = $("#pShellBot");
    const pDome = $("#pDome");
    const pGimbal = $("#pGimbal");
    const pCore = $("#pCore");
    const pBoard = $("#pBoard");
    const laserBeam = $("#laserBeam");
    const tracesFlow = $("#tracesFlow");
    const dims = $("#dims");
    const progBar = $("#kProgBar");
    const progTxt = $("#kProgTxt");
    const hudL = $("#kHudL");
    const hudE = $("#kHudE");
    const hudS = $("#kHudS");
    const hudF = $("#kHudF");
    const bracket = $("#bracket");
    const brTL = $("#brTL"), brTR = $("#brTR"), brBL = $("#brBL"), brBR = $("#brBR");

    // Her karede querySelectorAll yapmamak için önbellek
    const parts = $$("#podSvg .part").map(el => ({ el, l: Number(el.dataset.l) }));
    const callouts = $$("#podSvg .callout").map(el => ({ el, c: Number(el.dataset.c) }));

    let smoothP = 0;
    let lastP = -1;
    let lastIdx = -1;
    let lastTime = performance.now();
    let fpsAcc = 0, fpsFrames = 0;

    const setBracket = (idx, e1, e2, show) => {
      if (!bracket || !brTL) return;
      bracket.setAttribute("opacity", show ? "1" : "0");
      if (!show) return;
      const b = BRACKET_BOXES[idx](e1, e2);
      const L = 18;
      const f = n => n.toFixed(1);
      brTL.setAttribute("d", `M${f(b.x0)} ${f(b.y0 + L)}V${f(b.y0)}H${f(b.x0 + L)}`);
      brTR.setAttribute("d", `M${f(b.x1 - L)} ${f(b.y0)}H${f(b.x1)}V${f(b.y0 + L)}`);
      brBL.setAttribute("d", `M${f(b.x0)} ${f(b.y1 - L)}V${f(b.y1)}H${f(b.x0 + L)}`);
      brBR.setAttribute("d", `M${f(b.x1 - L)} ${f(b.y1)}H${f(b.x1)}V${f(b.y1 - L)}`);
    };

    const apply = p => {
      // Katman ayrışma dönüşümleri (dıştan içe açılım)
      const e1 = clamp(p / 0.35, 0, 1); // Kabuk ayrılması
      const e2 = clamp((p - 0.1) / 0.75, 0, 1); // Eksenel yayılım

      if (pShellTop) pShellTop.setAttribute("transform", `translate(${(e2 * 26).toFixed(1)} ${(-e1 * 128).toFixed(1)})`);
      if (pShellBot) pShellBot.setAttribute("transform", `translate(${(e2 * 26).toFixed(1)} ${(e1 * 128).toFixed(1)})`);
      if (pDome) pDome.setAttribute("transform", `translate(${(-e2 * 135).toFixed(1)} 0)`);
      if (pGimbal) pGimbal.setAttribute("transform", `translate(${(-e2 * 58).toFixed(1)} 0)`);
      if (pCore) pCore.setAttribute("transform", `translate(${(e2 * 38).toFixed(1)} 0)`);
      if (pBoard) pBoard.setAttribute("transform", `translate(${(e2 * 145).toFixed(1)} 0)`);

      if (dims) dims.style.opacity = p > 0.08 ? "0" : "1";
      if (laserBeam) laserBeam.classList.toggle("on", p > 0.55);
      if (tracesFlow) tracesFlow.setAttribute("opacity", p > 0.75 ? "0.95" : "0");

      const idx = Math.min(LAYERS.length - 1, Math.floor(p * LAYERS.length * 0.9999));
      podP = p;
      podIdx = idx;
      if (idx !== activeLayer) {
        activeLayer = idx;
        renderK900Panel(idx);
      }
      if (idx !== lastIdx) {
        lastIdx = idx;
        $$(".k-step").forEach((b, i) => {
          b.classList.toggle("on", i === idx);
          b.classList.toggle("passed", i < idx);
          b.setAttribute("aria-current", i === idx ? "step" : "false");
        });
      }

      // Aktif parça vurgusu, callout etiketleri ve odak köşebentleri
      const focus = p > 0.12;
      parts.forEach(({ el, l }) => el.classList.toggle("dim", p > 0.15 && l !== idx));
      callouts.forEach(({ el, c }) => el.classList.toggle("show", focus && c === idx));
      setBracket(idx, e1, e2, focus);

      // HUD ve ilerleme çubukları
      const pct = Math.round(p * 100);
      if (progBar) progBar.style.width = pct + "%";
      if (progTxt) progTxt.textContent = pct + "%";
      if (hudL) hudL.textContent = `L${idx + 1}/05`;
      if (hudE) hudE.textContent = p.toFixed(3);
      if (hudS) hudS.textContent = (p * 100).toFixed(1) + "%";
    };

    const tick = now => {
      const dt = now - lastTime;
      lastTime = now;
      if (hudF && dt > 0) {
        fpsAcc += dt;
        fpsFrames++;
        if (fpsAcc >= 500) {
          hudF.textContent = String(Math.min(60, Math.round((1000 * fpsFrames) / fpsAcc)));
          fpsAcc = 0;
          fpsFrames = 0;
        }
      }

      if (track) {
        const rect = track.getBoundingClientRect();
        const nearView = rect.bottom > -200 && rect.top < window.innerHeight + 200;
        const total = Math.max(1, rect.height - window.innerHeight);
        const rawP = clamp(-rect.top / total, 0, 1);
        // Görünüm dışındayken animasyon yerine doğrudan hedefe atla (hash ile açılışta boş sahne kalmaz)
        smoothP = nearView ? lerp(smoothP, rawP, 0.14) : rawP;
        if (Math.abs(smoothP - rawP) < 0.0005) smoothP = rawP;
        const p = smoothP < 0.002 ? 0 : smoothP;
        // Değişiklik yoksa DOM'a dokunma (60 FPS bütçesi)
        if (p !== lastP) {
          lastP = p;
          apply(p);
        }
      }

      requestAnimationFrame(tick);
    };
    apply(0);
    lastP = 0;
    requestAnimationFrame(tick);
  }

  /* =========================================================
     9. MALZEME BİLİMİ LABORATUVARI
     ========================================================= */
  let activeMat = 0;

  function drawMicrostructure(type, target) {
    const c = target || $("#microCanvas");
    if (!c) return;
    const ctx = c.getContext("2d");
    const w = c.width, h = c.height;
    ctx.fillStyle = "#060910";
    ctx.fillRect(0, 0, w, h);

    if (type === "ti") {
      // Alfa-Beta lameller titanyum dokusu
      for (let i = 0; i < 42; i++) {
        ctx.strokeStyle = i % 2 ? "rgba(56,189,248,0.28)" : "rgba(226,232,240,0.16)";
        ctx.lineWidth = 2 + (i % 4);
        ctx.beginPath();
        const ang = (i * 0.43) % Math.PI;
        const cx = (i * 97) % w, cy = (i * 131) % h;
        ctx.moveTo(cx - Math.cos(ang) * 140, cy - Math.sin(ang) * 140);
        ctx.lineTo(cx + Math.cos(ang) * 140, cy + Math.sin(ang) * 140);
        ctx.stroke();
      }
    } else if (type === "sapphire") {
      // Hekzagonal safir kristal kafesi
      ctx.strokeStyle = "rgba(56,189,248,0.35)";
      ctx.lineWidth = 1.4;
      const r = 34;
      let row = 0;
      for (let y = 0; y < h + r; y += r * 1.5, row++) {
        for (let x = 0; x < w + r; x += r * 1.732) {
          const ox = x + (row % 2 ? r * 0.866 : 0);
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (Math.PI / 3) * k + Math.PI / 6;
            const px = ox + Math.cos(a) * r, py = y + Math.sin(a) * r;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
          ctx.fillStyle = "rgba(245,158,11,0.55)";
          ctx.beginPath();
          ctx.arc(ox, y, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (type === "aln") {
      // Seramik polikristalin tane sınırları
      const pts = Array.from({ length: 36 }, (_, i) => ({
        x: ((i * 173 + 40) % (w - 60)) + 30,
        y: ((i * 229 + 50) % (h - 60)) + 30
      }));
      pts.forEach((p, i) => {
        ctx.strokeStyle = "rgba(236,233,223,0.28)";
        ctx.fillStyle = i % 3 === 0 ? "rgba(56,189,248,0.12)" : "rgba(245,158,11,0.08)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, 44 + (i % 5) * 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    } else {
      // 3D Karbon-karbon örgü matrisi (satır/sütun indeksine göre alt-üst dokuma)
      let row = 0;
      for (let y = 20; y < h; y += 36, row++) {
        let col = 0;
        for (let x = 20; x < w; x += 36, col++) {
          const over = (row + col) % 2 === 0;
          ctx.fillStyle = over ? "rgba(148,163,184,0.24)" : "rgba(56,189,248,0.2)";
          ctx.fillRect(x, y + 8, 32, 16);
          ctx.fillStyle = over ? "rgba(56,189,248,0.24)" : "rgba(245,158,11,0.2)";
          ctx.fillRect(x + 8, y, 16, 32);
        }
      }
    }
  }

  function renderMaterials() {
    const tabs = $("#mTabs");
    const info = $("#mInfo");
    if (!tabs || !info) return;

    tabs.innerHTML = MATERIALS.map(
      (m, i) => `
      <button type="button" class="m-tab ${i === activeMat ? "on" : ""}" role="tab" aria-selected="${i === activeMat}" aria-controls="mInfo" tabindex="${i === activeMat ? 0 : -1}" data-i="${i}">
        <small>${lang === "tr" ? m.code : m.codeEn}</small>
        <b>${m[lang].tab}</b>
      </button>`
    ).join("");

    const tabBtns = $$(".m-tab", tabs);
    const select = i => {
      activeMat = i;
      renderMaterials();
      $$(".m-tab", tabs)[i]?.focus();
    };
    tabBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        activeMat = Number(btn.dataset.i);
        renderMaterials();
      });
      // Klavye ile sekme gezintisi (role="tablist")
      btn.addEventListener("keydown", e => {
        const i = Number(btn.dataset.i);
        if (e.key === "ArrowRight") select((i + 1) % MATERIALS.length);
        else if (e.key === "ArrowLeft") select((i - 1 + MATERIALS.length) % MATERIALS.length);
      });
    });

    const M = MATERIALS[activeMat];
    const d = M[lang];
    const ovA = $("#mOvA"), ovC = $("#mOvC"), ovB = $("#mOvB");
    if (ovA) ovA.textContent = M.sem;
    if (ovC) ovC.textContent = M.phase;
    if (ovB) ovB.textContent = M.scale;
    drawMicrostructure(M.type);
    if (G3D.mat) G3D.mat.setType(M.type);

    const refLbl = lang === "tr" ? "4340 ÇELİK REFERANS KARŞILAŞTIRMASI" : "4340 ALLOY STEEL BENCHMARK";
    const steelLbl = lang === "tr" ? "4340 Çelik" : "4340 Steel";
    info.setAttribute("role", "tabpanel");
    info.innerHTML = `
      <div class="m-formula">${M.formula}</div>
      <h3 class="m-name">${d.name}</h3>
      <p class="m-desc">${d.desc}</p>
      <div class="m-props">
        ${d.props.map(([k, v, u]) => `<div><small>${k}</small><b>${v}<em>${u}</em></b></div>`).join("")}
      </div>
      <div class="m-cmp">
        <h4><span>${refLbl}</span><span><i></i> ${d.tab} &nbsp; <i class="s"></i> ${steelLbl}</span></h4>
        ${d.cmp
          .map(
            ([label, v1, v2, badge]) => `
          <div class="cmp-row">
            <div class="lb"><span>${label}</span><span>${badge}</span></div>
            <div class="tk">
              <div><i style="width:${v1}%"></i></div>
              <div><i style="width:${v2}%"></i></div>
            </div>
          </div>`
          )
          .join("")}
      </div>
      <div class="m-uses">${d.uses.map(u => `<span>${u}</span>`).join("")}</div>
    `;
  }

  /* =========================================================
     10. SİSTEM KATALOĞU & TEKNİK ŞARTNAME (DATASHEET) MODALI
     ========================================================= */
  let activeCat = "all";
  let openSys = null;
  let lastFocus = null;

  function closeDatasheet() {
    const modal = $("#modal");
    if (!modal || !modal.classList.contains("open")) return;
    modal.classList.remove("open");
    document.body.style.overflow = "";
    openSys = null;
    if (G3D.modal) G3D.modal.hide();
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
    lastFocus = null;
  }

  function buildDatasheetText(sys) {
    const d = sys[lang];
    const tr = lang === "tr";
    return [
      tr ? "KALKAN SAVUNMA & AEROSPACE SİSTEMLERİ A.Ş." : "KALKAN DEFENSE & AEROSPACE SYSTEMS INC.",
      `${tr ? "DOKÜMAN KODU" : "DOCUMENT CODE"}: ${sys.id}`,
      `${tr ? "SİSTEM" : "SYSTEM"}: ${sys.code} — ${d.sub}`,
      `TRL: ${tr ? sys.trl : sys.trlEn}`,
      "==================================================",
      d.desc,
      "",
      tr ? "TEKNİK PARAMETRELER:" : "TECHNICAL PARAMETERS:",
      ...d.table.map(([k, v]) => `- ${k}: ${v}`),
      "",
      tr ? "ARAYÜZ PROTOKOLLERİ:" : "INTERFACE PROTOCOLS:",
      ...sys.pins.map(([p, sTr, sEn]) => `- ${p}: ${tr ? sTr : sEn}`),
      "",
      "--------------------------------------------------",
      t("f.concept")
    ].join("\r\n");
  }

  function openDatasheet(sys) {
    const modal = $("#modal");
    const ds = $("#ds");
    if (!modal || !ds) return;
    const wasOpen = modal.classList.contains("open");
    openSys = sys;
    const d = sys[lang];
    const tSpec = lang === "tr" ? "TEKNİK ÖZELLİKLER & STANDARTLAR" : "TECHNICAL SPECIFICATIONS & STANDARDS";
    const tPins = lang === "tr" ? "PLATFORM ENTEGRASYON ARAYÜZLERİ" : "PLATFORM INTEGRATION INTERFACES";
    const tDl = lang === "tr" ? "Teknik Şartname Paketini İndir (.TXT)" : "Download Technical Datasheet (.TXT)";
    const tReady = lang === "tr" ? "SHA-256 DOĞRULANDI · HAZIR" : "SHA-256 VERIFIED · READY";

    ds.innerHTML = `
      <div class="ds-head">
        <div>
          <div class="id">${sys.id} · ${lang === "tr" ? sys.trl : sys.trlEn}</div>
          <h3 id="dsTitle">${sys.code} — ${d.sub}</h3>
        </div>
        <button type="button" class="x" id="dsClose" aria-label="${t("a.close")}">×</button>
      </div>
      <div class="ds-class"></div>
      <div class="ds-meta">
        <span>CLASS: <b>UNCLASSIFIED / COMMERCIAL</b></span>
        <span>ORIGIN: <b>ANKARA / TÜRKİYE</b></span>
        <span>QA: <b>AS9100D / MIL-STD-810H</b></span>
      </div>
      <div class="ds-body">
        <div class="ds-draw">
          <h4>CAD ORTHOGRAPHIC SCHEMATIC · ${sys.code}</h4>
          <svg viewBox="0 0 320 240" aria-hidden="true">${sys.svg}</svg>
          <p style="font-size:13.5px;color:#475569;margin-top:16px">${d.desc}</p>
        </div>
        <div class="ds-side">
          <div>
            <h4>${tSpec}</h4>
            <table class="ds-t"><tbody>${d.table.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join("")}</tbody></table>
          </div>
          <div>
            <h4>${tPins}</h4>
            <div class="pins">${sys.pins
              .map(([p, sTr, sEn]) => `<div class="pin"><b><i></i>${p}</b><small>${lang === "tr" ? sTr : sEn}</small></div>`)
              .join("")}</div>
          </div>
          <div class="dl">
            <button type="button" class="btn btn-d" id="dlBtn"><svg aria-hidden="true"><use href="#i-doc"/></svg><span>${tDl}</span></button>
            <div class="bar"><i id="dlBar"></i></div>
            <div class="st" id="dlSt" aria-live="polite">${tReady}</div>
          </div>
        </div>
      </div>
    `;

    if (!wasOpen) {
      lastFocus = document.activeElement;
      modal.classList.add("open");
      modal.scrollTop = 0;
      document.body.style.overflow = "hidden";
    }
    $("#dsClose").addEventListener("click", closeDatasheet);

    // WebGL etkinse 2D CAD çizimi yerine etkileşimli 360° 3D inceleme
    if (G3D.THREE) {
      if (!G3D.modal) G3D.modal = safeRun("3D modal", createModalViewer);
      if (G3D.modal) {
        G3D.modal.show(sys, $(".ds-draw", ds));
        const hint = document.createElement("div");
        hint.className = "ds-hint";
        hint.textContent = t("k.drag360");
        $(".ds-draw h4", ds)?.after(hint);
      }
    }
    if (!wasOpen) $("#dsClose").focus({ preventScroll: true });

    // Gerçek metin dosyası olarak şartname indirme
    const dlBtn = $("#dlBtn");
    dlBtn.addEventListener("click", () => {
      if (dlBtn.dataset.busy) return;
      dlBtn.dataset.busy = "1";
      const bar = $("#dlBar");
      const st = $("#dlSt");
      bar.style.transition = "none";
      bar.style.width = "0%";
      void bar.offsetWidth; // reflow: ikinci tıklamada da animasyon baştan başlasın
      bar.style.transition = "width .6s ease";
      bar.style.width = "100%";
      st.textContent = lang === "tr" ? "PAKET OLUŞTURULUYOR…" : "GENERATING PACKAGE…";

      setTimeout(() => {
        try {
          // UTF-8 BOM: Türkçe karakterlerin Windows Not Defteri vb. araçlarda doğru görünmesi için
          const blob = new Blob(["﻿" + buildDatasheetText(sys)], { type: "text/plain;charset=utf-8" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `${sys.id}.txt`;
          a.rel = "noopener";
          a.style.display = "none";
          document.body.appendChild(a); // Firefox: DOM'da olmayan bağlantıda click() güvenilir değil
          a.click();
          a.remove();
          // Hemen revoke edilirse Safari/Firefox indirmeyi iptal edebilir
          setTimeout(() => URL.revokeObjectURL(url), 4000);
          st.textContent = lang === "tr" ? "İNDİRİLDİ · SHA-256 DOĞRULANDI" : "DOWNLOADED · SHA-256 VERIFIED";
        } catch (err) {
          st.textContent = lang === "tr" ? "İNDİRME BAŞARISIZ — tarayıcı izinlerini kontrol edin" : "DOWNLOAD FAILED — check browser permissions";
        }
        delete dlBtn.dataset.busy;
      }, 650);
    });
  }

  function initModal() {
    const modal = $("#modal");
    if (!modal) return;
    modal.addEventListener("click", e => {
      if (e.target === modal) closeDatasheet();
    });
    document.addEventListener("keydown", e => {
      if (!modal.classList.contains("open")) return;
      if (e.key === "Escape") {
        closeDatasheet();
        return;
      }
      // Basit odak tuzağı
      if (e.key === "Tab") {
        const f = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  function renderCatalog() {
    const fBox = $("#filters");
    const cBox = $("#cards");
    if (!fBox || !cBox) return;

    const cats = [
      { id: "all", tr: "Tümü", en: "All" },
      { id: "air", tr: "Hava Platformları", en: "Air Platforms" },
      { id: "ew", tr: "Elektronik Harp", en: "Electronic Warfare" },
      { id: "land", tr: "Otonom Kara Sistemleri", en: "Autonomous Ground" },
      { id: "c2", tr: "Komuta Kontrol", en: "Command & Control" }
    ];

    fBox.innerHTML = cats
      .map(c => {
        const cnt = c.id === "all" ? SYSTEMS.length : SYSTEMS.filter(s => s.cat === c.id).length;
        const on = activeCat === c.id;
        return `<button type="button" class="${on ? "on" : ""}" aria-pressed="${on}" data-cat="${c.id}">${c[lang]}<span>${cnt}</span></button>`;
      })
      .join("");

    $$("button", fBox).forEach(b =>
      b.addEventListener("click", () => {
        activeCat = b.dataset.cat;
        renderCatalog();
        $(`button[data-cat="${activeCat}"]`, fBox)?.focus();
      })
    );

    const btnLbl = lang === "tr" ? "Teknik Şartnameyi (Datasheet) Aç" : "Open Technical Datasheet";
    cBox.innerHTML = SYSTEMS.filter(s => activeCat === "all" || s.cat === activeCat)
      .map(s => {
        const d = s[lang];
        return `
          <article class="card">
            <div class="card-art">
              <span class="cat">${d.catName}</span>
              <span class="trl">${lang === "tr" ? s.trl : s.trlEn}</span>
              <svg viewBox="0 0 320 240" aria-hidden="true">${s.svg}</svg>
            </div>
            <div class="card-b">
              <h3>${s.code}<small>${d.sub}</small></h3>
              <p>${d.desc}</p>
              <div class="spec-mini">
                ${d.mini.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join("")}
              </div>
              <button type="button" class="btn btn-d" data-id="${s.id}" aria-haspopup="dialog"><svg aria-hidden="true"><use href="#i-doc"/></svg><span>${btnLbl}</span></button>
            </div>
          </article>`;
      })
      .join("");

    $$("button[data-id]", cBox).forEach(btn =>
      btn.addEventListener("click", () => {
        const found = SYSTEMS.find(s => s.id === btn.dataset.id);
        if (found) openDatasheet(found);
      })
    );

    // 3D katalog önizlemeleri (paylaşılan offscreen renderer)
    if (G3D.cat) G3D.cat.mount(cBox);
  }

  /* =========================================================
     11. K-900 MENZİL SİMÜLATÖRÜ
     ========================================================= */
  let simWeather = "clear";
  let simTarget = "armor";
  let simAlt = 20000;
  let lastCone = [0, 0, 0];

  function drawRadarCone(det, rec, idn) {
    const c = $("#radarCanvas");
    if (!c) return;
    lastCone = [det, rec, idn];
    const ctx = c.getContext("2d");
    const w = c.width, h = c.height;
    const cx = w / 2, cy = h * 0.86;
    const maxR = h * 0.74;

    ctx.clearRect(0, 0, w, h);

    // Menzil halkaları (25, 50, 75, 100 km)
    ctx.strokeStyle = "rgba(148,163,184,0.16)";
    ctx.lineWidth = 1.5;
    ctx.fillStyle = "#64748b";
    ctx.font = '500 18px "JetBrains Mono", ui-monospace, monospace';
    ctx.textBaseline = "middle";
    [25, 50, 75, 100].forEach(km => {
      const r = (km / 100) * maxR;
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.fillText(km + " km", cx + Math.cos(Math.PI * 1.85) * r + 8, cy + Math.sin(Math.PI * 1.85) * r);
    });

    const drawSector = (km, color) => {
      const r = clamp(km / 100, 0, 1) * maxR;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, Math.PI * 1.32, Math.PI * 1.68);
      ctx.closePath();
      ctx.fill();
    };

    drawSector(det, "rgba(56,189,248,0.18)");
    drawSector(rec, "rgba(245,158,11,0.28)");
    drawSector(idn, "rgba(226,232,240,0.45)");

    // Sensör kaynağı
    ctx.fillStyle = "#38BDF8";
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  function updateSimulator() {
    const W = WEATHERS.find(w => w.id === simWeather) || WEATHERS[0];
    const T = TARGETS.find(tg => tg.id === simTarget) || TARGETS[0];
    const altFactor = 0.88 + ((simAlt - 5000) / 35000) * 0.24;

    const det = Math.min(98, T.base * W.mult * altFactor);
    const rec = det * 0.69;
    const idn = det * 0.44;
    const snr = Math.max(11, W.snr + (simAlt / 40000) * 4 - (T.id === "uav" ? 4 : 0));
    const fmt = v => v.toLocaleString(numLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });

    const set = (id, v) => {
      const el = $(id);
      if (el) el.textContent = v;
    };
    set("#oDet", fmt(det));
    set("#oRec", fmt(rec));
    set("#oIdn", fmt(idn));
    set("#oSnr", fmt(snr));

    const bar = (id, pct) => {
      const el = $(id);
      if (el) el.style.width = clamp(pct, 0, 100) + "%";
    };
    bar("#bDet", det);
    bar("#bRec", rec);
    bar("#bIdn", idn);
    bar("#bSnr", clamp((snr / 42) * 100, 10, 100));
    $("#snrBox")?.classList.toggle("bad", snr < 20);

    const note = $("#simNote");
    if (note) {
      note.innerHTML =
        lang === "tr"
          ? `<b>JOHNSON KRİTERİ:</b> %50 olasılıkla tespit (1.5 döngü), teşhis (6.0 döngü) ve tanımlama (12.0 döngü) atmosferik sönümleme katsayısıyla hesaplandı.`
          : `<b>JOHNSON CRITERIA:</b> Computed at 50% probability for detection (1.5 cyc), recognition (6.0 cyc), and identification (12.0 cyc) with atmospheric extinction.`;
    }

    drawRadarCone(det, rec, idn);
  }

  function renderSimulator() {
    const ow = $("#optWeather");
    const ot = $("#optTarget");
    const alt = $("#alt");
    const altOut = $("#altOut");
    if (!ow || !ot) return;

    ow.innerHTML = WEATHERS.map(
      w => `
      <label class="opt">
        <input type="radio" name="weather" value="${w.id}" ${w.id === simWeather ? "checked" : ""}>
        <span><svg aria-hidden="true"><use href="#${w.icon}"/></svg>${w[lang]}</span>
      </label>`
    ).join("");

    ot.innerHTML = TARGETS.map(
      tg => `
      <label class="opt">
        <input type="radio" name="target" value="${tg.id}" ${tg.id === simTarget ? "checked" : ""}>
        <span><svg aria-hidden="true"><use href="#${tg.icon}"/></svg>${tg[lang]}</span>
      </label>`
    ).join("");

    $$("input", ow).forEach(r =>
      r.addEventListener("change", () => {
        simWeather = r.value;
        updateSimulator();
      })
    );
    $$("input", ot).forEach(r =>
      r.addEventListener("change", () => {
        simTarget = r.value;
        updateSimulator();
      })
    );

    if (alt && altOut) {
      const syncAlt = () => {
        simAlt = Number(alt.value);
        altOut.textContent = simAlt.toLocaleString(numLocale()) + " ft";
        const pct = ((alt.value - alt.min) / (alt.max - alt.min)) * 100;
        alt.style.setProperty("--v", pct + "%");
        updateSimulator();
      };
      alt.oninput = syncAlt;
      syncAlt();
    } else {
      updateSimulator();
    }
  }

  /* =========================================================
     12. TEST ALTYAPISI, AR-GE KARİYER & ŞİFRELİ FORM
     ========================================================= */
  function renderTestsAndRnd() {
    const labs = $("#labs");
    if (labs) {
      labs.innerHTML = LABS.map(l => {
        const d = l[lang];
        return `
          <article class="lab">
            <div class="lab-art" aria-hidden="true">${l.svg}</div>
            <div class="lab-b">
              <small>${l.code}</small>
              <h3>${d.title}</h3>
              <p>${d.desc}</p>
              <ul>${d.specs.map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join("")}</ul>
            </div>
          </article>`;
      }).join("");
    }

    const jobs = $("#jobs");
    const jobMsg = $("#jobMsg");
    if (jobMsg) jobMsg.textContent = "";
    if (jobs) {
      const applyLbl = lang === "tr" ? "BAŞVUR →" : "APPLY →";
      // <button> içinde <h4>/<p> geçersiz içerik modeli; span blokları kullanılır
      jobs.innerHTML = JOBS.map(
        j => `
        <button type="button" class="job" data-jid="${j.id}">
          <span class="job-t">${j[lang].title}</span>
          <span class="job-m">${j.id} · ${j[lang].meta}</span>
          <span class="go">${applyLbl}</span>
        </button>`
      ).join("");

      $$(".job", jobs).forEach(btn =>
        btn.addEventListener("click", () => {
          const jid = btn.dataset.jid;
          if (jobMsg) {
            jobMsg.textContent =
              lang === "tr"
                ? `▸ [${jid}] pozisyonu için aday portalı oturumu hazırlandı — özgeçmişinizi kariyer@kalkan-defense.example adresine kodla iletebilirsiniz.`
                : `▸ [${jid}] candidate session initialized — submit CV with reference code to careers@kalkan-defense.example.`;
          }
        })
      );
    }
  }

  function renderScopeChips() {
    const chips = $("#scopeChips");
    if (!chips) return;
    // Dil değişiminde kullanıcının seçimleri korunur
    const existing = $$("input", chips);
    const checked = existing.length ? new Set(existing.filter(i => i.checked).map(i => i.value)) : new Set([SCOPES[0].id]);
    chips.innerHTML = SCOPES.map(
      s => `
        <label class="chip">
          <input type="checkbox" name="scope" value="${s.id}" ${checked.has(s.id) ? "checked" : ""}>
          <span>${s[lang]}</span>
        </label>`
    ).join("");
  }

  function initContactForm() {
    renderScopeChips();

    const msg = $("#fMsg");
    const cipherTxt = $("#cipherTxt");
    if (msg && cipherTxt) {
      msg.addEventListener("input", () => {
        const val = msg.value.trim();
        if (!val) {
          cipherTxt.textContent = "—";
          return;
        }
        // Deterministik hex özet simülasyonu
        let hex = "";
        for (let i = 0; i < Math.min(val.length, 48); i++) {
          hex += ((val.charCodeAt(i) * 37 + i * 13) & 255).toString(16).padStart(2, "0");
        }
        cipherTxt.textContent = "0x" + hex.toUpperCase() + (val.length > 48 ? "…" : "");
      });
    }

    const form = $("#procForm");
    if (!form) return;

    const RULES = {
      "#fOrg": el => el.value.trim().length >= 2,
      "#fName": el => el.value.trim().length >= 2,
      "#fMail": el => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(el.value.trim()),
      "#fType": el => el.value !== "",
      "#fClr": el => el.value !== "",
      "#fMsg": el => el.value.trim().length >= 20
    };

    const validateField = id => {
      const el = $(id);
      const wrap = el?.closest(".in");
      if (!el || !wrap) return true;
      const ok = RULES[id](el);
      wrap.classList.toggle("err", !ok);
      el.setAttribute("aria-invalid", String(!ok));
      return ok;
    };
    const validateScope = () => {
      const wrap = $("#scopeChips")?.closest(".in");
      const ok = $$("#scopeChips input:checked").length > 0;
      wrap?.classList.toggle("err", !ok);
      return ok;
    };

    // Hata gösterilen alan düzeltildiğinde hata anında kalkar
    Object.keys(RULES).forEach(id => {
      const el = $(id);
      if (!el) return;
      const ev = el.tagName === "SELECT" ? "change" : "input";
      el.addEventListener(ev, () => {
        if (el.closest(".in")?.classList.contains("err")) validateField(id);
      });
      el.addEventListener("blur", () => {
        if (el.value.trim() !== "") validateField(id);
      });
    });
    $("#scopeChips")?.addEventListener("change", () => {
      if ($("#scopeChips").closest(".in")?.classList.contains("err")) validateScope();
    });

    let busy = false;

    form.addEventListener("submit", e => {
      e.preventDefault();
      if (busy) return;

      const results = Object.keys(RULES).map(id => [id, validateField(id)]);
      const scopeOk = validateScope();
      const firstBad = results.find(([, ok]) => !ok);
      if (firstBad || !scopeOk) {
        const target = firstBad ? $(firstBad[0]) : $("#scopeChips input");
        target?.focus();
        return;
      }

      const enc = $("#enc");
      const encBar = $("#encBar");
      const encPre = $("#encPre");
      const done = $("#done");
      const codeEl = $("#trackCode");
      const logEl = $("#doneLog");
      if (!enc || !encBar || !done) return;

      busy = true;
      enc.classList.add("show");
      encBar.style.transition = "none";
      encBar.style.width = "0%";
      void encBar.offsetWidth;
      encBar.style.transition = "width 1s ease";
      encBar.style.width = "100%";
      const nonce = window.crypto && crypto.getRandomValues
        ? Array.from(crypto.getRandomValues(new Uint32Array(2))).join("-")
        : String(Date.now());
      if (encPre) encPre.textContent = `PKI-HANDSHAKE: RSA-4096 OK\nCIPHER: AES-256-GCM\nNONCE: ${nonce}`;

      setTimeout(() => {
        enc.classList.remove("show");
        encBar.style.transition = "none";
        encBar.style.width = "0%";
        const rnd = Math.floor(1000 + Math.random() * 9000);
        const code = `KLK-${new Date().getFullYear()}-${rnd}`;
        if (codeEl) codeEl.textContent = code;
        const scopes = $$("#scopeChips input:checked").map(i => i.value.toUpperCase()).join(", ");
        // Kullanıcı girdisi HTML olarak yorumlanmaz (XSS önlemi)
        if (logEl) {
          logEl.innerHTML = [
            `TIMESTAMP : ${new Date().toISOString()}`,
            `CLEARANCE : ${escapeHtml($("#fClr").value)}`,
            `ORG       : ${escapeHtml($("#fOrg").value.trim().toLocaleUpperCase(numLocale()))}`,
            `SCOPE     : ${escapeHtml(scopes)}`,
            `STATUS    : ENCRYPTED &amp; QUEUED FOR PMO`
          ].join("<br>");
        }
        done.classList.add("show");
        $("#newReq")?.focus();
        busy = false;
      }, 1100);
    });

    $("#newReq")?.addEventListener("click", () => {
      form.reset();
      $$(".in.err", form).forEach(w => w.classList.remove("err"));
      $$("[aria-invalid]", form).forEach(el => el.removeAttribute("aria-invalid"));
      if (cipherTxt) cipherTxt.textContent = "—";
      $("#done")?.classList.remove("show");
      $("#fOrg")?.focus();
    });
  }

  /* =========================================================
     13. DİL DEĞİŞTİRİCİ & SCROLL REVEAL / SAYAÇLAR
     ========================================================= */
  function formatCount(el, value) {
    el.textContent = Math.round(value).toLocaleString(numLocale());
  }

  function applyLanguage(nextLang) {
    lang = I18N[nextLang] ? nextLang : "tr";
    document.documentElement.lang = lang;

    $$(".lang button").forEach(b => {
      const on = b.dataset.lang === lang;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
    });

    const dict = I18N[lang];
    $$("[data-i18n]").forEach(el => {
      const key = el.dataset.i18n;
      if (dict[key] !== undefined) el.innerHTML = dict[key];
    });
    $$("[data-i18n-ph]").forEach(el => {
      const key = el.dataset.i18nPh;
      if (dict[key] !== undefined) el.placeholder = dict[key];
    });
    $$("[data-i18n-aria]").forEach(el => {
      const key = el.dataset.i18nAria;
      if (dict[key] !== undefined) el.setAttribute("aria-label", dict[key]);
    });
    if (dict["doc.title"]) document.title = dict["doc.title"];

    // Sayaçlar: tamamlanmış olanlar yeni yerel biçimle yazılır
    $$("[data-count]").forEach(el => {
      if (el.dataset.counted === "done") formatCount(el, Number(el.dataset.count));
    });

    syncHudLang();
    renderK900Steps();
    renderK900Panel(activeLayer);
    renderMaterials();
    renderCatalog();
    renderSimulator();
    renderTestsAndRnd();
    renderScopeChips();
    if (openSys) openDatasheet(openSys);

  }

  function initObservers() {
    const rvEls = $$(".rv");
    const reveal = el => {
      if (el.classList.contains("in")) return;
      el.classList.add("in");

      // Ar-Ge istatistik sayaçları
      $$("[data-count]", el).forEach(c => {
        if (c.dataset.counted) return;
        c.dataset.counted = "run";
        const target = Number(c.dataset.count);
        const start = performance.now();
        const step = now => {
          const p = clamp((now - start) / 1400, 0, 1);
          formatCount(c, target * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(step);
          else c.dataset.counted = "done";
        };
        requestAnimationFrame(step);
      });
    };

    // IntersectionObserver yoksa (eski tarayıcı) her şeyi göster
    if (!("IntersectionObserver" in window)) {
      rvEls.forEach(reveal);
      return;
    }

    const io = new IntersectionObserver(
      entries => {
        entries.forEach(ent => {
          if (!ent.isIntersecting) return;
          reveal(ent.target);
          io.unobserve(ent.target);
        });
      },
      // threshold 0: çok uzun bloklar da (mobilde) mutlaka tetiklenir
      { threshold: 0, rootMargin: "0px 0px -6% 0px" }
    );
    rvEls.forEach(el => io.observe(el));

    // Hızlı kaydırma / #anchor ile atlama: IO hiç "kesişme" görmeden geçilen (görünümün üstünde kalan)
    // blokları da göster. Aksi halde yukarı dönüldüğünde bölümler boş (opacity:0) görünür.
    let queued = false;
    const sweep = () => {
      queued = false;
      const vh = window.innerHeight;
      rvEls.forEach(el => {
        if (!el.classList.contains("in") && el.getBoundingClientRect().top < vh) {
          reveal(el);
          io.unobserve(el);
        }
      });
    };
    const onScroll = () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(sweep);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", onScroll);
    window.addEventListener("load", onScroll);
    sweep();
  }

  // Sayfa #anchor ile açıldıysa, JS ile oluşturulan içerik yüksekliği değiştirdikten sonra hedefe yeniden hizala
  function fixInitialAnchor() {
    const hash = window.location.hash;
    if (!hash || hash.length < 2) return;
    let target = null;
    try {
      target = document.querySelector(hash);
    } catch (e) {
      return;
    }
    if (!target) return;
    const realign = () => target.scrollIntoView({ behavior: "auto", block: "start" });
    requestAnimationFrame(realign);
    window.addEventListener("load", realign, { once: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(realign).catch(() => {});
  }

  /* =========================================================
     14. THREE.JS — GERÇEK ZAMANLI PBR 3D SAHNELERİ
     ---------------------------------------------------------
     • Three.js ES modülleri index.html'deki importmap üzerinden dinamik import() ile yüklenir.
     • WebGL yoksa / CDN'e erişilemezse 2D SVG & Canvas görünümleri yedek olarak çalışmaya devam eder.
     • Ortam ışığı: RoomEnvironment + PMREMGenerator (harici .hdr dosyası yok).
     • Her sahne yalnızca ekranda görünürken (IntersectionObserver) render edilir.
     ========================================================= */
  const G3D = { THREE: null, OrbitControls: null, RoomEnvironment: null, pod: null, mat: null, cat: null, modal: null };
  const prefersReducedMotion = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false;
  const coarsePointer = window.matchMedia ? window.matchMedia("(pointer: coarse)").matches : false;

  // Patlatılmış görünüm durumu (initExplodedView içindeki apply() tarafından güncellenir)
  let podP = 0;
  let podIdx = 0;

  const safeRun = (name, fn) => {
    try {
      return fn();
    } catch (err) {
      console.error(`[KALKAN] ${name} başlatılamadı:`, err);
      return null;
    }
  };

  function webglAvailable() {
    try {
      const c = document.createElement("canvas");
      return !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch (e) {
      return false;
    }
  }

  // Deterministik sözde rastgele üreteç (prosedürel dokular her yüklemede aynı görünür)
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeRenderer(canvas, { alpha = true, shadows = false, maxDpr = 2, exposure = 1 } = {}) {
    const THREE = G3D.THREE;
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: "high-performance" });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = exposure;
    if (shadows) {
      r.shadowMap.enabled = true;
      r.shadowMap.type = THREE.PCFShadowMap;
    }
    return r;
  }

  // Prosedürel stüdyo ortamı: softbox yansımaları için RoomEnvironment → PMREM
  function studioEnvironment(renderer) {
    const THREE = G3D.THREE;
    const pm = new THREE.PMREMGenerator(renderer);
    const env = pm.fromScene(new G3D.RoomEnvironment(), 0.04).texture;
    pm.dispose();
    return env;
  }

  // Anahtar (gölgeli) + kenar (rim) + dolgu ışıkları
  function addStudioLights(scene, { shadow = false, size = 9, keyIntensity = 2.4 } = {}) {
    const THREE = G3D.THREE;
    const key = new THREE.DirectionalLight(0xffffff, keyIntensity);
    key.position.set(6, 12, 8);
    if (shadow) {
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      const c = key.shadow.camera;
      c.left = -size;
      c.right = size;
      c.top = size;
      c.bottom = -size;
      c.near = 1;
      c.far = 50;
      key.shadow.bias = -0.0004;
      key.shadow.normalBias = 0.025;
      key.shadow.radius = 5;
    }
    const rim = new THREE.DirectionalLight(0xbfe9ff, 2.0);
    rim.position.set(-9, 5, -7);
    const rim2 = new THREE.DirectionalLight(0xffd9a0, 0.9);
    rim2.position.set(9, 2, -6);
    const fill = new THREE.DirectionalLight(0xffffff, 0.45);
    fill.position.set(-5, -3, 9);
    scene.add(key, rim, rim2, fill, new THREE.HemisphereLight(0xffffff, 0x1e293b, 0.3));
    return key;
  }

  // Canvas'ı ebeveyn boyutuna uydur (ResizeObserver)
  function fitRenderer(renderer, camera, el, onResize) {
    const doResize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (onResize) onResize(w, h);
    };
    doResize();
    watchResize(el, doResize);
    return doResize;
  }

  // Yalnızca görünürken çalışan rAF döngüsü
  function runWhenVisible(el, frame) {
    let visible = false, running = false;
    const loop = now => {
      if (!visible) {
        running = false;
        return;
      }
      frame(now);
      requestAnimationFrame(loop);
    };
    const start = () => {
      if (!running) {
        running = true;
        requestAnimationFrame(loop);
      }
    };
    watchVisibility(el, v => {
      visible = v;
      if (v) start();
    });
    return { start };
  }

  /* ---------- Prosedürel dokular ---------- */
  function canvasTexture(w, h, draw, { color = false, repeat = [1, 1] } = {}) {
    const THREE = G3D.THREE;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
    tex.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  // Fırçalanmış titanyum: yatay ince çizgiler (roughness + bump)
  function brushedTexture(seed = 7, repeat = [2, 1]) {
    return canvasTexture(
      1024,
      256,
      (ctx, w, h) => {
        const r = rng(seed);
        ctx.fillStyle = "rgb(128,128,128)";
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 2600; i++) {
          const y = r() * h, x = r() * w, len = 80 + r() * 420;
          const v = r() > 0.5 ? 255 : 0;
          ctx.strokeStyle = `rgba(${v},${v},${v},${0.04 + r() * 0.1})`;
          ctx.lineWidth = 0.6 + r() * 1.2;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + len, y + (r() - 0.5) * 0.8);
          ctx.stroke();
        }
      },
      { repeat }
    );
  }

  // Altıgen RAM kaplama dokusu (bump)
  function hexTexture(repeat = [6, 2]) {
    return canvasTexture(
      256,
      148,
      (ctx, w, h) => {
        ctx.fillStyle = "#808080";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "rgba(40,40,40,.55)";
        ctx.lineWidth = 2;
        const r = 21.33;
        for (let row = 0, y = 0; y <= h + r; y += r * 1.732, row++) {
          for (let x = row % 2 ? r * 1.5 : 0; x <= w + r * 2; x += r * 3) {
            ctx.beginPath();
            for (let k = 0; k < 6; k++) {
              const a = (Math.PI / 3) * k;
              ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
            }
            ctx.closePath();
            ctx.stroke();
          }
        }
      },
      { repeat }
    );
  }

  // Çip üst yüzü etiketleri
  function labelTexture(lines, { w = 256, h = 256, bg = "#121822", fg = "#cbd5e1", accent = "#F59E0B" } = {}) {
    return canvasTexture(
      w,
      h,
      (ctx) => {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "rgba(148,163,184,.35)";
        ctx.lineWidth = 3;
        ctx.strokeRect(14, 14, w - 28, h - 28);
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(30, 30, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.textAlign = "center";
        lines.forEach(([txt, size, col], i) => {
          ctx.fillStyle = col || fg;
          ctx.font = `700 ${size}px "JetBrains Mono", ui-monospace, monospace`;
          ctx.fillText(txt, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.35 + size * 0.35);
        });
      },
      { color: true }
    );
  }

  // Fiber-optik bobin sargısı (ince halka çizgileri)
  function windingTexture() {
    return canvasTexture(
      64,
      512,
      (ctx, w, h) => {
        ctx.fillStyle = "#0e4f63";
        ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 4) {
          ctx.fillStyle = y % 8 ? "rgba(125,211,252,.55)" : "rgba(8,47,73,.8)";
          ctx.fillRect(0, y, w, 2);
        }
      },
      { color: true, repeat: [1, 6] }
    );
  }

  // Yumuşak temas gölgesi / stüdyo zemini için radyal gradyan
  function radialTexture(stops) {
    return canvasTexture(
      256,
      256,
      (ctx, w, h) => {
        const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        stops.forEach(([o, c]) => g.addColorStop(o, c));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      },
      { color: true }
    );
  }

  /* ---------- Geometri yardımcıları ---------- */
  // CylinderGeometry eksenini Y'den X'e çevirir (radiusTop → -X tarafı)
  const alongX = geo => geo.rotateZ(Math.PI / 2);

  function meshOf(geo, mat, { cast = true, receive = true } = {}) {
    const m = new G3D.THREE.Mesh(geo, mat);
    m.castShadow = cast;
    m.receiveShadow = receive;
    return m;
  }

  /* =========================================================
     14.1 SAHNE 1 — K-900 3D PATLATILMIŞ GÖRÜNÜM
     ========================================================= */
  const POD_CALLOUT_CODES = ["L1 · Ti-6Al-4V + RAM", "L2 · Al₂O₃ + DLC", "L3 · CuBe2 + FOG", "L4 · HgCdTe + Nd:YAG", "L5 · AlN / RAD-FPGA"];

  function createPodScene() {
    const THREE = G3D.THREE;
    const canvas = $("#pod3dCanvas");
    const view = canvas?.closest(".k-view");
    const labelsBox = $("#k3dLabels");
    if (!canvas || !view) return null;

    const renderer = makeRenderer(canvas, { alpha: true, shadows: true, exposure: 1.05 });
    const scene = new THREE.Scene();
    scene.environment = studioEnvironment(renderer);
    addStudioLights(scene, { shadow: true, size: 11 });

    const camera = new THREE.PerspectiveCamera(28, 1.6, 0.5, 200);
    const target = new THREE.Vector3(0, 0, 0);
    camera.position.set(4.2, 6.2, 20);
    camera.lookAt(target);

    // Katman bazlı malzeme kaydı (aktif olmayan katmanları saydamlaştırmak için)
    const layerMats = [[], [], [], [], []];
    const mk = (layer, Cls, params) => {
      const m = new Cls(params);
      m.userData.baseOpacity = params.opacity !== undefined ? params.opacity : 1;
      m.userData.baseTransparent = !!params.transparent;
      layerMats[layer].push(m);
      return m;
    };

    const brushed = brushedTexture(11, [3, 1]);
    const brushedSmall = brushedTexture(23, [1, 1]);
    const hex = hexTexture([10, 3]);

    /* ----- Malzemeler ----- */
    const matTi = l =>
      mk(l, THREE.MeshPhysicalMaterial, {
        color: 0xc3c9d1, metalness: 0.88, roughness: 0.28, roughnessMap: brushed, bumpMap: hex, bumpScale: 0.35,
        clearcoat: 0.25, clearcoatRoughness: 0.3
      });
    const matPrimer = l => mk(l, THREE.MeshStandardMaterial, { color: 0x2a313c, metalness: 0.35, roughness: 0.7, side: THREE.BackSide });
    const matSteel = l => mk(l, THREE.MeshStandardMaterial, { color: 0xd6dce4, metalness: 0.92, roughness: 0.22, roughnessMap: brushedSmall });
    const matPolish = l => mk(l, THREE.MeshStandardMaterial, { color: 0xe9eef3, metalness: 1, roughness: 0.1 });
    const matDark = l => mk(l, THREE.MeshStandardMaterial, { color: 0x1b2029, metalness: 0.6, roughness: 0.45 });
    const matAlu = l => mk(l, THREE.MeshStandardMaterial, { color: 0xaeb7c2, metalness: 0.85, roughness: 0.38 });
    const matCopper = (l, rough = 0.22) =>
      mk(l, THREE.MeshPhysicalMaterial, { color: 0xd97706, metalness: 0.92, roughness: rough, roughnessMap: brushedSmall, clearcoat: 0.2 });
    const matGold = l => mk(l, THREE.MeshStandardMaterial, { color: 0xf5c04a, metalness: 0.95, roughness: 0.15 });

    /* ----- Ölçüler ----- */
    const R = 1.6; // gövde yarıçapı
    const X0 = -3.6, X1 = 5.6, XT = 7.2; // ön flanş, silindir sonu, kuyruk ucu
    const L = X1 - X0;

    /* ===== KATMAN 1: İKİ YARIM KABUK ===== */
    function buildHalf(top) {
      const g = new THREE.Group();
      const core = new THREE.Group(); // ortak parçalar: alt yarıda y ekseninde aynalanır
      const ti = matTi(0), primer = matPrimer(0);

      const shellGeo = alongX(new THREE.CylinderGeometry(R, R, L, 96, 1, true, 0, Math.PI));
      const shell = meshOf(shellGeo, ti);
      shell.position.x = (X0 + X1) / 2;
      const inner = meshOf(shellGeo, primer, { cast: false });
      inner.position.x = shell.position.x;
      inner.scale.set(1, 0.985, 0.985);

      const coneGeo = alongX(new THREE.CylinderGeometry(R, 0.55, XT - X1, 96, 1, true, 0, Math.PI));
      const cone = meshOf(coneGeo, ti);
      cone.position.x = (X1 + XT) / 2;
      const coneIn = meshOf(coneGeo, primer, { cast: false });
      coneIn.position.x = cone.position.x;
      coneIn.scale.set(1, 0.97, 0.97);

      const cap = meshOf(new THREE.CircleGeometry(0.55, 48, 0, Math.PI).rotateY(Math.PI / 2), matDark(0));
      cap.position.x = XT;

      // Ön dudak ve panel birleşim çizgileri
      const lip = meshOf(new THREE.TorusGeometry(R, 0.07, 14, 96, Math.PI).rotateY(Math.PI / 2), matSteel(0));
      lip.position.x = X0;
      core.add(shell, inner, cone, coneIn, cap, lip);
      const seamMat = mk(0, THREE.MeshStandardMaterial, { color: 0x1e2530, metalness: 0.5, roughness: 0.6 });
      [-1.3, 1.5, 4.2].forEach(x => {
        const s = meshOf(new THREE.TorusGeometry(R + 0.004, 0.012, 6, 96, Math.PI).rotateY(Math.PI / 2), seamMat, { cast: false });
        s.position.x = x;
        core.add(s);
      });

      // Perçinler (InstancedMesh)
      const rivetPos = [];
      for (let x = X0 + 0.25; x <= X1 - 0.1; x += 0.32) [0.1, Math.PI - 0.1].forEach(a => rivetPos.push([x, a]));
      [X0 + 0.22, -1.3 + 0.12, 1.5 + 0.12, 4.2 + 0.12].forEach(x => {
        for (let a = 0.18; a < Math.PI - 0.1; a += 0.2) rivetPos.push([x, a]);
      });
      const rivets = new THREE.InstancedMesh(new THREE.SphereGeometry(0.028, 8, 6), matPolish(0), rivetPos.length);
      const m4 = new THREE.Matrix4();
      rivetPos.forEach(([x, a], i) => {
        m4.makeTranslation(x, Math.sin(a) * (R + 0.006), Math.cos(a) * (R + 0.006));
        rivets.setMatrixAt(i, m4);
      });
      core.add(rivets);

      // Soğutma ızgarası (+Z yanağında)
      const a = 0.72;
      const ventGroup = new THREE.Group();
      const plate = meshOf(new THREE.BoxGeometry(1.25, 0.56, 0.02), matDark(0));
      ventGroup.add(plate);
      const slatGeo = new THREE.BoxGeometry(0.045, 0.46, 0.06);
      const slatMat = matSteel(0);
      for (let i = 0; i < 10; i++) {
        const s = meshOf(slatGeo, slatMat);
        s.position.set(-0.54 + i * 0.12, 0, 0.03);
        s.rotation.y = 0.35;
        ventGroup.add(s);
      }
      ventGroup.position.set(3.25, Math.sin(a) * (R + 0.01), Math.cos(a) * (R + 0.01));
      ventGroup.rotation.x = -a;
      core.add(ventGroup);

      if (!top) core.scale.y = -1;
      g.add(core);

      if (top) {
        // Pylon + NATO 14" bağlantı kulakları
        const ps = new THREE.Shape();
        ps.moveTo(-1.1, 0);
        ps.lineTo(2.9, 0);
        ps.lineTo(2.5, 0.5);
        ps.lineTo(-0.7, 0.5);
        ps.closePath();
        const pylon = meshOf(new THREE.ExtrudeGeometry(ps, { depth: 0.72, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3 }), matTi(0));
        pylon.position.set(0, R - 0.08, -0.36);
        g.add(pylon);
        [-0.1, 1.7].forEach(x => {
          const base = meshOf(new THREE.BoxGeometry(0.36, 0.16, 0.36), matSteel(0));
          base.position.set(x, R + 0.5, 0);
          const lug = meshOf(new THREE.TorusGeometry(0.14, 0.05, 14, 32), matSteel(0));
          lug.position.set(x, R + 0.72, 0);
          g.add(base, lug);
        });
        // Dikey kuyruk kanatçığı
        const fs = new THREE.Shape();
        fs.moveTo(0, 0);
        fs.lineTo(1.8, -0.36);
        fs.lineTo(1.95, 1.3);
        fs.lineTo(1.15, 1.3);
        fs.closePath();
        const fin = meshOf(new THREE.ExtrudeGeometry(fs, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }), matTi(0));
        fin.position.set(4.6, R - 0.12, -0.04);
        g.add(fin);
      } else {
        // Ventral kanatçık + çene sensör kaportası
        const fs = new THREE.Shape();
        fs.moveTo(0, 0);
        fs.lineTo(1.8, 0.36);
        fs.lineTo(1.9, -0.95);
        fs.lineTo(1.2, -0.95);
        fs.closePath();
        const fin = meshOf(new THREE.ExtrudeGeometry(fs, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }), matTi(0));
        fin.position.set(4.6, -R + 0.12, -0.04);
        const chin = meshOf(new THREE.BoxGeometry(1.6, 0.26, 0.8), matTi(0));
        chin.position.set(0.9, -R - 0.06, 0);
        const chinWin = meshOf(new THREE.BoxGeometry(0.6, 0.05, 0.4), matDark(0));
        chinWin.position.set(0.9, -R - 0.2, 0);
        g.add(fin, chin, chinWin);
      }
      return g;
    }

    const shellTop = buildHalf(true);
    const shellBot = buildHalf(false);

    // İç şasi: alüminyum kaburga halkaları + kılavuz rayları (kabuk açılınca görünür)
    const chassis = new THREE.Group();
    const alu = matAlu(0);
    [-2.2, -0.4, 1.4, 3.2, 5.0].forEach(x => {
      const rib = meshOf(new THREE.TorusGeometry(R - 0.13, 0.05, 10, 72).rotateY(Math.PI / 2), alu);
      rib.position.x = x;
      chassis.add(rib);
    });
    [-1, 1].forEach(s => {
      const rail = meshOf(new THREE.BoxGeometry(8.2, 0.08, 0.1), alu);
      rail.position.set(1.4, -0.62, s * 1.05);
      chassis.add(rail);
    });

    /* ===== KATMAN 2: SAFİR OPTİK KUBBE ===== */
    const dome = new THREE.Group();
    const sapphire = mk(1, THREE.MeshPhysicalMaterial, {
      color: 0xe6f6ff, metalness: 0, roughness: 0.04, transmission: 0.92, ior: 1.77, thickness: 0.6,
      attenuationColor: new THREE.Color(0x8fd3ff), attenuationDistance: 3, iridescence: 0.65, iridescenceIOR: 1.6,
      iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 520, clearcoat: 1, clearcoatRoughness: 0.03, specularColor: new THREE.Color(0xffe2a8),
      envMapIntensity: 1.4, side: THREE.DoubleSide
    });
    const domeMesh = meshOf(alongX(new THREE.SphereGeometry(1.5, 96, 48, 0, Math.PI * 2, 0, Math.PI / 2)), sapphire, { cast: false });
    domeMesh.position.x = X0;
    const flange = meshOf(new THREE.TorusGeometry(1.53, 0.1, 18, 96).rotateY(Math.PI / 2), matTi(1));
    flange.position.x = X0;
    const flangeRing = meshOf(alongX(new THREE.CylinderGeometry(1.56, 1.56, 0.16, 96, 1, true)), matSteel(1));
    flangeRing.position.x = X0 + 0.1;
    // Kubbe içindeki sensör başlığı (kırılma ile görünür)
    const head = meshOf(new THREE.BoxGeometry(0.55, 0.7, 0.7), matDark(1));
    head.position.set(X0 - 0.45, 0.05, 0);
    const lens = meshOf(
      alongX(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 48)),
      mk(1, THREE.MeshPhysicalMaterial, { color: 0x0c2b40, metalness: 0.3, roughness: 0.05, clearcoat: 1, iridescence: 0.4 })
    );
    lens.position.set(X0 - 0.75, 0.15, 0.12);
    const laserAp = meshOf(alongX(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 32)), mk(1, THREE.MeshStandardMaterial, { color: 0x7f1d1d, emissive: 0xef4444, emissiveIntensity: 0.6 }));
    laserAp.position.set(X0 - 0.75, -0.2, -0.16);
    dome.add(domeMesh, flange, flangeRing, head, lens, laserAp);

    /* ===== KATMAN 3: 4 EKSENLİ JİROSKOPİK GİMBAL ===== */
    const gimbal = new THREE.Group();
    gimbal.position.x = -2.55;
    const base = meshOf(alongX(new THREE.CylinderGeometry(1.28, 1.28, 0.1, 96)), matSteel(2));
    base.position.x = 0.62;
    const yoke = meshOf(new THREE.TorusGeometry(1.1, 0.08, 24, 128).rotateY(Math.PI / 2), matCopper(2));
    const innerRing = new THREE.Group();
    innerRing.add(meshOf(new THREE.TorusGeometry(0.84, 0.06, 20, 128), matCopper(2, 0.18)));
    const elev = new THREE.Group();
    elev.add(meshOf(new THREE.TorusGeometry(0.68, 0.045, 16, 96).rotateX(Math.PI / 2), matSteel(2)));
    innerRing.add(elev);
    gimbal.add(base, yoke, innerRing);
    // 4 tork motoru: çelik gövde + bakır sargı
    [[0, 1.1, 0], [0, -1.1, 0], [0, 0, 1.1], [0, 0, -1.1]].forEach(([x, y, z]) => {
      const m = new THREE.Group();
      const housing = meshOf(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 32), matDark(2));
      const coil = meshOf(new THREE.TorusGeometry(0.2, 0.055, 12, 40).rotateX(Math.PI / 2), matCopper(2, 0.35));
      const coil2 = coil.clone();
      coil.position.y = 0.06;
      coil2.position.y = -0.06;
      m.add(housing, coil, coil2);
      m.position.set(x, y, z);
      if (z !== 0) m.rotation.x = Math.PI / 2;
      gimbal.add(m);
    });
    // Fiber-optik jiroskop bobini (sürekli döner)
    const fogMat = mk(2, THREE.MeshPhysicalMaterial, { map: windingTexture(), metalness: 0.2, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 });
    const fog = meshOf(new THREE.TorusGeometry(0.4, 0.15, 32, 128).rotateY(Math.PI / 2), fogMat);
    const hub = meshOf(alongX(new THREE.CylinderGeometry(0.13, 0.13, 0.36, 32)), mk(2, THREE.MeshStandardMaterial, { color: 0xf59e0b, metalness: 0.8, roughness: 0.25 }));
    gimbal.add(fog, hub);

    /* ===== KATMAN 4: KRİYOJENİK MWIR ÇEKİRDEK & LAZER ===== */
    const coreG = new THREE.Group();
    const barrel = meshOf(alongX(new THREE.CylinderGeometry(0.62, 0.62, 1.05, 64)), matSteel(3));
    barrel.position.x = -1.1;
    coreG.add(barrel);
    [-1.45, -1.1, -0.75].forEach(x => {
      const groove = meshOf(new THREE.TorusGeometry(0.625, 0.02, 8, 64).rotateY(Math.PI / 2), matDark(3));
      groove.position.x = x;
      coreG.add(groove);
    });
    const germanium = mk(3, THREE.MeshPhysicalMaterial, {
      color: 0x30363f, metalness: 0.55, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 0.35, iridescenceIOR: 1.4
    });
    [[-1.68, 0.58], [-1.8, 0.5], [-1.92, 0.42]].forEach(([x, r]) => {
      const ln = meshOf(alongX(new THREE.CylinderGeometry(r, r, 0.07, 64)), germanium);
      ln.position.x = x;
      coreG.add(ln);
    });
    const dewar = meshOf(alongX(new THREE.CylinderGeometry(0.5, 0.5, 0.86, 64)), matPolish(3));
    dewar.position.x = -0.2;
    const dewarCap = meshOf(alongX(new THREE.CylinderGeometry(0.53, 0.53, 0.08, 64)), matSteel(3));
    dewarCap.position.x = 0.25;
    const dewarLabel = meshOf(
      new THREE.PlaneGeometry(0.5, 0.25),
      mk(3, THREE.MeshStandardMaterial, { map: labelTexture([["77 K", 70, "#0f172a"], ["MCT FPA", 34, "#334155"]], { w: 256, h: 128, bg: "#e2e8f0" }), roughness: 0.4 })
    );
    dewarLabel.position.set(-0.2, 0.08, 0.505);
    coreG.add(dewar, dewarCap, dewarLabel);
    // Stirling soğutucu + paslanmaz kanatçıklar
    const stir = meshOf(alongX(new THREE.CylinderGeometry(0.36, 0.36, 0.95, 48)), matSteel(3));
    stir.position.x = 0.78;
    coreG.add(stir);
    const finGeo = alongX(new THREE.CylinderGeometry(0.56, 0.56, 0.025, 64));
    const finMat = matSteel(3);
    for (let i = 0; i < 9; i++) {
      const f = meshOf(finGeo, finMat);
      f.position.x = 0.42 + i * 0.085;
      coreG.add(f);
    }
    // Bakır ısı boruları
    const pipeMat = matCopper(3, 0.25);
    [0.32, -0.32].forEach(z => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.22, 0.25, z),
        new THREE.Vector3(1.55, 0.35, z * 1.4),
        new THREE.Vector3(1.75, -0.2, z * 1.6),
        new THREE.Vector3(1.4, -0.62, z * 1.3),
        new THREE.Vector3(0.6, -0.66, z)
      ]);
      coreG.add(meshOf(new THREE.TubeGeometry(curve, 48, 0.04, 12, false), pipeMat));
    });
    // Anodize kırmızı lazer diyot tüpü
    const laserMat = mk(3, THREE.MeshPhysicalMaterial, { color: 0xb91c1c, metalness: 0.55, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.15 });
    const laserTube = meshOf(alongX(new THREE.CylinderGeometry(0.15, 0.15, 2.3, 48)), laserMat);
    laserTube.position.set(-0.45, -0.88, 0);
    coreG.add(laserTube);
    [-1.6, 0.7].forEach(x => {
      const c = meshOf(alongX(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 48)), matSteel(3));
      c.position.set(x, -0.88, 0);
      coreG.add(c);
    });
    // Lazer hüzmesi (ayrı grup: sınır kutusu hesabını bozmasın)
    const beamG = new THREE.Group();
    const beamCore = new THREE.Mesh(
      alongX(new THREE.CylinderGeometry(0.022, 0.022, 16, 12, 1, true)),
      new THREE.MeshBasicMaterial({ color: 0xff4040, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const beamGlow = new THREE.Mesh(
      alongX(new THREE.CylinderGeometry(0.08, 0.08, 16, 16, 1, true)),
      new THREE.MeshBasicMaterial({ color: 0xff2020, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    beamG.add(beamCore, beamGlow);
    beamG.position.set(-1.66 - 8, -0.88, 0);
    beamG.visible = false;

    /* ===== KATMAN 5: KALKANCORE YZ & EH KARTI ===== */
    const board = new THREE.Group();
    board.position.set(3.3, 0.05, 0);
    const aln = mk(4, THREE.MeshPhysicalMaterial, { color: 0xebe6d8, metalness: 0, roughness: 0.62, clearcoat: 0.15 });
    board.add(meshOf(new THREE.BoxGeometry(2.6, 0.07, 1.7), aln));
    const gold = matGold(4);
    // Altın veri yolları
    [
      [-1.15, -0.55, 0.75, 0.025], [-1.15, -0.2, 0.7, 0.025], [-1.15, 0.2, 0.65, 0.025], [-1.15, 0.55, 0.75, 0.025],
      [0.12, -0.35, 0.3, 0.02], [0.12, 0.05, 0.3, 0.02], [0.82, -0.35, 0.35, 0.02], [-0.2, 0.62, 1.7, 0.03]
    ].forEach(([x, z, len, w]) => {
      const tr = meshOf(new THREE.BoxGeometry(len, 0.012, w), gold, { cast: false });
      tr.position.set(x + len / 2, 0.041, z);
      board.add(tr);
    });
    for (let i = 0; i < 7; i++) {
      const tr = meshOf(new THREE.BoxGeometry(0.02, 0.012, 0.5), gold, { cast: false });
      tr.position.set(0.95 + i * 0.05, 0.041, 0.1);
      board.add(tr);
    }
    const chipSide = mk(4, THREE.MeshStandardMaterial, { color: 0x151a22, metalness: 0.4, roughness: 0.5 });
    const chip = (w, h, d, tex, x, z) => {
      const top = mk(4, THREE.MeshStandardMaterial, { map: tex, metalness: 0.3, roughness: 0.45 });
      const c = meshOf(new THREE.BoxGeometry(w, h, d), [chipSide, chipSide, top, chipSide, chipSide, chipSide]);
      c.position.set(x, 0.035 + h / 2, z);
      board.add(c);
      return c;
    };
    chip(0.66, 0.1, 0.66, labelTexture([["KC-FPGA", 40], ["RT-7K · RAD", 24, "#64748b"]]), -0.25, -0.1);
    chip(0.5, 0.1, 0.5, labelTexture([["NPU", 52, "#7dd3fc"], ["140 TOPS", 28, "#94a3b8"]], { accent: "#38BDF8" }), 0.55, -0.42);
    const memTex = labelTexture([["LPDDR5", 30, "#94a3b8"]], { w: 128, h: 256 });
    [[-0.9, -0.5], [-0.9, 0.0], [-0.65, -0.5], [-0.65, 0.0]].forEach(([x, z]) => chip(0.16, 0.06, 0.32, memTex, x, z));
    const crypto3d = chip(0.3, 0.08, 0.4, labelTexture([["AES", 60, "#86efac"]], { accent: "#22c55e" }), 1.05, -0.45);
    crypto3d.name = "crypto";
    // Durum LED'leri
    const leds = [0x22c55e, 0xf59e0b, 0x38bdf8].map((col, i) => {
      const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 2, roughness: 0.3 });
      layerMats[4].push(m);
      m.userData.baseOpacity = 1;
      const led = meshOf(new THREE.SphereGeometry(0.035, 16, 12), m, { cast: false });
      led.position.set(0.95 + i * 0.1, 0.07, 0.55);
      board.add(led);
      return m;
    });
    // Kenar konnektörü
    const edge = meshOf(new THREE.BoxGeometry(0.1, 0.05, 0.9), gold);
    edge.position.set(-1.33, 0, 0);
    board.add(edge);
    // MIL-DTL-38999 dairesel konnektörler
    [-0.45, 0.45].forEach(z => {
      const body = meshOf(alongX(new THREE.CylinderGeometry(0.17, 0.17, 0.32, 40)), matSteel(4));
      body.position.set(1.46, 0.12, z);
      const knurl = meshOf(new THREE.TorusGeometry(0.18, 0.025, 8, 40).rotateY(Math.PI / 2), matDark(4));
      knurl.position.set(1.52, 0.12, z);
      const face = meshOf(alongX(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 32)), matDark(4));
      face.position.set(1.63, 0.12, z);
      const pin = meshOf(alongX(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 24)), gold);
      pin.position.set(1.64, 0.12, z);
      board.add(body, knurl, face, pin);
    });
    // Anodize soğutucu blok + kanatçıklar
    const anod = mk(4, THREE.MeshStandardMaterial, { color: 0x2b3442, metalness: 0.7, roughness: 0.38, roughnessMap: brushedSmall });
    const sink = meshOf(new THREE.BoxGeometry(2.4, 0.16, 1.5), anod);
    sink.position.y = -0.15;
    board.add(sink);
    const skFin = new THREE.BoxGeometry(0.045, 0.26, 1.5);
    for (let i = 0; i < 16; i++) {
      const f = meshOf(skFin, anod);
      f.position.set(-1.12 + i * 0.15, -0.36, 0);
      board.add(f);
    }

    const pod = new THREE.Group();
    pod.add(shellTop, shellBot, chassis, dome, gimbal, coreG, board, beamG);
    scene.add(pod);

    // Gölge alan zemin
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.ShadowMaterial({ opacity: 0.16 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -5.4;
    ground.receiveShadow = true;
    scene.add(ground);

    const LAYER_OBJ = [[shellTop, shellBot], [dome], [gimbal], [coreG], [board]];
    // Callout bağlantı noktaları (katman grubunun yerel koordinatı)
    const ANCHORS = [
      [shellTop, new THREE.Vector3(0.6, R + 0.5, 0.3), "up"],
      [dome, new THREE.Vector3(X0 - 1.2, 0.85, 0), "up"],
      [gimbal, new THREE.Vector3(0, -1.18, 0), "down"],
      [coreG, new THREE.Vector3(-0.2, 0.5, 0), "up"],
      [board, new THREE.Vector3(0.6, -0.48, 0.6), "down"]
    ];

    /* ----- Etkileşim ----- */
    let controls = null;
    if (!coarsePointer) {
      controls = new G3D.OrbitControls(camera, canvas);
      controls.enableZoom = false;
      controls.enablePan = false;
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.rotateSpeed = 0.55;
      controls.minPolarAngle = 0.95;
      controls.maxPolarAngle = 1.95;
      controls.minAzimuthAngle = -0.9;
      controls.maxAzimuthAngle = 1.1;
      controls.target.copy(target);
      controls.update();
    } else {
      canvas.style.touchAction = "pan-y"; // mobilde sayfa kaydırması engellenmez
    }

    let aspect = 1.6;
    fitRenderer(renderer, camera, view, () => {
      aspect = camera.aspect;
    });

    /* ----- HTML callout & köşebent katmanı ----- */
    const callouts = [];
    const corners = [];
    if (labelsBox) {
      labelsBox.innerHTML = "";
      ANCHORS.forEach((a, i) => {
        const el = document.createElement("div");
        el.className = "k3d-co " + a[2];
        el.innerHTML = `<i class="dot"></i><i class="ln"></i><div class="box"><small>${POD_CALLOUT_CODES[i]}</small><span class="tt"></span></div>`;
        labelsBox.appendChild(el);
        callouts.push({ el, box: $(".box", el), tt: $(".tt", el), ln: $(".ln", el) });
      });
      ["c-tl", "c-tr", "c-bl", "c-br"].forEach(c => {
        const el = document.createElement("i");
        el.className = "k3d-br " + c;
        labelsBox.appendChild(el);
        corners.push(el);
      });
    }
    const setTitles = () => callouts.forEach((c, i) => (c.tt.textContent = LAYERS[i][lang].title));
    setTitles();

    /* ----- Durum güncelleme ----- */
    const dimState = [false, false, false, false, false];
    const setDim = (l, dim) => {
      if (dimState[l] === dim) return;
      dimState[l] = dim;
      layerMats[l].forEach(m => {
        m.transparent = dim || m.userData.baseTransparent || m.transmission > 0;
        m.opacity = dim ? m.userData.baseOpacity * 0.22 : m.userData.baseOpacity;
        m.depthWrite = !dim;
        m.needsUpdate = true;
      });
    };

    const v3 = new THREE.Vector3();
    const box3 = new THREE.Box3();
    const tmpBox = new THREE.Box3();
    let viewW = 1, viewH = 1;
    const project = v => {
      v.project(camera);
      return [(v.x * 0.5 + 0.5) * viewW, (-v.y * 0.5 + 0.5) * viewH];
    };

    const updateOverlay = (idx, focus) => {
      viewW = view.clientWidth;
      viewH = view.clientHeight;
      callouts.forEach((c, i) => {
        const show = focus && i === idx;
        c.el.classList.toggle("show", show);
        if (!show) return;
        const [grp, local] = ANCHORS[i];
        grp.updateWorldMatrix(true, false);
        v3.copy(local).applyMatrix4(grp.matrixWorld);
        const [sx, sy] = project(v3);
        c.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
        // Etiket görünüm dışına taşacaksa yönünü çevir (küçük/mobil sahnelerde)
        const need = c.box.offsetHeight + (c.ln ? c.ln.offsetHeight : 54) + 10;
        let dir = ANCHORS[i][2];
        if (dir === "up" && sy - need < 4 && sy + need < viewH) dir = "down";
        else if (dir === "down" && sy + need > viewH - 4 && sy - need > 0) dir = "up";
        c.el.classList.toggle("up", dir === "up");
        c.el.classList.toggle("down", dir === "down");
        const bw = c.box.offsetWidth;
        const left = clamp(sx - 36, 8, Math.max(8, viewW - bw - 8)) - sx;
        c.box.style.left = left.toFixed(1) + "px";
      });

      // Aktif katmanın ekran uzayındaki sınır kutusu → köşebentler
      if (!corners.length) return;
      if (!focus) {
        corners.forEach(c => c.classList.remove("show"));
        return;
      }
      box3.makeEmpty();
      LAYER_OBJ[idx].forEach(o => box3.union(tmpBox.setFromObject(o)));
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < 8; i++) {
        v3.set(i & 1 ? box3.max.x : box3.min.x, i & 2 ? box3.max.y : box3.min.y, i & 4 ? box3.max.z : box3.min.z);
        const [sx, sy] = project(v3);
        x0 = Math.min(x0, sx);
        y0 = Math.min(y0, sy);
        x1 = Math.max(x1, sx);
        y1 = Math.max(y1, sy);
      }
      const pad = 10;
      x0 = clamp(x0 - pad, 4, viewW - 22);
      y0 = clamp(y0 - pad, 4, viewH - 22);
      x1 = clamp(x1 + pad, 22, viewW - 4);
      y1 = clamp(y1 + pad, 22, viewH - 4);
      const pos = [[x0, y0], [x1 - 18, y0], [x0, y1 - 18], [x1 - 18, y1 - 18]];
      corners.forEach((c, i) => {
        c.classList.add("show");
        c.style.transform = `translate(${pos[i][0].toFixed(1)}px, ${pos[i][1].toFixed(1)}px)`;
      });
    };

    const tmpOffset = new THREE.Vector3();
    let clock = performance.now();
    let elapsed = 0;

    const frame = now => {
      const dt = Math.min(0.05, (now - clock) / 1000);
      clock = now;
      elapsed += dt;
      const p = podP, idx = podIdx;
      const e1 = clamp(p / 0.35, 0, 1);
      const e2 = clamp((p - 0.1) / 0.75, 0, 1);

      // Fiziksel ayrışma (2D görünümle aynı zamanlama eğrileri)
      shellTop.position.set(e2 * 0.5, e1 * 2.75, 0);
      shellBot.position.set(e2 * 0.5, -e1 * 2.75, 0);
      dome.position.x = -e2 * 2.8;
      gimbal.position.x = -2.55 - e2 * 1.25;
      coreG.position.x = e2 * 0.75;
      board.position.x = 3.3 + e2 * 3.0;
      beamG.position.x = coreG.position.x - 1.66 - 8;
      beamG.visible = p > 0.6;

      // Animasyonlar
      if (!prefersReducedMotion) {
        fog.rotation.x += dt * 1.6;
        innerRing.rotation.y = Math.sin(elapsed * 0.7) * 0.35;
        elev.rotation.x = Math.sin(elapsed * 0.9) * 0.4;
        beamCore.material.opacity = 0.75 + Math.sin(elapsed * 30) * 0.15;
      }
      leds.forEach((m, i) => (m.emissiveIntensity = Math.sin(elapsed * (4 + i * 1.7) + i) > 0 ? 2.6 : 0.25));

      // Odak vurgusu
      for (let l = 0; l < 5; l++) setDim(l, p > 0.15 && l !== idx);

      // Kamera mesafesi: patlatma büyüdükçe çerçeve genişler
      const halfW = lerp(7.8, 8.9, e2);
      const halfH = lerp(3.0, 5.3, e1);
      const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const dist = Math.max(halfW / (tanV * aspect), halfH / tanV) * 1.04;
      if (controls) controls.update();
      else if (!prefersReducedMotion) {
        // Dokunmatik cihazlarda hafif otomatik salınım
        const az = 0.2 + Math.sin(elapsed * 0.25) * 0.18;
        camera.position.set(Math.sin(az) * 10, 3, Math.cos(az) * 10);
      }
      tmpOffset.copy(camera.position).sub(target).setLength(dist);
      camera.position.copy(target).add(tmpOffset);
      camera.lookAt(target);

      renderer.render(scene, camera);
      updateOverlay(idx, p > 0.12);
    };

    view.classList.add("is-3d");
    const loop = runWhenVisible(canvas, frame);
    loop.start();
    return { setTitles, renderer };
  }

  /* =========================================================
     14.2 SAHNE 2 — MALZEME TEST KÜRESİ (SHADER BALL)
     ========================================================= */
  function createMaterialScene() {
    const THREE = G3D.THREE;
    const canvas = $("#mat3dCanvas");
    const holder = canvas?.closest(".m-micro");
    if (!canvas || !holder) return null;

    const renderer = makeRenderer(canvas, { alpha: false, shadows: true, exposure: 0.95 });
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060910);
    scene.environment = studioEnvironment(renderer);
    addStudioLights(scene, { shadow: true, size: 3, keyIntensity: 2.6 });

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(3.0, 1.75, 4.6);
    const target = new THREE.Vector3(0, 0.05, 0);
    camera.lookAt(target);

    // Mikro-yapı desenini (2D laboratuvar çizimi) doku olarak yeniden kullan
    const microTex = (type, opts = {}) =>
      canvasTexture(512, 512, ctx => drawMicrostructure(type, ctx.canvas), { repeat: opts.repeat || [2, 1], color: !!opts.color });

    const MATS = {
      ti: () =>
        new THREE.MeshPhysicalMaterial({
          color: 0xa9b0ba, metalness: 0.88, roughness: 0.3, roughnessMap: brushedTexture(5, [3, 2]), bumpMap: microTex("ti"), bumpScale: 0.6,
          clearcoat: 0.15, clearcoatRoughness: 0.25, side: THREE.DoubleSide
        }),
      sapphire: () =>
        new THREE.MeshPhysicalMaterial({
          color: 0xe8f7ff, metalness: 0, roughness: 0.03, transmission: 0.95, ior: 1.77, thickness: 1.4,
          attenuationColor: new THREE.Color(0x4fb3ff), attenuationDistance: 1.6, iridescence: 0.55, iridescenceIOR: 1.6,
          clearcoat: 1, clearcoatRoughness: 0.02, specularColor: new THREE.Color(0xfff1d6), side: THREE.DoubleSide
        }),
      aln: () =>
        new THREE.MeshPhysicalMaterial({
          color: 0xcfc8b4, metalness: 0, roughness: 0.62, clearcoat: 0.2, clearcoatRoughness: 0.45, bumpMap: microTex("aln", { repeat: [3, 2] }),
          bumpScale: 2.5, sheen: 0.3, sheenColor: new THREE.Color(0xfff7e0), side: THREE.DoubleSide
        }),
      carbon: () =>
        new THREE.MeshPhysicalMaterial({
          color: 0x3a3f48, map: microTex("carbon", { repeat: [4, 2], color: true }), bumpMap: microTex("carbon", { repeat: [4, 2] }), bumpScale: 1.2,
          metalness: 0.25, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide
        })
    };
    const cache = {};
    const getMat = type => (cache[type] = cache[type] || (MATS[type] || MATS.ti)());

    // Kesit alınmış küre: 3/4 dış kabuk + iki kesit yüzü + iç çekirdek + kaide
    const ball = new THREE.Group();
    const outer = meshOf(new THREE.SphereGeometry(1, 128, 96, 0, Math.PI * 1.5), getMat("ti"));
    const cut1 = meshOf(new THREE.RingGeometry(0.66, 1, 96, 1, Math.PI / 2, Math.PI), getMat("ti"));
    const cut2 = meshOf(new THREE.RingGeometry(0.66, 1, 96, 1, Math.PI / 2, Math.PI).rotateY(-Math.PI / 2), getMat("ti"));
    const coreMat = new THREE.MeshPhysicalMaterial({ color: 0x2a313c, metalness: 0.85, roughness: 0.32, clearcoat: 0.4 });
    const coreBall = meshOf(new THREE.SphereGeometry(0.64, 96, 64), coreMat);
    const glowRing = meshOf(
      new THREE.TorusGeometry(0.645, 0.012, 8, 128).rotateX(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.6 }),
      { cast: false }
    );
    ball.add(outer, cut1, cut2, coreBall, glowRing);
    ball.position.y = 0.12;
    scene.add(ball);

    const pedestal = new THREE.Group();
    const pedMat = new THREE.MeshStandardMaterial({ color: 0x1a1f28, metalness: 0.6, roughness: 0.5 });
    const ped1 = meshOf(new THREE.CylinderGeometry(0.55, 0.7, 0.16, 96), pedMat);
    ped1.position.y = -0.98;
    const ped2 = meshOf(new THREE.CylinderGeometry(0.2, 0.26, 0.22, 64), new THREE.MeshStandardMaterial({ color: 0x9aa6b4, metalness: 0.95, roughness: 0.2 }));
    ped2.position.y = -0.83;
    const pedRing = meshOf(new THREE.TorusGeometry(0.62, 0.008, 6, 128).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }), { cast: false });
    pedRing.position.y = -0.9;
    pedestal.add(ped1, ped2, pedRing);
    scene.add(pedestal);

    const floor = meshOf(
      new THREE.CircleGeometry(4, 96).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x05070b, metalness: 0, roughness: 0.9 }),
      { cast: false }
    );
    floor.position.y = -1.06;
    scene.add(floor);

    let controls = null;
    if (!coarsePointer) {
      controls = new G3D.OrbitControls(camera, canvas);
      controls.enableZoom = false;
      controls.enablePan = false;
      controls.enableDamping = true;
      controls.minPolarAngle = 0.6;
      controls.maxPolarAngle = 1.65;
      controls.target.copy(target);
      controls.update();
    } else {
      canvas.style.touchAction = "pan-y";
    }

    fitRenderer(renderer, camera, holder);

    const setType = type => {
      const m = getMat(type);
      outer.material = cut1.material = cut2.material = m;
      coreMat.color.set(type === "sapphire" ? 0x1e3a5f : 0x2a313c);
    };

    let last = performance.now();
    let spin = 0;
    const frame = now => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // Kesit (çeyrek dilim) kameraya dönük kalacak şekilde salınım
      spin += dt;
      ball.rotation.y = Math.PI * 0.95 + (prefersReducedMotion ? 0 : Math.sin(spin * 0.45) * 0.85);
      if (controls) controls.update();
      renderer.render(scene, camera);
    };
    holder.classList.add("is-3d");
    runWhenVisible(canvas, frame).start();
    setType(MATERIALS[activeMat].type);
    return { setType };
  }

  /* =========================================================
     14.3 SAHNE 3 — SİSTEM MODELLERİ (KATALOG & MODAL)
     ========================================================= */
  function systemMaterials() {
    const THREE = G3D.THREE;
    return {
      hull: new THREE.MeshPhysicalMaterial({ color: 0x2a3442, metalness: 0.85, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.2 }),
      light: new THREE.MeshPhysicalMaterial({ color: 0xbfc8d4, metalness: 0.9, roughness: 0.25, clearcoat: 0.3 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x0f141c, metalness: 0.5, roughness: 0.6 }),
      amber: new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.3, emissive: 0xf59e0b, emissiveIntensity: 0.35 }),
      cyan: new THREE.MeshStandardMaterial({ color: 0x0e3a52, metalness: 0.3, roughness: 0.2, emissive: 0x38bdf8, emissiveIntensity: 0.7 }),
      red: new THREE.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xef4444, emissiveIntensity: 1.2 }),
      glass: new THREE.MeshPhysicalMaterial({
        color: 0xbfe9ff, metalness: 0, roughness: 0.05, transmission: 0.85, ior: 1.6, thickness: 0.4, iridescence: 0.5, clearcoat: 1
      }),
      edge: new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 })
    };
  }

  // Holografik CAD görünümü için kenar çizgileri
  function withEdges(mesh, M, angle = 28) {
    const THREE = G3D.THREE;
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, angle), M.edge);
    mesh.add(e);
    return mesh;
  }

  function buildSystemModel(id) {
    const THREE = G3D.THREE;
    const M = systemMaterials();
    const g = new THREE.Group();
    let tick = () => {};
    const add = (geo, mat, x = 0, y = 0, z = 0, edges = true) => {
      const m = meshOf(geo, mat);
      m.position.set(x, y, z);
      if (edges) withEdges(m, M);
      g.add(m);
      return m;
    };

    if (id.includes("K900")) {
      add(alongX(new THREE.CylinderGeometry(0.45, 0.45, 2.6, 48)), M.light, 0.1, 0.4, 0);
      add(alongX(new THREE.CylinderGeometry(0.45, 0.16, 0.6, 48)), M.light, 1.7, 0.4, 0);
      add(new THREE.SphereGeometry(0.43, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(Math.PI / 2), M.glass, -1.2, 0.4, 0, false);
      add(new THREE.TorusGeometry(0.44, 0.03, 10, 48).rotateY(Math.PI / 2), M.amber, -1.2, 0.4, 0, false);
      add(new THREE.BoxGeometry(1.2, 0.18, 0.24), M.hull, 0.1, 0.92, 0);
      const fin = new THREE.Shape();
      fin.moveTo(0, 0);
      fin.lineTo(0.5, 0);
      fin.lineTo(0.55, 0.45);
      fin.lineTo(0.3, 0.45);
      fin.closePath();
      add(new THREE.ExtrudeGeometry(fin, { depth: 0.04, bevelEnabled: false }), M.hull, 1.2, 0.78, -0.02);
      add(new THREE.SphereGeometry(0.14, 24, 16), M.cyan, -1.35, 0.4, 0, false);
    } else if (id.includes("EW400")) {
      add(new THREE.CapsuleGeometry(0.42, 2.2, 12, 48).rotateZ(Math.PI / 2), M.hull, 0, 0.4, 0);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) add(new THREE.BoxGeometry(0.26, 0.2, 0.04), M.cyan, -0.7 + i * 0.28, 0.3 + j * 0.24, 0.42, false);
      add(new THREE.ConeGeometry(0.3, 0.5, 32).rotateZ(Math.PI / 2), M.amber, -1.55, 0.4, 0, false);
      add(new THREE.ConeGeometry(0.3, 0.5, 32).rotateZ(-Math.PI / 2), M.amber, 1.55, 0.4, 0, false);
      add(new THREE.BoxGeometry(1.0, 0.16, 0.22), M.light, 0, 0.9, 0);
      const waves = [];
      for (let i = 0; i < 3; i++) {
        const w = new THREE.Mesh(
          new THREE.TorusGeometry(0.5 + i * 0.25, 0.008, 6, 64, Math.PI * 0.5).rotateZ(-Math.PI / 4).rotateY(Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.6 })
        );
        w.position.set(-1.7, 0.4, 0);
        g.add(w);
        waves.push(w);
      }
      tick = tm => waves.forEach((w, i) => (w.material.opacity = 0.15 + 0.5 * Math.abs(Math.sin(tm * 2 - i * 0.7))));
    } else if (id.includes("UGV")) {
      const s = new THREE.Shape();
      s.moveTo(-1.3, 0);
      s.lineTo(1.3, 0);
      s.lineTo(1.55, 0.3);
      s.lineTo(1.2, 0.55);
      s.lineTo(-1.15, 0.55);
      s.lineTo(-1.45, 0.25);
      s.closePath();
      const body = new THREE.ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 });
      body.translate(0, 0, -0.55);
      add(body, M.hull, 0, 0.05, 0);
      const wheels = [];
      [-0.95, 0, 0.95].forEach(x =>
        [-0.66, 0.66].forEach(z => {
          const w = add(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 32).rotateX(Math.PI / 2), M.dark, x, 0, z, false);
          add(new THREE.CylinderGeometry(0.16, 0.16, 0.26, 24).rotateX(Math.PI / 2), M.amber, x, 0, z, false);
          wheels.push(w);
        })
      );
      add(new THREE.BoxGeometry(0.5, 0.3, 0.5), M.light, 0.2, 0.82, 0);
      add(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 12), M.light, 0.2, 1.15, 0, false);
      const turret = add(new THREE.BoxGeometry(0.34, 0.22, 0.28), M.hull, 0.2, 1.42, 0);
      const tLens = meshOf(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 24).rotateZ(Math.PI / 2), M.cyan);
      tLens.position.set(-0.18, 0, 0.06);
      turret.add(tLens);
      tick = tm => (turret.rotation.y = Math.sin(tm * 0.8) * 0.6);
    } else if (id.includes("C2AI")) {
      add(new THREE.BoxGeometry(0.9, 1.3, 0.7), M.hull, 0, 0.55, 0);
      for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(0.7, 0.03, 0.02), M.cyan, 0, 0.1 + i * 0.22, 0.36, false);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.01, 6, 128).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.6 }));
      ring.position.y = 0.55;
      g.add(ring);
      const nodes = new THREE.Group();
      nodes.position.y = 0.55;
      g.add(nodes);
      const lineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5 });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const n = meshOf(new THREE.IcosahedronGeometry(0.15, 1), i % 2 ? M.amber : M.cyan);
        n.position.set(Math.cos(a) * 1.5, Math.sin(i * 1.7) * 0.25, Math.sin(a) * 1.5);
        nodes.add(n);
        nodes.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), n.position.clone()]), lineMat));
      }
      tick = tm => (nodes.rotation.y = tm * 0.35);
    } else if (id.includes("SWM")) {
      const drones = [];
      [[0, 0.75, -0.1, true], [-1.05, 0.25, 0.45, false], [1.05, 0.25, 0.45, false]].forEach(([x, y, z, lead]) => {
        const d = new THREE.Group();
        const body = meshOf(new THREE.BoxGeometry(0.32, 0.1, 0.32), lead ? M.amber : M.hull);
        withEdges(body, M);
        d.add(body);
        const rotors = [];
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => {
          const arm = meshOf(new THREE.BoxGeometry(0.42, 0.03, 0.04), M.light);
          arm.position.set(sx * 0.18, 0, sz * 0.18);
          arm.rotation.y = sx * sz > 0 ? -Math.PI / 4 : Math.PI / 4;
          const rotor = new THREE.Mesh(
            new THREE.CylinderGeometry(0.16, 0.16, 0.01, 24),
            new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.28 })
          );
          rotor.position.set(sx * 0.32, 0.05, sz * 0.32);
          d.add(arm, rotor);
          rotors.push(rotor);
        });
        d.position.set(x, y, z);
        d.userData = { y, rotors };
        g.add(d);
        drones.push(d);
      });
      tick = tm =>
        drones.forEach((d, i) => {
          d.position.y = d.userData.y + Math.sin(tm * 1.8 + i * 2) * 0.06;
          d.userData.rotors.forEach(r => (r.rotation.y = tm * 30));
        });
    } else {
      // KALKAN-RWR
      add(new THREE.CylinderGeometry(1.0, 1.1, 0.2, 64), M.hull, 0, 0, 0);
      add(new THREE.SphereGeometry(0.62, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), M.glass, 0, 0.1, 0, false);
      [0, 1, 2, 3].forEach(i => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        add(new THREE.CylinderGeometry(0.12, 0.12, 0.35, 24), M.light, Math.cos(a) * 0.85, 0.27, Math.sin(a) * 0.85);
        add(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 24), M.amber, Math.cos(a) * 0.85, 0.46, Math.sin(a) * 0.85, false);
      });
      const sweep = new THREE.Mesh(
        new THREE.CircleGeometry(1.6, 48, 0, Math.PI / 5).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
      );
      sweep.position.y = 0.12;
      g.add(sweep);
      add(new THREE.SphereGeometry(0.08, 16, 12), M.red, 1.3, 0.15, -0.6, false);
      tick = tm => (sweep.rotation.y = -tm * 1.4);
    }
    g.userData.tick = tick;
    return g;
  }

  // Ortak stüdyo sahnesi (zemin + temas gölgesi)
  function buildStudio(scene) {
    const THREE = G3D.THREE;
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(3.4, 96).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: radialTexture([[0, "rgba(30,41,59,.9)"], [0.6, "rgba(15,23,42,.6)"], [1, "rgba(7,9,14,0)"]]), transparent: true, depthWrite: false })
    );
    floor.position.y = -0.36;
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 1.8).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: radialTexture([[0, "rgba(0,0,0,.65)"], [1, "rgba(0,0,0,0)"]]), transparent: true, depthWrite: false })
    );
    shadow.position.y = -0.35;
    const grid = new THREE.GridHelper(6, 24, 0x38bdf8, 0x1e3a5f);
    grid.material.transparent = true;
    grid.material.opacity = 0.18;
    grid.position.y = -0.355;
    scene.add(floor, shadow, grid);
  }

  /* ----- Katalog: tek paylaşılan offscreen WebGL renderer ----- */
  function createCatalogRenderer() {
    const THREE = G3D.THREE;
    const RW = 960, RH = 600;
    // OffscreenCanvas + ImageBitmap aktarımı: kartlara kopyalama GPU'dan CPU'ya geri okuma (ReadPixels) gerektirmez.
    // Desteklenmeyen tarayıcılarda gizli <canvas> + drawImage yedeği kullanılır.
    const useBitmap = typeof OffscreenCanvas !== "undefined" && "transferToImageBitmap" in OffscreenCanvas.prototype;
    let glCanvas = useBitmap ? new OffscreenCanvas(RW, RH) : document.createElement("canvas");
    let renderer;
    try {
      renderer = makeRenderer(glCanvas, { alpha: true, maxDpr: 1, exposure: 1.15 });
    } catch (e) {
      if (!useBitmap) throw e;
      glCanvas = document.createElement("canvas");
      renderer = makeRenderer(glCanvas, { alpha: true, maxDpr: 1, exposure: 1.15 });
    }
    const bitmapMode = typeof OffscreenCanvas !== "undefined" && glCanvas instanceof OffscreenCanvas;
    renderer.setPixelRatio(1);
    renderer.setSize(RW, RH, false);
    const scene = new THREE.Scene();
    scene.environment = studioEnvironment(renderer);
    addStudioLights(scene, { keyIntensity: 2.2 });
    buildStudio(scene);
    const camera = new THREE.PerspectiveCamera(30, RW / RH, 0.1, 50);
    camera.position.set(1.9, 1.7, 5.6);
    camera.lookAt(0, 0.3, 0);

    const models = {};
    const getModel = id => {
      if (!models[id]) {
        models[id] = buildSystemModel(id);
        models[id].visible = false;
        scene.add(models[id]);
      }
      return models[id];
    };

    let cards = [];
    let running = false;
    let frameNo = 0;
    const t0 = performance.now();

    const drawCard = (c, time) => {
      if (!c.canvas.clientWidth) return;
      Object.values(models).forEach(m => (m.visible = false));
      const m = getModel(c.id);
      m.visible = true;
      m.position.y = Math.sin(time * 1.1 + c.phase) * 0.07;
      m.rotation.y = prefersReducedMotion ? -0.5 : -0.5 + Math.sin(time * 0.35 + c.phase) * 0.45;
      m.userData.tick(time);
      renderer.render(scene, camera);
      if (bitmapMode) {
        // Sıfır kopyalı aktarım (kart kanvası 960×600; CSS ile 16:10 kart alanına ölçeklenir)
        c.ctx.transferFromImageBitmap(glCanvas.transferToImageBitmap());
      } else {
        c.ctx.clearRect(0, 0, RW, RH);
        c.ctx.drawImage(glCanvas, 0, 0, RW, RH);
      }
    };

    const loop = now => {
      const vis = cards.filter(c => c.visible && c.canvas.isConnected);
      if (!vis.length) {
        running = false;
        return;
      }
      frameNo++;
      // Kart önizlemeleri 30 FPS ile güncellenir (GPU bütçesi)
      if (frameNo % 2 === 0 || prefersReducedMotion) {
        const time = (now - t0) / 1000;
        vis.forEach(c => drawCard(c, time));
      }
      if (prefersReducedMotion) {
        running = false;
        return;
      }
      requestAnimationFrame(loop);
    };
    const kick = () => {
      if (!running) {
        running = true;
        requestAnimationFrame(loop);
      }
    };

    const io = "IntersectionObserver" in window
      ? new IntersectionObserver(entries => {
          entries.forEach(en => {
            const c = cards.find(x => x.canvas === en.target);
            if (c) c.visible = en.isIntersecting;
          });
          kick();
        }, { rootMargin: "100px 0px" })
      : null;

    const mount = cBox => {
      cards.forEach(c => io && io.unobserve(c.canvas));
      cards = [];
      $$(".card", cBox).forEach((card, i) => {
        const art = $(".card-art", card);
        const id = $("button[data-id]", card)?.dataset.id;
        if (!art || !id) return;
        const cv = document.createElement("canvas");
        cv.className = "card-3d";
        cv.setAttribute("aria-hidden", "true");
        art.insertBefore(cv, art.firstChild);
        art.classList.add("is-3d");
        cv.width = RW;
        cv.height = RH;
        const ctx = bitmapMode ? cv.getContext("bitmaprenderer") : cv.getContext("2d");
        if (!ctx) return;
        const entry = { canvas: cv, ctx, id, phase: i * 1.3, visible: !io };
        cards.push(entry);
        if (io) io.observe(cv);
      });
      kick();
    };
    return { mount };
  }

  /* ----- Modal: etkileşimli 360° inceleme ----- */
  function createModalViewer() {
    const THREE = G3D.THREE;
    const canvas = document.createElement("canvas");
    canvas.className = "ds-3d";
    canvas.setAttribute("role", "img");
    const renderer = makeRenderer(canvas, { alpha: true, exposure: 1.15 });
    const scene = new THREE.Scene();
    scene.environment = studioEnvironment(renderer);
    addStudioLights(scene, { keyIntensity: 2.2 });
    buildStudio(scene);
    const camera = new THREE.PerspectiveCamera(32, 4 / 3, 0.1, 60);
    camera.position.set(2.6, 2.1, 6.2);
    const controls = new G3D.OrbitControls(camera, canvas);
    controls.target.set(0, 0.3, 0);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 3.6;
    controls.maxDistance = 10;
    controls.maxPolarAngle = 1.62;
    controls.autoRotate = !prefersReducedMotion;
    controls.autoRotateSpeed = 1.4;
    controls.update();
    controls.addEventListener("start", () => (controls.autoRotate = false));

    let model = null, modelId = "", open = false, running = false;
    const t0 = performance.now();
    const resize = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    watchResize(canvas, resize);

    const loop = now => {
      if (!open) {
        running = false;
        return;
      }
      if (model) model.userData.tick((now - t0) / 1000);
      controls.update();
      renderer.render(scene, camera);
      requestAnimationFrame(loop);
    };

    const disposeModel = () => {
      if (!model) return;
      scene.remove(model);
      model.traverse(o => {
        if (o.geometry) o.geometry.dispose();
      });
      model = null;
    };

    return {
      show(sys, holder) {
        if (!holder) return;
        holder.insertBefore(canvas, holder.querySelector("svg"));
        holder.classList.add("is-3d");
        canvas.setAttribute("aria-label", `${sys.code} — 3D`);
        if (modelId !== sys.id) {
          disposeModel();
          model = buildSystemModel(sys.id);
          model.rotation.y = -0.5;
          scene.add(model);
          modelId = sys.id;
          camera.position.set(2.6, 2.1, 6.2);
          controls.autoRotate = !prefersReducedMotion;
        }
        open = true;
        resize();
        if (!running) {
          running = true;
          requestAnimationFrame(loop);
        }
      },
      hide() {
        open = false;
      }
    };
  }

  // 3D katmanını yükle (dinamik import) ve sahneleri kur
  async function init3D() {
    if (!webglAvailable()) {
      console.info("[KALKAN] WebGL kullanılamıyor — 2D görünüm etkin.");
      return;
    }
    try {
      const [three, oc, re] = await Promise.all([
        import("three"),
        import("three/addons/controls/OrbitControls.js"),
        import("three/addons/environments/RoomEnvironment.js")
      ]);
      G3D.THREE = three;
      G3D.OrbitControls = oc.OrbitControls;
      G3D.RoomEnvironment = re.RoomEnvironment;
    } catch (err) {
      console.warn("[KALKAN] Three.js yüklenemedi (çevrimdışı veya importmap desteklenmiyor) — 2D görünüm etkin.", err);
      return;
    }
    document.documentElement.classList.add("webgl");
    G3D.pod = safeRun("3D pod", createPodScene);
    G3D.mat = safeRun("3D malzeme", createMaterialScene);
    G3D.cat = safeRun("3D katalog", createCatalogRenderer);
    if (G3D.cat) safeRun("3D katalog yerleşimi", () => G3D.cat.mount($("#cards")));
    if (openSys) safeRun("3D modal", () => openDatasheet(openSys));
  }

  /* =========================================================
     BAŞLATMA
     ========================================================= */
  function boot() {
    document.documentElement.classList.add("js");

    const initial = "tr";

    // Her modül ayrı korunur: birinde hata olsa bile diğer bölümler ve reveal çalışmaya devam eder
    const safe = (name, fn) => {
      try {
        fn();
      } catch (err) {
        console.error(`[KALKAN] ${name} başlatılamadı:`, err);
      }
    };

    safe("chrome", initChrome);
    safe("hero/hud", initHeroAndHud);
    safe("exploded", initExplodedView);
    safe("modal", initModal);
    safe("form", initContactForm);
    safe("i18n", () => applyLanguage(initial));
    safe("observers", initObservers);
    safe("anchor", fixInitialAnchor);

    $$(".lang button").forEach(btn =>
      btn.addEventListener("click", () => {
        if (btn.dataset.lang !== lang) applyLanguage(btn.dataset.lang);
      })
    );

    // Three.js PBR sahneleri (asenkron; başarısız olursa 2D görünüm kalır)
    init3D().catch(err => console.warn("[KALKAN] 3D başlatılamadı:", err));

    // Web fontu yüklendikten sonra radar etiketlerini doğru fontla yeniden çiz
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(() => {
          drawRadarCone(...lastCone);
          fitCallouts();
        })
        .catch(() => {});
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
