/* ==========================================================
   CALLAHAN // ev-sahne.js — Akıllı Ev: maket, kablolar ve çevre
   Ev, kitin fotoğrafındaki beyaz dekota maketin oranlarıyla kuruldu.
   Birim santimetre; evin ön yüzü z = 0, taban y = 0, sağ x artı.
   Burada yalnızca fizik vardır (araba, gaz, su, ışık). Ne zaman ne
   olacağına Arduino kodu karar verir: sahne kart.giris'i yazar,
   kart.cikis'i okur (bkz. ev-kart.js).
   ========================================================== */
(function () {
  'use strict';
  var EV = window.EV = window.EV || {}, T = window.THREE;
  if (!T || !EV.parca) return;
  var V = function (x, y, z) { return new T.Vector3(x, y, z); }, PI = Math.PI;
  function sin(x, a, b) { return x < a ? a : x > b ? b : x; }
  function yum(t) { t = sin(t, 0, 1); return t * t * (3 - 2 * t); }

  EV.Sahne = function (cv, kart, ayar) {
    var dusuk = !!ayar.dusuk, G = kart.giris, C = kart.cikis, P = EV.parca;
    var ren = new T.WebGLRenderer({ canvas: cv, antialias: !dusuk || window.devicePixelRatio < 2, powerPreference: 'high-performance' });
    ren.toneMapping = T.NeutralToneMapping; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap;
    var sah = new T.Scene(), kam = new T.PerspectiveCamera(28, 1, 1, 600), ARKA = new T.Color('#07080b');
    sah.background = ARKA; sah.fog = new T.Fog(ARKA, 150, 290);

    /* ================= IŞIK ================= */
    (function () { // atölye: tavanda geniş yumuşak ışıklar, çevresi karanlık
      var o = new T.Scene(), d = new T.Mesh(new T.SphereGeometry(60, 24, 16), new T.MeshBasicMaterial({ color: new T.Color(0.10, 0.11, 0.13), side: T.BackSide })); o.add(d);
      function pano(w, h, x, y, z, g, r) { var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(g * r[0], g * r[1], g * r[2]), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); o.add(m); }
      pano(34, 16, -8, 30, 10, 7.5, [1, 0.97, 0.92]); pano(10, 26, 38, 14, 6, 2.6, [0.86, 0.93, 1]); pano(10, 22, -40, 10, -8, 2.0, [1, 0.95, 0.9]); pano(40, 6, 0, 12, -44, 1.6, [0.9, 0.95, 1]);
      var pm = new T.PMREMGenerator(ren); sah.environment = pm.fromScene(o, 0.035).texture; pm.dispose();
    })();
    var gun = new T.DirectionalLight('#fff4e6', 2.3); gun.position.set(-20, 46, 44); gun.target.position.set(10, 0, -6); gun.castShadow = true;
    gun.shadow.mapSize.set(dusuk ? 1024 : 2048, dusuk ? 1024 : 2048); gun.shadow.autoUpdate = false; gun.shadow.bias = -0.0006; gun.shadow.normalBias = 0.05; gun.shadow.radius = 2.2; Object.assign(gun.shadow.camera, { left: -46, right: 46, top: 40, bottom: -36, near: 10, far: 130 }); sah.add(gun, gun.target);
    var ay = new T.DirectionalLight('#7f9fe0', 0); ay.position.set(30, 40, -30); sah.add(ay);
    function lamba(c, x, y, z, uzak, golge) {
      var l = new T.PointLight(c, 0, uzak, 1.7); l.position.set(x, y, z);
      if (golge) { l.castShadow = true; l.shadow.mapSize.setScalar(dusuk ? 256 : 512); l.shadow.bias = -0.004; l.shadow.normalBias = 0.06; l.shadow.camera.near = 0.35; l.shadow.radius = 3; l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; }
      sah.add(l); return l;
    }

    /* ================= MASA ================= */
    var kok = new T.Group(); sah.add(kok);
    (function () {
      var t = EV.doku(200, 150, dusuk ? 5 : 8, function (x, w, h) { // kesim altlığı
        x.fillStyle = '#14171b'; x.fillRect(0, 0, w, h);
        x.strokeStyle = 'rgba(190,205,220,.10)'; x.lineWidth = 0.1; var i; for (i = 0; i <= w; i += 5) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (i = 0; i <= h; i += 5) { x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); }
        x.strokeStyle = 'rgba(190,205,220,.05)'; x.lineWidth = 0.06; for (i = 0; i <= w; i++) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (i = 0; i <= h; i++) { x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); }
      });
      var m = new T.Mesh(new T.PlaneGeometry(200, 150), new T.MeshStandardMaterial({ map: t, roughness: 0.78, metalness: 0 })); m.rotation.x = -PI / 2; m.position.set(13, -0.52, -12); m.receiveShadow = true; sah.add(m);
      var z = new T.Mesh(new T.PlaneGeometry(900, 900), new T.MeshStandardMaterial({ color: '#0d0f12', roughness: 0.95 })); z.rotation.x = -PI / 2; z.position.y = -0.56; sah.add(z);
    })();

    /* ================= EV: 5 mm beyaz dekota ================= */
    var W = 22, D = 22.9, H = 10.5, K = 0.5, YOL = 27.4;
    var dek = new T.MeshStandardMaterial({ color: '#f1f1ec', roughness: 0.74, metalness: 0 }), ev = new T.Group(); kok.add(ev);
    function panel(nk, del, x, y, z, rx, ry, rz, kal) {
      var s = new T.Shape(nk.map(function (q) { return new T.Vector2(q[0], q[1]); }));
      (del || []).forEach(function (q) { var h = new T.Path(); if (q.length === 3) h.absarc(q[0], q[1], q[2], 0, PI * 2, true); else { h.moveTo(q[0], q[1]); h.lineTo(q[0], q[3]); h.lineTo(q[2], q[3]); h.lineTo(q[2], q[1]); h.closePath(); } s.holes.push(h); });
      var g = new T.ExtrudeGeometry(s, { depth: (kal || K) - 0.04, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelOffset: -0.02, bevelSegments: 1, curveSegments: 14 }); g.translate(0, 0, 0.02);
      var m = new T.Mesh(g, dek); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); m.castShadow = m.receiveShadow = true; ev.add(m); return m;
    }
    // taban: fotoğraftaki gibi sağı geniş, öndeki yol sağa doğru uzuyor
    panel([[-4.8, -7.4], [10, -7.4], [10, -YOL], [31.7, -YOL], [31.7, D], [-4.8, D]], null, 0, -K, 0, -PI / 2);
    panel([[0, 0], [14.1, 0], [14.1, 5.8], [17.9, 5.8], [17.9, 0], [W, 0], [W, H], [0, H]], [[3.65, 4.7, 6.97, 7.5]], 0, 0, -K);           // ön duvar: pencere ve garaj kapısı boşluğu
    panel([[0.1, H], [W - 0.1, H], [11.4, 21.8]], null, 0, 0, -K);                                                    // üçgen alınlık
    panel([[0, 0], [W, 0], [W, H], [0, H]], null, 0, 0, -D);
    panel([[K, 0], [D - K, 0], [D - K, H], [K, H]], [[20.4, 1.1, 0.62]], 0, 0, 0, 0, PI / 2);                                          // sol
    panel([[K, 0], [D - K, 0], [D - K, H], [K, H]], [[20.2, 1.1, 0.62], [2.3, 9.1, 0.6]], W - K, 0, 0, 0, PI / 2);                       // sağ
    // iç bölmeler (kitte yok, odalar ayrılsın diye eklendi)
    panel([[K, 0], [15.4, 0], [15.4, 7.2], [18.9, 7.2], [18.9, 0], [21.2, 0], [21.2, 1.3], [D - K, 1.3], [D - K, 9.6], [K, 9.6]], null, 12.1, 0, 0, 0, PI / 2);
    panel([[12.6, 0], [W - K, 0], [W - K, 9.6], [12.6, 9.6]], null, 0, 0, -12.5);
    var kiris = [[K, -11.5, 11.6], [12.6, -17.9, 8.9]]; kiris.forEach(function (q) { panel([[0, 0], [q[2], 0], [q[2], 0.9], [0, 0.9]], null, q[0], 9.55, q[1], -PI / 2, 0, 0, 0.3); });

    (function () { // duvar diplerindeki yumuşak gölge: odaların tabanına ve duvarların dışına
      function golge(x0, z0, x1, z1, ic) {
        var w = x1 - x0, h = z1 - z0, pay = ic ? 0 : 3, t = EV.doku(w + pay * 2, h + pay * 2, 12, function (x, a, b) {
          var i, n = 18, r; for (i = 0; i < n; i++) { r = ic ? i / n * 2.6 : (1 - i / n) * pay; x.strokeStyle = 'rgba(38,40,48,' + (ic ? 0.055 * Math.pow(1 - i / n, 1.6) * 3 : 0.0) + ')'; x.lineWidth = 2.6 / n + 0.02; if (ic) x.strokeRect(r, r, a - 2 * r, b - 2 * r); else { x.fillStyle = 'rgba(38,40,48,' + 0.022 * Math.pow(i / n, 1.3) + ')'; x.fillRect(pay - r, pay - r, w + 2 * r, h + 2 * r); } }
        });
        var m = new T.Mesh(new T.PlaneGeometry(w + pay * 2, h + pay * 2), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })); m.rotation.x = -PI / 2; m.position.set((x0 + x1) / 2, 0.012, (z0 + z1) / 2); m.renderOrder = 1; ev.add(m);
      }
      golge(K, -D + K, 12.1, -K, true); golge(12.6, -D + K, W - K, -12.5, true); golge(12.6, -12, W - K, -K, true); golge(0, -D, W, 0, false);
      // yol: silik park çizgileri
      var t = EV.doku(21.7, 26, 20, function (x) { x.strokeStyle = 'rgba(120,126,136,.55)'; x.lineWidth = 0.14; x.setLineDash([0.9, 0.7]); x.beginPath(); x.moveTo(3.6, 0.6); x.lineTo(3.6, 25); x.moveTo(8.4, 0.6); x.lineTo(8.4, 25); x.stroke(); });
      var m = new T.Mesh(new T.PlaneGeometry(21.7, 26), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })); m.rotation.x = -PI / 2; m.position.set(20.85, 0.014, 14); m.renderOrder = 1; ev.add(m);
    })();

    (function () { // sade mobilya: aynı dekotadan, oda belli olsun diye
      var y = new EV.Yapi(), b = '#ecece6', k = '#dcdcd5';
      function kt(w, h, d, x, yy, z, c) { y.yuva(w * 10, h * 10, d * 10, 1, x * 10, (yy + h / 2) * 10, z * 10, c || b, 'mat'); }
      kt(6.4, 1.3, 2.6, 4.4, 0, -6.2); kt(6.4, 1.6, 0.8, 4.4, 1.3, -5.3); kt(0.8, 2, 2.6, 1.6, 0, -6.2); kt(0.8, 2, 2.6, 7.2, 0, -6.2);       // kanepe
      kt(3.4, 0.3, 2, 4.4, 1.1, -10.4); kt(0.3, 1.1, 1.6, 3, 0, -10.4, k); kt(0.3, 1.1, 1.6, 5.8, 0, -10.4, k);                            // sehpa
      kt(8, 1.1, 1.5, 6, 0, -20.6, k);                                                                                                // konsol
      kt(2.2, 3.2, 7.2, 20.3, 0, -17.2); kt(2.3, 0.2, 7.3, 20.3, 3.2, -17.2, '#3a3d42');                                                 // tezgâh
      y.kutu(17, 1, 18, 203, 35, -155, '#17191c', 'parlak'); [[-4, -4.4], [4, -4.4], [-4, 4.4], [4, 4.4]].forEach(function (q) { y.ekle(new T.TorusGeometry(2.6, 0.5, 6, 20), '#4a4e54', 'metal', 203 + q[0], 36, -155 + q[1], PI / 2, 0, 0); });  // ocak
      kt(3, 0.3, 3, 15.4, 2.6, -15.2); kt(0.4, 2.6, 0.4, 15.4, 0, -15.2, k);                                                            // masa
      y.bitir(ev);
    })();

    /* ================= PARÇALAR: masadaki yeri ve evdeki yeri ================= */
    var par = {}, liste = [], q0 = new T.Quaternion();
    function q(rx, ry, rz) { return new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)); }
    /** masa: [x, z, dönüş, yükseklik, rx] · evYer: [Vector3, Quaternion] ya da yok (kurulumda kullanılmıyor) */
    function koy(ad, p, masa, evYer, s) {
      var g = p.g; g.userData.ad = ad.replace(/\d+$/, ''); kok.add(g);
      p.masa = { p: V(masa[0], -0.5 + (masa[3] || 0), masa[1]), q: q(masa[4] || 0, 0, masa[5] || 0).premultiply(q(0, masa[2] || 0, 0)) };
      p.ev = evYer ? { p: evYer[0], q: evYer[1] || q0 } : p.masa; p.sira = s || 0; par[ad] = p; liste.push(p); return p;
    }
    var DUV = q(PI / 2), MASZ = -33;     // DUV: duvara asılı, yüzü öne bakar
    koy('uno', P.uno(), [44, MASZ - 7, 0], [V(27.2, 0.55, -9), q(0, PI / 2)], 1);
    koy('hc06', P.hc06(), [14.5, MASZ - 19, 0], [V(25.4, 0.02, 0.4)], 2);
    koy('serit5', P.serit(10, '#8e1f28'), [34, MASZ - 19.6, 0], [V(25.6, 0, -14.4)], 2);
    koy('seritG', P.serit(16), [33, MASZ - 17, 0], [V(25.6, 0, -16)], 2);
    koy('lcd', P.lcd(), [19.5, MASZ - 8.5, 0], [V(11.2, 13.9, 0.45), DUV], 3);
    koy('pir', P.pir(), [22.5, MASZ - 19, 0, 1.55, PI], [V(10.5, 7.1, 0.02), DUV], 4);
    koy('buzzer', P.buzzer(), [27.5, MASZ + 1, 0], [V(19.9, 7.6, 0.02), DUV], 4);
    koy('servo', P.servo(), [31, MASZ - 8.5, 0, 1.78], [V(18.6, 5.9, -1.69), new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(0, 0, -1), V(-1, 0, 0), V(0, 1, 0)))], 5);
    koy('mq2', P.mq2(), [13.5, MASZ + 1, 0], [V(17.3, 5.3, -D + K), q(0, PI / 2).premultiply(DUV)], 6);
    koy('dht', P.dht(), [8, MASZ - 19, 0], [V(2.4, 6, -D + K), q(0, PI).premultiply(DUV)], 6);
    koy('halka', P.halka(), [1, MASZ - 19, 0], [V(7.3, 6.6, -D + K), DUV], 7);
    koy('ledKirmizi', P.led('#ff2424', 22), [-26.5, MASZ - 14, PI, 0.28, PI / 2], [V(11.4, 18.1, 0), DUV], 4);
    koy('ledSalon', P.led('#ffc42e', 7), [-24, MASZ - 14, PI, 0.28, PI / 2], [V(6.3, 9.53, -11.95), q(PI)], 7);
    koy('ledMutfak', P.led('#ffc42e', 7), [-21.5, MASZ - 14, PI, 0.28, PI / 2], [V(17, 9.53, -18.35), q(PI)], 7);
    koy('ledBahce', P.led('#ffc42e', 7), [-19, MASZ - 14, PI, 0.28, PI / 2], [V(8.15, 8.7, 3.4), q(PI)], 8);
    koy('ldr', P.ldr(16), [48, MASZ - 19, 0, 0.27, PI / 2, 0], [V(W - K / 2, H + 0.5, -14)], 8);
    koy('role', P.role(), [20.5, MASZ + 1, 0], [V(-2.6, 0.02, -12.6), q(0, -PI / 2)], 8);
    koy('lm3932', P.lm393(), [4, MASZ - 8, 0], [V(6.2, 0.02, 5.9), q(0, -PI / 2 * 0)], 9);
    koy('catal', P.catal(), [-3.5, MASZ - 7, 0], [V(1.5, 2.5, 3.6), q(-PI / 2 + PI - 0.12, 0.25, 0)], 9);
    koy('pompa', P.pompa(), [-11, MASZ + 2, 0], [V(-2.6, 0.25, -5.2)], 8);
    // kurulumda kullanılmayan parçalar masada kalır: kartın boş pini yok
    koy('yagmur', P.yagmur(), [-11.5, MASZ - 8, PI / 2]); koy('lm3931', P.lm393(), [-21, MASZ - 7, PI / 2]); koy('rc522', P.rc522(), [4, MASZ + 1, 0]); koy('anahtarlik', P.anahtarlik(), [-6, MASZ - 19, 0]); koy('vida', P.vida(28), [-27.5, MASZ - 19.5, 0]); koy('usb', P.usb(), [43.5, MASZ + 2.5, 0]); koy('jumper', P.jumper(), [40.5, MASZ - 18, 0]);
    for (var di = 0; di < 7; di++) koy('direnc' + di, P.direnc(), [-16.5, MASZ - 22 + di * 1.05, 0]);

    // evin sabit ekleri: UNO ayakları, bahçe direği, saksı, bardak, hortum
    var ek = new T.Group(); kok.add(ek);
    var bitki, toprakM, su, hortum, damla;
    (function () {
      var y = new EV.Yapi(), i; [[13.97, -24.1], [15.2, 24.1], [-31.8, -8.9], [-31.8, 19]].forEach(function (q2) { y.sil(2.4, 2.4, 5.4, 272 + q2[1], 2.7, -90 - q2[0] * -1 * -1, '#e9e9e4', 'plastik', 0, 0, 0, 12); });
      var yd = new EV.Yapi(), dg = new T.Group(); ek.add(dg);          // lamba direği: kendi ışığında duvara dev gölge düşürmesin
      yd.tel([[81.5, 0, 34], [81.5, 60, 34], [81.5, 92, 34], [81.5, 96, 34]], 0.9, '#b9bdc2', 'metal', 20); yd.sil(6, 7, 2.4, 81.5, 1.2, 34, '#e4e4de', 'mat'); yd.torna([[1, 0], [6.4, -6], [5.8, -6], [0.6, -0.6]], 81.5, 97, 34, '#2b2e33', 'plastik'); yd.bitir(dg); dg.traverse(function (o) { o.castShadow = false; });
      // saksı
      y.torna([[0, 0], [17, 0], [22.5, 36], [24.5, 36], [24.5, 41], [22.4, 41], [21.4, 34]], 10, 0, 42, '#b5603c', 'mat', 0, 0, 0, 40);
      // kapının öteki ucundaki yatak
      y.yuva(5, 9, 14, 0.8, 135.5, 60, -11, '#ecece6', 'mat'); y.sil(1, 1, 7, 139, 59, -11.5, '#c9cdd1', 'metal', 0, 0, PI / 2, 10);
      y.bitir(ek);
      toprakM = new T.MeshStandardMaterial({ color: '#4a3122', roughness: 0.95 }); var tg = new T.CircleGeometry(2.16, 36), tp = tg.attributes.position; for (i = 0; i < tp.count; i++) tp.setZ(i, Math.sin(i * 12.9) * 0.05); tg.computeVertexNormals();
      var tm = new T.Mesh(tg, toprakM); tm.rotation.x = -PI / 2; tm.position.set(1, 3.5, 4.2); tm.receiveShadow = true; ek.add(tm);
      // fesleğen: yapraklar tek geometriden
      bitki = new T.Group(); bitki.position.set(0.4, 3.5, 4.9); ek.add(bitki);
      var ys = new T.Shape(); ys.moveTo(0, 0); ys.bezierCurveTo(0.55, 0.25, 0.6, 1, 0, 1.6); ys.bezierCurveTo(-0.6, 1, -0.55, 0.25, 0, 0); var yg = new T.ShapeGeometry(ys, 8), yp = yg.attributes.position; for (i = 0; i < yp.count; i++) yp.setZ(i, Math.abs(yp.getX(i)) * 0.45 - yp.getY(i) * yp.getY(i) * 0.1); yg.computeVertexNormals();
      var ym = new T.MeshStandardMaterial({ color: '#3f8a35', roughness: 0.55, side: T.DoubleSide }), n = 34, yi = new T.InstancedMesh(yg, ym, n), o = new T.Object3D(); yi.castShadow = true; yi.receiveShadow = true; bitki.userData.m = ym;
      for (i = 0; i < n; i++) { var a = i * 2.4, h = 0.5 + i / n * 3.3; o.position.set(Math.cos(a) * 0.12 * (1 + i % 3), h, Math.sin(a) * 0.12 * (1 + i % 3)); o.rotation.set(0, -a + PI / 2, 0); o.rotateX(1.35 - i / n * 0.95); o.scale.setScalar(1.05 - i / n * 0.45); o.updateMatrix(); yi.setMatrixAt(i, o.matrix); yi.setColorAt(i, new T.Color().setHSL(0.29 + (i % 5) * 0.008, 0.5, 0.42 + (i % 4) * 0.05)); } bitki.add(yi);
      var yy = new EV.Yapi(); yy.tel([[0, 0, 0], [0.6, 12, 0.3], [-0.3, 24, -0.4], [0.2, 37, 0]], 0.9, '#4e8a3c', 'mat', 14); yy.bitir(bitki);
      // su bardağı
      var cam = new T.MeshStandardMaterial({ color: '#dfeef2', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide });
      var bg = new T.Mesh(new T.LatheGeometry([[0, 0.02], [1.62, 0.02], [1.72, 0.1], [1.84, 6.2], [1.76, 6.2], [1.64, 0.24], [0, 0.24]].map(function (v) { return new T.Vector2(v[0], v[1]); }), 48), cam); bg.position.set(-2.6, 0, -5.2); bg.renderOrder = 3; ek.add(bg);
      su = new T.Mesh(new T.CylinderGeometry(1.74, 1.64, 1, 40), new T.MeshStandardMaterial({ color: '#58a9c9', roughness: 0.05, transparent: true, opacity: 0.36, depthWrite: false })); su.position.set(-2.6, 2.5, -5.2); su.scale.y = 4.6; su.renderOrder = 2; ek.add(su);
      hortum = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(-2.6, 3.9, -5.2), V(-2.6, 6.2, -5.2), V(-2.4, 7.4, -4), V(-1.2, 7.3, -0.4), V(-0.3, 6, 2.1), V(-0.2, 4.9, 2.9)], false, 'centripetal'), 50, 0.2, 10), new T.MeshStandardMaterial({ color: '#eef6f8', roughness: 0.15, transparent: true, opacity: 0.5 })); hortum.castShadow = true; ek.add(hortum);
      damla = new T.InstancedMesh(new T.SphereGeometry(0.11, 8, 6), new T.MeshStandardMaterial({ color: '#a9d9ea', roughness: 0.05, transparent: true, opacity: 0.8 }), 14); damla.visible = false; damla.frustumCulled = false; ek.add(damla);
    })();

    // garaj kapısı: servo miline bağlı dekota levha
    var kapiMil, kapi = new T.Group(); kapi.position.set(15.95, 5.9, -1.15); kok.add(kapi);
    (function () { var s = new T.Mesh(new T.BoxGeometry(4.02, 5.72, 0.28), dek); s.position.set(0, -2.98, 0.42); s.castShadow = s.receiveShadow = true; kapi.add(s);
      var t = EV.doku(4, 5.7, 50, function (x, w, h) { x.strokeStyle = 'rgba(90,94,102,.5)'; x.lineWidth = 0.05; for (var i = 1; i < 5; i++) { x.beginPath(); x.moveTo(0.1, i * h / 5); x.lineTo(w - 0.1, i * h / 5); x.stroke(); } }), c = new T.Mesh(new T.PlaneGeometry(4, 5.7), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); c.position.set(0, -2.98, 0.565); kapi.add(c);
      var y = new EV.Yapi(); y.kutu(39, 2.4, 3, 0, -1, 2, '#ecece6', 'mat'); kapiMil = y.bitir(); kapi.add(kapiMil); })();

    /* ================= KABLOLAR ================= */
    var GOV_F = [V(24, 0.5, -7), V(23.1, 0.5, -5.6), V(22.55, 2.2, -4.4), V(22.5, 7.4, -3), V(22.2, 9.1, -2.35), V(21, 9.1, -1.9), V(19.6, 9.25, -1.15), V(11, 9.35, -1.1), V(2.5, 9.3, -1.1)];
    var GOV_B = [V(23.6, 0.5, -12.8), V(23.3, 0.5, -16.5), V(22.8, 0.95, -19.6), V(21.6, 1.05, -20.3), V(20.6, 0.55, -21.3), V(18, 0.5, -21.75), V(12.4, 0.5, -21.8), V(8, 0.5, -21.8), V(1.6, 0.55, -21.5), V(0.7, 1.0, -20.5), V(-0.35, 0.95, -20.2), V(-0.75, 0.5, -18.5), V(-0.75, 0.45, -8), V(-0.75, 0.45, -1), V(-0.4, 0.45, 1.2), V(3.4, 0.4, 1.5), V(6.6, 0.4, 1.8)];
    var tel = null, telU = { uT: { value: 0 }, uZ: { value: 0 }, uG: { value: new Float32Array(16) } };
    var ISARET = { BT: 1, LCD: 2, PIR: 3, BUZ: 4, SERVO: 5, GAZ: 6, DHT: 7, HALKA: 8, SALON: 9, MUTFAK: 10, ROLE: 11, TOPRAK: 12, BAHCE: 13, LDR: 14, USB: 15 };
    (function () {
      // kurulu hal: uçların yeri parçaların evdeki duruşundan hesaplanır
      var m4 = new T.Matrix4(), bir = V(1, 1, 1);
      function uc(p, ad) { var u = par[p].uc[ad], e = par[p].ev; m4.compose(e.p, e.q, bir); return { p: V(u.p[0] * 0.1, u.p[1] * 0.1, u.p[2] * 0.1).applyMatrix4(m4), y: V(u.y[0], u.y[1], u.y[2]).applyQuaternion(e.q) }; }
      var R = '#c8232c', S = '#1b1d21', n5 = 0, nG = 0, sayF = 0, sayB = 0, kovan = new EV.Yapi(), poz = [], nor = [], col = [], at = [], an = [], ind = [], halkalar = new EV.Yapi();
      function v5() { return uc('serit5', n5++ % 10); } function vG() { return uc('seritG', nG++ % 16); }
      // paket kesiti: altıgen dizilim
      var HEX = [[0, 0]]; for (var h = 1; h < 4; h++) for (var a = 0; a < 6 * h; a++) { var t6 = a / h, k6 = Math.floor(t6), f6 = t6 - k6, A = k6 * PI / 3, B = (k6 + 1) * PI / 3; HEX.push([h * (Math.cos(A) * (1 - f6) + Math.cos(B) * f6), h * (Math.sin(A) * (1 - f6) + Math.sin(B) * f6)]); }
      function yakin(gov, p) { var en = 1e9, r = 0, i, c = V(0, 0, 0), d = V(0, 0, 0); for (i = 0; i < gov.length - 1; i++) { d.subVectors(gov[i + 1], gov[i]); var u = sin(c.subVectors(p, gov[i]).dot(d) / d.lengthSq(), 0, 1), l = c.copy(gov[i]).addScaledVector(d, u).distanceTo(p); if (l < en) { en = l; r = i + u; } } return r; }
      function nokta(gov, s) { var i = Math.min(gov.length - 2, Math.floor(s)); return gov[i].clone().lerp(gov[i + 1], s - i); }
      function dupont(u, c) { var q2 = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), u.y), m = new T.Matrix4().compose(u.p.clone().multiplyScalar(10), q2, bir); kovan.yigin.push(kovan.m.clone()); kovan.m.copy(m); kovan.yuva(2.4, 13, 2.4, 0.5, 0, 6.5, 0, c || '#16181b', 'plastik'); kovan.cek(); return u.p.clone().addScaledVector(u.y, 1.28); }
      function boru(nk, renk, no) {
        var e = new T.CatmullRomCurve3(nk, false, 'centripetal', 0.5), L = e.getLength(), n = Math.max(12, Math.min(110, Math.round(L * 1.5))), g = new T.TubeGeometry(e, n, 0.066, 5), p = g.attributes.position, q2 = g.attributes.normal, t0 = poz.length / 3, c = new T.Color(renk), i;
        for (i = 0; i < p.count; i++) { poz.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(q2.getX(i), q2.getY(i), q2.getZ(i)); col.push(c.r, c.g, c.b); at.push(Math.floor(i / 6) / n * L / 60); an.push(no || 0); } for (i = 0; i < g.index.count; i++) ind.push(t0 + g.index.getX(i)); g.dispose(); return e;
      }
      /** a ucundan b ucuna; gov verilirse paketin içinden geçer, cihaza en yakın yerde ayrılır */
      function bagla(a, b, renk, gov, no, ara, cip) {
        var p0 = cip && cip.a ? a.p.clone() : dupont(a), p1 = cip && cip.b ? b.p.clone() : dupont(b), nk = [cip && cip.a ? a.p.clone() : a.p.clone().addScaledVector(a.y, 1.1), p0.clone(), p0.clone().addScaledVector(a.y, 0.55)], i;
        if (gov) {
          var k = gov === GOV_F ? sayF++ : sayB++, o = HEX[k % HEX.length], r = 0.145, bas = yakin(gov, nk[2]), son = cip && cip.son || yakin(gov, p1.clone().addScaledVector(b.y, 1.2)), yon = V(0, 0, 0), ust = V(0, 1, 0), yan = V(0, 0, 0), s;
          bas = Math.max(0.15, Math.min(bas, 1)); var dur = []; for (s = bas; s < son - 0.12; s = Math.floor(s + 1 + 1e-6)) dur.push(s); dur.push(son);
          dur.forEach(function (w) { var c = nokta(gov, w), e = nokta(gov, Math.min(gov.length - 1.001, w + 0.05)), f = nokta(gov, Math.max(0, w - 0.05)); yon.subVectors(e, f).normalize(); var u2 = Math.abs(yon.y) > 0.75 ? V(1, 0, 0) : ust; yan.crossVectors(yon, u2).normalize(); var dik = V(0, 0, 0).crossVectors(yan, yon).normalize(); nk.push(c.addScaledVector(yan, o[0] * r).addScaledVector(dik, o[1] * r)); });
        }
        (ara || []).forEach(function (w) { nk.push(w.clone()); });
        nk.push(p1.clone().addScaledVector(b.y, 0.7), p1.clone()); if (!(cip && cip.b)) nk.push(b.p.clone().addScaledVector(b.y, 1.1));
        return boru(nk, renk, no);
      }
      function direncTak(e, u) { var p = e.getPointAt(u), t = e.getTangentAt(u), m = new T.Matrix4().compose(p.multiplyScalar(10), new T.Quaternion().setFromUnitVectors(V(1, 0, 0), t), bir); kovan.yigin.push(kovan.m.clone()); kovan.m.copy(m); kovan.torna([[0, -3.2], [1, -3.1], [1.25, -2.4], [1, -1.7], [1, 1.7], [1.25, 2.4], [1, 3.1], [0, 3.2]], 0, 0, 0, '#d8b98a', 'plastik', 0, 0, PI / 2, 12); [[-2.3, '#e8641b', 1.28], [-1, '#e8641b', 1.05], [0.2, '#6b3a1c', 1.05], [2.3, '#caa23c', 1.28]].forEach(function (w) { kovan.sil(w[2], w[2], 0.55, w[0], 0, 0, w[1], 'plastik', 0, 0, PI / 2, 12); }); kovan.cek(); }
      var F = GOV_F, B = GOV_B, I = ISARET, LH = { b: true }, LM = { b: true, son: 5.85 }, LS = { b: true, son: 6.1 }, e;
      // besleme
      bagla(uc('uno', '5V'), uc('serit5', 9), R, null, 0, [V(30.6, 1.6, -11), V(29.4, 1.4, -14.2)]); n5 = 0; bagla(uc('uno', 'GND1'), uc('seritG', 15), S, null, 0, [V(30.9, 1.8, -12), V(30.3, 1.5, -15.8)]); nG = 0;
      // ön demet: LCD, PIR, buzzer, servo
      [['D7', 'RS', '#e0b11c'], ['D8', 'EN', '#3b78d8'], ['D10', 'D4', '#37a05a'], ['D11', 'D5', '#d9762a'], ['D12', 'D6', '#8b57c9'], ['D13', 'D7', '#c9ccd2']].forEach(function (w, i) { bagla(uc('uno', w[0]), uc('lcd', w[1]), w[2], F, I.LCD, [V(9.3 + i * 0.35, 11.2, -1.25 - i * 0.05)]); });
      bagla(v5(), uc('lcd', 'VDD'), R, F, 0, [V(8.6, 11.1, -1.3)]); bagla(vG(), uc('lcd', 'VSS'), S, F, 0, [V(8.2, 11.1, -1.35)]);
      bagla(uc('uno', 'D2'), uc('pir', 'OUT'), '#e0b11c', F, I.PIR); bagla(v5(), uc('pir', 'VCC'), R, F, 0); bagla(vG(), uc('pir', 'GND'), S, F, 0);
      bagla(uc('uno', 'D3'), uc('buzzer', 'P'), '#d9762a', F, I.BUZ); bagla(vG(), uc('buzzer', 'N'), S, F, 0);
      e = bagla(uc('buzzer', 'P'), uc('ledKirmizi', 'A'), '#d9762a', F.slice(6, 8), I.BUZ, [V(11.7, 12.5, -1.5)]); direncTak(e, 0.9); bagla(vG(), uc('ledKirmizi', 'K'), S, F, 0, [V(11, 12.5, -1.6)]);
      var sv = uc('servo', 'K'); [['D9', '#e08a1e', I.SERVO], [v5, R, 0], [vG, '#6b3a1c', 0]].forEach(function (w, i) { var a = typeof w[0] === 'string' ? uc('uno', w[0]) : w[0](), b = { p: sv.p.clone().add(V(0, (i - 1) * 0.13, 0)), y: sv.y }; bagla(a, b, w[1], F, w[2], [V(21.1, 8, -3.2), V(21.15, 6.4, -3.6)], { b: true }); });
      // arka demet: mutfak, salon, bahçe
      bagla(uc('uno', 'A0'), uc('mq2', 'AO'), '#37a05a', B, I.GAZ); bagla(v5(), uc('mq2', 'VCC'), R, B, 0); bagla(vG(), uc('mq2', 'GND'), S, B, 0);
      bagla(uc('uno', 'D4'), uc('dht', 'S'), '#3b78d8', B, I.DHT); bagla(v5(), uc('dht', 'VCC'), R, B, 0); bagla(vG(), uc('dht', 'GND'), S, B, 0);
      bagla(uc('uno', 'A4'), uc('halka', 'DIN'), '#37a05a', B, I.HALKA); bagla(v5(), uc('halka', 'V'), R, B, 0); bagla(vG(), uc('halka', 'G'), S, B, 0);
      e = bagla(uc('uno', 'D6'), uc('ledMutfak', 'A'), '#e0b11c', B, I.MUTFAK, [V(13.1, 2, -22.1), V(12.9, 9, -22.1), V(12.75, 9.8, -21), V(12.8, 9.85, -19), V(13.8, 9.97, -18.25), V(16.4, 9.95, -18.25)], LM); direncTak(e, 0.93); bagla(vG(), uc('ledMutfak', 'K'), S, B, 0, [V(13.3, 2, -22.15), V(13.1, 9, -22.15), V(12.55, 9.75, -21), V(12.6, 9.75, -18.9), V(13.8, 9.94, -18.45), V(16.6, 9.94, -18.45)], LM);
      e = bagla(uc('uno', 'D5'), uc('ledSalon', 'A'), '#e0b11c', B, I.SALON, [V(11.7, 2, -22.1), V(11.9, 9, -22.1), V(12.25, 9.75, -21), V(12.25, 9.75, -12.9), V(11.2, 9.95, -11.85), V(7, 9.95, -11.85)], LS); direncTak(e, 0.95); bagla(vG(), uc('ledSalon', 'K'), S, B, 0, [V(11.5, 2, -22.15), V(11.7, 9, -22.15), V(12.4, 9.75, -21), V(12.4, 9.75, -12.6), V(11.2, 9.94, -12.05), V(6.8, 9.94, -12.05)], LS);
      bagla(uc('uno', 'A3'), uc('role', 'IN'), '#8b57c9', B, I.ROLE); bagla(v5(), uc('role', 'VCC'), R, B, 0); bagla(vG(), uc('role', 'GND'), S, B, 0);
      bagla(uc('uno', 'A2'), uc('lm3932', 'AO'), '#37a05a', B, I.TOPRAK, [V(9.4, 0.5, 3)]); bagla(v5(), uc('lm3932', 'VCC'), R, B, 0, [V(9.6, 0.5, 3.4)]); bagla(vG(), uc('lm3932', 'GND'), S, B, 0, [V(9.5, 0.5, 3.2)]);
      e = bagla(uc('uno', 'A5'), uc('ledBahce', 'A'), '#e0b11c', B, I.BAHCE, [V(7.9, 1, 3.2), V(7.95, 9.9, 3.2)], LH); direncTak(e, 0.9); bagla(vG(), uc('ledBahce', 'K'), S, B, 0, [V(8.3, 1, 3.1), V(8.3, 10, 3.2)], LH);
      // kısa bağlantılar
      bagla(uc('catal', 'A'), uc('lm3932', 'A'), '#c9ccd2', null, I.TOPRAK, [V(3, 6.2, 5.6)]); bagla(uc('catal', 'B'), uc('lm3932', 'B'), '#6a6e76', null, I.TOPRAK, [V(3.3, 6.4, 6)]);
      bagla(uc('uno', 'D0'), uc('hc06', 'TXD'), '#3b78d8', null, I.BT, [V(24.2, 1.6, -4.5)]); e = bagla(uc('uno', 'D1'), uc('hc06', 'RXD'), '#37a05a', null, I.BT, [V(24.4, 1.8, -4.2)]); direncTak(e, 0.55);
      bagla(v5(), uc('hc06', 'VCC'), R, null, 0, [V(23.5, 0.6, -11), V(23.5, 0.5, -5)]); bagla(vG(), uc('hc06', 'GND'), S, null, 0, [V(23.3, 0.6, -11), V(23.3, 0.5, -5)]);
      bagla(uc('uno', 'A1'), uc('ldr', 'A'), '#d9762a', null, I.LDR, [V(30.5, 2.4, -13.4), V(26.5, 2.2, -18), V(22.6, 2.4, -14.6), V(22.5, 8.4, -14.2)], LH); bagla(vG(), uc('ldr', 'K'), S, null, 0, [V(22.9, 2.2, -14.4), V(22.7, 8.4, -13.8)], LH);
      var ro = uc('role', 'NO'), rc = uc('role', 'COM'), pa = uc('pompa', 'A'), pb = uc('pompa', 'B'); bagla({ p: ro.p, y: ro.y }, { p: pa.p, y: pa.y }, R, null, I.ROLE, [V(-3.2, 2.4, -8.6), V(-3.2, 6.9, -6.9), V(-3.2, 6.2, -5.4)], { a: true, b: true }); bagla({ p: rc.p, y: rc.y }, { p: pb.p, y: pb.y }, S, null, I.ROLE, [V(-2.4, 2.2, -8.6), V(-2.2, 6.9, -6.9), V(-2, 6.2, -5.4)], { a: true, b: true });
      var us = uc('uno', 'USB'); // USB kablosu: masanın sağına uzanır
      var uy = new EV.Yapi(), up = us.p.clone().multiplyScalar(10); uy.yuva(10.6, 9, 20, 2, up.x, up.y, up.z + 14, '#1f6fe0', 'parlak'); uy.kutu(8.4, 8, 8, up.x, up.y, up.z + 2, '#c9cdd1', 'krom'); uy.tel([[up.x, up.y, up.z + 22], [up.x + 4, up.y, up.z + 34], [up.x + 30, 4, up.z + 52], [360, -3, 10], [470, -3, -10], [640, -3, 60], [900, -3, 40]], 2, '#1f6fe0', 'parlak', 90); uy.bitir(ek);
      // kablo bağları
      [[F, 2.6], [F, 3.4], [F, 6.6], [F, 7.35], [B, 1.4], [B, 5.5], [B, 7.5], [B, 11.5], [B, 12.3], [B, 12.8]].forEach(function (w, i) { var c = nokta(w[0], w[1]), d = nokta(w[0], w[1] + 0.05).sub(nokta(w[0], w[1] - 0.05)).normalize(), m = new T.Matrix4().compose(c.multiplyScalar(10), new T.Quaternion().setFromUnitVectors(V(0, 0, 1), d), bir), r = i < 2 ? 4.3 : i < 4 ? 3.6 : i < 7 ? 4.6 : 3.2; halkalar.yigin.push(halkalar.m.clone()); halkalar.m.copy(m); halkalar.ekle(new T.TorusGeometry(r, 0.55, 6, 24), '#101215', 'plastik'); halkalar.kutu(2.4, 2, 2.6, 0, r + 0.6, 0, '#101215', 'plastik'); halkalar.cek(); });
      var g = new T.BufferGeometry(); [['position', poz, 3], ['normal', nor, 3], ['color', col, 3], ['aT', at, 1], ['aN', an, 1]].forEach(function (w) { g.setAttribute(w[0], new T.Float32BufferAttribute(w[1], w[2])); }); g.setIndex(ind);
      var m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, emissive: '#ffffff' });
      m.onBeforeCompile = function (s) {
        s.uniforms.uT = telU.uT; s.uniforms.uZ = telU.uZ; s.uniforms.uG = telU.uG;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aT,aN;varying float vT;uniform float uG[16];varying float vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=aT;vG=uG[int(aN+.5)];');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vT,vG;uniform float uT,uZ;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vT>uT)discard;')
          .replace('#include <emissivemap_fragment>', 'float dal=fract(vT*6.-uZ);totalEmissiveRadiance=vColor.rgb*vG*(.25+1.6*smoothstep(.72,1.,dal));');
      };
      tel = new T.Group(); var tm = new T.Mesh(g, m); tm.castShadow = tm.receiveShadow = true; tel.add(tm); var kg = kovan.bitir(), hg = halkalar.bitir(); tel.add(kg, hg); tel.userData = { kovan: kg, bag: hg }; kok.add(tel);
    })();

    /* ================= ARABA ================= */
    var araba = new T.Group(), ar = { x: 15.95, z: 22, a: 0, v: 0, don: 0, mod: '', bekle: 0, far: 0 }, tek = [], farM, stopM;
    (function () {
      var g = new T.Group(), y = new EV.Yapi(), K1 = '#c9162b';
      function yan(nk, d, b) { var s = new T.Shape(); s.moveTo(nk[0][0], nk[0][1]); for (var i = 1; i < nk.length; i++) { var u = nk[i]; if (u.length === 2) s.lineTo(u[0], u[1]); else s.quadraticCurveTo(u[0], u[1], u[2], u[3]); } s.closePath(); var e = new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b * 0.6, bevelSegments: 4, curveSegments: 10 }); e.translate(0, 0, -(d - 2 * b) / 2); e.rotateY(-PI / 2); return e; }
      // yandan görünüş: +x ön (sonra -z yönüne döner). Ölçü milimetre
      y.ekle(yan([[-32, 6], [-33, 9, -32, 13], [-31, 15.5, -26, 15.8], [22, 14.6], [30, 13.6, 32.5, 10.5], [33.5, 8, 32, 5], [26.5, 4.2], [26, 9.4, 20.5, 9.6], [15, 9.4, 14.6, 4], [-14.4, 4], [-15, 9.4, -20.5, 9.6], [-26, 9.4, -26.6, 4.4], [-31, 5]], 26.5, 1.8), K1, 'parlak');
      y.ekle(yan([[-25, 15], [-20, 20.6, -13, 21.2], [-3, 21.8, 4, 20.6], [9, 19, 15.5, 14.6]], 21.5, 1.8), '#0e1116', 'parlak');   // camlar
      y.ekle(yan([[-19, 20.2], [-14, 21.9, -6, 22], [0, 21.9, 4.6, 20.9], [3, 20.6], [-18, 19.8]], 19.6, 0.9), K1, 'parlak');       // tavan
      y.kutu(27, 1.4, 64, 0, 4.2, 0, '#101215', 'plastik'); y.kutu(22, 2.6, 1, 0, 8, -32.6, '#0b0d10', 'plastik'); y.kutu(12, 2.4, 0.6, 0, 8.6, 33, '#e8e8e2', 'plastik'); y.kutu(24, 0.9, 5, 0, 18.4, 30, K1, 'parlak'); [-8, 8].forEach(function (x) { y.kutu(1, 3, 2, x, 16.6, 30, '#0e1116', 'plastik'); });
      [[-12.4, 16.4, -6], [12.4, 16.4, -6]].forEach(function (w) { y.yuva(3, 2, 2.4, 0.8, w[0], w[1], w[2], K1, 'parlak'); });
      y.bitir(g);
      farM = new T.MeshStandardMaterial({ color: '#f5f5ee', emissive: '#fff3d0', emissiveIntensity: 0.1, roughness: 0.2 }); stopM = new T.MeshStandardMaterial({ color: '#7a0d16', emissive: '#ff1a24', emissiveIntensity: 0.1, roughness: 0.3 });
      [-9.4, 9.4].forEach(function (x) { var f = new T.Mesh(new T.SphereGeometry(0.19, 14, 10), farM); f.scale.set(1.7, 0.9, 0.7); f.position.set(x * 0.1, 1.12, -3.12); g.add(f); var s = new T.Mesh(new T.BoxGeometry(0.62, 0.17, 0.08), stopM); s.position.set(x * 0.1, 1.22, 3.27); g.add(s); });
      [[-11.6, -20.5], [11.6, -20.5], [-11.6, 20.5], [11.6, 20.5]].forEach(function (w, i) { var t = new T.Group(), q2 = new EV.Yapi(), R2 = PI / 2; q2.torna([[2.6, -2], [4.5, -2], [5, -1.5], [5, 1.5], [4.5, 2], [2.6, 2]], 0, 0, 0, '#15171a', 'mat', 0, 0, R2, 28); q2.sil(3.2, 3.2, 3.2, 0, 0, 0, '#2a2d32', 'metal', 0, 0, R2, 24); for (var k = 0; k < 5; k++) q2.kutu(4.2, 0.9, 6, 0, 0, 0, '#cfd3d7', 'metal', k * PI / 5, 0, 0); q2.sil(0.9, 0.9, 4.5, 0, 0, 0, '#e5233a', 'metal', 0, 0, R2, 12); q2.bitir(t); t.position.set(w[0] * 0.1, 0.5, w[1] * 0.1); g.add(t); tek.push(t); if (i < 2) t.userData.on = true; t.rotation.order = 'YXZ'; });
      araba.add(g); araba.userData.ad = 'araba'; kok.add(araba);
    })();
    var farI = new T.SpotLight('#ffedc8', 0, 34, 0.5, 0.6, 1.4); farI.position.set(0, 1.3, -3.4); farI.target.position.set(0, 0, -14); araba.add(farI, farI.target);

    /* ================= ÇAKMAK VE GAZ ================= */
    var cakmak = new T.Group(), gazAc = false, gazOda = 0, gazSen = 0, cakY = 0;
    (function () {
      var y = new EV.Yapi(); y.yuva(23, 58, 11, 4, 0, 29, 0, '#2a62c9', 'parlak'); y.yuva(23.4, 3, 11.4, 2, 0, 58, 0, '#1b1d20', 'plastik'); y.yuva(22, 13, 10.6, 3, 0, 66, 0, '#cfd3d7', 'krom'); y.sil(3.4, 3.4, 7, 5, 73, 0, '#55585d', 'metal', PI / 2, 0, 0, 24); y.yuva(9, 3, 8, 1, 8, 71.5, 0, '#d2202f', 'plastik'); y.sil(1.3, 1.3, 4, -5, 73.6, 0, '#9ea2a6', 'metal', 0, 0, 0, 14); y.bitir(cakmak);
      cakmak.userData.ad = 'cakmak'; cakmak.visible = false; kok.add(cakmak);
    })();
    function yumusak(renk) { return EV.doku(64, 64, 1, function (x) { var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(' + renk + ',1)'); g.addColorStop(0.35, 'rgba(' + renk + ',.42)'); g.addColorStop(1, 'rgba(' + renk + ',0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }); }
    var NG = dusuk ? 120 : 220, gp = [], gg = new T.BufferGeometry(), gzP = new Float32Array(NG * 3), gzA = new Float32Array(NG), gSon = 0;
    gg.setAttribute('position', new T.BufferAttribute(gzP, 3).setUsage(T.DynamicDrawUsage)); gg.setAttribute('aA', new T.BufferAttribute(gzA, 1).setUsage(T.DynamicDrawUsage)); for (var gi = 0; gi < NG; gi++) gp.push({ t: 9, o: 1, x: 0, y: -50, z: 0, u: 0, v: 0, w: 0 });
    var gazN = new T.Points(gg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uM: { value: yumusak('222,230,200') }, uK: { value: 1 }, uI: { value: 1 } },
      vertexShader: 'attribute float aA;varying float vA;uniform float uK;void main(){vA=aA;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=uK*(1.6+3.4*(1.-aA))/-p.z;}', fragmentShader: 'uniform sampler2D uM;uniform float uI;varying float vA;void main(){vec4 c=texture2D(uM,gl_PointCoord);gl_FragColor=vec4(c.rgb*uI,c.a*vA*.17);}' })); gazN.frustumCulled = false; gazN.visible = false; kok.add(gazN);

    /* ================= IŞIK VEREN PARÇALAR ================= */
    var I = { salon: lamba('#ffcb86', 6.3, 8.5, -11.95, 30, true), mutfak: lamba('#ffcb86', 17, 8.5, -18.35, 24, true), bahce: lamba('#ffc47c', 8.15, 7, 5, 30, true), halka: lamba('#ffffff', 7.3, 6.6, -19.6, 26, true), alarm: lamba('#ff2a20', 11.4, 18.4, 2.2, 26, true) };
    I.bahce.shadow.camera.near = 2.4;      // lambanın hemen yanındaki ince kablolar duvara kalın şerit düşürmesin
    var hal = {}, halD = yumusak('255,255,255'); function hale(ad, c, b, k2) { var s = new T.Sprite(new T.SpriteMaterial({ map: halD, color: c, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); s.scale.setScalar(b); k2.add(s); hal[ad] = s; return s; }
    hale('salon', '#ffb648', 3.4, par.ledSalon.g).position.y = 0.6; hale('mutfak', '#ffb648', 3.4, par.ledMutfak.g).position.y = 0.6; hale('bahce', '#ffb648', 4.2, par.ledBahce.g).position.y = 0.6; hale('alarm', '#ff2a1c', 4, par.ledKirmizi.g).position.y = 0.6; hale('halka', '#ffffff', 7.5, par.halka.g).position.y = 0.5;
    hale('far1', '#ffe9bd', 2.4, araba).position.set(-0.94, 1.12, -3.4); hale('far2', '#ffe9bd', 2.4, araba).position.set(0.94, 1.12, -3.4);

    /* ================= DURUM VE FİZİK ================= */
    var D0 = { kur: 0, kurH: 0, tel: 0, gece: 0, geceH: 0, toprak: 72, kuru: 1, calisiyor: false, t: 0, kapi: 0, su: 4.6, dhtS: 24, dhtN: 45 };
    var MONTAJ = 3.4, pirSon = -9, gurN = 0, tus = { ileri: 0, sag: 0 };

    function yerles(p, t) { // masadan eve: yay çizerek
      var u = yum(t), y = Math.sin(u * PI) * (9 + p.sira * 0.6); p.g.position.lerpVectors(p.masa.p, p.ev.p, u); p.g.position.y += p.ev === p.masa ? 0 : y; p.g.quaternion.slerpQuaternions(p.masa.q, p.ev.q, u);
    }
    function alan(x, z) { // arabanın girebileceği yer
      if (x > 10.3 && x < 31.4 && z > 3 && z < YOL - 0.2) return true; if (x > 10.3 && x < 22.5 && z > 0.05 && z < 3.2) return true;
      if (x > 14.14 && x < 17.86 && z > -0.7 && z < 0.2) return true; return x > 12.7 && x < 21.4 && z < -0.55 && z > -11.9;
    }
    function sigar(x, z, a) { var c = Math.cos(a), s = Math.sin(a), i, k = [[-1.32, -3.2], [1.32, -3.2], [-1.32, 3.2], [1.32, 3.2], [-1.32, -1.1], [1.32, -1.1], [-1.32, 1.1], [1.32, 1.1]]; for (i = 0; i < 8; i++) { var px = x + k[i][0] * c + k[i][1] * s, pz = z - k[i][0] * s + k[i][1] * c; if (!alan(px, pz)) return false; } if (D0.kapi < 62 && z - 3.3 < 0 && z + 3.3 > -1.2) return false; return true; }
    function kapida() { return ar.z - 3.4 < -0.4 && ar.z + 3.4 > -4.95 && Math.abs(ar.x - 15.95) < 3.2; }

    function arabaFizik(dt) {
      var hv = 0, hd = 0, hiz = 9.5;
      if (ar.mod === 'gel') { // kendiliğinden eve: şeride gir, kapıyı bekle, içeri gir
        var dx = 15.95 - ar.x; hd = sin(-dx * 0.22 * (ar.v < 0 ? -1 : 1) * 2 - ar.a * 1.6, -1, 1);
        if (ar.z > 9.4) hv = Math.min(hiz, 2 + (ar.z - 8.6) * 2); else if (ar.z > 5 && D0.kapi < 80) hv = Math.max(0, (ar.z - 8.2) * 1.5); else hv = ar.z > -8.5 ? Math.min(5.2, 0.8 + (ar.z + 8.6) * 1.6) : 0;
        if (ar.z <= -8.4) { ar.mod = ''; ayar.olay && ayar.olay('park'); }
      } else if (ar.mod === 'git') {
        hd = sin(ar.a * 1.6 - (15.95 - ar.x) * 0.4, -1, 1); if (ar.z < 0 && D0.kapi < 80) hv = 0; else hv = -Math.min(6.5, 0.8 + (22 - ar.z) * 1.6); if (ar.z > 21.8) { ar.mod = ''; ayar.olay && ayar.olay('cikti'); }
      } else { hv = tus.ileri * (tus.ileri > 0 ? hiz : 6); hd = -tus.sag; }
      ar.v += sin(hv - ar.v, -22 * dt, 22 * dt); ar.don += (hd - ar.don) * Math.min(1, dt * 9); if (Math.abs(ar.v) < 0.02 && !hv) ar.v = 0;
      if (ar.v) {
        var na = ar.a + ar.v * Math.tan(ar.don * 0.55) / 4.1 * dt, nx = ar.x - Math.sin(na) * ar.v * dt, nz = ar.z - Math.cos(na) * ar.v * dt;
        if (sigar(nx, nz, na)) { ar.x = nx; ar.z = nz; ar.a = na; } else { if (Math.abs(ar.v) > 3) ayar.olay && ayar.olay('carpti'); ar.v *= -0.25; if (Math.abs(ar.v) < 0.4) ar.v = 0; }
      }
      araba.position.set(ar.x, 0, ar.z); araba.rotation.y = ar.a;
      tek.forEach(function (t) { t.rotation.x -= ar.v * dt / 0.5; if (t.userData.on) t.rotation.y = ar.don * 0.5; });
      // PIR yalnızca kapının önünde hareket eden şeyi görür
      if (ar.z > 0.5 && ar.z < 15 && ar.x < 26 && Math.abs(ar.v) > 0.5) pirSon = D0.t;
    }

    function fizik(dt) {
      var i, p, k = D0; k.t += dt;
      // montaj: parçalar sırayla uçar, sonra kablolar döşenir
      if (k.kur !== k.kurH) { k.kur += sin(k.kurH - k.kur, -dt / MONTAJ * 1.4, dt / MONTAJ); liste.forEach(function (o) { yerles(o, (k.kur * (1 + 0.62) - o.sira / 9 * 0.62)); }); if (k.kur >= 1 || k.kur <= 0) golgeler(); }
      var tH = k.kur >= 1 ? 1 : 0; k.tel += sin(tH - k.tel, -dt * 2.2, dt / 1.5); telU.uT.value = k.tel * 1.25; tel.visible = k.tel > 0; tel.userData.kovan.visible = k.tel > 0.02; tel.userData.bag.visible = k.tel > 0.6; if (k.tel >= 1 && !k.hazir) { k.hazir = true; golgeler(); ayar.olay && ayar.olay('hazir'); } if (k.tel < 1) k.hazir = false;
      var eg = yum((k.kur - 0.35) / 0.45); ek.visible = eg > 0.01; ek.scale.set(1, Math.max(eg, 0.01), 1); kapiMil.visible = k.kur > 0.3;
      k.gece += sin(k.geceH - k.gece, -dt * 1.1, dt * 1.1);

      // kapı: servo mili nereye dönerse; arada araba varsa dayanır kalır
      var hedef = C.servo; if (kapida() && hedef < k.kapi && hedef < 84) hedef = Math.max(hedef, Math.min(k.kapi, 84)); k.kapi += sin(hedef - k.kapi, -420 * dt, 420 * dt); kapi.rotation.x = k.kapi * PI / 180; par.servo.kol.rotation.y = -PI - k.kapi * PI / 180 * -1 + PI / 2 * 0 + Math.PI * 0.5;
      arabaFizik(dt);

      // gaz: çakmaktan çıkar, odaya yayılır; kapı açıksa çabuk dağılır
      cakY += sin((gazAc ? 1 : 0) - cakY, -dt * 1.6, dt * 1.6); cakmak.visible = cakY > 0.001 && k.kur > 0.9; var cu = yum(cakY); cakmak.position.set(16.2 + (1 - cu) * 5, -2.9 + (1 - cu) * 17 + 0.15 * Math.sin(k.t * 1.7), -19.9 + (1 - cu) * 9); cakmak.rotation.set(0.1, -0.5, -0.18 - (1 - cu) * 0.5);
      if (k.calisiyor) {
        var veriyor = gazAc && cakY > 0.9; gazOda += (veriyor ? 0.5 * (1 - gazOda) : 0) * dt; gazOda -= gazOda * (0.07 + 0.24 * k.kapi / 90) * (veriyor ? 0.25 : 1) * dt; if (gazOda < 0.002) gazOda = 0;
        gazSen += (gazOda - gazSen) * dt * (gazOda > gazSen ? 1.5 : 0.75);
        G.gaz = 108 + 760 * gazSen / (gazSen + 0.22) * 1.05 + Math.sin(k.t * 7.3) * 2 + Math.sin(k.t * 2.1) * 3;
        gSon += veriyor ? dt * (dusuk ? 26 : 46) : 0; while (gSon > 1) { gSon--; p = gp[gurN = (gurN + 1) % NG]; p.t = 0; p.o = 2.6 + Math.random() * 2; p.x = cakmak.position.x + 1.05; p.y = cakmak.position.y + 7.3; p.z = cakmak.position.z + 0.2; p.u = (Math.random() - 0.3) * 0.9; p.v = 1.1 + Math.random() * 1.2; p.w = -0.6 - Math.random() * 0.9; }
      }
      var varG = false; for (i = 0; i < NG; i++) { p = gp[i]; if (p.t < p.o) { varG = true; p.t += dt; p.u += (Math.sin(p.y * 1.7 + i) * 1.4 - p.u * 0.5) * dt; p.w += (Math.cos(p.x * 1.3 + i) * 1.1 - p.w * 0.6) * dt; p.v *= 1 - 0.35 * dt; p.x = sin(p.x + p.u * dt, 12.9, 21.2); p.y += p.v * dt; p.z = sin(p.z + p.w * dt, -22.1, -12.8); var o = p.t / p.o; gzA[i] = Math.min(1, o * 6) * (1 - o); } else { gzA[i] = 0; p.y = -50; } gzP[i * 3] = p.x; gzP[i * 3 + 1] = p.y; gzP[i * 3 + 2] = p.z; }
      gazN.visible = varG; if (varG) { gg.attributes.position.needsUpdate = gg.attributes.aA.needsUpdate = true; gazN.material.uniforms.uI.value = 0.25 + 0.75 * (1 - k.gece); }

      // toprak ve su: röle çekince pompa döner
      var akar = C.role && k.hazir; if (k.calisiyor) { k.toprak += akar ? 7.5 * dt : -0.34 * k.kuru * dt; k.toprak = sin(k.toprak, 4, 96); if (k.kuru > 1 && k.toprak < 26) k.kuru = 1; k.su += ((akar ? 3.4 : 4.6) - k.su) * dt * (akar ? 0.12 : 0.3); }
      G.toprak = 1000 - k.toprak * 7 + Math.sin(k.t * 5) * 2;
      var ks = k.toprak / 100; toprakM.color.setRGB(0.15 - 0.105 * ks, 0.085 - 0.06 * ks, 0.045 - 0.033 * ks); toprakM.roughness = 0.97 - 0.35 * ks;
      var sol = 1 - yum((k.toprak - 8) / 34); bitki.rotation.z = -0.5 * sol; bitki.rotation.x = 0.3 * sol + Math.sin(k.t * 0.9) * 0.012; bitki.scale.set(1 - 0.08 * sol, 1 - 0.28 * sol, 1 - 0.08 * sol); bitki.userData.m.color.setHSL(0.27 - 0.13 * sol, 0.42 - 0.1 * sol, 0.38);
      su.scale.y = k.su; su.position.y = 0.25 + k.su / 2; damla.visible = akar; if (akar) { var m = new T.Matrix4(); for (i = 0; i < 14; i++) { var f = (k.t * 2.6 + i / 14) % 1; m.makeTranslation(-0.2 + f * 0.16 + Math.sin(i * 5) * 0.03, 4.75 - f * f * 1.25, 2.95 + f * 0.5 + Math.cos(i * 7) * 0.03); damla.setMatrixAt(i, m); } damla.instanceMatrix.needsUpdate = true; par.pompa.g.position.x = par.pompa.ev.p.x + Math.sin(k.t * 90) * 0.012; }

      // sensörlerin gördüğü
      G.pir = k.t - pirSon < 2.4; var isk = 1 - 0.965 * k.gece; G.ldr = 1023 * (1 - isk * 0.86) * 0.96 + 4; G.sicaklik = k.dhtS + (C.salon > 0.5 ? 0.6 : 0); G.nem = k.dhtN + (akar ? 3 : 0);
    }

    /* ---------- Kartın çıkışlarını görünür yapar ---------- */
    var lcdNo = -1, halNo = -1, kirmizi = 0, renkO = new T.Color(), gucT = telU.uG.value;
    function goster(dt) {
      var n = D0.gece, k, b = D0.hazir ? 1 : 0, i;
      gun.intensity = 2.25 * (1 - n); ay.intensity = 0.3 * n; sah.environmentIntensity = 0.86 * (1 - n) + 0.03 * n; ren.toneMappingExposure = 1 + 0.15 * n;
      ARKA.setRGB(0.0021 + 0.004 * (1 - n), 0.0024 + 0.0045 * (1 - n), 0.0033 + 0.006 * (1 - n)); sah.fog.color.copy(ARKA);
      function led(ad, l, g, s) { par[ad].mal.emissiveIntensity = 0.04 + 3.4 * g; hal[l].material.opacity = g * (0.42 + 0.4 * n); I[l].intensity = g * s * (0.55 + 0.45 * n); }
      led('ledSalon', 'salon', C.salon * b, 190); led('ledMutfak', 'mutfak', C.mutfak * b, 150); led('ledBahce', 'bahce', C.bahce * b, 230);
      kirmizi += ((C.ses > 0 ? 1 : 0) * b - kirmizi) * Math.min(1, dt * 22); led('ledKirmizi', 'alarm', kirmizi, 120);
      if (C.halkaNo !== halNo) { halNo = C.halkaNo; var t = [0, 0, 0]; for (i = 0; i < 12; i++) { var h = C.halka, r = h[i * 3] / 255, g = h[i * 3 + 1] / 255, m = h[i * 3 + 2] / 255; par.halka.leds[i].material.emissive.setRGB(r * r, g * g, m * m); par.halka.leds[i].material.emissiveIntensity = 4.2; t[0] += r * r; t[1] += g * g; t[2] += m * m; } var en = Math.max(t[0], t[1], t[2]); D0.halG = Math.min(1, en / 7); if (en) I.halka.color.setRGB(t[0] / en, t[1] / en, t[2] / en); hal.halka.material.color.copy(I.halka.color); }
      I.halka.intensity = (D0.halG || 0) * 210 * (0.5 + 0.5 * n) * b; hal.halka.material.opacity = (D0.halG || 0) * 0.5 * b;
      if (C.lcd.no !== lcdNo) { lcdNo = C.lcd.no; EV.lcdCiz(par.lcd.tuval, C.lcd); par.lcd.dokusu.needsUpdate = true; } par.lcd.ekran.emissiveIntensity = 0.06 + 0.2 * n;
      var u = par.uno.led, z = C.son || 0; u.ON.emissiveIntensity = b * 2.4; u.L.emissiveIntensity = b * C.L * 3; u.TX.emissiveIntensity = b * (z - C.tx < 8e5 ? 2.6 : 0); u.RX.emissiveIntensity = b * (C.rx && z - C.rx < 1.6e6 ? 2.6 : 0);
      par.mq2.led.emissiveIntensity = b * 1.6; par.role.led.emissiveIntensity = b * 1.1; par.role.ledG.emissiveIntensity = C.role ? 2.6 : 0.05; par.hc06.led.emissiveIntensity = b * (D0.bagli ? 2.4 : D0.t * 2.5 % 1 < 0.5 ? 2.4 : 0);
      ar.far += ((n > 0.5 && ar.z > -7 ? 1 : 0) - ar.far) * Math.min(1, dt * 5); farM.emissiveIntensity = 0.1 + 4 * ar.far; farI.intensity = 160 * ar.far; hal.far1.material.opacity = hal.far2.material.opacity = 0.5 * ar.far; stopM.emissiveIntensity = 0.15 + (ar.v < -0.1 || (ar.mod && !ar.v) ? 2.4 : 0.9 * ar.far);
      // kablolarda akan işaret
      telU.uZ.value = D0.t * 1.5; function G2(ad, v) { var j = ISARET[ad]; gucT[j] += ((b && D0.akis ? v : 0) - gucT[j]) * Math.min(1, dt * 8); }
      G2('BT', z - C.tx < 2e6 || (C.rx && z - C.rx < 3e6) ? 1 : 0.15); G2('LCD', D0.lcdT > 0 ? 1 : 0.1); G2('PIR', G.pir ? 1 : 0); G2('BUZ', C.ses > 0 ? 1 : 0); G2('SERVO', Math.abs(C.servo - D0.servoO || 0) > 0.05 ? 1 : 0.12); G2('GAZ', sin((G.gaz - 130) / 300, 0.08, 1)); G2('DHT', D0.t % 2.5 < 0.5 ? 0.9 : 0); G2('HALKA', D0.halG ? 0.9 : 0); G2('SALON', C.salon); G2('MUTFAK', C.mutfak); G2('ROLE', C.role ? 1 : 0); G2('TOPRAK', sin(1 - D0.toprak / 60, 0.1, 1)); G2('BAHCE', C.bahce); G2('LDR', D0.gece > 0.5 ? 0.6 : 0.2);
      D0.servoO = C.servo; D0.lcdT = lcdNo !== D0.lcdS ? 0.4 : (D0.lcdT || 0) - dt; D0.lcdS = lcdNo;
    }
    function golgeler() { for (var k in I) if (I[k].castShadow) I[k].shadow.needsUpdate = true; gunG = 2; }
    /** Gölge haritaları yalnızca bir şey oynadığında yeniden çizilir. */
    var gunG = 2, izK = '';
    function golgeBak() {
      var s = D0.kur.toFixed(4) + D0.kapi.toFixed(1) + ar.x.toFixed(2) + ar.z.toFixed(2) + ar.a.toFixed(2) + cakY.toFixed(2) + (D0.toprak / 2 | 0) + ek.scale.y.toFixed(3);
      if (s !== izK) { izK = s; gunG = 2; if (D0.gece > 0.02 && I.bahce.intensity > 1) I.bahce.shadow.needsUpdate = true; }
      if (gunG > 0) { gunG--; gun.shadow.needsUpdate = true; }
    }

    /* ================= KAMERA ================= */
    var KAM = { giris: [11.5, 0, -22, 0.14, 1.16, 116], genel: [13, 3.4, -2.5, 0.66, 0.72, 86], on: [13.5, 6.4, 2, 0.12, 0.2, 68], garaj: [15.9, 2.4, 2, 0.5, 0.42, 40], mutfak: [17.2, 3.6, -18.6, 0.16, 0.86, 40], salon: [6.6, 4, -15.5, -0.2, 0.94, 50], kart: [26, 0.6, -7.5, 0.5, 0.86, 38], bahce: [1.4, 3, 1.4, -0.62, 0.42, 42], ekran: [11.2, 13.2, 0, 0.05, 0.12, 30] };
    var kh = { x: 0, y: 0, z: 0, a: 0, e: 0, r: 0 }, kn = {}, genis = 1, oran = 1, kay = 0; function kamera(ad, hemen) { var k = KAM[ad]; if (!k) return; kh.x = k[0]; kh.y = k[1]; kh.z = k[2]; kh.a = k[3]; kh.e = k[4]; kh.r = k[5]; if (hemen) Object.assign(kn, kh); kh.ad = ad; }
    kamera('giris', true);
    function kamCiz(dt) { var u = 1 - Math.exp(-dt * 4.2), k; for (k in kh) if (k !== 'ad') kn[k] += (kh[k] - kn[k]) * u; var r = kn.r * genis, c = Math.cos(kn.e); kam.position.set(kn.x + Math.sin(kn.a) * c * r, kn.y + Math.sin(kn.e) * r, kn.z + Math.cos(kn.a) * c * r); kam.lookAt(kn.x, kn.y, kn.z); }

    function boyut() {
      var w = cv.clientWidth || 2, h = cv.clientHeight || 2; oran = w / h; ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, D0.pr || (dusuk ? 1.5 : 2))); ren.setSize(w, h, false); kam.aspect = oran; genis = oran < 1.5 ? 1 + (1.5 - oran) * 0.78 : 1;
      var s = kay * w; if (s) kam.setViewOffset(w, h, s / 2, 0, w, h); else kam.clearViewOffset(); kam.updateProjectionMatrix(); gazN.material.uniforms.uK.value = h * ren.getPixelRatio() / (2 * Math.tan(kam.fov * PI / 360)) * 0.5;
    }

    /* ---------- Dokunulan parça ---------- */
    var isin = new T.Raycaster(), fare = new T.Vector2();
    function bul(px, py) { var r = cv.getBoundingClientRect(); fare.set((px - r.left) / r.width * 2 - 1, -(py - r.top) / r.height * 2 + 1); isin.setFromCamera(fare, kam); var h = isin.intersectObjects([kok], true); for (var i = 0; i < h.length; i++) { var o = h[i].object; if (o.isSprite || o.isPoints || (o.material && o.material.isMeshBasicMaterial)) continue; while (o && !o.userData.ad) o = o.parent; return o ? o.userData.ad : ''; } return ''; }
    var iz = V(0, 0, 0); function ekranda(ad) { var o = ad === 'araba' ? araba : (par[ad] || par[ad + '2'] || par[ad + '5'] || par[ad + '0'] || {}).g; if (!o) return null; iz.setFromMatrixPosition(o.matrixWorld); iz.y += 1.4; iz.project(kam); return [(iz.x + 1) / 2 * cv.clientWidth, (1 - iz.y) / 2 * cv.clientHeight, iz.z < 1]; }

    liste.forEach(function (o) { yerles(o, 0); }); par.servo.kol.rotation.y = PI / 2; fizik(0); boyut();

    return {
      d: D0, araba: ar, tus: tus, kamera: kamera, kh: kh, boyut: boyut, bul: bul, ekranda: ekranda, ren: ren, parca: par, kam: kam, sahne: sah,
      kaydir: function (o) { if (kay !== o) { kay = o; boyut(); } },
      gaz: function (v) { gazAc = v; }, get gazAcik() { return gazAc; }, get gazOda() { return gazOda; },
      adim: fizik,
      ciz: function (dt) { goster(dt); golgeBak(); kamCiz(dt); ren.render(sah, kam); },
      golgeler: golgeler
    };
  };
})();
