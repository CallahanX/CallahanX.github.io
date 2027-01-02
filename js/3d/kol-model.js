/* ==========================================================================
   ROBOT KOL: 3D model (window.KolModel)
   - Ölçü birimi milimetre. Ölçüler kitin ürün fotoğrafından çıkarıldı: kamera
     açısı, tablanın kenarları ve 20 mm'lik ayak vidalarından hesaplandı, model
     fotoğrafın üstüne oturtularak düzeltildi.
   - Eksenler: x ileri (kıskaç yönü), y yukarı, z kolun sağı. y = 0 tablanın üst yüzü.
   - Kol iki paralelkenardan oluşur: biri ön kolu uzaktaki servoya bağlar, öteki
     kıskacı yere paralel tutar. Parçalar bu yüzden açıyla değil, mafsal
     noktalarıyla yerleştirilir (poz()).
   ========================================================================== */
(function () {
  'use strict';
  const T = window.THREE;
  if (!T) return;
  const V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI, rad = Math.PI / 180;

  /* ---------- Ölçüler (mm) ---------- */
  const O = {
    PL: 3,                         // pleksi kalınlığı
    D: [5.5, 0],                   // taban servosunun mili (dönme ekseni): x, z
    S: [17, 53.4],                 // omuz ekseni: x, y
    K1: 80,                        // omuz - dirsek
    K2: 86,                        // dirsek - bilek
    A: [-42, 14],                  // üçgen parçanın arka deliği (dirseğe göre)
    B: [11.8, 17.6],               // üçgen parçanın üst deliği (dirseğe göre)
    R: 44.5,                       // ön kolun dirsekten geriye uzantısı
    C: 9                           // kolun orta düzlemi (z)
  };

  /* ---------- Çizim yardımcıları ---------- */
  const daire = (x, y, r) => { const p = new T.Path(); p.absarc(x, y, r, 0, PI * 2, true); return p; };
  const dik = (x0, y0, x1, y1) => { const p = new T.Path(); p.moveTo(x0, y0); p.lineTo(x0, y1); p.lineTo(x1, y1); p.lineTo(x1, y0); p.closePath(); return p; };
  /** Köşeleri yuvarlatılmış çokgen. n: [x, y, yarıçap] */
  function cokgen(n, P) {
    const s = P || new T.Shape(), L = n.length;
    for (let i = 0; i < L; i++) {
      const a = n[(i + L - 1) % L], b = n[i], c = n[(i + 1) % L], r = b[2] || 0;
      const u = new T.Vector2(a[0] - b[0], a[1] - b[1]), w = new T.Vector2(c[0] - b[0], c[1] - b[1]), lu = u.length(), lw = w.length();
      u.divideScalar(lu); w.divideScalar(lw);
      const yar = Math.acos(T.MathUtils.clamp(u.dot(w), -1, 1)) / 2, t = Math.min(r / Math.tan(yar), lu * .499, lw * .499);
      const p = [b[0] + u.x * t, b[1] + u.y * t], q = [b[0] + w.x * t, b[1] + w.y * t];
      if (i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]);
      if (r) s.quadraticCurveTo(b[0], b[1], q[0], q[1]);
    }
    s.closePath();
    return s;
  }
  const kutuS = (x0, y0, x1, y1, r) => cokgen([[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]]);
  /** İki ucu yuvarlak çubuk: (0,0) - (L,0) */
  function cubuk(L, g, delik) {
    const s = new T.Shape(); s.absarc(0, 0, g, PI / 2, PI * 1.5, false); s.lineTo(L, -g); s.absarc(L, 0, g, -PI / 2, PI / 2, false); s.lineTo(0, g);
    (delik || [[0, 0], [L, 0]]).forEach((d) => s.holes.push(daire(d[0], d[1], 1.6)));
    return s;
  }
  /** Şekli 3 mm pleksi gibi keser; kenarlarda lazer kesiminin ince pahı kalır. */
  function kes(s, kal, seg) {
    const b = .16;
    const g = new T.ExtrudeGeometry(s, { depth: (kal || O.PL) - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: seg || 14 });
    g.translate(0, 0, b); return g;
  }
  const yatir = (g) => g.rotateX(-PI / 2);   // dik çizilen parçayı yatırır: şekildeki y = -z

  /** Aynı malzemedeki geometrileri tek çizim çağrısında toplar. */
  function birlestir(liste) {
    let n = 0, ni = 0; liste.forEach((g) => { n += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
    const p = new Float32Array(n * 3), nr = new Float32Array(n * 3), uv = new Float32Array(n * 2), ix = new Uint32Array(ni); let v = 0, k = 0;
    liste.forEach((g) => {
      const c = g.attributes.position.count; p.set(g.attributes.position.array, v * 3); nr.set(g.attributes.normal.array, v * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, v * 2);
      if (g.index) for (let i = 0; i < g.index.count; i++) ix[k++] = g.index.array[i] + v; else for (let i = 0; i < c; i++) ix[k++] = i + v;
      v += c; g.dispose();
    });
    const o = new T.BufferGeometry(); o.setAttribute('position', new T.BufferAttribute(p, 3)); o.setAttribute('normal', new T.BufferAttribute(nr, 3)); o.setAttribute('uv', new T.BufferAttribute(uv, 2)); o.setIndex(new T.BufferAttribute(ix, 1));
    return o;
  }

  /* ---------- Malzemeler ---------- */
  function malzemeler() {
    const pl = (c, r) => new T.MeshPhysicalMaterial({ color: c, roughness: r, metalness: 0, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.25, specularIntensity: 1 });
    return {
      pleksi: pl(0x08090b, .12),
      metal: new T.MeshStandardMaterial({ color: 0xc9d2da, roughness: .24, metalness: 1, envMapIntensity: 1.35 }),
      metalK: new T.MeshStandardMaterial({ color: 0x3b4046, roughness: .5, metalness: .9 }),
      mavi: new T.MeshPhysicalMaterial({ color: 0x0d3fd6, roughness: .16, metalness: 0, clearcoat: .8, clearcoatRoughness: .08, transparent: true, opacity: .9, emissive: 0x061f86, emissiveIntensity: .55 }),
      beyaz: new T.MeshStandardMaterial({ color: 0xe9ebee, roughness: .42 }),
      siyah: new T.MeshStandardMaterial({ color: 0x101114, roughness: .55 }),
      altin: new T.MeshStandardMaterial({ color: 0xd8a848, roughness: .3, metalness: 1 })
    };
  }

  function etiketDoku() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 176; const g = c.getContext('2d');
    g.fillStyle = '#0b0c0d'; g.fillRect(0, 0, 256, 176); g.fillStyle = '#d9c26a'; g.textAlign = 'center';
    g.font = 'italic 700 44px Georgia, serif'; g.fillText('Tower Pro', 128, 62);
    g.font = '600 25px Arial, sans-serif'; g.fillText('Micro Servo', 128, 104); g.font = '700 34px Arial, sans-serif'; g.fillText('9g  SG90', 128, 146);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }

  /* ---------- Kurucu ---------- */
  function KolModel(sec) {
    sec = sec || {};
    const M = malzemeler(), kok = new T.Group(), parca = {}, pano = {}; kok.name = 'robot-kol';
    const etiket = new T.MeshStandardMaterial({ map: etiketDoku(), roughness: .35 });
    const adet = { vida: {}, somun: 0, pleksi: 0, servo: 0 };

    /* her hareketli grup, kendi parçalarını malzemeye göre biriktirir */
    const G = {};
    const grup = (ad, ust) => { const g = new T.Group(); g.name = ad; (ust || kok).add(g); G[ad] = g; g.kova = {}; return g; };
    /** id: parça listesindeki adı; seçince yalnız o parçalar parlar */
    function koy(g, geo, mal, id) { const k = mal + '|' + (id || 'pleksi'); (g.kova[k] = g.kova[k] || []).push(geo); return geo; }
    function kapat(g) {
      Object.keys(g.kova).forEach((k) => {
        const [mal, id] = k.split('|'), m = new T.Mesh(birlestir(g.kova[k]), M[mal]); m.castShadow = m.receiveShadow = true; m.userData.parca = id; g.add(m);
        (parca[id] = parca[id] || []).push(m);
      });
      g.kova = {};
    }

    /* --- bağlantı elemanları --- */
    function yerlestir(geo, p, yon) {           // geo +y boyunca çizilir; yon'a çevrilir
      const q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), yon); geo.applyQuaternion(q); geo.translate(p.x, p.y, p.z); return geo;
    }
    const yZ = V(0, 0, 1), yz = V(0, 0, -1), yY = V(0, 1, 0), yy = V(0, -1, 0), yX = V(1, 0, 0), yx = V(-1, 0, 0);
    let donus = 0;
    /** M3 yıldız başlı silindirik vida. p: başın oturduğu yüzey, yon: başın baktığı taraf */
    function vida(g, p, yon, boy, sayma) {
      const P = [], a = (donus += 1.13);
      const ust = new T.Shape(); ust.absarc(0, 0, 2.55, 0, PI * 2, false); const w = .42, l = 1.55, h = new T.Path();
      [[w, w], [w, l], [-w, l], [-w, w], [-l, w], [-l, -w], [-w, -w], [-w, -l], [w, -l], [w, -w], [l, -w], [l, w]].forEach((n, i) => i ? h.lineTo(n[0], n[1]) : h.moveTo(n[0], n[1])); h.closePath(); ust.holes.push(h);
      const bas = new T.ExtrudeGeometry(ust, { depth: .75, bevelEnabled: true, bevelThickness: .35, bevelSize: .35, bevelOffset: -.05, bevelSegments: 2, curveSegments: 16 }); bas.translate(0, 0, 1.05); yatir(bas); bas.rotateY(a); P.push(nonIndex(bas));
      const alt = new T.CylinderGeometry(2.85, 2.85, 1.25, 22); alt.translate(0, .62, 0); P.push(alt);
      const govde = new T.CylinderGeometry(1.45, 1.45, boy, 12); govde.translate(0, -boy / 2, 0); P.push(govde);
      P.forEach((x) => koy(g, yerlestir(x, p, yon), 'metal', 'vida'));
      if (!sayma) adet.vida[boy] = (adet.vida[boy] || 0) + 1;
    }
    function nonIndex(g) { return g; }
    function somun(g, p, yon) { const s = new T.CylinderGeometry(3.15, 3.15, 2.4, 6); s.translate(0, 1.2, 0); koy(g, yerlestir(s, p, yon), 'metal', 'somun'); adet.somun++; }
    function pul(g, p, yon, r, kal) { const s = new T.CylinderGeometry(r || 3.6, r || 3.6, kal || O.PL, 22); s.translate(0, (kal || O.PL) / 2, 0); koy(g, yerlestir(s, p, yon), 'pleksi'); adet.pleksi++; }
    function pleksi(g, geo, sayma) { if (!sayma) adet.pleksi++; return koy(g, geo, 'pleksi'); }

    /* --- SG90 servo: mil (0,0) ekseninde +y'ye bakar, gövde -x'e uzanır, altı y = 0 --- */
    function servo(ust, ad) {
      const g = grup('servo-' + ad, ust), x0 = -16.9, x1 = 5.8, w = 6; adet.servo++;
      const gv = kes(kutuS(x0, -w, x1, w, .9), 15.7, 4); yatir(gv); koy(g, gv, 'mavi', 'servo');
      const ustK = kes(kutuS(x0, -w, x1, w, .9), 6.6, 4); yatir(ustK); ustK.translate(0, 16.1, 0); koy(g, ustK, 'mavi', 'servo');
      const kul = kutuS(-21.7, -w, 10.6, w, .8); kul.holes.push(daire(-19.4, 0, 1), daire(8.3, 0, 1)); const ku = kes(kul, 2.5, 6); yatir(ku); ku.translate(0, 15.9, 0); koy(g, ku, 'mavi', 'servo');
      const b1 = new T.CylinderGeometry(5.8, 5.8, 4, 26); b1.translate(0, 24.7, 0); koy(g, b1, 'mavi', 'servo'); const b2 = new T.CylinderGeometry(2.7, 2.7, 4, 16); b2.translate(-6.4, 24.7, 0); koy(g, b2, 'mavi', 'servo');
      const ml = new T.CylinderGeometry(2.3, 2.3, 3.2, 20); ml.translate(0, 28.2, 0); koy(g, ml, 'beyaz', 'servo');
      // içteki kart ve motor, saydam gövdeden belli belirsiz görünür
      const mo = new T.CylinderGeometry(4.6, 4.6, 12, 18); mo.rotateZ(PI / 2); mo.translate(-9, 6.2, 0); koy(g, mo, 'metalK', 'servo');
      [[x0 + 1.5, 4.4], [x0 + 1.5, -4.4], [x1 - 1.5, 4.4], [x1 - 1.5, -4.4]].forEach((n) => { const s = new T.CylinderGeometry(.85, .85, .3, 10); s.translate(n[0], -.02, n[1]); koy(g, s, 'metal', 'servo'); });
      [-1, 1].forEach((y) => { const e = new T.PlaneGeometry(18.6, 12.4); if (y < 0) e.rotateY(PI); e.translate(-5.6, 8.1, y * (w + .06)); const m = new T.Mesh(e, etiket); m.userData.parca = 'servo'; g.add(m); });
      kapat(g); g.cikis = V(x1, 3.2, 0); return g;
    }
    /** Servo başlığı (beyaz plastik kol) */
    function baslik(g, p, yon, aci, uzun) {
      const s = new T.CylinderGeometry(3.4, 3.4, 3.6, 20); s.translate(0, 1.8, 0); const k = kes(cubuk(uzun || 15, 2.2, []), 1.4, 8); yatir(k); k.translate(0, .1, 0); k.rotateY(aci || 0);
      koy(g, yerlestir(s, p, yon), 'beyaz', 'servo'); koy(g, yerlestir(k, p, yon), 'beyaz', 'servo');
    }

    const P = O.PL, C = O.C, S = O.S;
    const acilar = { taban: 0, omuz: 0, dirsek: 0, kiskac: 0 };
    /* ================= TABLA (sabit) ================= */
    const tb = grup('tabla');
    const ts = kutuS(-102.3, -51.2, 43.3, 48.7, 11);
    ts.holes.push(cokgen([[.6, 37, 3.2], [-36.4, 0, 3.2], [.6, -37, 3.2], [37.6, 0, 3.2]], new T.Path()));
    const ayak = [[22.4, 23.2], [-22.4, 23.2], [22.4, -23.2], [-22.4, -23.2]], uno = [[-92.7, -17.5], [-44.4, -16.2], [-87.6, 34.6], [-59.7, 34.6]];
    ayak.concat(uno).forEach((n) => ts.holes.push(daire(n[0], -n[1], 1.65)));
    const tg = kes(ts, P, 16); yatir(tg); tg.translate(0, -P, 0); pleksi(tb, tg);
    const sp = kutuS(-27, -27, 27, 27, 6.5); sp.holes.push(dik(O.D[0] - 17.1, -6.2, O.D[0] + 6, 6.2)); ayak.forEach((n) => sp.holes.push(daire(n[0], -n[1], 1.5)));
    const sg = kes(sp); yatir(sg); sg.translate(0, 14, 0); pleksi(tb, sg);
    const yk = kutuS(-25, -11, 19, 11, 3); yk.holes.push(dik(O.D[0] - 17.1, -6.2, O.D[0] + 6, 6.2)); const yg = kes(yk); yatir(yg); yg.translate(0, 8.4, 0); pleksi(tb, yg);
    ayak.forEach((n) => { vida(tb, V(n[0], -P, n[1]), yy, 20); somun(tb, V(n[0], 0, n[1]), yY); });
    vida(tb, V(O.D[0] - 8, 8.4, 8.6), yy, 6); vida(tb, V(O.D[0] - 8, 8.4, -8.6), yy, 6);
    kapat(tb);
    const s0 = servo(tb, 'taban'); s0.position.set(O.D[0], -4.5, 0);

    /* ================= DÖNEN GÖVDE ================= */
    const gd = grup('govde'); gd.position.set(O.D[0], 0, O.D[1]); const gi = new T.Group(); gi.position.set(-O.D[0], 0, -O.D[1]); gd.add(gi); gi.kova = {};
    const yNear = C + 16, yFar = C - 19, dy = 22.2;     // yan levhaların alt z'si, döner tablanın altı
    // döner tabla: yan levhalara geçen dört tırnak
    const dt = new T.Shape(); const zN = -(yNear), zF = -(yFar + P), tn = [[-25.3, -11], [11, 25.3]];
    dt.moveTo(-31, zN); tn.forEach((t) => { dt.lineTo(t[0], zN); dt.lineTo(t[0], zN - P); dt.lineTo(t[1], zN - P); dt.lineTo(t[1], zN); }); dt.lineTo(31, zN); dt.lineTo(31, zF); tn.slice().reverse().forEach((t) => { dt.lineTo(t[1], zF); dt.lineTo(t[1], zF + P); dt.lineTo(t[0], zF + P); dt.lineTo(t[0], zF); }); dt.lineTo(-31, zF); dt.closePath();
    dt.holes.push(daire(O.D[0], 0, 3.6)); [-11, -7, 7, 11].forEach((n) => dt.holes.push(daire(O.D[0] + n, 0, .8)));
    const dg = kes(dt); yatir(dg); dg.translate(0, dy, 0); pleksi(gi, dg);
    baslik(gi, V(O.D[0], dy - 1.6, 0), yY, 0, 14);
    // yan levhalar
    const sx = S[0], sy = S[1];
    function yanLevha(z, uzak) {
      const s = cokgen(uzak ? [[-33.8, 20, 2], [-33.8, 61.5, 2], [-23, 73.8, 2.5], [33.8, 78, 7], [33.8, 33.2, 4.2], [25.2, 33.2, 4.2], [25.2, 38, 1], [22.6, 38, 0], [22.6, 20, 2]] : [[-33.8, 19.4, 3], [-33.8, 61.5, 2], [-23, 73.8, 2.5], [33.8, 73.2, 7], [33.8, 19.4, 3]]);
      s.holes.push(dik(sx - 17.2, sy - 6.3, sx + 6.1, sy + 6.3), daire(-25.2, 67.4, 1.5), daire(-21, 54.7, .9), daire(-21, 49.2, .9));
      tn.forEach((t) => { if (!(uzak && t[0] > 0)) s.holes.push(dik(t[0] - .12, dy - .12, t[1] + .12, dy + P + .12)); });
      s.holes.push(dik(-30.3, 26, -27, 40.6)); if (!uzak) s.holes.push(dik(27, 26, 30.3, 40.6));
      const g = kes(s); g.translate(0, 0, z); pleksi(gi, g);
    }
    yanLevha(yNear, false); yanLevha(yFar, true);
    // ön ve arka bağlantı levhaları (yz düzleminde): tırnak + T yuvası
    function ara(x, y0, y1, on) {
      const z0 = yFar + P, z1 = yNear, h = (y0 + y1) / 2, s = new T.Shape(); const t0 = 26.1, t1 = 40.5;
      s.moveTo(z0, y0); s.lineTo(z1, y0); [[t0, 31.6], [35, t1]].forEach((t) => { s.lineTo(z1, t[0]); s.lineTo(z1 + P, t[0]); s.lineTo(z1 + P, t[1]); s.lineTo(z1, t[1]); }); s.lineTo(z1, y1); s.lineTo(z0, y1);
      [[35, t1], [t0, 31.6]].forEach((t) => { s.lineTo(z0, t[1]); s.lineTo(z0 - P, t[1]); s.lineTo(z0 - P, t[0]); s.lineTo(z0, t[0]); }); s.closePath();
      if (on) s.holes.push(dik(6.2, 33, 6.6, 42));
      const g = kes(s); g.rotateY(-PI / 2); g.translate(x + P, 0, 0); pleksi(gi, g);
      [[z1 + P, yZ, yz], [z0 - P, yz, yZ]].forEach((n) => { const p = V(x + P / 2, 33.3, n[0]); vida(gi, p, n[1], 12); somun(gi, p.clone().addScaledVector(n[2], 9.6), n[2]); });
    }
    ara(-30.2, 25.4, 47, false); ara(27.1, 25.4, 52, true);
    // servolar: yakın servo omuzu, uzak servo ön kolu sürer
    function yaka(z, yon) {
      const d = cokgen([[-9, 44, 5], [-9, 57, 7], [3, 64.4, 12], [17, 66.6, 14], [25.5, 62.5, 9], [34.8, 53.5, 5], [34.8, 44, 5], [25, 40.4, 8], [2, 40.4, 8]]);
      d.holes.push(dik(sx - 17.1, sy - 6.2, sx + 6, sy + 6.2)); const g = kes(d); g.translate(0, 0, yon > 0 ? z : z - P); pleksi(gi, g);
      const u = z + yon * P; vida(gi, V(11, 62.6, u), yon > 0 ? yZ : yz, 8); vida(gi, V(11, 44.2, u), yon > 0 ? yZ : yz, 8);
    }
    yaka(yNear + P + 2.9, 1); yaka(yFar - 2.9, -1);
    const sN = servo(gi, 'omuz'); sN.rotation.x = -PI / 2; sN.position.set(sx, sy, yNear + P + 2.9 + 15.9);
    const sF = servo(gi, 'dirsek'); sF.rotation.x = PI / 2; sF.position.set(sx, sy, yFar - 2.9 - 15.9);
    kapat(gi);

    /* ================= ÜST KOL (omuz servosu) ================= */
    const uk = grup('ust', gi); uk.position.set(S[0], S[1], C);   // yerel: y ekseni dirseğe doğru
    function ustPlaka(z, yakin) {
      const s = new T.Shape(), g = 5.4; s.absarc(0, O.K1, g + .6, 0, PI, false); s.lineTo(-g - .6, 62); s.lineTo(-g, 56); s.lineTo(-g, 10); s.lineTo(-7, 3); s.absarc(0, 0, 7.6, PI * .87, PI * 2.13, false); s.lineTo(g, 10); s.lineTo(g, 56); s.lineTo(g + .6, 62); s.closePath();
      s.holes.push(daire(0, O.K1, 1.6), daire(0, 0, yakin ? 3.5 : 1.6), daire(1.2, yakin ? 39.5 : 48.5, 1.6)); [[21, 29], [55, 63]].forEach((t) => s.holes.push(dik(-.9, t[0], 2.3, t[1]))); if (yakin) [7.5, 11].forEach((y) => s.holes.push(daire(0, y, .8)));
      const q = kes(s); q.translate(0, 0, z); pleksi(uk, q);
    }
    ustPlaka(10, true); ustPlaka(-13, false);
    { // iki plakayı birleştiren gövde (kablo kanalı ve T yuvalarıyla)
      const s = new T.Shape(); s.moveTo(-10, 14); s.lineTo(10, 14); [[21.1, 28.9], [55.1, 62.9]].forEach((t) => { s.lineTo(10, t[0]); s.lineTo(13, t[0]); s.lineTo(13, t[1]); s.lineTo(10, t[1]); }); s.lineTo(10, 68); s.lineTo(4, 68); s.quadraticCurveTo(0, 62, -4, 68); s.lineTo(-10, 68); [[55.1, 62.9], [21.1, 28.9]].forEach((t) => { s.lineTo(-10, t[1]); s.lineTo(-13, t[1]); s.lineTo(-13, t[0]); s.lineTo(-10, t[0]); }); s.closePath();
      s.holes.push(dik(3.2, 31, 5.2, 36), dik(3.2, 49, 5.2, 53), daire(-3, 44, 2.2)); const q = kes(s); q.rotateY(-PI / 2); q.translate(2.2, 0, 0); pleksi(uk, q);
    }
    vida(uk, V(1.2, 39.5, 13), yZ, 12); somun(uk, V(1.2, 39.5, 4.6), yz); vida(uk, V(1.2, 48.5, -13), yz, 12); somun(uk, V(1.2, 48.5, -4.6), yZ);
    baslik(uk, V(0, 0, 13.4), yz, PI / 2, 15); vida(uk, V(0, O.K1, -13), yz, 10);
    kapat(uk);

    /* ================= KALDIRAÇ (ön kol servosu) ================= */
    const kd = grup('kaldirac', gi); kd.position.set(S[0], S[1], C);
    { const s = cubuk(O.R, 5.2, [[O.R, 0]]); s.holes.push(daire(0, 0, 3.4), daire(8, 0, .8), daire(11.5, 0, .8)); const q = kes(s); q.translate(0, 0, -16); pleksi(kd, q); baslik(kd, V(0, 0, -16.2), yZ, 0, 15); vida(kd, V(0, 0, -10), yZ, 10); vida(kd, V(O.R, 0, -19), yz, 6); }
    kapat(kd);
    const ab = grup('arkabag', gi); { const q = kes(cubuk(O.K1, 4.6)); q.translate(0, 0, -19); pleksi(ab, q); } kapat(ab);

    /* ================= ÖN KOL ================= */
    const ok = grup('onkol', gi);                                       // yerel: +x bileğe doğru, merkez dirsek
    { const s = cubuk(O.K2 + O.R, 5.2, [[0, 0], [O.R, 0], [O.K2 + O.R, 0]]), q = kes(s); q.translate(-O.R, 0, -16); pleksi(ok, q); vida(ok, V(-O.R, 0, -13), yZ, 8); pul(ok, V(0, 0, -13), yz, 3.6, .01); }
    { const s = cokgen([[-5.2, -5.2, 5], [O.K2 - 14, -5.2, 0], [O.K2 - 11, -5.2, 1], [O.K2 + 5, -5.2, 5], [O.K2 + 5, 5.2, 5], [-5.2, 5.2, 5]]); s.holes.push(daire(0, 0, 1.6), daire(O.K2, 0, 1.6)); const q = kes(s); q.translate(0, 0, 13); pleksi(ok, q); vida(ok, V(O.K2, 0, 16), yZ, 8); vida(ok, V(O.K2, 0, -16), yz, 8); }
    kapat(ok);

    /* ================= ÜÇGEN ve PARALEL ÇUBUKLAR ================= */
    const uc = grup('ucgen', gi);                                       // hep aynı açıda durur: kıskacı paralel tutar
    {
      const [ax, ay] = O.A, [bx, by] = O.B, s = new T.Shape();
      s.moveTo(ax - 2.2, ay - 4.6); s.bezierCurveTo(ax + 13, ay - 6.6, -21, 7.6, -10.5, .6); s.quadraticCurveTo(-7, -5.9, 0, -5.9); s.absarc(0, 0, 5.9, -PI / 2, -PI * .06, false); s.quadraticCurveTo(7.6, 7, bx + 4.6, by - 4); s.absarc(bx, by, 5.9, -PI * .2, PI * .56, false); s.bezierCurveTo(-4, by + 2.2, -22, by + .6, ax + 2, ay + 5); s.absarc(ax, ay, 5.1, PI * .42, PI * 1.38, false); s.closePath();
      s.holes.push(daire(0, 0, 1.6), daire(ax, ay, 1.6), daire(bx, by, 1.6)); const q = kes(s); q.translate(0, 0, 16); pleksi(uc, q);
      vida(uc, V(0, 0, 19), yZ, 10); vida(uc, V(bx, by, 19), yZ, 8); pul(uc, V(bx, by, 16), yz);
    }
    kapat(uc);
    const p1 = grup('paralel1', gi); { const q = kes(cubuk(O.K1, 4.7)); q.translate(0, 0, 19); pleksi(p1, q); vida(p1, V(0, 0, 22), yZ, 6); vida(p1, V(O.K1, 0, 22), yZ, 8); } kapat(p1);
    const p2 = grup('paralel2', gi); { const q = kes(cubuk(O.K2, 5.2)); q.translate(0, 0, 10); pleksi(p2, q); vida(p2, V(O.K2, 0, 13), yZ, 8); } kapat(p2);

    /* ================= BİLEK ve KISKAÇ ================= */
    const bl = grup('bilek', gi);                                       // merkez: bilek ekseni, hep yere paralel
    { // iki bilek levhası: yakındaki iki çubuğu, uzaktaki ön kolu tutar
      const n = cokgen([[-5.4, -5.4, 5], [7, -5.4, 2], [9, 3, 3], [17.6, 14, 5], [17, 23.4, 5], [7.4, 22.6, 5], [-3, 6.4, 5]]); n.holes.push(daire(0, 0, 1.5), daire(O.B[0], O.B[1], 1.5));
      const q = kes(n); q.translate(0, 0, 7); pleksi(bl, q); pul(bl, V(0, 0, 13), yz);
      const f = cokgen([[-5.4, -5.4, 5], [14, -5.4, 2], [14, 3.4, 2], [5.4, 5.4, 5], [-5.4, 5.4, 5]]); f.holes.push(daire(0, 0, 1.5)); const r = kes(f); r.translate(0, 0, -13); pleksi(bl, r);
    }
    kapat(bl);
    const uclar = new T.Group(); uclar.name = 'uc'; bl.add(uclar);
    const kk = grup('kiskac', uclar), mx = 2.7, my = [21.5, 10.5];      // kıskaç servosunun mili ve çene mafsalları
    {
      const u = cokgen([[-20, -14.4, 4], [12, -14.4, 5], [18, -7, 4], [18, 7, 4], [12, 14.4, 5], [-20, 14.4, 4]]), a = cokgen([[-20, -14.4, 4], [14, -14.4, 4], [27.5, -15, 5], [27.5, 15, 5], [14, 14.4, 4], [-20, 14.4, 4]]);
      const bos = () => dik(mx - 17.1, -6.2, mx + 6, 6.2), vd = [[11, 10.2], [11, -10.2], [-15.5, 10.2], [-15.5, -10.2]];
      u.holes.push(bos()); a.holes.push(bos(), daire(my[0], my[1], 1.5), daire(my[0], -my[1], 1.5)); vd.forEach((v) => { u.holes.push(daire(v[0], -v[1], 1.5)); a.holes.push(daire(v[0], -v[1], 1.5)); vida(kk, V(v[0], 6.6, v[1]), yY, 8); });
      const ug = kes(u); yatir(ug); ug.translate(0, 3.6, 0); pleksi(kk, ug); const ag = kes(a); yatir(ag); ag.translate(0, -1.9, 0); pleksi(kk, ag);
      vida(kk, V(my[0], 1.1, my[1]), yY, 8); vida(kk, V(my[0], 1.1, -my[1]), yY, 12);
    }
    kapat(kk);
    const sK = servo(kk, 'kiskac'); sK.rotation.x = PI; sK.position.set(mx, 19.5, 0);
    /** Dişli çark: r bölüm dairesi, n diş */
    function disli(r, n, bas, son) {
      const s = new T.Shape(), a = PI * 2 / n, ri = r - 1.25, rd = r + 1.05; let ilk = true;
      const nk = (q, t) => { const x = Math.cos(t) * q, y = Math.sin(t) * q; if (ilk) s.moveTo(x, y); else s.lineTo(x, y); ilk = false; };
      for (let i = bas || 0; i < (son || n); i++) { const t = i * a; nk(ri, t - a * .34); nk(r, t - a * .23); nk(rd, t - a * .12); nk(rd, t + a * .12); nk(r, t + a * .23); nk(ri, t + a * .34); }
      return s;
    }
    const DN = 13, cark = grup('cark', kk); cark.position.set(mx, 0, 0);
    { const s = disli(11, DN); s.holes.push(daire(0, 0, 1.4)); const q = kes(s); yatir(q); q.translate(0, -7.9, 0); pleksi(cark, q); baslik(cark, V(0, -10.3, 0), yY, 0, 9); vida(cark, V(0, -10.3, 0), yy, 6); }
    kapat(cark);
    const cene = [1, -1].map((y) => {                                   // y: +1 yakın çene, -1 uzak çene
      const g = grup(y > 0 ? 'ceneY' : 'ceneU', kk); g.position.set(my[0], 0, y * my[1]);
      const s = disli(10.5, 12); s.holes.push(daire(0, 0, 1.6)); const q = kes(s); yatir(q); q.rotateY(y > 0 ? 0 : PI / 12); q.translate(0, -7.9, 0); pleksi(g, q);
      const f = cokgen([[-5.2, 5, 5], [-5.2, -5, 5], [6, -4.6, 3], [22.5, .6, 2], [30, -3.4, 1], [39.5, -3.2, .3], [39.5, -.8, .3], [26.5, 9.6, 2.5], [18, 10.2, 3]].map((n) => [n[0], -y * (n[1] + 1.2), n[2]])); f.holes.push(daire(0, 0, 1.6)); const k = kes(f); yatir(k); k.translate(0, -4.9, 0); pleksi(g, k);
      if (y < 0) { vida(g, V(10, -1.9, -2.6), yY, 12); pul(g, V(10, -7.9, -2.6), yY, 3.4, 3); } else vida(g, V(9, -7.9, 1.6), yy, 6);
      kapat(g); return g;
    });
    /** k: 0 kapalı, 1 tam açık */
    function kiskacAc(k) { acilar.kiskac = k; const a = (-2 + 40 * k) * rad; cene[0].rotation.y = -a; cene[1].rotation.y = a; cark.rotation.y = a * 10.5 / 11; }
    /* ================= Hareket ================= */
    const E = V(), W = V();
    function cubukKoy(g, x0, y0, x1, y1) { g.position.set(x0, y0, C); g.rotation.z = Math.atan2(y1 - y0, x1 - x0); }
    /** t: taban dönüşü, a: üst kolun dikeyle açısı (ileri +), b: ön kolun yatayla açısı (yukarı +). Hepsi radyan. */
    function poz(t, a, b) {
      acilar.taban = t; acilar.omuz = a; acilar.dirsek = b;
      gd.rotation.y = t; uk.rotation.z = -a;
      const ex = S[0] + Math.sin(a) * O.K1, ey = S[1] + Math.cos(a) * O.K1, c = Math.cos(b), s = Math.sin(b), wx = ex + c * O.K2, wy = ey + s * O.K2;
      kd.rotation.z = b + PI; cubukKoy(ab, S[0] - c * O.R, S[1] - s * O.R, ex - c * O.R, ey - s * O.R);
      ok.position.set(ex, ey, C); ok.rotation.z = b; uc.position.set(ex, ey, C);
      cubukKoy(p1, S[0] + O.A[0], S[1] + O.A[1], ex + O.A[0], ey + O.A[1]); cubukKoy(p2, ex + O.B[0], ey + O.B[1], wx + O.B[0], wy + O.B[1]);
      bl.position.set(wx, wy, C); E.set(ex, ey, C); W.set(wx, wy, C);
    }
    const A = { kok: kok, G: G, M: M, parca: parca, adet: adet, O: O, acilar: acilar, poz: poz, E: E, W: W, bilek: bl, uc: uclar, govde: gi, kiskacAc: kiskacAc,
      yardim: { kes, yatir, cokgen, kutuS, cubuk, daire, dik, koy, kapat, vida, somun, pul, pleksi, servo, baslik, grup, birlestir, yerlestir, yX, yx, yY, yy, yZ, yz } };
    poz(0, -.325, -.224); kiskacAc(.12);
    return A;
  }
  /* ==========================================================================
     ARDUINO UNO: kitte yok; tabladaki dört delik Uno'nun delik düzenine oturur.
     Yerel eksen: x kartın kısa kenarı (53,3), z uzun kenarı (68,6), y yukarı.
     ========================================================================== */
  function kartDoku() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 660; const g = c.getContext('2d'), k = 9.6;
    g.fillStyle = '#0a5a78'; g.fillRect(0, 0, 512, 660); g.strokeStyle = 'rgba(120,205,225,.28)'; g.lineWidth = 2.2;
    for (let i = 0; i < 46; i++) { const x = 30 + (i * 97) % 450, y = 60 + (i * 149) % 540; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 - (i * 13) % 60, y + 34); g.lineTo(x + 30 - (i * 13) % 60, y + 90); g.stroke(); g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.stroke(); }
    g.fillStyle = '#eef6f8'; g.textAlign = 'center'; g.save(); g.translate(292, 352); g.rotate(-PI / 2); g.font = '700 46px Arial, sans-serif'; g.fillText('UNO', 0, 0); g.font = '600 25px Arial, sans-serif'; g.fillText('ARDUINO', 0, -50); g.restore();
    g.font = '600 15px monospace'; g.textAlign = 'left'; for (let i = 0; i < 14; i++) { g.save(); g.translate(455, 636 - (i * 2.54 + (i > 7 ? 1.3 : 0)) * k); g.rotate(-PI / 2); g.fillText(String(i), 0, 0); g.restore(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  KolModel.uno = function (M) {
    const g = new T.Group(); g.name = 'uno';
    const ek = (geo, mal) => { const m = new T.Mesh(geo, mal); m.castShadow = m.receiveShadow = true; m.userData.parca = 'uno'; g.add(m); return m; };
    const kt = (x0, x1, y0, y1, z0, z1) => { const b = new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); b.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return b; };
    const s = cokgen([[0, 0, 1], [53.3, 0, 1], [53.3, -66, 1], [50.8, -68.6, 0], [15, -68.6, 0], [12.5, -66, 0], [0, -66, 1]].map((n) => [n[0], n[1], n[2]]));
    [[2.5, 14], [50.8, 15.3], [7.6, 66.1], [35.5, 66.1]].forEach((d) => s.holes.push(daire(d[0], -d[1], 1.6)));
    const kart = new T.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false, curveSegments: 10 }); yatir(kart);
    const u = kart.attributes.uv, p = kart.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 53.3, 1 - p.getZ(i) / 68.6);
    ek(kart, new T.MeshStandardMaterial({ map: kartDoku(), roughness: .42, metalness: .1, envMapIntensity: .8 }));
    const siyah = [kt(.6, 12.2, 1.6, 12.4, -1.8, 12.5), kt(1.2, 3.8, 1.6, 10.1, 27, 47.5), kt(1.2, 3.8, 1.6, 10.1, 49.5, 64.9), kt(49.4, 52, 1.6, 10.1, 18, 43.6), kt(49.4, 52, 1.6, 10.1, 44.8, 65), kt(9.5, 16.4, 3, 6.6, 27, 62.4), kt(23.5, 28.5, 1.6, 4.1, 64.4, 67), kt(36, 41, 1.6, 2.8, 20, 25)];
    ek(birlestir(siyah), M.siyah);
    const metal = [kt(32, 44, 1.6, 12.4, -6.4, 9.8), kt(45.5, 51.5, 1.6, 3.4, 3.5, 9.5)]; [[14.5, 20], [21, 20]].forEach((c) => { const y = new T.CylinderGeometry(3.3, 3.3, 5.6, 20); y.translate(c[0], 4.4, c[1]); metal.push(y); }); for (let i = 0; i < 14; i++) metal.push(kt(8.7, 17.2, 1.6, 3.6, 28 + i * 2.54, 28.6 + i * 2.54));
    { const k = kes(cubuk(7, 2, []), 3.4, 6); yatir(k); k.rotateY(PI / 2); k.translate(25, 1.6, 27); metal.push(k); }
    ek(birlestir(metal), M.metal);
    const kirmizi = new T.CylinderGeometry(1.6, 1.6, 1, 14); kirmizi.translate(48.5, 3.9, 6.5); ek(kirmizi, new T.MeshStandardMaterial({ color: 0xc3202f, roughness: .5 }));
    const led = ek(kt(40.2, 41.8, 1.6, 2.5, 47, 48), new T.MeshStandardMaterial({ color: 0x123f1c, emissive: 0x2bff6a, emissiveIntensity: 2.2 })); led.castShadow = false;
    g.position.set(-95.2, 5, -31.5); g.led = led;
    [[2.5, 14], [50.8, 15.3], [7.6, 66.1], [35.5, 66.1]].forEach((d) => { const a = new T.CylinderGeometry(2.6, 2.6, 5, 16); a.translate(d[0], -2.5, d[1]); ek(a, M.beyaz); });
    return g;
  };

  /* ==========================================================================
     SERVO KABLOLARI: kahverengi (GND), kırmızı (5V), turuncu (sinyal).
     Yol noktaları değişince aynı arabelleğe yeniden yazılır.
     ========================================================================== */
  const RENK = [0x5a2f1e, 0xb5271f, 0xe0812a];
  function Kablo(mal, parca) {
    const N = 84, Q = 6, g = new T.BufferGeometry(), n = 3 * (N + 1) * (Q + 1), p = new Float32Array(n * 3), nr = new Float32Array(n * 3), rk = new Float32Array(n * 3), ix = [];
    for (let t = 0; t < 3; t++) for (let i = 0; i <= N; i++) for (let j = 0; j <= Q; j++) { const k = (t * (N + 1) + i) * (Q + 1) + j, c = new T.Color(RENK[t]); rk[k * 3] = c.r; rk[k * 3 + 1] = c.g; rk[k * 3 + 2] = c.b; if (i < N && j < Q) ix.push(k, k + 1, k + Q + 1, k + 1, k + Q + 2, k + Q + 1); }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nr, 3)); g.setAttribute('color', new T.BufferAttribute(rk, 3)); g.setIndex(ix);
    const m = new T.Mesh(g, mal); m.castShadow = true; m.frustumCulled = false; m.userData.parca = 'kablo';
    const a = V(), b = V(), ta = V(), nn = V(), bn = V(), on = V();
    /** nokta: yol, yan: şeridin yayıldığı başlangıç yönü */
    m.yol = function (nokta, yan) {
      const e = new T.CatmullRomCurve3(nokta, false, 'centripetal'), L = []; for (let i = 0; i <= N; i++) L.push(e.getPoint(i / N)); on.copy(yan).normalize();
      for (let i = 0; i <= N; i++) {
        a.copy(L[Math.max(0, i - 1)]); b.copy(L[Math.min(N, i + 1)]); ta.subVectors(b, a).normalize(); on.addScaledVector(ta, -on.dot(ta)); if (on.lengthSq() < 1e-6) on.set(ta.y, -ta.x, 0); on.normalize(); bn.crossVectors(ta, on); const c = L[i];
        for (let t = 0; t < 3; t++) { const s = (t - 1) * 1.3; for (let j = 0; j <= Q; j++) { const k = ((t * (N + 1) + i) * (Q + 1) + j) * 3, w = j / Q * PI * 2, x = Math.cos(w), y = Math.sin(w); nn.copy(on).multiplyScalar(x).addScaledVector(bn, y); p[k] = c.x + on.x * s + nn.x * .68; p[k + 1] = c.y + on.y * s + nn.y * .68; p[k + 2] = c.z + on.z * s + nn.z * .68; nr[k] = nn.x; nr[k + 1] = nn.y; nr[k + 2] = nn.z; } }
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; m.son = L[N]; m.sonYon = ta.clone(); m.sonYan = on.clone();
    };
    m.parca = parca; return m;
  }
  KolModel.Kablo = Kablo;
  /** Kola dört servo kablosu takar. bagli(true): Arduino'ya giden kablolar, bagli(false): kutudan çıktığı gibi kıvrık */
  KolModel.kablolar = function (A) {
    const mal = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), ad = ['taban', 'omuz', 'dirsek', 'kiskac'], K = ad.map((n) => Kablo(mal, n)), fis = ad.map(() => { const f = new T.Mesh(new T.BoxGeometry(7.6, 14, 2.6), A.M.siyah); f.castShadow = true; f.userData.parca = 'kablo'; return f; });
    const g = new T.Group(); g.name = 'kablolar'; K.forEach((k) => g.add(k)); fis.forEach((f) => g.add(f)); A.kok.add(g);
    const ser = ad.map((n) => A.G['servo-' + n]), w = V(), q = new T.Quaternion(), ters = new T.Matrix4(), mm = new T.Matrix4(); let bag = false, kirli = true;
    const yer = (i, x, y, z) => w.set(x, y, z).applyMatrix4(mm.multiplyMatrices(ters, ser[i].matrixWorld)).clone();
    const yon = (i, x, y, z) => w.set(x, y, z).transformDirection(mm.multiplyMatrices(ters, ser[i].matrixWorld)).clone();
    const bilek = (x, y, z) => w.set(x, y, z).applyMatrix4(mm.multiplyMatrices(ters, A.bilek.matrixWorld)).clone(), gov = (x, y, z) => w.set(x, y, z).applyMatrix4(mm.multiplyMatrices(ters, A.govde.matrixWorld)).clone();
    function fisKoy(i, d, boy) { const k = K[i], f = fis[i], y = (d || k.sonYon).clone().normalize(), x = k.sonYan.clone().addScaledVector(y, -k.sonYan.dot(y)).normalize(), z = V().crossVectors(x, y); f.matrixAutoUpdate = true; f.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); f.position.copy(k.son).addScaledVector(y, boy || 6); }
    function halka(c, e1, e2, r, t0, tur, n, ic) { const o = []; for (let i = 0; i <= n; i++) { const t = t0 + tur * PI * 2 * i / n, k = r * (1 + .09 * Math.sin(i * 1.7)); o.push(c.clone().addScaledVector(e1, Math.cos(t) * k).addScaledVector(e2, Math.sin(t) * k).addScaledVector(ic, 2.6 * Math.sin(i * 1.15))); } return o; }
    function guncel() {
      A.kok.updateWorldMatrix(true, true); ters.copy(A.kok.matrixWorld).invert();
      const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
      if (bag) {
        // Uno'nun 9, 10, 11 ve 6. pinleri: kısa kenardaki dijital soket
        const pin = [9, 10, 11, 6].map((p) => V(-95.2 + 50.7, 16, -31.5 + 65 - (p * 2.54 + (p > 7 ? 1.3 : 0))));
        K[0].yol([yer(0, 5.8, 3.2, 0), yer(0, 11, 3, 0), V(20, 1.4, 14), V(8, .9, 30), V(-22, .9, 40), V(-36, 4, 30), V(pin[0].x + 3, 24, pin[0].z + 1), pin[0]], Z);
        K[1].yol([yer(1, 5.8, 3.2, 0), yer(1, 11, 3.4, 0), gov(30, 46, 52), gov(20, 20, 56), gov(-16, 14, 50), gov(-34, 22, 40), V(pin[1].x + 5, 30, pin[1].z + 4), pin[1]], Y);
        K[2].yol([yer(2, 5.8, 3.2, 0), yer(2, 11, 3.4, 0), gov(30, 42, -34), gov(16, 24, -38), gov(-22, 20, -34), gov(-40, 24, -18), V(pin[2].x + 5, 31, pin[2].z - 3), pin[2]], Y);
        const e = A.E, k = gov(e.x, e.y, 9), t = A.acilar.omuz, b = A.acilar.dirsek, on = (x, y, z) => gov(e.x + Math.cos(b) * x - Math.sin(b) * y, e.y + Math.sin(b) * x + Math.cos(b) * y, 9 + z), us = (y, z, n) => gov(17 + Math.sin(t) * y + Math.cos(t) * n, 53.4 + Math.cos(t) * y - Math.sin(t) * n, 9 + z);
        K[3].yol([yer(3, 5.8, 3.2, 0), yer(3, 12, 3, 0), bilek(13, 27, 2), on(66, 13, 0), on(34, 7, 0), on(8, 9, 0), us(70, 0, -8), us(44, 0, -5), us(18, 0, -9), gov(-14, 44, 9), gov(-37, 38, 9), V(pin[3].x + 6, 36, pin[3].z), pin[3]], Z);
        for (let i = 0; i < 4; i++) fisKoy(i, V(0, -1, 0), 1);
      } else {
        K[0].yol([yer(0, 5.8, 3.2, 0), yer(0, 12, 2.6, 0)].concat(halka(V(24, 1.6, -6), X, Z, 9, 0, .9, 9, V(0, 0, 0)), [V(6, -1.4, -14)]), Z);
        K[1].yol([yer(1, 5.8, 3.2, 0), yer(1, 9.5, 3.4, 0)].concat(halka(gov(32, 35, 46), X, Y, 15, 1.2, -2.3, 26, Z), [gov(38, 47, 44)]), Y);
        K[2].yol([yer(2, 5.8, 3.2, 0), yer(2, 12, 3.4, 0), gov(38, 62, -36), gov(47, 52, -37), gov(46, 40, -33), gov(38, 38, -30), gov(34, 50, -36), gov(33, 76, -38), gov(33, 96, -38)], Y);
        K[3].yol([yer(3, 5.8, 3.2, 0), yer(3, 13, 3.4, 0)].concat(halka(bilek(27, 13, -8), V(.86, -.2, .1), V(.2, .55, -.6), 11, 2.6, -2.1, 24, V(.3, .8, .3)), [bilek(14, 28, -12)]), Z);
        fisKoy(0); fisKoy(1); fisKoy(2); fisKoy(3);
      }
      kirli = false;
    }
    guncel();
    return { grup: g, guncel: guncel, bagli: function (v) { if (bag === v) return; bag = v; guncel(); }, get durum() { return bag; } };
  };
  KolModel.O = O; KolModel.birlestir = birlestir; KolModel.kes = kes; KolModel.cokgen = cokgen; KolModel.daire = daire; KolModel.kutuS = kutuS; KolModel.yatir = yatir; KolModel.cubuk = cubuk; KolModel.dik = dik;
  window.KolModel = KolModel;
})();
