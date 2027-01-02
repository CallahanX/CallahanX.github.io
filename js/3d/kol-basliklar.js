/* ==========================================================================
   ROBOT KOL: simülasyonun kol başlıkları (window.KolBaslik)
   Kıskaç kitin kendi parçasıdır (kol-model.js). Buradakiler simülasyon için
   tasarlandı; hepsi aynı bileğe, kıskacın vida yerlerine takılır.
   Ölçü milimetre, merkez bilek ekseni: x ileri, y yukarı.
   ========================================================================== */
(function () {
  'use strict';
  const T = window.THREE, KM = window.KolModel; if (!T || !KM) return;
  const PI = Math.PI, V = (x, y, z) => new T.Vector3(x, y, z);

  function basliklar(A) {
    const Y = A.yardim, M = A.M, kirmizi = new T.MeshPhysicalMaterial({ color: 0xb5142a, roughness: .28, metalness: .55, clearcoat: .7, clearcoatRoughness: .15, envMapIntensity: 1.1 }), celik = new T.MeshStandardMaterial({ color: 0x8d959d, roughness: .34, metalness: 1, envMapIntensity: 1.2 }), koyu = new T.MeshStandardMaterial({ color: 0x23262b, roughness: .42, metalness: .85 }), bakir = new T.MeshStandardMaterial({ color: 0xb4622c, roughness: .32, metalness: 1 });
    const isik = (c, k) => new T.MeshStandardMaterial({ color: 0x050607, emissive: c, emissiveIntensity: k });
    const H = {};
    const mesh = (u, g, m) => { const q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = true; u.add(q); return q; };
    const sil = (r1, r2, h, n, x, y, z, e) => { const g = new T.CylinderGeometry(r1, r2, h, n || 24); if (e === 'x') g.rotateZ(-PI / 2); else if (e === 'z') g.rotateX(PI / 2); g.translate(x, y, z); return g; };
    const kt = (w, h, d, x, y, z) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
    const top = (l) => KM.birlestir(l);
    function yeni(ad) { const g = new T.Group(); g.name = 'baslik-' + ad; g.visible = false; A.uc.add(g); H[ad] = { ad: ad, g: g, uc: [40, 0] }; return H[ad]; }
    /** Hepsinin ortak bağlantı levhası: kıskacın dört vidasına oturur */
    function taban(g, on) {
      const s = KM.cokgen([[-20, -14.4, 4], [on || 14, -14.4, 4], [on || 14, 14.4, 4], [-20, 14.4, 4]]); [[11, 10.2], [11, -10.2], [-15.5, 10.2], [-15.5, -10.2]].forEach((v) => s.holes.push(KM.daire(v[0], -v[1], 1.5)));
      const a = KM.kes(s), b = a.clone(); KM.yatir(a); a.translate(0, 3.6, 0); KM.yatir(b); b.translate(0, -1.9, 0); mesh(g, top([a, b]), M.pleksi);
      mesh(g, top([[11, 10.2], [11, -10.2], [-15.5, 10.2], [-15.5, -10.2]].map((v) => sil(2.8, 2.8, 2.2, 18, v[0], 7.7, v[1])).concat([[11, 10.2], [11, -10.2], [-15.5, 10.2], [-15.5, -10.2]].map((v) => sil(1.5, 1.5, 9, 10, v[0], 2, v[1])))), M.metal);
    }

    H.kiskac = { ad: 'kiskac', g: A.G.kiskac, uc: [57, -3.5] };

    { /* BALYOZ: servo ile inip kalkan çelik kafa */
      const h = yeni('balyoz'), g = h.g; taban(g, 20); mesh(g, top([kt(20, 9, 3, 16, 11, 11), kt(20, 9, 3, 16, 11, -11)]), M.pleksi); mesh(g, sil(2, 2, 32, 16, 20, 12, 0, 'z'), M.metal); mesh(g, sil(3.4, 3.4, 2.4, 6, 20, 12, 15, 'z'), M.metal);
      const s = h.sap = new T.Group(); s.position.set(20, 12, 0); g.add(s);                 // +x sap yönü
      mesh(s, top([kt(54, 6.4, 3, 25, 0, 6), kt(54, 6.4, 3, 25, 0, -6)]), M.pleksi); mesh(s, top([sil(1.5, 1.5, 15, 12, 16, 0, 0, 'z'), sil(1.5, 1.5, 15, 12, 36, 0, 0, 'z'), sil(6, 6, 9, 20, 0, 0, 0, 'z')]), M.metal);
      const k = new T.CylinderGeometry(12.5, 12.5, 30, 8); k.rotateY(PI / 8); k.translate(58, -1, 0); mesh(s, k, koyu);
      const ag = new T.CylinderGeometry(12.5, 15.5, 8, 8); ag.rotateY(PI / 8); ag.translate(58, -20, 0); mesh(s, ag, celik); const ar = new T.CylinderGeometry(15.5, 12.5, 6, 8); ar.rotateY(PI / 8); ar.translate(58, 17, 0); mesh(s, ar, celik);
      mesh(s, top([-8, 6].map((y) => { const q = new T.CylinderGeometry(13, 13, 3.4, 8); q.rotateY(PI / 8); q.translate(58, y, 0); return q; })), kirmizi);
      h.uc = [78, -12]; h.kalk = .95; s.rotation.z = h.kalk;
    }
    { /* GÜLLE: vinç makarası, zincir ve çelik top. Zincir ile top simülasyonda çizilir */
      const h = yeni('gulle'), g = h.g; taban(g, 34);
      mesh(g, top([kt(26, 15, 3, 24, -8, 8), kt(26, 15, 3, 24, -8, -8)]), M.pleksi); h.makara = mesh(g, top([sil(7, 7, 9, 28, 0, 0, 0, 'z'), sil(9.5, 9.5, 1.6, 28, 0, 0, 4.4, 'z'), sil(9.5, 9.5, 1.6, 28, 0, 0, -4.4, 'z')]), kirmizi); h.makara.position.set(26, -9, 0); mesh(g, sil(1.8, 1.8, 22, 12, 26, -9, 0, 'z'), M.metal); h.uc = [26, -16];
    }
    { /* TESTERE: tungsten uçlu daire bıçak */
      const h = yeni('testere'), g = h.g; taban(g, 30);
      const kol = KM.cokgen([[6, 12, 3], [6, -4, 3], [44, -20, 6], [56, -14, 6], [30, 12, 5]]), a = KM.kes(kol), b = a.clone(); a.translate(0, 0, 7); b.translate(0, 0, -10); mesh(g, top([a, b]), M.pleksi);
      const r = 27, n = 30, s = new T.Shape(); for (let i = 0; i < n; i++) { const t = i / n * PI * 2, d = PI * 2 / n, p = (q, e) => [Math.cos(t + e) * q, Math.sin(t + e) * q], w = [p(r - 3.2, 0), p(r, d * .12), p(r - .4, d * .42), p(r - 4.2, d * .62)]; w.forEach((q, j) => i || j ? s.lineTo(q[0], q[1]) : s.moveTo(q[0], q[1])); } s.closePath(); s.holes.push(KM.daire(0, 0, 3)); for (let i = 0; i < 5; i++) { const t = i / 5 * PI * 2; s.holes.push(KM.daire(Math.cos(t) * 15, Math.sin(t) * 15, 3.2)); }
      const d = h.bicak = new T.Group(); d.position.set(48, -14, 0); g.add(d); const bg = new T.ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: true, bevelThickness: .25, bevelSize: .25, bevelOffset: -.25, bevelSegments: 1, curveSegments: 10 }); bg.translate(0, 0, -.55); mesh(d, bg, celik); mesh(d, top([sil(8, 8, 4, 28, 0, 0, 0, 'z'), sil(3.2, 3.2, 14, 6, 0, 0, 0, 'z')]), kirmizi);
      mesh(g, sil(9, 9, 18, 26, 48, -14, 19, 'z'), koyu); mesh(g, top([sil(9.4, 9.4, 2, 26, 48, -14, 13, 'z'), sil(9.4, 9.4, 2, 26, 48, -14, 26, 'z')]), kirmizi);
      const ko = new T.Shape(); ko.absarc(48, -14, 31, PI * .28, PI * .98, false); ko.absarc(48, -14, 23, PI * .98, PI * .28, true); const kg = KM.kes(ko, 9, 30); kg.translate(0, 0, -4.5); mesh(g, kg, M.pleksi); h.uc = [56, -37]; h.r = 27;
    }
    /** Her yöne dönebilen iki eksenli kafa: lazer ve roket kullanır */
    function kafa(g, x, y) { const t = new T.Group(); t.position.set(x, y, 0); g.add(t); const q = new T.Group(); t.add(q); mesh(g, sil(9, 11, 5, 28, x, y - 9.5, 0), koyu); mesh(t, top([kt(13, 15, 2.6, 0, 1, 11.5), kt(13, 15, 2.6, 0, 1, -11.5), kt(13, 2.6, 24, 0, -6.6, 0)]), M.pleksi); mesh(t, sil(2, 2, 28, 14, 0, 2, 0, 'z'), M.metal); q.position.y = 2; return { pan: t, egim: q }; }
    { /* LAZER: soğutmalı gövde, toplayıcı mercek */
      const h = yeni('lazer'), g = h.g; taban(g, 30); const k = h.kafa = kafa(g, 18, 21), q = k.egim;
      mesh(q, sil(8.6, 8.6, 34, 30, 6, 0, 0, 'x'), koyu); const f = []; for (let i = 0; i < 7; i++) f.push(sil(10.2, 10.2, 1.2, 30, -9 + i * 3.1, 0, 0, 'x')); mesh(q, top(f), celik); mesh(q, top([sil(9.6, 9.6, 4, 30, 17, 0, 0, 'x'), sil(6.2, 9, 6, 30, 26, 0, 0, 'x')]), kirmizi);
      h.mercek = mesh(q, sil(5.2, 5.2, .8, 26, 29.3, 0, 0, 'x'), isik(0xff2338, 1.2)); h.halka = mesh(q, new T.TorusGeometry(9.1, .55, 8, 40).rotateY(PI / 2).translate(13.5, 0, 0), isik(0xff2338, 1.6)); h.agiz = V(30, 0, 0); h.uc = [18, 21]; h.nisan = true;
    }
    { /* ROKET: dörtlü fırlatıcı */
      const h = yeni('roket'), g = h.g; taban(g, 30); const k = h.kafa = kafa(g, 18, 21), q = k.egim; h.tup = [];
      const yer = [[4.9, 4.9], [4.9, -4.9], [-4.9, 4.9], [-4.9, -4.9]]; const s = KM.kutuS(-10, -9.6, 10, 9.6, 3); yer.forEach((n) => s.holes.push(KM.daire(n[1], n[0], 3.9))); const gv = KM.kes(s, 34, 18); gv.rotateY(PI / 2); gv.translate(-13, 0, 0); mesh(q, gv, koyu);
      mesh(q, top([-9, 17].map((x) => { const u = KM.kutuS(-10.7, -10.3, 10.7, 10.3, 3.4); yer.forEach((n) => u.holes.push(KM.daire(n[1], n[0], 3.9))); const e = KM.kes(u, 3, 14); e.rotateY(PI / 2); e.translate(x, 0, 0); return e; })), kirmizi);
      yer.forEach((n) => { const r = new T.Group(); r.position.set(6, n[0], n[1]); q.add(r); mesh(r, sil(3.1, 3.1, 24, 16, 0, 0, 0, 'x'), M.beyaz); const b = new T.ConeGeometry(3.1, 8, 16); b.rotateZ(-PI / 2); b.translate(16, 0, 0); mesh(r, b, kirmizi); h.tup.push(r); });
      h.agiz = V(24, 0, 0); h.uc = [18, 21]; h.nisan = true;
    }
    { /* MIKNATIS: bakır sargılı elektromıknatıs */
      const h = yeni('miknatis'), g = h.g; taban(g, 34); mesh(g, sil(3, 3, 16, 16, 26, -8, 0), M.metal); mesh(g, sil(7, 16, 7, 34, 26, -17, 0), koyu); mesh(g, sil(20, 20, 5, 44, 26, -22.5, 0), koyu);
      const s = []; for (let i = 0; i < 5; i++) s.push(new T.TorusGeometry(17.6, 1.15, 8, 46).rotateX(PI / 2).translate(26, -26.4 - i * 2.1, 0)); mesh(g, top(s), bakir); mesh(g, sil(20, 20, 3.4, 44, 26, -37.4, 0), celik); mesh(g, sil(9, 9, 12, 30, 26, -31, 0), koyu);
      h.halka = mesh(g, new T.TorusGeometry(20.2, .7, 8, 54).rotateX(PI / 2).translate(26, -37.4, 0), isik(0x22d3ee, .5)); h.uc = [26, -40];
    }
    /** Başlık değiştirir */
    H.tak = function (ad) { Object.keys(H).forEach((k) => { if (H[k].g) H[k].g.visible = k === ad; }); H.takili = H[ad]; return H[ad]; };
    H.tak('kiskac'); return H;
  }
  window.KolBaslik = basliklar;
})();
