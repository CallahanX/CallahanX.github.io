/* ==========================================================
   CALLAHAN // article.js — makale.html
   - Makalenin İngilizce metni (TR metin HTML içindedir).
     Makaleyi güncellemek için makale.html'deki paragrafları ve
     buradaki aynı anahtarlı EN karşılıklarını düzenleyin.
   - Okuma ilerleme çubuğu (rAF ile, yalnızca kaydırmada çalışır).
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX = window.CX || {};
  CX.EN_EXTRA = {
    "art.p1": "A few lines of Arduino code I wrote in high school read data from a sensor and moved a motor. Until that moment, both writing code and using a development environment intimidated me. Seeing the motor move changed how I looked at software.",
    "art.p2": "At the time, I was studying Electrical-Electronics and Communication Technologies at Ostim Şehit Alper Zor Vocational and Technical High School. Now I study Computer Programming at OSTİM Technical University and work on cyber security in the Türkiye Cyber Homeland Programme.",
    "art.h1": "What I saw during my internships",
    "art.p3": "I did internships at two companies during high school.",
    "art.p4": "At UDEA Electronics, I worked on automated PCB test lines with collaborative robot arms and machine vision cameras. Multi-panel boards moved to test stations untouched, separating good units from faulty ones. From the outside it looks mechanical, but there is serious control software behind it. That was also where I first learned to read technical documentation and take responsibility in a team.",
    "art.p5": "At CS Defence & Aerospace, I worked on producing wire harnesses to IPC/WHMA-A-620 standards, making inter-unit and inter-system data, power, fibre and RF cables. In an ESD-protected area I hand-placed and soldered sensitive components to IPC-A-610 criteria. That was where I got to know wire cutting and stripping machines, DMC crimping tools, pull testing and high-voltage insulation (Hipot) testing.",
    "art.p6": "A part going into a defence system has no margin for error. A single solder defect under the microscope can stop the whole system. That is why I am careful when writing code today. Reading technical drawings properly, finishing work on time and not putting off reports are also habits from those days.",
    "art.h2": "Why software",
    "art.p7": "In high school, my friends and I built smart home systems, robot arms and robot cars using Arduino. I wanted the circuits we made to make decisions on their own, and the way to do that was writing code. My teacher Mustafa Karakaş guided me towards software and supported me. That is why I chose Computer Programming.",
    "art.h3": "Cyber security",
    "art.p8": "As I progressed in software, I started wondering how a system I built looked from the outside. My favourite part is finding step by step how a system exposes a flaw. I don't like running ready-made tools by rote; I try to understand how the system works first.",
    "art.p9": "I start by looking at externally exposed services, network structure and the technologies in use. Then I watch traffic from the Linux terminal to look for missing encryption or protocol flaws. If I find an issue, I verify it first and then work on how to close it.",
    "art.p10": "My electronics habit helps me most here. When hunting for a short circuit in a wire harness, I would break the system into parts, trace the signal and find where it broke. I do the same on a network, except this time I am tracing packets. Having held the lowest layer of OSI in my hands helped me grasp the upper layers faster.",
    "art.h4": "What comes next",
    "art.p11": "I want to take part in defence industry projects where I can use my electronics background, software education and cyber security work together.",
    "art.title": "From Cable to Code: How I Moved from Electronics to Software",
    "art.docTitle": "From Cable to Code · Doğukan Özkan // callahan.exe",
    "art.desc": "From Cable to Code: an article on what an electrical-electronics background brings to software and cyber security."
  };

  if (!CX.register) return;
  CX.register('read-progress', function () {
    var bar = CX.$('#read-progress');
    var body = CX.$('#article-body');
    if (!bar || !body) return;
    var ticking = false;
    function update() {
      ticking = false;
      var r = body.getBoundingClientRect();
      var total = r.height - window.innerHeight * 0.6;
      var p = total > 0 ? Math.min(Math.max((window.innerHeight * 0.4 - r.top) / total, 0), 1) : 1;
      bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    }
    window.addEventListener('scroll', function () { if (!ticking && CX.pageVisible) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    update();
  });
})();
