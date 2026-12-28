/* ==========================================================
   CALLAHAN // grid-page.js — grid-projesi.html
   - Sayfanın İngilizce metni (TR metin HTML içindedir).
   - Fikir / Amaç / Nasıl Çalışır / Durum sayfaları arasında geçiş.
     Betik çalışmazsa dört sayfa da alt alta görünür.
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX = window.CX || {};
  CX.EN_EXTRA = {
    "gp.01": "On a marketplace",
    "gp.02": "On GRID",
    "gp.03": "Listing",
    "gp.04": "Exhibit",
    "gp.05": "Seller",
    "gp.06": "Garage (car owner)",
    "gp.07": "Price, mileage, trade-in",
    "gp.08": "Modification list, car story, score",
    "gp.09": "Featured listings",
    "gp.10": "Grid ranking: P1, P2, P3",
    "gp.11": "The Idea",
    "gp.12": "GRID is an idea for an online car show where cars are exhibited, not sold.",
    "gp.13": "Owners exhibit their car in their own garage with photos, modifications and its story. Visitors browse the exhibits and vote between two cars. The votes build rankings by neighbourhood, category and model.",
    "gp.14": "The name comes from the starting grid on a race track. It captures ranking and competition in a single word.",
    "gp.15": "Why an exhibit, not a listing?",
    "gp.16": "GRID home screen on a phone",
    "gp.17": "Purpose",
    "gp.18": "Purpose",
    "gp.19": "To give car owners a tidy showcase for their work and a fair place to compete.",
    "gp.20": "Make the work visible",
    "gp.21": "The work put into a car quickly disappears in a social media feed. GRID aims to give it a tidy, lasting page.",
    "gp.22": "Fair competition",
    "gp.23": "Cars are matched with rivals from the same model, category or area where possible. The goal is for the car people like to stand out, not the owner with the most followers.",
    "gp.24": "Familiar and simple",
    "gp.25": "A make, series, model and district, neighbourhood tree that is clear on the first visit and comfortable on a phone.",
    "gp.26": "Trust and privacy",
    "gp.27": "A plate-hiding tool, moderator approval before publishing and a report option on every exhibit.",
    "gp.28": "Start local",
    "gp.29": "Ankara is planned as the pilot region. The structure is built so other cities can be added later.",
    "gp.30": "The Idea",
    "gp.31": "How It Works",
    "gp.32": "How It Works",
    "gp.33": "Four steps, from opening an exhibit to the rankings.",
    "gp.34": "Open an exhibit",
    "gp.35": "Choose the car and area, add modifications and the story, then upload photos. The plate can be covered right on the photo.",
    "gp.36": "Moderator approval",
    "gp.37": "Every exhibit goes to review first. Once approved, it appears in the showcase and in votes.",
    "gp.38": "Head to Head",
    "gp.39": "Two cars appear side by side and the visitor taps the one they prefer. The result shows immediately as a percentage.",
    "gp.40": "Grid ranking",
    "gp.41": "Scores work like the ELO system in chess: beating a stronger rival earns more points.",
    "gp.42": "GRID Head to Head voting screen",
    "gp.43": "Purpose",
    "gp.44": "Status",
    "gp.45": "Status",
    "gp.46": "GRID is a startup idea. It is in development and not active yet.",
    "gp.47": "Built so far",
    "gp.48": "First version of the exhibit, voting and ranking pages",
    "gp.49": "Garage account and the flow for opening an exhibit",
    "gp.50": "Moderator panel",
    "gp.51": "Next",
    "gp.52": "Completing development and testing",
    "gp.53": "The Ankara pilot",
    "gp.54": "Weekly stages and a podium",
    "gp.55": "Later",
    "gp.56": "Other cities",
    "gp.57": "A mobile app",
    "gp.58": "How It Works",
    "gp.desc": "GRID: a startup idea in development for an online car show and car voting platform.",
    "gp.docTitle": "GRID · Startup Idea · Doğukan Özkan // callahan.exe",
    "gp.59": "The Idea",
    "gp.60": "Purpose",
    "gp.61": "How It Works",
    "gp.62": "Status",
    "gp.nav": "GRID project pages",
    "gp.63": "An online car show and car voting platform."
  };

  if (!CX.register) return;
  CX.register('grid-pages', function () {
    var root = CX.$('#gp');
    var nav = CX.$('#gp-nav');
    var pages = CX.$$('.gp-page');
    if (!root || !nav || !pages.length) return;

    function show(id, move) {
      var target = pages.filter(function (p) { return p.id === id; })[0] || pages[0];
      pages.forEach(function (p) { p.hidden = p !== target; });
      CX.$$('a', nav).forEach(function (a) {
        if (a.getAttribute('href') === '#' + target.id) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
      if (!move) return;
      nav.scrollIntoView({ block: 'start' });
      var h = CX.$('.sec-title', target);
      if (h) h.focus({ preventScroll: true });
    }
    function fromHash() { return location.hash.slice(1); }

    root.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      e.preventDefault();
      if (a.hash !== location.hash) history.pushState(null, '', a.hash);
      show(fromHash(), true);
    });
    window.addEventListener('popstate', function () { show(fromHash()); });
    show(fromHash());
  });
})();
