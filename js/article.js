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
    "art.p1": "Hardware and software are usually seen as two completely separate fields. In the field, that is not how things work. Especially in the defence industry and critical systems, whether your code runs flawlessly depends on the soundness of the circuit it runs on. Code written without understanding the signal paths on the board, the chance of interference or the quality of the solder joints may work on the desk, but it will inevitably get stuck somewhere in the field.",
    "art.p2": "My technical background was built precisely on this physical side. I am combining the education I received in the Electrical-Electronics and Communication Technologies department at Ostim Şehit Alper Zor Vocational and Technical High School with my current studies in Computer Programming at OSTİM Technical University and my cyber security work in the Türkiye Cyber Homeland Programme. Following the current through a cable and inspecting data packets on a network actually rest on the same logic.",
    "art.h1": "What Standards Teach You on the Production Floor",
    "art.p3": "The circuit knowledge you learn at school takes on a very different shape once you step onto the production line. The internships I did at two different companies in the defence and electronics sector during high school taught me to look at systems as a whole rather than as a single part.",
    "art.p4": "During my internship at UDEA Electronics I saw how a large production line operates and the role automation plays in board manufacturing. I worked on automated PCB test lines running with collaborative robot arms and machine vision cameras. Moving multi-panel boards to test stations without human touch and sorting good from faulty units is not just mechanical work; there is serious control software behind it. This is where I first experienced corporate workflows, reading technical documentation and taking responsibility within a team.",
    "art.p5": "My internship at CS Defence & Aerospace was where I met the defence industry's zero-tolerance way of working. Every part used in defence systems has to withstand harsh conditions. During this time I took part in producing wire harnesses and inter-unit and inter-system data, power, fibre and RF cables to IPC/WHMA-A-620 standards. In ESD-protected areas I hand-placed and soldered sensitive components onto boards according to IPC-A-610 criteria. On the floor I saw why fully automatic wire stripping and cutting machines, DMC crimping tools, solder inspection under the microscope, pull testers and high-voltage insulation (Hipot) tests are essential for system reliability.",
    "art.p6": "Finishing work on time in the area assigned to me, reading technical drawings correctly and reporting completed work without postponing it shaped my working habits. The care I take when writing code today comes from having seen that a single solder defect under the microscope can bring an entire system to a halt.",
    "art.h2": "A Software Journey That Started with Arduino",
    "art.p7": "My interest in electricity and hardware never faded. What really drew me to software was the desire to give the circuits we built the ability to make decisions on their own. The smart home systems, robot arms and robot cars my friends and I built with Arduino in high school were the first steps of that transition.",
    "art.p8": "At first, writing code and using a development environment intimidated me. But the moment I saw a few lines I had written read data from a sensor and move a motor, my perspective changed. My high school teacher Mustafa Karakaş guiding me towards software and supporting me along the way meant a great deal. I realised then that if we could control a physical system with a basic board like Arduino, I could do much bigger things in computer science and software. That was the clearest reason I chose Computer Programming at university.",
    "art.h3": "Cyber Security and Step-by-Step Vulnerability Analysis",
    "art.p9": "As I progressed in software, I realised that simply building a system is not enough; you have to know how it looks from the outside and where it might be exposed. The training I received in the Türkiye Cyber Homeland Programme and my own practice brought structure to my work in this area.",
    "art.p10": "What draws me in most in cyber security is finding, step by step, how a system becomes exposed. Rather than running ready-made tools by rote, I try to understand how the system works. I start by identifying the target's externally exposed services, network structure and running technologies. Monitoring network traffic from the Linux terminal, I examine how packets flow and where there is missing encryption or a protocol flaw. After verifying a configuration error or software vulnerability, I work on how to close it at the system level.",
    "art.p11": "This is exactly where an electronics background pays off. The path I used to follow when hunting for a short circuit or signal loss in a complex wire harness or a multi-layer circuit is the same path I follow today when looking for a vulnerability in a network. Break the system into parts, follow the data flow and find where the problem is. Having seen the physical structure at the very bottom of the OSI layers in the field helps me grasp network security and system administration at the upper layers much faster.",
    "art.h4": "Well-Rounded Growth and a Defence Industry Goal",
    "art.p12": "Boxing myself into a single field or a narrow mould does not fit the way I work. Today there is a growing need for people who know the physical limits of hardware, master production standards and can also develop secure software.",
    "art.p13": "Both during my internships and in project work with friends at university, I learned first-hand how, alongside technical knowledge, team communication, the right division of tasks and managing the process keep the work standing. I see every new project and every new course as an opportunity to add a new skill.",
    "art.p14": "By combining the field experience I gained at vocational high school with my university software education and cyber security knowledge, I want to take part in projects that contribute to our country's defence industry. I will keep developing this cable-to-code foundation by adding something new to it every day.",
    "art.title": "From Cable to Code: The Software Power of an Electrical-Electronics Background",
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
