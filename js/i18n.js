/* ==========================================================
   CALLAHAN // i18n.js — TR / EN dil motoru
   - HTML'deki Türkçe metin varsayılandır; data-i18n="anahtar"
     taşıyan öğelerin TR metni ilk açılışta yakalanır, EN metni
     aşağıdaki EN sözlüğünden gelir.
   - data-i18n-attr="placeholder:anahtar,aria-label:anahtar"
     öznitelikleri aynı şekilde çevrilir.
   - JS içinden üretilen metinler (terminal, form uyarıları vb.)
     STR sözlüğünden CX.t('anahtar', {degisken}) ile alınır.
   - Dil değişince document üzerinde 'cx:lang' olayı yayınlanır;
     modüller bu olayı dinleyip kendi içeriklerini yeniler.
   Not: data-i18n yalnızca alt öğesi olmayan (yaprak) öğelere
   verilmelidir; metin textContent ile güvenle yazılır.
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX = window.CX || {};
  var STORE_KEY = 'cx_lang';

  /* ---------- HTML metinlerinin İngilizce karşılıkları ---------- */
  var EN = {
    'meta.title': 'Doğukan Özkan // callahan.exe · Engineering Portfolio',
    'meta.titleEdu': 'Education & Certificates · Doğukan Özkan // callahan.exe',
    'meta.desc': 'Doğukan Özkan (Callahan): Computer programming student with an electrical-electronics and defence industry background. Field experience, projects and skills.',
    'meta.descEdu': 'Education history and certificates of Doğukan Özkan (Callahan).',
    'a11y.skip': 'Skip to content',
    'a11y.nav': 'Main menu',
    'a11y.menu': 'Toggle menu',
    'a11y.palette': 'Open command palette (Ctrl K)',
    'a11y.term': 'Open the terminal (Ctrl J)',

    'nav.home': 'Home',
    'nav.new': "What's New",
    'nav.exp': 'Experience',
    'nav.proj': 'Projects',
    'nav.term': 'Terminal',
    'nav.edu': 'Education & Certificates',
    'nav.contact': 'Contact',

    'hero.status': 'Open to internships and R&D collaboration · Ankara',
    'hero.role': 'Computer Programming Student with an Electrical-Electronics and Defence Industry Background',
    'hero.desc': 'I break systems down layer by layer, from wire harnesses to network packets. I bring the production discipline of IPC standards into my software, cloud and cyber security work.',
    'hero.badges': 'Key qualifications',
    'hero.b1': '2x Defence Industry Internships',
    'hero.b2': 'E-E Master Craftsman Certificate',
    'hero.b3': 'Cyber Homeland 2027',
    'hero.cta1': 'View Projects',
    'hero.cta2': 'Get in Touch',

    'pf.acik': 'Open to internships and R&D collaboration',
    'pf.okul': 'Computer Programming, OSTİM Technical University',
    'pf.staj': '2 defence industry internships: UDEA Electronics, CS\u00a0Defence',
    'pf.bag': 'Links',
    'pf.posta': 'E-mail',
    'pf.cal': 'Ask my assistant about me',
    'pf.is': 'Featured work',
    'pf.is1': 'Defence company website concept',
    'pf.is2': 'Online car show idea',
    'pf.is3': 'Short film that plays in the browser',

    'upd.new': 'New',
    'upd.pill': 'The film THE LAST ORDER is live',
    'upd.title': "What's New",
    'upd.lead': 'The latest additions to the site. You can try all of them right here.',
    'upd.film.aria': 'Start the film THE LAST ORDER',
    'upd.film.title': 'THE LAST ORDER',
    'upd.film.text': 'The page loses gravity, turns to dust and you find yourself at the window of a spaceship. Type "aws uzay start" in the terminal or start it here. A 3 and a half minute short film, drawn live in your browser, in Turkish with English subtitles.',
    'upd.film.cta': 'Watch the film',
    'upd.film.warn': 'With sound. Contains war scenes, sudden flashes and explosions.',

    'brief.title': 'Quick Profile',
    'brief.k1': 'Education',
    'brief.v1': 'OSTİM Technical University · Computer Programming',
    'brief.k2': 'Background',
    'brief.v2': 'Electrical-Electronics & Communication · Master Craftsman Certificate',
    'brief.k3': 'Field',
    'brief.v3': 'UDEA Electronics · CS Defence & Aerospace',
    'brief.k4': 'Focus',
    'brief.v4': 'Network security, Linux, AWS, embedded systems',
    'brief.k5': 'Location',
    'brief.v5': 'Ankara, Türkiye',

    'sensor.label': 'Optical sensor',
    'sensor.aria': 'Optical focus sensor tracking the cursor',
    'sensor.state': 'State',
    'sensor.dist': 'Distance',
    'sensor.focus': 'Focus',
    'sensor.lerp': 'Smoothing',
    'sensor.mode': 'Mode',
    'sensor.modeV': 'Machine Vision',
    'sensor.caption': 'Optical focus sensor · tracks the cursor in real time',

    'exp.title': 'From Cable to Code: Field Experience',
    'exp.lead': 'The standards, testing and debugging discipline I gained on defence industry production lines is the foundation of my software and security approach.',
    'exp.field': 'Field Experience · Internship',
    'exp.tasks': 'Responsibilities',
    'exp.equip': 'Equipment & Standards',
    'exp.gain': 'Takeaway',
    'exp.udea.org': 'Electronics manufacturing and automation',
    'exp.udea.t1': 'Worked in production cells operating collaborative robot (cobot) arms.',
    'exp.udea.t2': 'Followed the operation of automated PCB test and handling lines with machine vision cameras.',
    'exp.udea.t3': 'Worked within corporate workflows, read technical documentation and took on team responsibilities.',
    'exp.udea.g2': 'Machine Vision',
    'exp.udea.g3': 'Automated PCB Testing',
    'exp.udea.g4': 'Technical Documentation',
    'exp.udea.g5': 'Corporate Workflow',
    'exp.udea.gain': 'I learned how automation and machine vision systems are designed for production, and how to take responsibility within corporate discipline.',
    'exp.cs.name': 'CS Defence & Aerospace',
    'exp.cs.org': 'Defence industry wire harnessing and electronic assembly',
    'exp.cs.t1': 'Worked on data, power, fibre and RF wire harnesses to the IPC/WHMA-A-620 standard.',
    'exp.cs.t2': 'Performed hand assembly and soldering in an ESD-protected area under IPC-A-610 and inspected joints under the microscope.',
    'exp.cs.t3': 'Operated fully automatic wire cutting/stripping machines and DMC crimping tools.',
    'exp.cs.t4': 'Took part in quality verification with pull testers and high-voltage insulation (DC/AC Hipot) tests.',
    'exp.cs.g4': 'DMC Crimping',
    'exp.cs.g5': 'Microscope Inspection',
    'exp.cs.g6': 'Pull Testing',
    'exp.cs.gain': 'I learned to work to standards in zero-defect production, to verify by measurement and to get to the root cause of a fault.',

    'method.eyebrow': 'Methodology',
    'method.title': 'Hunting a short circuit and hunting a vulnerability follow the same logic',
    'method.lead': 'The steps I follow when tracing a fault in a wire harness map one-to-one to the steps I follow when looking for a vulnerability in a network.',
    'method.aria': 'Methodology steps',
    'method.s1': 'Reconnaissance & Information Gathering',
    'method.s2': 'Network Traffic & Protocol Analysis',
    'method.s3': 'Vulnerability Detection & Verification',
    'method.s4': 'Root Cause Analysis & Hardening',
    'method.hw': 'Hardware / Harness',
    'method.net': 'Network / Security',

    'article.eyebrow': 'LinkedIn Article',
    'article.title': 'From Cable to Code: The Software Power of an Electrical-Electronics Background',
    'article.desc': 'On the advantages hardware knowledge brings when moving from electronics manufacturing into software and cyber security.',
    'article.go': 'Read article →',

    'proj.title': 'Featured Projects',
    'proj.lead': 'Work I have built, from web architecture to embedded systems and from design stage to live deployment.',
    'proj.shotPh': 'Screenshot to be added · js/data.js',
    'proj.arch': 'Architecture',
    'proj.design': 'Design Details',
    'proj.live': 'Live Preview',
    'proj.src': 'Source Code',
    'proj.role': 'Role',
    'proj.grid.alt': 'GRID interface: a Head to Head vote between two cars',
    'proj.grid.cap': 'Interface draft · with sample cars',
    'proj.grid.kicker': 'Startup Idea',
    'proj.grid.status': 'In Development · Not Active Yet',
    'proj.grid.sum': 'An idea for an online car show and car voting platform. Nothing is bought or sold: owners exhibit their cars with their story and modifications, and visitors vote. Ankara is planned as the pilot region.',
    'proj.grid.h1': 'The Idea',
    'proj.grid.a1': 'Exhibits instead of listings: the story of the car, not its price',
    'proj.grid.a2': 'Head to Head: one-tap voting between two cars',
    'proj.grid.a3': 'Neighbourhood rankings and a Grid score',
    'proj.grid.b1': 'Mobile-first React interface',
    'proj.grid.b2': 'Supabase for sign-in, database and photos',
    'proj.grid.b3': 'Moderator approval before publishing',
    'proj.grid.aria': 'Open the GRID live simulation',
    'proj.grid.open': 'Explore the Project',
    'proj.grid.site': 'Visit the Site',
    'proj.baston.status': 'Currently On Hold · Design Stage',
    'ds.kind': 'Technical summary · design targets',
    'ds.cap': 'Smart Cane design targets',
    'ds.r1': 'Sensing', 'ds.v1': 'Ultrasonic module (HC-SR04 class), ~15° cone',
    'ds.r2': 'Range target', 'ds.r3': 'Measurement period',
    'ds.r4': 'Processor', 'ds.v4': '8-bit microcontroller (Arduino-based prototype)',
    'ds.r5': 'Alert', 'ds.v5': 'Bluetooth audio alert with an interval that speeds up with distance',
    'ds.r6': 'Power', 'ds.v6': 'Rechargeable battery (target: one day of use)',
    'ds.figAria': 'Alert interval versus distance',
    'ds.fig': 'Figure 1 · The alert interval shortens as an obstacle gets closer; continuous tone below 0.5 m.',
    'ds.note': 'Values are design targets, not measurements. The project stopped at the design stage and is not being worked on at the moment.',
    'proj.baston.title': 'Smart Cane',
    'proj.baston.sub': 'TÜBİTAK 2209-A · Assistive technology for visually impaired people',
    'proj.baston.role': 'Project and software development',
    'proj.baston.flow': 'System block diagram',
    'proj.baston.n1k': 'Input',
    'proj.baston.n1': 'Ultrasonic Sensor',
    'proj.baston.n2k': 'Processing',
    'proj.baston.n2': 'Microcontroller',
    'proj.baston.n3k': 'Output',
    'proj.baston.n3': 'Bluetooth Voice Alert',
    'proj.baston.tg1': 'Ultrasonic Sensor',
    'proj.baston.tg3': 'Embedded Software',
    'proj.ard.status': 'Completed Work',
    'proj.ard.title': 'Arduino & Embedded Systems Background',
    'proj.ard.sub': 'Prototypes built during electrical-electronics training',
    'proj.ard.i1': 'Smart Home Automation',
    'proj.ard.i1d': 'Sensor-based lighting and appliance control scenarios.',
    'proj.ard.i2': 'Robot Arm',
    'proj.ard.i2d': 'Multi-axis motion and position control with servo motors.',
    'proj.ard.i3': 'Autonomous Vehicle',
    'proj.ard.i3d': 'Obstacle detection and steering decisions with a distance sensor.',
    'proj.ard.tg3': 'Sensors',
    'proj.ard.tg4': 'Motor Driver',

    'skills.title': 'Skills Matrix',
    'skills.lead': 'Skills grouped into three areas: hardware and standards knowledge from the production floor, software and web development tools, and systems and security work. Under each column you can see where the skill was used or which training backs it.',
    'skills.c1': 'Hardware, Manufacturing & Standards',
    'skills.c1t4': 'Soldering & Harnessing',
    'skills.c1t5': 'Hipot & Pull Testing',
    'skills.c1t6': 'DMC Crimping',
    'skills.c1p': 'CS Defence and UDEA internships · E-E Master Craftsman Certificate · embedded prototypes',
    'skills.c2': 'Software & Web',
    'skills.c2p': 'This portfolio (framework-free, modular JS) · Amiral Defence · BTK Academy Python and Git & GitHub certificates',
    'skills.c3': 'Systems, Cloud & Security',
    'skills.c3t6': 'Network & Traffic Analysis',
    'skills.c3t7': 'Risk Management',
    'skills.c3p': 'Cyber Homeland 2027 · BTK Academy Linux in Cyber Security and Cyber Risk Management certificates · EC2/S3 lab practice',
    'skills.proof': 'Evidence',

    'term.title': 'CallahanOS Terminal',
    'term.sim2': 'Network and cloud commands are simulations and never connect to a real system.',
    'term.close': 'Close the terminal',
    'term.try': 'Try:',
    'term.note': '↑/↓ history, Tab completion, Ctrl+J open/close.',
    'term.inputAria': 'Terminal command line',

    'contact.title': 'Get in Touch',
    'contact.lead': 'Leave a message about internships, R&D collaboration or a project and I will get back to you soon.',
    'contact.direct': 'Direct links',
    'contact.directLead': 'If you prefer to reach out directly instead of using the form:',
    'form.name': 'Full Name',
    'form.namePh': 'Your full name',
    'form.email': 'Email',
    'form.emailPh': 'name@domain.com',
    'form.message': 'Message',
    'form.messagePh': 'Write your message...',
    'form.send': 'Send Message',
    'form.s1': 'Honeypot',
    'form.s2': 'Time lock',
    'form.s3': '1 message a day',
    'form.s4': 'Input sanitising',
    'form.doneTitle': 'Message delivered',
    'form.doneText': 'Thank you, I will get back to you soon.',
    'form.again': 'Write a new message',
    'form.notice': 'Your personal data is processed only to reply to your message and is never shared for commercial purposes. Details:',
    'form.noticeLink': 'Contact Form Privacy Notice',
    'form.consent': 'So that I can receive a reply, I give my explicit consent, having been informed of the possible risks, to the transfer abroad of my name, email and message through the Supabase, Resend and Google infrastructure described in the privacy notice.',

    'legal.docTitle': 'Legal · Doğukan Özkan // callahan.exe',
    'legal.desc': 'KVKK privacy notice, contact form notice and explicit consent, privacy policy and cookie policy of the Doğukan Özkan (callahan.exe) portfolio.',
    'legal.crumb': 'Legal',
    'legal.title': 'Legal Notices',
    'legal.meta': 'Version 1.2 · Effective and last updated: 2 January 2027',
    'legal.noteTitle': 'Legal review note',
    'legal.noteText': 'These texts are automatically generated drafts based on the Turkish Personal Data Protection Law No. 6698 (KVKK) and related legislation. They must be reviewed by a lawyer for final legal approval. In case of any discrepancy between the Turkish and English versions, the Turkish version prevails.',
    'legal.toc': 'Contents',
    'legal.t1': 'KVKK Privacy Notice',
    'legal.t2': 'Contact Form Privacy Notice',
    'legal.t3': 'Explicit Consent',
    'legal.t4': 'Privacy Policy',
    'legal.t5': 'Cookie Policy',
    'legal.back': '← Back to the contact form',
    'legal.nav': 'Legal notices',
    'legal.fKvkk': 'KVKK Notice',
    'legal.fPriv': 'Privacy Policy',
    'legal.fCookie': 'Cookie Policy',
    'legal.fullPage': 'All legal notices →',
    'legal.understood': 'Got it',

    'about.hint': 'About me',
    'about.close': 'Close',
    'about.title': 'About Me',
    'about.lead': 'I am Doğukan Özkan. I am carrying an engineering discipline that began with electrical-electronics training and matured on defence industry production lines into software and cyber security.',
    'about.p1': 'I studied Electrical-Electronics and Communication Technology at a vocational high school and graduated with a Master Craftsman Certificate. During my internships at UDEA Electronics and CS Defence & Aerospace I worked on harnessing, soldering, testing and automation processes to IPC standards.',
    'about.p2': 'Today I study Computer Programming at OSTİM Technical University and take part in the Türkiye Cyber Homeland 2027 programme. I work on Linux, AWS, network traffic analysis and web development. The smart cane for visually impaired people, which I started under TÜBİTAK 2209-A, is currently on hold.',
    'about.p3': 'In the field I learned to find a fault by measuring, not guessing. I use the same approach when hunting for a vulnerability in a network.',
    'about.cvTitle': 'Résumé',
    'about.cvBtn': 'Download CV (PDF)',
    'about.article': 'From Cable to Code article',
    'proj.liveAria': 'Amiral Defence live preview',

    /* amiral.html */
    'sb.docTitle': 'Amiral Defence · Live Sandbox · callahan.exe',
    'sb.desc': 'In-site live preview of the Amiral Defence project.',
    'sb.back': 'Back to Portfolio',
    'sb.title': 'Live Sandbox',
    'sb.desktop': 'Desktop',
    'sb.mobile': 'Mobile',
    'sb.reload': 'Reload',
    'sb.full': 'Full Screen',
    'sb.view': 'Preview size',
    'sb.note': 'The project runs in an isolated iframe; its CSS and JS never mix with the portfolio. KALKAN is a fictional company concept.',
    'sb.frame': 'Amiral Defence project preview',
    'sb.missing': 'Project files not found. Copy the source code into projects/amiral-defence/.',

    /* 404.html */
    'nf.docTitle': 'Page not found · callahan.exe',
    'nf.eyebrow': 'Error 404 · No signal',
    'nf.title': 'There is nothing here, only space',
    'nf.text': 'The page you are looking for may have moved, or it never existed. You can get back on course below.',
    'nf.home': 'Back to the home page',

    /* grid.html */
    'sbg.docTitle': 'GRID · Live Simulation · callahan.exe',
    'sbg.desc': 'In-site simulation of the GRID startup idea, running on sample data.',
    'sbg.title': 'Live Simulation',
    'sbg.frame': 'GRID simulation',
    'sbg.missing': 'Simulation files not found (projects/grid/).',
    'sbg.note': 'The real GRID interface running on sample data (the interface itself is in Turkish). Cars, garages and votes are made up; nothing you type is sent anywhere, and a reload clears it.',

    /* makale.html */
    'art.eyebrow': 'Article',
    'art.meta': 'Doğukan Özkan',
    'art.back': '← Back to home',
    'art.li': 'View on LinkedIn',
    'art.endNote': 'This article was first published on LinkedIn.',

    'pal.aria': 'Command palette',
    'pal.ph': 'Search sections or commands…',
    'pal.f1': '↑↓ navigate',
    'pal.f2': 'Enter run',
    'pal.f3': 'Esc close',

    /* egitim.html */
    'edu.crumb': 'Home',
    'edu.title': 'Education & Certificates',
    'edu.lead': 'Formal education, programmes and certificates. Each certificate can be verified on LinkedIn.',
    'edu.secEdu': 'Education',
    'edu.secEduLead': 'An electrical-electronics foundation followed by computer programming.',
    'edu.u.when': 'Associate Degree',
    'edu.u.whenS': 'Year 1 · Ongoing',
    'edu.u.name': 'OSTİM Technical University',
    'edu.u.deg': 'Computer Programming (Associate Degree)',
    'edu.u.d': 'Programming fundamentals, web technologies, databases and systems courses.',
    'edu.h.when': 'Vocational High School',
    'edu.h.whenS': 'Graduated July 2024',
    'edu.h.name': 'Ostim Şehit Alper Zor Vocational and Technical High School',
    'edu.h.deg': 'Electrical-Electronics and Communication Technology',
    'edu.h.d': 'Electronic circuits, communication systems and workshop practice. Graduated with a Master Craftsman Certificate.',
    'edu.secCert': 'Programmes & Certificates',
    'edu.secCertLead': 'Programmes in cyber security, software tools and entrepreneurship.',
    'edu.view': 'View on LinkedIn',
    'edu.c1.i': 'Ankara Development Agency',
    'edu.c1.t': 'Türkiye Cyber Homeland 2027',
    'edu.c1.d': 'Cyber security focused training and development programme.',
    'edu.c2.i': 'BTK Academy · December 2026',
    'edu.c2.t': 'Version Control: Git and GitHub',
    'edu.c2.d': 'Version control, branching and collaboration on GitHub.',
    'edu.c3.i': 'BTK Academy · December 2026',
    'edu.c3.t': 'Cyber Risk Management',
    'edu.c6.i': 'BTK Academy · December 2026',
    'edu.c6.t': 'Python Programming from Scratch to Advanced',
    'edu.c6.d': 'Python from the basics to advanced level: data structures, functions and object-oriented design.',
    'edu.c7.i': 'BTK Academy · December 2026',
    'edu.c7.t': 'Linux Operating Systems in Cyber Security',
    'edu.c7.d': 'Linux from a security perspective: file system, users and permissions, basic hardening.',
    'edu.pdf': 'View Certificate (PDF)',
    'edu.c3.d': 'Identifying, assessing and managing cyber risks.',
    'edu.c4.t': 'Traditional and Advanced Entrepreneurship Training',
    'edu.c4.d': 'Business planning, entrepreneurship processes and support schemes.',
    'edu.c5.i': 'Academy · 100+ Hours',
    'edu.c5.t': 'Turkic World Young Tourism Ambassadors and Cultural Diplomacy Academy',
    'edu.c5.d': 'Applied programme of 100+ hours on cultural diplomacy and communication.',
    'edu.cta': 'See all certificates and verification details on my LinkedIn profile.',
    'edu.ctaBtn': 'LinkedIn Certificates',
    'cal.ask': 'Ask CAL', 'cal.eyeAria': 'Open the CAL assistant', 'cal.vacant': 'CAL in panel',
    'cal.settings': 'Voice settings', 'cal.close': 'Close the CAL panel', 'cal.speed': 'Reading speed',
    'cal.slow': 'Slow', 'cal.normal': 'Normal', 'cal.fast': 'Fast',
    'cal.dev': 'In development',
    'cal.style': 'Voice', 'cal.dark': 'CAL 2.0', 'cal.calm': 'MiniCAL', 'cal.textOnly': 'Text only',
    'cal.privacy': 'Your questions are not stored and are not sent anywhere.',
    'cal.inputLbl': 'Ask CAL a question', 'cal.ph': 'Type a question…', 'cal.send': 'Send'
  };

  /* ---------- JS tarafından üretilen metinler ---------- */
  var STR = {
    tr: {
      'upd.new': 'Yeni', 'upd.pause': 'Önizlemeyi durdur', 'upd.resume': 'Önizlemeyi oynat', 'pal.new': 'Yeni Güncellemeler',
      'pal.home': 'Ana Sayfa', 'pal.exp': 'Deneyim & Stajlar', 'pal.proj': 'Projeler', 'pal.skills': 'Yetkinlik Matrisi',
      'pal.term': 'Terminal', 'pal.contact': 'İletişim', 'pal.edu': 'Eğitim & Sertifikalar', 'pal.article': 'Makale: Kablodan Koda', 'pal.amiral': 'Amiral Defence canlı önizleme', 'pal.grid': 'GRID girişim fikri', 'pal.gridsim': 'GRID canlı simülasyon', 'pal.legal': 'KVKK, Gizlilik ve Çerez Politikası', 'pal.lang': 'Dili değiştir: English',
      'pal.empty': 'Sonuç bulunamadı', 'pal.g.nav': 'bölüm', 'pal.g.page': 'sayfa', 'pal.g.pref': 'ayar', 'pal.g.ext': 'bağlantı',
      'lang.switched': 'Dil: Türkçe',

      'method.hw.0': 'Kablo şemasını, pin-out tablolarını ve teknik dokümanı okuyarak demetin nereden geçtiğini ve hangi noktaların kritik olduğunu haritalarım.',
      'method.net.0': 'Kapsamı tanımlar, açık servisleri ve varlıkları Nmap gibi araçlarla envanterleyerek saldırı yüzeyini çıkarırım.',
      'method.hw.1': 'Süreklilik ve sinyal ölçümleriyle hattın beklenen davranıştan nerede saptığını gözlemlerim.',
      'method.net.1': 'Wireshark / tshark ile paketleri yakalar, protokol akışında olağan dışı davranışı ararım.',
      'method.hw.2': 'Hipot ve çekme testleriyle izolasyon veya sıkma kusurunu ölçerek doğrularım; tahminle değil veriyle karar veririm.',
      'method.net.2': 'Bulguyu Burp Suite gibi araçlarla kontrollü şekilde yeniden üretir, yanlış pozitifleri elerim.',
      'method.hw.3': 'Hatanın kök nedenini (yanlış sıkma, hasarlı izolasyon) bulur, IPC standardına göre süreci düzeltirim.',
      'method.net.3': 'Yapılandırmayı sıkılaştırır, yamayı uygular ve tekrarını önleyecek kontrolleri raporlarım.',

      'flow.0': 'Ultrasonik sensör önündeki engelin mesafesini ses dalgasının yansıma süresinden ölçer ve ham veriyi sürekli olarak mikrodenetleyiciye iletir.',
      'flow.1': 'Mikrodenetleyici ölçümleri filtreler, mesafeyi tehlike seviyelerine ayırır ve hangi uyarının verileceğine karar verir. Yazılım geliştirme bu katmanda yoğunlaşır.',
      'flow.2': 'Karar Bluetooth üzerinden kulaklığa sesli uyarı olarak iletilir; kullanıcı engelin yönünü ve yakınlığını görmeden öğrenir.',

      'amiral.noShot': 'Ekran görüntüsü eklenecek · js/data.js',
      'amiral.shot': 'Ekran görüntüsü',

      'sensor.lock': 'KİLİT', 'sensor.scan': 'TARAMA',
      'sensor.listen': 'DİNLİYOR', 'sensor.analyze': 'ANALİZ', 'sensor.respond': 'YANIT', 'sensor.unknown': 'BİLMİYORUM',
      'cal.ask': "CAL'a sor", 'cal.evidence': 'Kanıtı göster', 'cal.terminal': 'Terminali aç', 'cal.contact': 'İletişim', 'cal.prev': 'Geri', 'cal.next': 'İleri', 'cal.finish': 'Bitir',
      'cal.listen': 'Dinle', 'cal.stop': 'Durdur', 'cal.listenAria': 'Bu cevabı sesli dinle', 'cal.stopAria': 'Sesli okumayı durdur',
      'cal.voiceOn': 'Sesli okumayı aç', 'cal.voiceOff': 'Sesli okumayı kapat', 'cal.noVoice': 'Bu cihazda Türkçe ses yok.',
      'cal.pick.q': 'Benimle nasıl konuşmak istersin? Bir ses seç ya da sadece yazıyla devam et.',
      'cal.pick.text': 'Sadece yazı', 'cal.pick.listen': 'Dinle', 'cal.pick.stop': 'Durdur',
      'cal.pick.listenAria': '{v} sesinden örnek dinle', 'cal.pick.choose': 'Bu sesi seç',
      'cal.pick.note': 'Seçimini sonra ayarlar düğmesinden değiştirebilir, sesi üstteki düğmeyle açıp kapatabilirsin.',
      'cal.voiceBtn': 'Ses: {v}', 'cal.pick.done': 'Seçildi: {v}.', 'cal.pick.change': 'İstediğin zaman buradan değiştirebilirsin.',
      'cal.voiceTest': 'Ses açık. Ben CAL.', 'cal.tourDone': 'Tur bitti. Başka bir şey sormak ister misin?',

      'form.err.nameReq': 'Ad soyad zorunludur.',
      'form.err.nameLen': 'Ad soyad 2–60 karakter olmalıdır.',
      'form.err.nameChars': 'Yalnızca harf, boşluk ve - \' . karakterleri kullanın.',
      'form.err.emailReq': 'E-posta zorunludur.',
      'form.err.email': 'Geçerli bir e-posta adresi girin (örn. ad@alanadi.com).',
      'form.err.msgReq': 'Mesaj boş olamaz.',
      'form.err.msgLen': 'Mesaj en az {min} karakter olmalıdır ({n}/{min}).',
      'form.err.links': 'Mesajda en fazla 2 bağlantı olabilir.',
      'form.ok.name': 'Tamam.', 'form.ok.email': 'E-posta geçerli.', 'form.ok.message': 'Mesaj hazır.',
      'form.fix': 'Lütfen işaretli alanları düzeltin.',
      'form.tooFast': 'Biraz yavaş: form açıldıktan sonra birkaç saniye bekleyip tekrar deneyin.',
      'form.limit': 'Günde bir mesaj gönderilebiliyor ve bugünkü hak kullanıldı. Eklemek istediğin varsa mail at:',
      'form.full': 'Form bugünlük doldu. Bana doğrudan mail atabilirsin:',
      'form.sending': 'Gönderiliyor…',
      'form.fail': 'Gönderilemedi. Lütfen birazdan tekrar deneyin veya doğrudan e-posta gönderin:',
      'form.notConfigured': 'Mesaj servisi yapılandırılmamış. Lütfen doğrudan e-posta gönderin:',
      'form.doneName': 'Teşekkürler {name}, en kısa sürede dönüş yapacağım.',
      'form.err.consent': 'Formu göndermek için açık rıza onay kutusunu işaretleyin.',
      'form.ok.consent': 'Onay alındı.',
      'form.locked': 'Gönder düğmesi, açık rıza onay kutusu işaretlenene kadar kilitli.',
      'form.dodge1': 'Önce KVKK onay kutusu. Düğme beklemede.',
      'form.dodge2': 'Kaçıyorum: onay kutusunu işaretlemeden olmaz.',
      'form.dodge3': 'Onay yok, gönderim yok.',
      'form.dodge4': 'Bir tık yukarıda: açık rıza kutusu.',
      'form.guide.start': 'Birkaç alan eksik. Düğme seni sırayla oraya götürüyor.',
      'form.guide.name': 'Önce adını yaz, düğme burada bekliyor.',
      'form.guide.email': 'Şimdi e-posta adresin; dönüşü buraya yapacağım.',
      'form.guide.message': 'Son adım: mesajını yaz (en az 10 karakter).',
      'form.guide.done': 'Hepsi tamam. Düğme yerine döndü, gönderebilirsin.',

      'term.welcome1': 'CallahanOS 5.0 · Doğukan Özkan mühendislik portföyü',
      'term.welcome2': "Komutları görmek için 'help' yazın veya aşağıdaki çiplere tıklayın.",
      'term.notFound': "komut bulunamadı: {cmd}. 'help' yazarak listeyi görebilirsiniz.",
      'term.cleared': 'ekran temizlendi',
      'term.sim': '[SİMÜLASYON] Gerçek bir sisteme bağlanılmaz.',
      'term.lang': 'Dil değiştirildi: Türkçe'
    },
    en: {
      'upd.new': 'New', 'upd.pause': 'Pause preview', 'upd.resume': 'Play preview', 'pal.new': "What's New",
      'pal.home': 'Home', 'pal.exp': 'Experience & Internships', 'pal.proj': 'Projects', 'pal.skills': 'Skills Matrix',
      'pal.term': 'Terminal', 'pal.contact': 'Contact', 'pal.edu': 'Education & Certificates', 'pal.article': 'Article: From Cable to Code', 'pal.amiral': 'Amiral Defence live preview', 'pal.grid': 'GRID startup idea', 'pal.gridsim': 'GRID live simulation', 'pal.legal': 'KVKK, Privacy & Cookie Policy', 'pal.lang': 'Switch language: Türkçe',
      'pal.empty': 'No results', 'pal.g.nav': 'section', 'pal.g.page': 'page', 'pal.g.pref': 'setting', 'pal.g.ext': 'link',
      'lang.switched': 'Language: English',

      'method.hw.0': 'I read the wiring diagram, pin-out tables and technical documentation to map where the harness runs and which points are critical.',
      'method.net.0': 'I define the scope and inventory open services and assets with tools like Nmap to map the attack surface.',
      'method.hw.1': 'With continuity and signal measurements I observe where the line deviates from expected behaviour.',
      'method.net.1': 'I capture packets with Wireshark / tshark and look for anomalous behaviour in the protocol flow.',
      'method.hw.2': 'I verify insulation or crimp defects by measurement with hipot and pull tests; decisions are based on data, not guesses.',
      'method.net.2': 'I reproduce the finding in a controlled way with tools like Burp Suite and eliminate false positives.',
      'method.hw.3': 'I find the root cause (bad crimp, damaged insulation) and correct the process according to the IPC standard.',
      'method.net.3': 'I harden the configuration, apply the fix and report controls that prevent recurrence.',

      'flow.0': 'The ultrasonic sensor measures the distance to an obstacle from the echo time of a sound wave and continuously streams raw data to the microcontroller.',
      'flow.1': 'The microcontroller filters readings, classifies distance into danger levels and decides which alert to give. Software development is concentrated in this layer.',
      'flow.2': 'The decision is sent over Bluetooth to an earpiece as a voice alert, so the user learns the direction and proximity of the obstacle without seeing it.',

      'amiral.noShot': 'Screenshot to be added · js/data.js',
      'amiral.shot': 'Screenshot',

      'sensor.lock': 'LOCK', 'sensor.scan': 'SCAN',
      'sensor.listen': 'LISTENING', 'sensor.analyze': 'ANALYSING', 'sensor.respond': 'RESPONDING', 'sensor.unknown': 'UNKNOWN',
      'cal.ask': 'Ask CAL', 'cal.evidence': 'Show evidence', 'cal.terminal': 'Open the terminal', 'cal.contact': 'Contact', 'cal.prev': 'Back', 'cal.next': 'Next', 'cal.finish': 'Finish',
      'cal.listen': 'Listen', 'cal.stop': 'Stop', 'cal.listenAria': 'Listen to this answer', 'cal.stopAria': 'Stop reading aloud',
      'cal.voiceOn': 'Turn voice on', 'cal.voiceOff': 'Turn voice off', 'cal.noVoice': 'No English voice on this device.',
      'cal.pick.q': 'How would you like to talk with me? Pick a voice or continue with text only.',
      'cal.pick.text': 'Text only', 'cal.pick.listen': 'Listen', 'cal.pick.stop': 'Stop',
      'cal.pick.listenAria': 'Listen to a {v} sample', 'cal.pick.choose': 'Choose this voice',
      'cal.pick.note': 'You can change this later in settings, and turn voice on or off with the button above.',
      'cal.voiceBtn': 'Voice: {v}', 'cal.pick.done': 'Selected: {v}.', 'cal.pick.change': 'You can change it here any time.',
      'cal.voiceTest': "Voice on. I'm CAL.", 'cal.tourDone': 'Tour finished. Anything else you want to ask?',

      'form.err.nameReq': 'Full name is required.',
      'form.err.nameLen': 'Full name must be 2–60 characters.',
      'form.err.nameChars': "Use letters, spaces and - ' . only.",
      'form.err.emailReq': 'Email is required.',
      'form.err.email': 'Enter a valid email address (e.g. name@domain.com).',
      'form.err.msgReq': 'Message cannot be empty.',
      'form.err.msgLen': 'Message must be at least {min} characters ({n}/{min}).',
      'form.err.links': 'The message may contain at most 2 links.',
      'form.ok.name': 'Looks good.', 'form.ok.email': 'Email is valid.', 'form.ok.message': 'Message ready.',
      'form.fix': 'Please fix the highlighted fields.',
      'form.tooFast': 'Slow down a little: wait a few seconds after the page opens and try again.',
      'form.limit': 'You can send one message a day, and today\'s has been used. To add something, email me:',
      'form.full': 'The form is full for today. You can email me directly:',
      'form.sending': 'Sending…',
      'form.fail': 'Could not send. Please try again shortly or email me directly:',
      'form.notConfigured': 'The message service is not configured. Please email me directly:',
      'form.doneName': 'Thank you {name}, I will get back to you soon.',
      'form.err.consent': 'Please tick the explicit consent box to send the form.',
      'form.ok.consent': 'Consent received.',
      'form.locked': 'The send button stays locked until the explicit consent box is ticked.',
      'form.dodge1': 'Consent box first. The button is on standby.',
      'form.dodge2': 'Dodging: not without ticking the consent box.',
      'form.dodge3': 'No consent, no submission.',
      'form.dodge4': 'One click above: the consent box.',
      'form.guide.start': 'A few fields are missing. The button will lead you there one by one.',
      'form.guide.name': 'Start with your name, the button is waiting here.',
      'form.guide.email': 'Now your email, so I can get back to you.',
      'form.guide.message': 'Last step: write your message (at least 10 characters).',
      'form.guide.done': 'All set. The button is back, you can send now.',

      'term.welcome1': 'CallahanOS 5.0 · Doğukan Özkan engineering portfolio',
      'term.welcome2': "Type 'help' to list commands or click the chips below.",
      'term.notFound': "command not found: {cmd}. Type 'help' to see the list.",
      'term.cleared': 'screen cleared',
      'term.sim': '[SIMULATION] No real system is contacted.',
      'term.lang': 'Language switched: English'
    }
  };

  var lang = 'tr';
  try {
    var stored = localStorage.getItem(STORE_KEY);
    if (stored === 'tr' || stored === 'en') lang = stored;
  } catch (e) { /* depolama kapalı olabilir */ }

  function fmt(str, vars) {
    if (!vars) return str;
    return String(str).replace(/\{(\w+)\}/g, function (m, k) { return Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m; });
  }

  /** JS metni: önce seçili dil, sonra TR, en son anahtarın kendisi. */
  CX.t = function (key, vars) {
    var s = (STR[lang] && STR[lang][key]) || STR.tr[key] || EN[key] || key;
    return fmt(s, vars);
  };
  /** { tr, en } nesnesinden seçili dili döndürür. */
  CX.pick = function (obj) {
    if (obj === null || obj === undefined) return '';
    if (typeof obj === 'string') return obj;
    return obj[lang] || obj.tr || '';
  };

  /** EN karşılığı: ana sözlük, ardından sayfaya özel ek sözlük (örn. js/article.js → CX.EN_EXTRA). */
  function enFor(key) {
    if (EN[key] !== undefined) return EN[key];
    var extra = CX.EN_EXTRA;
    return extra && extra[key] !== undefined ? extra[key] : undefined;
  }

  function applyDom() {
    document.documentElement.lang = lang;
    CX.$$('[data-i18n]').forEach(function (el) {
      if (el.__trText === undefined) el.__trText = el.textContent;
      var key = el.getAttribute('data-i18n');
      var val = lang === 'en' ? enFor(key) : el.__trText;
      if (val === undefined) { if (window.console) console.warn('[i18n] eksik EN anahtarı:', key); val = el.__trText; }
      if (el.textContent !== val) el.textContent = val;
    });
    CX.$$('[data-i18n-attr]').forEach(function (el) {
      if (!el.__trAttr) el.__trAttr = {};
      el.getAttribute('data-i18n-attr').split(',').forEach(function (pair) {
        var parts = pair.split(':');
        var attr = (parts[0] || '').trim(); var key = (parts[1] || '').trim();
        if (!attr || !key) return;
        if (el.__trAttr[attr] === undefined) el.__trAttr[attr] = el.getAttribute(attr) || '';
        var en = enFor(key);
        var val = lang === 'en' ? (en !== undefined ? en : el.__trAttr[attr]) : el.__trAttr[attr];
        el.setAttribute(attr, val);
      });
    });
    CX.$$('[data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-lang') === lang ? 'true' : 'false'); });
  }

  function set(next, silent) {
    if (next !== 'tr' && next !== 'en') return;
    lang = next;
    try { localStorage.setItem(STORE_KEY, lang); } catch (e) { /* yoksay */ }
    applyDom();
    document.dispatchEvent(new CustomEvent('cx:lang', { detail: lang }));
    if (!silent && CX.toast) CX.toast(CX.t('lang.switched'));
  }

  CX.i18n = {
    get lang() { return lang; },
    set: set,
    toggle: function () { set(lang === 'tr' ? 'en' : 'tr'); },
    init: function () {
      applyDom();
      CX.$$('[data-lang]').forEach(function (b) {
        b.addEventListener('click', function () { if (b.getAttribute('data-lang') !== lang) set(b.getAttribute('data-lang')); });
      });
      // Diğer sekmede dil değişirse senkronize et
      window.addEventListener('storage', function (e) { if (e.key === STORE_KEY && e.newValue && e.newValue !== lang) set(e.newValue, true); });
    }
  };
})();
