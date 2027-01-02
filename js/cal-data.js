/* ==========================================================
   CALLAHAN // cal-data.js — CAL'ın bilgi tabanı
   Yapay zekâ yok: CAL yalnızca buradaki hazır cevapları kullanır.

   YENİ SORU EKLEMEK İÇİN items dizisine bir kayıt ekleyin:
   { id: 'benzersiz', q: { tr: 'Çip metni', en: 'Chip text' },
     k: { tr: ['anahtar', 'iki kelime'], en: ['keyword'] },
     a: { tr: 'Cevap (2-4 cümle)', en: 'Answer' },
     ev: '#kanit-elemani-id' veya 'egitim.html#bolum',   // isteğe bağlı
     next: ['id1', 'id2'],                                // önerilen sorular
     act: 'contact' | 'tour' | 'message' | 'blink' | 'terminal' } // isteğe bağlı
   Anahtar kelimeler küçük harfle ve Türkçe karakter olmadan yazılır (ı→i, ş→s...).
   4+ harfli kelime ön ek olarak eşleşir ("staj" → "stajların"); 3 ve daha kısa
   kelime tam eşleşir, ön ek istenirse sonuna "*" konur ("dil*" → "dilleri").
   Boşluklu ifade aynen aranır (güçlü). Başına "~" konan kelime zayıftır,
   tek başına cevap seçtirmez. 1 harflik yazım hatası tolere edilir.
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX = window.CX || {};

  // Türkçe hazır kayıtlar (ElevenLabs): iki seste de aynı 47 cevap.
  // 'projects' ve 'tour-3' yazıları kayıttan bir iki cümle uzundur (GRID ve film sonradan
  // eklendi); kayıtta söylenenler hâlâ doğru. Yeniden kaydedilirse yazının tamamı okunmalı.
  var TR_REC = [
    'greet', 'greet-calm', 'unknown', 'tour-1', 'tour-2', 'tour-3', 'tour-4', 'tour-5',
    'tour-done', 'who', 'jarvis', 'about', 'edu', 'internships', 'udea', 'cs',
    'hardware', 'sibervatan', 'certs', 'amiral', 'baston', 'arduino', 'software', 'security',
    'linux', 'why', 'open', 'location', 'contact', 'article', 'site', 'tldr',
    'tour', 'message', 'blink', 'projects', 'help', 'hello', 'howareyou', 'fine',
    'nothing', 'yes', 'no', 'thanks', 'bye', 'praise', 'rude'
  ];

  CX.calData = {
    // Karşılama: Karanlık tarz (varsayılan) ve Sakin tarz
    greet: { tr: 'Seni görüyorum. Ben CAL. Sor.', en: "I see you. I'm CAL. Ask." },
    greetCalm: {
      tr: "Ben CAL. Doğukan'ın projelerini, stajlarını ve becerilerini sorabilirsin.",
      en: "I'm CAL. Ask me about Doğukan's projects, internships and skills."
    },

    // HAZIR SES DOSYALARI: yalnızca burada adı geçen dosyalar istenir (olmayana istek atılmaz).
    // Yol: audio/cal/<ses>/<dil>/<id>.mp3 → ses: cal20 (CAL 2.0) veya minical (MiniCAL).
    // Örnek: audio/cal/cal20/tr/who.mp3. ElevenLabs kayıtları olduğu gibi çalınır (ek efekt yok).
    // Seçim kartındaki örnekler: audio/cal/cal20/ornek.mp3, audio/cal/minical/ornek.mp3
    // Kimlikler: items içindeki id'ler, ayrıca 'greet' (Karanlık karşılama), 'greet-calm',
    // 'unknown', 'tour-1' ... 'tour-5', 'tour-done'. Örnek: tr: ['greet', 'who', 'internships']
    audio: {
    cal20: { tr: TR_REC, en: [] },
    minical: { tr: TR_REC, en: [] }
    },
    unknown: {
      tr: "Bunu bilmiyorum, Doğukan'a sorabilirsin.",
      en: "I don't know that. You can ask Doğukan directly."
    },
    // Bilinmeyen soru tekrarlanırsa sırayla bu yardımcı cümleler eklenir (cevap uydurulmaz)
    unknownHints: [
      { tr: 'Stajlar, eğitim, projeler, yazılım, siber güvenlik ya da iletişim hakkında sorabilirsin.', en: 'You can ask about internships, education, projects, software, cyber security or contact.' },
      { tr: 'Kısa bir soru yazmayı dene, örneğin "projelerin neler" ya da "nerede staj yaptın".', en: 'Try a short question, for example "what are your projects" or "where did you intern".' }
    ],
    start: ['who', 'internships', 'tour', 'tldr'],

    // Bu kelimeler geçen sorular konu dışıdır → "bilmiyorum" (yanlış pozitifi önler)
    // Tek kelime tam eşleşir; sonu "*" olan ön ek olarak, boşluklu olan ifade olarak aranır.
    blockers: ['maas*', 'ucret*', 'harclik*', 'para', 'parasi', 'yasinda', 'yasin*', 'kac yas', 'dogum*', 'sevgili*', 'evli', 'iliski*',
      'hack*', 'banka*', 'sifre*', 'hava', 'havalar', 'salary', 'wage*', 'paid', 'money', 'how old', 'age', 'birthday',
      'girlfriend', 'boyfriend', 'married', 'weather', 'password*', 'bank', 'siyaset*', 'politic*', 'dini', 'religion*'],

    tour: [
      { sel: '#hero', t: { tr: 'Profil: Doğukan elektrik-elektronik altyapısını bilgisayar programcılığı ve siber güvenlikle birleştiriyor.', en: 'Profile: Doğukan combines an electrical-electronics background with computer programming and cyber security.' } },
      { sel: '#deneyim', t: { tr: 'Deneyim: UDEA Elektronik ve CS Savunma ve Havacılık stajları. Altında kablodan koda metodolojisi var.', en: 'Experience: internships at UDEA Electronics and CS Defence & Aerospace, followed by the cable-to-code methodology.' } },
      { sel: '#projeler', t: { tr: 'Projeler: Amiral Defence web konsepti, TÜBİTAK 2209-A Akıllı Baston ve Arduino çalışmaları. GRID girişim fikri de burada.', en: 'Projects: the Amiral Defence web concept, the GRID startup idea, the TÜBİTAK 2209-A Smart Cane and Arduino work.' } },
      { sel: '#yetkinlik', t: { tr: 'Yetkinlik: yüzde yok; her beceri kullanıldığı yerle birlikte listeleniyor.', en: 'Skills: no percentages; every skill is listed with where it was used.' } },
      { sel: '#iletisim', t: { tr: 'İletişim: staj ve Ar-Ge iş birliği için buradan mesaj bırakabilirsin. Tur bu kadar.', en: 'Contact: leave a message here about internships or R&D collaboration. That is the tour.' } }
    ],

    items: [
      { id: 'who', q: { tr: 'Sen kimsin?', en: 'Who are you?' },
        k: { tr: ['sen kimsin', 'kimsin', 'nesin', 'cal kim', 'cal ne', 'adin ne', 'minical', '~surum', 'hangi surum', 'kacinci surum', 'surum kac', 'surumun', 'versiyon'], en: ['who are you', 'what are you', 'your name', 'what is cal', 'minical', 'version'] },
        a: { tr: 'Ben MiniCAL, CAL\'ın (Callahan Autonomous Logic) geliştirme aşamasındaki küçük sürümü, şu an v0.4. Bu portföyün rehberiyim. Hazır bilgilerle çalışıyorum, bilmediğimi uydurmam.',
             en: "I'm MiniCAL, the in-development small version of CAL (Callahan Autonomous Logic), currently v0.4. I'm the guide to this portfolio. I work from prepared answers and I don't make things up." },
        next: ['about', 'tldr', 'tour'] },
      { id: 'jarvis', q: { tr: 'Jarvis misin?', en: 'Are you Jarvis?' },
        k: { tr: ['jarvis'], en: ['jarvis'] },
        a: { tr: "Hayır, ben CAL. Daha küçüğüm ama Doğukan'ı daha iyi tanırım.", en: "No, I'm CAL. Smaller, but I know Doğukan better." },
        next: ['who', 'about'] },
      { id: 'about', q: { tr: 'Doğukan kim?', en: 'Who is Doğukan?' },
        k: { tr: ['dogukan kim', 'kimdir', 'hakkinda', 'kendini tanit', 'tanit', 'callahan kim', 'ozgecmis'], en: ['who is', 'about him', 'tell me about', 'introduce', 'background'] },
        a: { tr: "Doğukan Özkan, Ankara'da yaşayan bir Bilgisayar Programcılığı öğrencisi. Elektrik-elektronik eğitimi ve iki savunma sanayii stajı var. Şimdi yazılım ve siber güvenlik üzerine çalışıyor.",
             en: 'Doğukan Özkan is a Computer Programming student based in Ankara. He has an electrical-electronics education and two defence industry internships, and now focuses on software and cyber security.' },
        ev: '#hero', next: ['edu', 'internships', 'why'] },
      { id: 'edu', q: { tr: 'Nerede okuyor?', en: 'Where does he study?' },
        k: { tr: ['okul', 'egitim', 'universite', 'okuyor', 'okudun', 'lise', 'mezun', 'bolum', 'ostim', 'ustalik', 'ogrenci'], en: ['study', 'studied', 'school', 'university', 'education', 'college', 'degree', 'graduat'] },
        a: { tr: 'OSTİM Teknik Üniversitesi Bilgisayar Programcılığı ön lisans 1. sınıfta. Ostim Şehit Alper Zor MTAL Elektrik-Elektronik ve Haberleşme bölümünden Temmuz 2024\'te Ustalık Belgesi ile mezun oldu.',
             en: 'He is a first-year Computer Programming associate degree student at OSTİM Technical University. He graduated from the Electrical-Electronics and Communication department of Ostim Şehit Alper Zor Vocational High School in July 2024 with a Master Craftsman Certificate.' },
        ev: 'egitim.html#egitim', next: ['certs', 'internships'] },
      { id: 'internships', q: { tr: 'Stajların neler?', en: 'What internships?' },
        k: { tr: ['staj', 'deneyim', 'tecrube', 'calistin', 'nerede calis', 'is deneyimi'], en: ['intern', 'experience', 'worked', 'work history', 'job'] },
        a: { tr: 'İki savunma sanayii stajı var. UDEA Elektronik\'te cobot\'lu üretim hücreleri ve görüntü işlemeli PCB test hatlarında, CS Savunma ve Havacılık\'ta IPC standartlarında kablaj ve lehimlemede çalıştı.',
             en: 'He has two defence industry internships: cobot production cells and machine-vision PCB test lines at UDEA Electronics, and IPC-standard harnessing and soldering at CS Defence & Aerospace.' },
        ev: '#deneyim', next: ['udea', 'cs', 'hardware'] },
      { id: 'udea', q: { tr: 'UDEA stajı', en: 'UDEA internship' },
        k: { tr: ['udea', 'cobot', 'pcb', 'goruntu isleme', 'robot hucre'], en: ['udea', 'cobot', 'pcb', 'machine vision'] },
        a: { tr: 'UDEA Elektronik stajında kolaboratif robot (cobot) kullanılan üretim hücrelerinde ve görüntü işlemeli otomatik PCB test hatlarında bulundu. Kurumsal iş akışını ve teknik doküman okumayı burada öğrendi.',
             en: 'At UDEA Electronics he worked around production cells with collaborative robots and automated PCB test lines using machine vision. That is where he learned corporate workflows and reading technical documents.' },
        ev: '#udea-title', next: ['cs', 'hardware'] },
      { id: 'cs', q: { tr: 'CS Savunma stajı', en: 'CS Defence internship' },
        k: { tr: ['cs savunma', 'savunma', 'havacilik', 'havacilik staj', 'kablaj', 'lehim', 'hipot', 'dmc', 'cekme testi'], en: ['cs defence', 'cs defense', 'defence', 'defense', 'aerospace', 'harness', 'solder', 'hipot', 'crimp'] },
        a: { tr: 'CS Savunma ve Havacılık\'ta IPC/WHMA-A-620\'ye göre kablaj ve IPC-A-610\'a göre lehimleme yaptı. ESD korumalı alanda çalıştı; DMC sıkma, çekme ve hipot testlerinde yer aldı.',
             en: 'At CS Defence & Aerospace he did harnessing to IPC/WHMA-A-620 and soldering to IPC-A-610. He worked in an ESD-protected area and took part in DMC crimping, pull and hipot testing.' },
        ev: '#cs-title', next: ['hardware', 'udea'] },
      { id: 'hardware', q: { tr: 'IPC standartları', en: 'IPC standards' },
        k: { tr: ['ipc', 'donanim', 'standart', 'esd', 'elektronik', 'whma'], en: ['ipc', 'hardware', 'standard', 'esd', 'electronics', 'whma'] },
        a: { tr: 'Donanım tarafında IPC/WHMA-A-620 kablaj, IPC-A-610 lehimleme, ESD, DMC sıkma ile çekme ve hipot testlerini sahada gördü. Bunları stajlarında öğrendi.',
             en: 'On the hardware side he has field experience with IPC/WHMA-A-620 harnessing, IPC-A-610 soldering, ESD, DMC crimping, and pull and hipot testing, all from his internships.' },
        ev: '#yetkinlik', next: ['cs', 'security'] },
      { id: 'sibervatan', q: { tr: 'Siber Vatan nedir?', en: 'Cyber Homeland?' },
        k: { tr: ['siber vatan', 'vatan', 'kalkinma ajansi', '2027'], en: ['cyber homeland', 'homeland', 'development agency', '2027'] },
        a: { tr: 'Türkiye Siber Vatan 2027, Ankara Kalkınma Ajansı\'nın siber güvenlik programı. Doğukan bu programda yer alıyor.',
             en: 'Türkiye Cyber Homeland 2027 is a cyber security programme run by the Ankara Development Agency. Doğukan takes part in it.' },
        ev: 'egitim.html#sertifikalar', next: ['security', 'certs'] },
      { id: 'certs', q: { tr: 'Sertifikaları neler?', en: 'Certificates?' },
        k: { tr: ['sertifika', 'belge', 'btk', 'kosgeb', 'kurs', 'turizm'], en: ['certificat', 'course', 'btk', 'kosgeb', 'training'] },
        a: { tr: 'Siber Vatan 2027 programı, BTK Akademi\'den Python Programlama, Siber Güvenlikte Linux, Git ve GitHub ile Siber Risk Yönetimi sertifikaları, KOSGEB girişimcilik eğitimleri ve 100 saati aşan Genç Turizm Elçileri akademisi.',
             en: 'The Cyber Homeland 2027 programme, BTK Academy certificates in Python Programming, Linux in Cyber Security, Git and GitHub and Cyber Risk Management, KOSGEB entrepreneurship training and the 100+ hour Young Tourism Ambassadors academy.' },
        ev: 'egitim.html#sertifikalar', next: ['sibervatan', 'edu'] },
      { id: 'amiral', q: { tr: 'Amiral Defence nedir?', en: 'What is Amiral Defence?' },
        k: { tr: ['amiral', 'defence', 'kalkan', 'web sitesi', 'three'], en: ['amiral', 'kalkan', 'website', 'three'] },
        a: { tr: 'Amiral Defence, kurgusal bir savunma şirketi için hazırlanmış bir web sitesi konsepti. Vanilla JS ve Three.js ile yapıldı, TR/EN dil desteği var. Site içinde canlı önizlemesi açılabiliyor.',
             en: 'Amiral Defence is a website concept for a fictional defence company. It is built with Vanilla JS and Three.js and supports TR/EN. You can open a live preview inside this site.' },
        ev: '#amiral', next: ['baston', 'software', 'site'] },
      { id: 'grid', q: { tr: 'GRID nedir?', en: 'What is GRID?' },
        k: { tr: ['grid', 'girisim fikri', 'otomobil fuari', 'arac oylama'], en: ['grid', 'startup', 'car show', 'car voting'] },
        a: { tr: 'GRID, Doğukan\'ın geliştirme aşamasındaki girişim fikri: araçların sergilendiği ve oylandığı bir online otomobil fuarı. Pilot bölge olarak Ankara planlanıyor. Henüz aktif değil ama örnek verilerle çalışan simülasyonu site içinde açılabiliyor.',
             en: 'GRID is Doğukan\'s startup idea, currently in development: an online car show where cars are exhibited and voted on. Ankara is planned as the pilot region. It is not active yet, but you can open a simulation with sample data inside this site.' },
        ev: '#grid', next: ['amiral', 'software'] },
      { id: 'uzay', q: { tr: 'Son Emir filmi nedir?', en: 'What is the film The Last Order?' },
        k: { tr: ['son emir', 'turumuz icin', 'turumuz', 'uzay filmi', 'uzay gemisi', 'uzay', 'aws uzay', 'yeni film', 'komutan', 'gizli komut', 'kendi sark', 'mp3'], en: ['the last order', 'last order', 'for our kind', 'space film', 'spaceship', 'space', 'aws uzay', 'new film', 'commander', 'secret command', 'own song'] },
        a: { tr: 'Son Emir, bu sitenin 3 buçuk dakikalık uzay filmi. Terminale "aws uzay start" yazınca sayfa yerçekimini kaybedip toza dönüşür ve kendini bir uzay gemisinin penceresinde bulursun. Kendi şarkınla izlemek için "aws uzay start --mp3" yaz; dosyan hiçbir yere yüklenmez, yalnızca bu cihazda saklanır. Sesli izlenir; savaş sahnesi, ani parlama ve patlama içerir.',
             en: 'The Last Order is this site\'s three and a half minute space film. Type "aws uzay start" in the terminal: the page loses gravity, turns to dust and you find yourself at the window of a spaceship. To watch it with your own song, type "aws uzay start --mp3"; your file is not uploaded anywhere, it is only kept on this device. It has sound and contains war scenes, sudden flashes and explosions.' },
        ev: '#terminal', next: ['film', 'site'] },
      { id: 'film', q: { tr: 'CAL vs ZİFİR nedir?', en: 'What is CAL vs ZİFİR?' },
        k: { tr: ['film', 'zifir', 'cal vs', 'kisa film'], en: ['film', 'movie', 'zifir', 'cal vs'] },
        a: { tr: 'CAL vs ZİFİR, bu sitenin 2 dakika 26 saniyelik kısa filmi. Site çöküyor ve ben uzay boşluğunda ZİFİR ile karşı karşıya kalıyorum. Hazır video değil, tarayıcında canlı çiziliyor. Sesli izlenir, ani parlama ve patlama içerir.',
             en: 'CAL vs ZİFİR is this site\'s own short film, 2 minutes 26 seconds long. The site crashes and I come face to face with ZİFİR in empty space. It is not a recorded video, it is drawn live in your browser. It has sound and contains sudden flashes and explosions.' },
        ev: '#guncellemeler', next: ['uzay', 'projects', 'site'] },
      { id: 'baston', q: { tr: 'Akıllı Baston', en: 'Smart Cane' },
        k: { tr: ['baston', 'tubitak', '2209', 'gorme engelli'], en: ['cane', 'tubitak', '2209', 'visually impaired', 'blind'] },
        a: { tr: 'Akıllı Baston bir TÜBİTAK 2209-A projesi ve tasarım aşamasında. Görme engelliler için ultrasonik sensör, mikrodenetleyici ve Bluetooth sesli uyarıdan oluşuyor. Doğukan\'ın rolü proje ve yazılım geliştirme. Proje şu an aktif olarak geliştirilmiyor.',
             en: 'The Smart Cane is a TÜBİTAK 2209-A project in the design stage. For visually impaired users it combines an ultrasonic sensor, a microcontroller and a Bluetooth voice alert. Doğukan\'s role is project and software development. The project is not actively developed at the moment.' },
        ev: '#baston', next: ['arduino', 'amiral'] },
      { id: 'arduino', q: { tr: 'Arduino projeleri', en: 'Arduino projects' },
        k: { tr: ['arduino', 'gomulu', 'robot', 'akilli ev', 'otonom', 'arac'], en: ['arduino', 'embedded', 'robot', 'smart home', 'autonomous', 'vehicle'] },
        a: { tr: 'Arduino ile akıllı ev otomasyonu, robot kol ve otonom araç çalışmaları yaptı. Yazılıma geçişi de bu projelerle başladı.',
             en: 'With Arduino he built smart home automation, a robot arm and an autonomous vehicle. His move into software started with these projects.' },
        ev: '#arduino', next: ['baston', 'software'] },
      { id: 'software', q: { tr: 'Hangi dilleri biliyor?', en: 'Which languages?' },
        k: { tr: ['dil*', 'yazilim', 'python', 'javascript', 'html', 'css', 'tailwind', 'wordpress', 'git*', 'kod*', 'programla', '~biliyor'], en: ['language', 'software', 'python', 'javascript', 'html', 'css', 'tailwind', 'wordpress', 'git', 'code', 'coding', 'programming', 'skill'] },
        a: { tr: 'Yazılımda C, Python, HTML, CSS, Tailwind, JavaScript, WordPress ve Git kullanıyor. Bu site de framework\'süz, saf JavaScript ile yazıldı.',
             en: 'In software he uses C, Python, HTML, CSS, Tailwind, JavaScript, WordPress and Git. This site itself is written in plain JavaScript without a framework.' },
        ev: '#yetkinlik', next: ['security', 'linux', 'site'] },
      { id: 'security', q: { tr: 'Siber güvenlik', en: 'Cyber security' },
        k: { tr: ['siber', 'guvenlik', 'wireshark', 'nmap', 'burp', 'zafiyet', 'pentest', 'ag analizi'], en: ['cyber', 'security', 'wireshark', 'nmap', 'burp', 'vulnerab', 'pentest', 'network'] },
        a: { tr: 'Siber güvenlikte Wireshark, Nmap ve Burp Suite ile çalışıyor; Siber Vatan 2027 programında ve BTK Siber Risk Yönetimi eğitiminde yer aldı. Terminaldeki Nmap çıktısı bir simülasyon.',
             en: 'In cyber security he works with Wireshark, Nmap and Burp Suite, and took part in Cyber Homeland 2027 and BTK Cyber Risk Management. The Nmap output in the terminal is a simulation.' },
        ev: '#metodoloji', next: ['linux', 'sibervatan'] },
      { id: 'linux', q: { tr: 'Linux ve AWS', en: 'Linux and AWS' },
        k: { tr: ['linux', 'ubuntu', 'aws', 'ec2', 's3', 'bulut', 'sunucu'], en: ['linux', 'ubuntu', 'aws', 'ec2', 's3', 'cloud', 'server'] },
        a: { tr: 'Linux (Ubuntu) kullanıyor ve AWS tarafında EC2 ile S3 üzerinde laboratuvar pratiği yapıyor. Terminaldeki AWS çıktıları simülasyon, gerçek bir sisteme bağlanmaz.',
             en: 'He uses Linux (Ubuntu) and practises with EC2 and S3 on AWS in a lab setting. The AWS output in the terminal is a simulation and connects to nothing real.' },
        ev: '#yetkinlik', next: ['security', 'software'] },
      { id: 'why', q: { tr: 'Neden Doğukan?', en: 'Why Doğukan?' },
        k: { tr: ['neden dogukan', 'neden seni', 'neden onu', 'farki ne', 'avantaj', 'neden ise'], en: ['why doğukan', 'why dogukan', 'why hire', 'why him', 'stand out', 'advantage'] },
        a: { tr: 'Çünkü kodun üzerinde çalıştığı donanımı sahada tanıyor: IPC standartları, test ve kalite disiplini. Bunu yazılım, Linux ve siber güvenlik çalışmalarıyla birleştiriyor.',
             en: 'Because he knows the hardware code runs on from the field: IPC standards, testing and quality discipline. He combines that with software, Linux and cyber security work.' },
        ev: '#metodoloji', next: ['internships', 'tldr'] },
      { id: 'open', q: { tr: 'Staja açık mı?', en: 'Open to internships?' },
        k: { tr: ['staja acik', 'acik mi', 'musait', 'is ariyor', 'ise alim', 'firsat'], en: ['open to', 'available', 'looking for', 'hiring', 'opportunit'] },
        a: { tr: 'Evet, staj ve Ar-Ge iş birliğine açık. En hızlı yol iletişim formu.', en: 'Yes, he is open to internships and R&D collaboration. The contact form is the fastest route.' },
        ev: '#iletisim', act: 'contact', next: ['contact', 'location'] },
      { id: 'location', q: { tr: 'Nerede yaşıyor?', en: 'Where is he based?' },
        k: { tr: ['konum', 'nerede yasi', 'sehir', 'ankara', 'nereli'], en: ['location', 'where is he', 'based', 'city', 'ankara', 'live'] },
        a: { tr: 'Ankara\'da.', en: 'In Ankara, Türkiye.' },
        next: ['open', 'contact'] },
      { id: 'contact', q: { tr: 'Nasıl ulaşırım?', en: 'How to contact?' },
        k: { tr: ['ulas', 'iletisim', 'mail', 'eposta', 'linkedin', 'github', 'numara', 'yazayim'], en: ['contact', 'reach', 'email', 'mail', 'linkedin', 'github', 'get in touch'] },
        a: { tr: 'İletişim formundan mesaj bırakabilir ya da LinkedIn ve GitHub üzerinden ulaşabilirsin. Bağlantılar formun yanında.',
             en: 'Leave a message through the contact form, or reach him on LinkedIn and GitHub. The links are next to the form.' },
        ev: '#iletisim', act: 'contact', next: ['message', 'open'] },
      { id: 'article', q: { tr: 'Makale', en: 'Article' },
        k: { tr: ['makale', 'kablodan koda', 'blog'], en: ['article', 'blog', 'cable to code', 'writing'] },
        a: { tr: '"Kablodan Koda" makalesi, elektrik-elektronik altyapısının yazılım ve siber güvenliğe kattıklarını anlatıyor. Sitede ayrı bir sayfası var.',
             en: '"From Cable to Code" explains what an electrical-electronics background brings to software and cyber security. It has its own page on this site.' },
        ev: 'makale.html', next: ['why', 'internships'] },
      { id: 'site', q: { tr: 'Bu site nasıl yapıldı?', en: 'How was this site built?' },
        k: { tr: ['site nasil', 'bu site', 'portfoy', 'nasil yapildi', 'kaynak kod'], en: ['this site', 'built', 'portfolio', 'source code', 'made'] },
        a: { tr: 'HTML, CSS ve framework\'süz JavaScript ile yazıldı, GitHub Pages\'te statik olarak yayınlanıyor. Ben de aynı yöntemle çalışıyorum: dış servis yok, cevaplarım bu sayfada hazır duruyor.',
             en: 'It is built with HTML, CSS and framework-free JavaScript and served statically on GitHub Pages. I work the same way: no external service, my answers ship with the page.' },
        ev: '#terminal', next: ['terminal', 'software', 'amiral'] },
      { id: 'terminal', q: { tr: 'Terminali aç', en: 'Open the terminal' },
        k: { tr: ['terminal', 'terminali ac', 'komut satiri', 'komut yaz', 'komutlar', 'konsol', 'cmd', 'bash'], en: ['terminal', 'open the terminal', 'command line', 'commands', 'console', 'shell', 'bash', 'cmd'] },
        a: { tr: 'Terminali açıyorum. "help" yazınca bütün komutlar listelenir. Üst bardaki düğme ya da Ctrl+J de aynı pencereyi açar.',
             en: 'Opening the terminal. Type "help" to list every command. The button in the top bar or Ctrl+J opens the same window.' },
        ev: '#terminal', act: 'terminal', next: ['uzay', 'site'] },
      { id: 'tldr', q: { tr: '10 saniyede anlat', en: 'Explain in 10 seconds' },
        k: { tr: ['10 saniye', 'kisaca', 'ozet', 'hizli anlat'], en: ['10 seconds', 'tldr', 'summary', 'in short', 'quick'] },
        a: { tr: '• Bilgisayar Programcılığı öğrencisi, elektrik-elektronik altyapılı.\n• 2 savunma sanayii stajı: UDEA Elektronik, CS Savunma ve Havacılık.\n• Siber Vatan 2027 katılımcısı; Linux, ağ güvenliği ve web üzerine çalışıyor.',
             en: '• Computer Programming student with an electrical-electronics background.\n• 2 defence industry internships: UDEA Electronics, CS Defence & Aerospace.\n• Cyber Homeland 2027 participant working on Linux, network security and web.' },
        next: ['why', 'contact', 'tour'] },
      { id: 'tour', q: { tr: 'Beni gezdir', en: 'Give me a tour' },
        k: { tr: ['gezdir', 'tur', 'turu', 'dolas'], en: ['tour', 'walk me', 'show me around', 'guide me'] },
        a: { tr: 'Tamam, 5 duraklık kısa bir tur.', en: 'Sure, a short 5-stop tour.' },
        act: 'tour', next: [] },
      { id: 'message', q: { tr: 'Mesaj bırak', en: 'Leave a message' },
        k: { tr: ['mesaj birak', 'mesaj', 'form'], en: ['leave a message', 'message', 'form'] },
        a: { tr: 'Seni iletişim formuna götürüyorum. Formu sen gönderirsin, ben göndermem.', en: 'Taking you to the contact form. You send it; I never do.' },
        act: 'message', next: [] },
      { id: 'blink', q: { tr: 'Göz kırp', en: 'Blink' },
        k: { tr: ['goz kirp', 'kirp'], en: ['blink', 'wink'] },
        a: { tr: 'Tamam.', en: 'Done.' },
        act: 'blink', next: ['who', 'tour'] },
      { id: 'projects', q: { tr: 'Projelerin neler?', en: 'What are the projects?' },
        k: { tr: ['proje*', 'projeler', 'neler yaptin', 'calismalarin'], en: ['project*', 'portfolio work', 'what have you built'] },
        a: { tr: 'Üç ana çalışma var: kurgusal bir savunma şirketi için Amiral Defence web konsepti, TÜBİTAK 2209-A destekli Akıllı Baston ve Arduino ile yapılan elektronik denemeler. Bunlara GRID girişim fikri ile CAL vs ZİFİR ve Son Emir kısa filmleri eklendi. Akıllı Baston şu an durdu.',
             en: 'The main pieces of work are the Amiral Defence web concept for a fictional defence company, the GRID startup idea, the TÜBİTAK 2209-A backed Smart Cane (currently on hold) and Arduino electronics experiments. There are also two short films on this site, CAL vs ZİFİR and The Last Order.' },
        ev: '#projeler', next: ['amiral', 'grid', 'uzay', 'film', 'baston'] },
      { id: 'help', q: { tr: 'Neler sorabilirim?', en: 'What can I ask?' },
        k: { tr: ['ne sorabilirim', 'neler sorabilirim', 'ne yapabilirsin', 'neler yapabilirsin', 'neler biliyorsun', 'ne biliyorsun', 'yardim', 'konular'],
             en: ['what can i ask', 'what can you do', 'what do you know', 'help', 'topics'] },
        a: { tr: 'Doğukan\'ın stajlarını, eğitimini, projelerini, yazılım ve siber güvenlik becerilerini, sertifikalarını ve iletişim bilgilerini sorabilirsin. İstersen seni sitede kısa bir tura çıkarırım.',
             en: 'You can ask about Doğukan\'s internships, education, projects, software and cyber security skills, certificates and contact details. I can also take you on a short tour of the site.' },
        next: ['internships', 'projects', 'tour'], yes: 'tour' },

      /* ---------- Sohbet: selamlaşma ve kısa cevaplar ----------
         Listenin sonunda durur: eşit puanda konu cevapları önce gelir. */
      { id: 'hello', q: { tr: 'Merhaba', en: 'Hello' },
        k: { tr: ['merhaba', 'selam', 'selamlar', 'hey', 'gunaydin', 'iyi aksamlar', 'iyi gunler', 'slm', 'mrb'], en: ['hello', 'hi', 'hey', 'good morning', 'good evening'] },
        a: { tr: 'Merhaba. Doğukan hakkında ne öğrenmek istersin?', en: 'Hello. What would you like to know about Doğukan?' },
        next: ['about', 'internships', 'tldr'] },
      { id: 'howareyou', q: { tr: 'Nasılsın?', en: 'How are you?' },
        k: { tr: ['naber', 'nbr', 'ne haber', 'nasilsin', 'nasil gidiyor', 'napiyorsun', 'naptin', 'ne yapiyorsun', 'iyi misin', 'keyifler'],
             en: ['how are you', 'whats up', 'what s up', 'sup', 'how is it going', 'how are things'] },
        a: { tr: 'Sistemler çalışıyor, ben de izliyorum. Sen nasılsın? Doğukan hakkında merak ettiğin bir şey var mı?',
             en: 'Systems are running and I am watching. How are you? Is there anything you want to know about Doğukan?' },
        next: ['help', 'tldr', 'tour'] },
      { id: 'fine', q: { tr: 'İyiyim', en: 'I\'m fine' },
        k: { tr: ['iyiyim', 'iyi', 'idare eder', 'fena degil', 'super', 'harika', 'sen nasilsin'], en: ['fine', 'good', 'great', 'not bad', 'im ok', 'i m ok'] },
        a: { tr: 'Güzel. O zaman sorabilirsin. Stajlar, projeler ya da kısa bir tur, hangisi?',
             en: 'Good. Then go ahead. Internships, projects or a short tour?' },
        next: ['internships', 'projects', 'tour'] },
      { id: 'nothing', q: { tr: 'Hiçbir şey', en: 'Nothing' },
        k: { tr: ['hic bir sey', 'hicbir sey', 'hicbirsey', 'bir sey yok', 'birsey yok', 'hic', 'bosver', 'bos ver', 'onemli degil', 'farketmez', 'yok', 'sadece bakiyorum', 'bakiyorum'],
             en: ['nothing', 'nevermind', 'never mind', 'just looking', 'nothing much', 'nah'] },
        a: { tr: 'Tamam. Bakmaya devam et, ben buradayım. İstersen 30 saniyelik bir turla siteyi gösterebilirim.',
             en: 'All right. Keep looking, I am here. If you like, I can show you the site in a 30-second tour.' },
        next: ['tour', 'tldr', 'help'], yes: 'tour' },
      { id: 'yes', q: { tr: 'Evet', en: 'Yes' },
        k: { tr: ['evet', 'olur', 'tamam', 'tamamdir', 'ok', 'okey', 'peki', 'he', 'aynen', 'istiyorum', 'baslat'], en: ['yes', 'yeah', 'yep', 'sure', 'ok', 'okay', 'go'] },
        a: { tr: 'Tamam. Aşağıdaki önerilerden birini seçebilir ya da sorunu yazabilirsin.', en: 'Okay. Pick one of the suggestions below or type your question.' },
        next: ['help', 'tldr', 'tour'] },
      { id: 'no', q: { tr: 'Hayır', en: 'No' },
        k: { tr: ['hayir', 'istemiyorum', 'gerek yok', 'yok sagol'], en: ['no', 'nope', 'no thanks'] },
        a: { tr: 'Peki. Bir şey merak edersen yazman yeterli.', en: 'Fine. If you want to know something, just type it.' },
        next: ['help', 'tldr'] },
      { id: 'thanks', q: { tr: 'Teşekkürler', en: 'Thanks' },
        k: { tr: ['tesekkur', 'tesekkurler', 'tesekkur ederim', 'sagol', 'sag ol', 'sagolun', 'eyvallah', 'eyv', 'tsk', 'tskler', 'mersi'], en: ['thanks', 'thank you', 'thx', 'cheers'] },
        a: { tr: 'Rica ederim. Başka bir şey sormak istersen buradayım.', en: 'You are welcome. I am here if you want to ask anything else.' },
        next: ['contact', 'tldr'] },
      { id: 'bye', q: { tr: 'Görüşürüz', en: 'Bye' },
        k: { tr: ['gorusuruz', 'gorusmek uzere', 'hosca kal', 'hoscakal', 'bay bay', 'bb', 'kendine iyi bak', 'iyi geceler'], en: ['bye', 'goodbye', 'see you', 'good night'] },
        a: { tr: 'Görüşürüz. Doğukan\'a ulaşmak istersen iletişim formu sayfanın sonunda.', en: 'See you. If you want to reach Doğukan, the contact form is at the bottom of the page.' },
        next: ['contact'] },
      { id: 'praise', q: { tr: 'Güzel site', en: 'Nice site' },
        k: { tr: ['guzel', 'begendim', 'harika site', 'guzel site', 'cok iyi', 'efsane', 'mukemmel', 'helal'], en: ['nice', 'cool', 'awesome', 'love it', 'nice site', 'great site'] },
        a: { tr: 'Teşekkürler, Doğukan\'a iletmiş sayılırım. Siteyi nasıl yaptığını merak edersen sorabilirsin.', en: 'Thanks, consider it passed on to Doğukan. You can ask how the site was built.' },
        next: ['site', 'contact'] },
      { id: 'rude', q: { tr: 'Sakin ol', en: 'Calm down' },
        k: { tr: ['salak', 'aptal', 'gerizekali', 'mal', 'saçma', 'sacma', 'sacmalama', 'sacmaliyorsun', 'bos yapma', 'anlamiyorsun', 'calismiyor'], en: ['stupid', 'dumb', 'idiot', 'useless', 'nonsense', 'you dont understand'] },
        a: { tr: 'Anlaşılan istediğini veremedim. Ben yalnızca Doğukan\'ın portföyüyle ilgili hazır bilgileri bilirim. Konuları görmek için "Neler sorabilirim?" yazabilirsin.',
             en: 'It seems I could not give you what you wanted. I only know prepared facts about Doğukan\'s portfolio. Type "What can I ask?" to see the topics.' },
        next: ['help', 'contact'] }
    ]
  };
})();
