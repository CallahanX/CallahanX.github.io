/* ==========================================================
   CALLAHAN // ev-parca.js — Akıllı Ev: kitteki parçaların 3D modelleri
   Hepsi kodla kurulur, dışarıdan model ya da görsel dosyası inmez.
   Ölçüler milimetre (gerçek parçaların ölçüleri), sahne santimetredir.
   Kart düzlemi x-z, üst yüz +y. Her parça { g: Group, uc: { AD: {p, y} } }
   döndürür; uc, kablonun takılacağı iğnenin yeri ve yönüdür.
   ========================================================== */
(function () {
  'use strict';
  var EV = window.EV = window.EV || {}, T = window.THREE;
  if (!T) return;

  /* ---------- Malzemeler ---------- */
  var M = EV.malzeme = {};
  function mal(ad, o) { o.vertexColors = true; M[ad] = new T.MeshStandardMaterial(o); M[ad].name = ad; }
  mal('mat', { roughness: 0.82, metalness: 0 });
  mal('plastik', { roughness: 0.42, metalness: 0 });
  mal('parlak', { roughness: 0.16, metalness: 0 });
  mal('metal', { roughness: 0.34, metalness: 1 });
  mal('krom', { roughness: 0.14, metalness: 1 });
  mal('saydam', { roughness: 0.12, metalness: 0, transparent: true, opacity: 0.42, depthWrite: false });

  var renk = new T.Color();
  function lin(h) { renk.set(h); return [renk.r, renk.g, renk.b]; }

  /* ---------- Yapı: küçük geometrileri malzemeye göre tek gövdede toplar ---------- */
  function Yapi() { this.k = {}; this.m = new T.Matrix4(); this.yigin = []; }
  Yapi.prototype = {
    it: function (x, y, z, rx, ry, rz) { this.yigin.push(this.m.clone()); this.m.multiply(new T.Matrix4().compose(new T.Vector3(x || 0, y || 0, z || 0), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(1, 1, 1))); return this; },
    cek: function () { this.m = this.yigin.pop(); return this; },
    ekle: function (geo, c, ml, x, y, z, rx, ry, rz) {
      var b = this.k[ml || 'mat'] || (this.k[ml || 'mat'] = { p: [], n: [], c: [], i: [] });
      var m = new T.Matrix4().compose(new T.Vector3(x || 0, y || 0, z || 0), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(1, 1, 1)).premultiply(this.m);
      var nm = new T.Matrix3().getNormalMatrix(m), v = new T.Vector3(), P = geo.attributes.position, N = geo.attributes.normal, t0 = b.p.length / 3, j, col = lin(c);
      for (j = 0; j < P.count; j++) {
        v.fromBufferAttribute(P, j).applyMatrix4(m); b.p.push(v.x * 0.1, v.y * 0.1, v.z * 0.1);
        v.fromBufferAttribute(N, j).applyMatrix3(nm).normalize(); b.n.push(v.x, v.y, v.z); b.c.push(col[0], col[1], col[2]);
      }
      if (geo.index) for (j = 0; j < geo.index.count; j++) b.i.push(t0 + geo.index.getX(j)); else for (j = 0; j < P.count; j++) b.i.push(t0 + j);
      geo.dispose(); return this;
    },
    kutu: function (w, h, d, x, y, z, c, ml, rx, ry, rz) { return this.ekle(new T.BoxGeometry(w, h, d), c, ml, x, y, z, rx, ry, rz); },
    /** Kenarları yuvarlatılmış kutu */
    yuva: function (w, h, d, r, x, y, z, c, ml, rx, ry, rz) { return this.ekle(yuvarKutu(w, h, d, r), c, ml, x, y, z, rx, ry, rz); },
    sil: function (r1, r2, h, x, y, z, c, ml, rx, ry, rz, seg) { return this.ekle(new T.CylinderGeometry(r1, r2, h, seg || 24), c, ml, x, y, z, rx, ry, rz); },
    torna: function (pr, x, y, z, c, ml, rx, ry, rz, seg) { return this.ekle(new T.LatheGeometry(pr.map(function (q) { return new T.Vector2(q[0], q[1]); }), seg || 28), c, ml, x, y, z, rx, ry, rz); },
    tel: function (nk, r, c, ml, n) { return this.ekle(new T.TubeGeometry(new T.CatmullRomCurve3(nk.map(function (q) { return new T.Vector3(q[0], q[1], q[2]); }), false, 'centripetal'), n || nk.length * 6, r, 6), c, ml); },
    bitir: function (g) {
      g = g || new T.Group();
      for (var k in this.k) {
        var b = this.k[k], q = new T.BufferGeometry();
        q.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); q.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); q.setIndex(b.i);
        var ms = new T.Mesh(q, M[k]); ms.castShadow = k !== 'saydam'; ms.receiveShadow = true; g.add(ms);
      }
      return g;
    }
  };
  EV.Yapi = Yapi;

  function yuvarDik(w, d, r, del) {
    var s = new T.Shape(), x = w / 2, y = d / 2;
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
    s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
    (del || []).forEach(function (q) { var h = new T.Path(); h.absarc(q[0], -q[1], q[2], 0, Math.PI * 2, true); s.holes.push(h); });
    return s;
  }
  function yuvarKutu(w, h, d, r) {
    var g = new T.ExtrudeGeometry(yuvarDik(w - r * 0.9, d - r * 0.9, Math.max(r * 0.55, 0.05)), { depth: h - r * 0.9, bevelEnabled: true, bevelThickness: r * 0.45, bevelSize: r * 0.45, bevelSegments: 2, curveSegments: 4 });
    g.translate(0, 0, -(h - r * 0.9) / 2); g.rotateX(-Math.PI / 2); return g;
  }
  EV.yuvarDik = yuvarDik; EV.yuvarKutu = yuvarKutu;

  /* ---------- Dokular ---------- */
  var aniso = 8;
  EV.doku = function (w, h, k, ciz, srgb) {
    var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
    var x = c.getContext('2d'); x.scale(k, k); ciz(x, w, h);
    var t = new T.CanvasTexture(c); if (srgb !== false) t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; return t;
  };
  function yazi(x, s, px, py, b, c, hiza, ac) { x.save(); x.translate(px, py); if (ac) x.rotate(ac); x.font = '600 ' + b + 'px Arial, sans-serif'; x.textAlign = hiza || 'center'; x.textBaseline = 'middle'; x.fillStyle = c || '#eef2f4'; x.fillText(s, 0, 0); x.restore(); }
  function pad(x, px, py, r, c) { x.fillStyle = c || '#cfd3cf'; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); x.fillStyle = '#20242a'; x.beginPath(); x.arc(px, py, r * 0.45, 0, 7); x.fill(); }
  /** Bakır yollar: kartın renginden biraz açık ince çizgiler (sabit tohum, her açılışta aynı) */
  function yollar(x, w, h, c, n, toh) {
    var s = toh || 7; function R() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    x.strokeStyle = c; x.lineWidth = 0.28; x.lineCap = 'round';
    for (var i = 0; i < n; i++) {
      var px = R() * w, py = R() * h, yon = Math.floor(R() * 8), u; x.beginPath(); x.moveTo(px, py);
      for (var k = 0; k < 3; k++) { u = 1 + R() * w * 0.16; var a = yon * Math.PI / 4; px += Math.cos(a) * u; py += Math.sin(a) * u; x.lineTo(px, py); yon += R() < 0.5 ? 1 : -1; }
      x.stroke(); x.fillStyle = c; x.beginPath(); x.arc(px, py, 0.45, 0, 7); x.fill();
    }
  }

  /** Baskı devre: gövde + üst yüz dokusu. ciz(x, w, d) milimetreyle çizer. */
  function kart(w, d, r, c, yuz, del, ciz, arka, k) {
    var g = new T.Group(), s = yuvarDik(w, d, r, del), y = new Yapi();
    var go = new T.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false, curveSegments: 8 }); go.rotateX(-Math.PI / 2);
    y.ekle(go, c, 'plastik');
    function yuzey(f, alt) {
      var sg = new T.ShapeGeometry(s, 8), p = sg.attributes.position, uv = sg.attributes.uv;
      for (var i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, (p.getY(i) + d / 2) / d);
      sg.rotateX(-Math.PI / 2); sg.scale(0.1, 0.1, 0.1);
      var t = EV.doku(w, d, k || 9, function (x) { x.fillStyle = yuz; x.fillRect(0, 0, w, d); f(x, w, d); });
      var ms = new T.Mesh(sg, new T.MeshStandardMaterial({ map: t, roughness: 0.38, metalness: 0.05, side: alt ? T.BackSide : T.FrontSide }));
      ms.position.y = alt ? -0.002 : 0.162; ms.receiveShadow = true; g.add(ms);
    }
    yuzey(ciz, false); if (arka) yuzey(arka, true);
    return { g: g, y: y, w: w, d: d };
  }

  /* ---------- Ortak küçük parçalar (hepsi kartın üstünde, y = 1.6) ---------- */
  var U = 1.6, ALTIN = '#d9b25a', GUMUS = '#c9cdd1', KARA = '#15171a';
  function smd(y, x, z, ry, c, w, u) { w = w || 2; u = u || 1.25; y.it(x, U, z, 0, ry || 0, 0); y.kutu(w * 0.62, 0.55, u, 0, 0.3, 0, c || KARA, 'mat'); y.kutu(w * 0.2, 0.5, u, -w * 0.4, 0.28, 0, GUMUS, 'metal'); y.kutu(w * 0.2, 0.5, u, w * 0.4, 0.28, 0, GUMUS, 'metal'); y.cek(); }
  function soic(y, x, z, ry, n, w, u) { y.it(x, U, z, 0, ry || 0, 0); y.kutu(u, 1.5, w, 0, 0.9, 0, '#1b1d20', 'plastik'); for (var i = 0; i < n; i++) { var px = (i - (n - 1) / 2) * 1.27; y.kutu(0.42, 0.18, 1.1, px, 0.2, w / 2 + 0.45, GUMUS, 'metal'); y.kutu(0.42, 0.18, 1.1, px, 0.2, -w / 2 - 0.45, GUMUS, 'metal'); } y.cek(); }
  /** Yatık iğne dizisi: (x,z) ilk iğne, adım yönü (ax,az), dışarı yönü (ox,oz) */
  function igne(y, x, z, n, ax, az, ox, oz, boy) {
    boy = boy || 9; var uc = [];
    for (var i = 0; i < n; i++) {
      var px = x + ax * 2.54 * i, pz = z + az * 2.54 * i;
      y.kutu(2.5, 2.5, 2.5, px, U + 1.25, pz, KARA, 'plastik');
      y.kutu(ox ? boy : 0.64, 0.64, oz ? boy : 0.64, px + ox * boy / 2, U + 1.3, pz + oz * boy / 2, ALTIN, 'metal');
      uc.push({ p: [px + ox * 1.6, U + 1.3, pz + oz * 1.6], y: [ox, 0, oz] });
    }
    return uc;
  }
  function direk(y, x, z, c) { y.sil(1.1, 1.1, 0.5, x, U + 0.25, z, c, 'metal'); }
  function trimpot(y, x, z, ry) { y.it(x, U, z, 0, ry || 0, 0); y.kutu(9.5, 5, 9.5, 0, 2.5, 0, '#2f6fd0', 'plastik'); y.sil(2.2, 2.2, 0.8, 0, 5.1, 0, '#d9c27a', 'metal'); y.kutu(3.4, 0.5, 0.7, 0, 5.5, 0, '#8d7a3c', 'metal'); y.kutu(0.7, 0.5, 3.4, 0, 5.5, 0, '#8d7a3c', 'metal'); y.cek(); }
  function kondan(y, x, z, r, h, c) { y.sil(r, r, h, x, U + h / 2 + 0.6, z, c || '#c8ccd0', 'metal'); y.kutu(r * 2.1, 0.8, r * 2.1, x, U + 0.4, z, KARA, 'plastik'); y.ekle(new T.CircleGeometry(r * 0.92, 18, 0, Math.PI * 0.8), '#1b1d20', 'mat', x, U + h + 0.63, z, -Math.PI / 2, 0, 0); }
  function kristal(y, x, z, ry) { y.it(x, U, z, 0, ry || 0, 0); y.yuva(11, 3.6, 4.6, 2, 0, 1.9, 0, '#d4d7da', 'krom'); y.cek(); }

  var P = EV.parca = {};
  function son(k, uc, ek) { k.y.bitir(k.g); var o = { g: k.g, uc: uc || {} }; if (ek) for (var a in ek) o[a] = ek[a]; return o; }

  /* ================= ARDUINO UNO R3 (68,6 x 53,4) ================= */
  P.uno = function () {
    var W = 68.6, D = 53.4, MM = 0.0254, mav = '#0d4a8f';
    function X(mil) { return mil * MM - W / 2; } function Z(mil) { return D / 2 - mil * MM; }
    var del = [[X(600), Z(2000), 1.6], [X(550), Z(100), 1.6], [X(2600), Z(1400), 1.6], [X(2600), Z(300), 1.6]];
    var pin = {}, ust = ['SCL', 'SDA', 'AREF', 'GND3', 'D13', 'D12', 'D11', 'D10', 'D9', 'D8'], ust2 = ['D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1', 'D0'], alt = ['NC', 'IOREF', 'RES', '3V3', '5V', 'GND1', 'GND2', 'VIN'], alt2 = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'];
    var k = kart(W, D, 2.6, '#0a3a72', mav, del, function (x, w, d) {
      function px(mil) { return mil * MM; } function pz(mil) { return d - mil * MM; }
      yollar(x, w, d, '#1c62b4', 130, 11);
      x.strokeStyle = '#e8eef4'; x.lineWidth = 0.25;
      yazi(x, 'UNO', px(1790), pz(1560), 6.4, '#f2f6fa'); x.strokeRect(px(1480), pz(1690), px(640), px(260));
      yazi(x, 'ARDUINO', px(1800), pz(1330), 2, '#dfe8f0');
      yazi(x, 'DIGITAL (PWM~)', px(1800), pz(1800), 1.7);
      var i, ad = ['', '', 'AREF', 'GND', '13', '12', '~11', '~10', '~9', '8'];
      for (i = 0; i < 10; i++) yazi(x, ad[i], px(740 + i * 100), pz(1895), 1.35, '#fff', 'center', -Math.PI / 2);
      ad = ['7', '~6', '~5', '4', '~3', '2', 'TX1', 'RX0']; for (i = 0; i < 8; i++) yazi(x, ad[i], px(1800 + i * 100), pz(1895), 1.35, '#fff', 'center', -Math.PI / 2);
      ad = ['', 'IOREF', 'RESET', '3.3V', '5V', 'GND', 'GND', 'VIN']; for (i = 0; i < 8; i++) yazi(x, ad[i], px(1100 + i * 100), pz(220), 1.2, '#fff', 'center', -Math.PI / 2);
      for (i = 0; i < 6; i++) yazi(x, 'A' + i, px(2000 + i * 100), pz(205), 1.3, '#fff', 'center', -Math.PI / 2);
      yazi(x, 'POWER', px(1450), pz(320), 1.6); yazi(x, 'ANALOG IN', px(2250), pz(320), 1.6);
      yazi(x, 'ON', px(2370), pz(1385), 1.3); yazi(x, 'L', px(1140), pz(1700), 1.3); yazi(x, 'TX', px(1140), pz(1390), 1.3); yazi(x, 'RX', px(1140), pz(1290), 1.3);
      del.forEach(function (q) { x.strokeStyle = '#cfd6dc'; x.lineWidth = 0.9; x.beginPath(); x.arc(q[0] + w / 2, q[1] + d / 2, 2.2, 0, 7); x.stroke(); });
    }, null, 12);
    var y = k.y, i;
    function soket(x0, n, zz, adlar) { // dişi başlık
      var c = X(x0) + (n - 1) * 1.27; y.kutu(n * 2.54, 8.4, 2.5, c, U + 4.2, zz, '#141619', 'plastik');
      for (var j = 0; j < n; j++) { var px = X(x0 + j * 100); y.kutu(1.1, 0.1, 1.1, px, U + 8.42, zz, '#050607', 'mat'); y.kutu(0.5, 0.12, 0.9, px, U + 8.43, zz, '#a98f4c', 'metal'); pin[adlar[j]] = { p: [px, U + 8.4, zz], y: [0, 1, 0] }; }
    }
    soket(740, 10, Z(2000), ust); soket(1800, 8, Z(2000), ust2); soket(1100, 8, Z(100), alt); soket(2000, 6, Z(100), alt2);
    // ATmega328P DIP-28
    var cx = X(1830), cz = Z(560);
    y.kutu(36.5, 1.6, 11, cx, U + 0.9, cz, '#101214', 'plastik'); y.yuva(35.4, 3.6, 7.2, 0.7, cx, U + 3.6, cz, '#212428', 'plastik');
    for (i = 0; i < 14; i++) { var qx = cx - 16.5 + i * 2.54; y.kutu(1.2, 2.2, 0.35, qx, U + 2.6, cz + 3.85, GUMUS, 'metal'); y.kutu(1.2, 2.2, 0.35, qx, U + 2.6, cz - 3.85, GUMUS, 'metal'); }
    y.sil(0.9, 0.9, 0.1, cx + 15.5, U + 5.42, cz, '#0c0d0f', 'mat');
    // USB-B, güç girişi, sıfırlama düğmesi
    y.yuva(16, 10.8, 12, 0.8, X(0) + 1.8, U + 5.5, Z(1500), '#c4c8cc', 'krom'); y.kutu(0.3, 7.6, 8.2, X(0) - 6.25, U + 5.5, Z(1500), '#14161a', 'mat');
    y.kutu(0.5, 2.4, 5.4, X(0) - 6.2, U + 6, Z(1500), '#e9ebec', 'plastik');
    y.yuva(13.6, 10.8, 9, 0.8, X(0) + 5, U + 5.4, Z(300), '#17191c', 'plastik'); y.sil(3.2, 3.2, 0.4, X(0) - 1.9, U + 6.2, Z(300), '#050607', 'mat', 0, 0, Math.PI / 2); y.sil(0.9, 0.9, 3, X(0) - 0.8, U + 6.2, Z(300), GUMUS, 'metal', 0, 0, Math.PI / 2);
    y.kutu(6.2, 3.2, 6.2, X(260), U + 1.6, Z(1990), GUMUS, 'metal'); y.sil(1.7, 1.7, 1.6, X(260), U + 4, Z(1990), '#c62232', 'plastik');
    // CH340, kristaller, elektrolitikler, regülatör, ICSP
    soic(y, X(850), Z(1180), 0, 8, 3.9, 10); kristal(y, X(1130), Z(1560), Math.PI / 2); kristal(y, X(2120), Z(1290), Math.PI / 2);
    kondan(y, X(820), Z(330), 3.2, 5.6); kondan(y, X(1090), Z(330), 3.2, 5.6);
    y.kutu(6.5, 1.7, 3.5, X(620), U + 0.9, Z(660), '#1b1d20', 'plastik'); y.kutu(3, 0.3, 2, X(620), U + 0.2, Z(740), GUMUS, 'metal');
    for (i = 0; i < 6; i++) { var ix = X(2555) + (i % 2) * 2.54, iz = Z(1000) + (i >> 1) * 2.54; y.kutu(2.5, 2.5, 2.5, ix, U + 1.25, iz, KARA, 'plastik'); y.kutu(0.64, 8, 0.64, ix, U + 4, iz, ALTIN, 'metal'); }
    [[520, 860], [520, 930], [640, 980], [720, 980], [960, 860], [1040, 860], [1260, 1000], [1340, 1000], [1420, 1000], [1560, 1040], [1650, 1040], [1750, 1040], [2280, 1120], [2370, 1120], [1260, 1180], [1340, 1180]].forEach(function (q, j) { smd(y, X(q[0]), Z(q[1]), j % 3 ? 0 : Math.PI / 2, j % 4 === 1 ? '#b08a5a' : KARA); });
    var led = {}; function L(ad, mil, mz, c) { var ms = new T.Mesh(new T.BoxGeometry(0.16, 0.06, 0.09), new T.MeshStandardMaterial({ color: '#e9e6da', emissive: c, emissiveIntensity: 0, roughness: 0.4 })); ms.position.set(X(mil) * 0.1, 0.2, Z(mz) * 0.1); k.g.add(ms); led[ad] = ms.material; }
    L('L', 1220, 1700, '#ffb52e'); L('TX', 1220, 1390, '#ffd23e'); L('RX', 1220, 1290, '#ffd23e'); L('ON', 2370, 1310, '#46ff5a');
    pin.USB = { p: [X(0) - 6, U + 5.5, Z(1500)], y: [-1, 0, 0] };
    return son(k, pin, { led: led });
  };

  /* ================= HC-06 BLUETOOTH (15,5 x 37) ================= */
  P.hc06 = function () {
    var W = 15.5, D = 37, k = kart(W, D, 0.8, '#123d78', '#15468a', [], function (x, w, d) {
      yollar(x, w, d, '#225fae', 26, 5); yazi(x, 'VCC GND TXD RXD', w / 2, 4.6, 1.25); yazi(x, 'LEVEL:3.3V', w / 2, 8.6, 1.1);
      x.fillStyle = '#1f6b3a'; x.fillRect(1.2, 10, w - 2.4, 20.5); x.fillStyle = '#b79a52'; x.fillRect(1.2, 30.2, w - 2.4, 6.2);
      x.strokeStyle = '#3c5a2e'; x.lineWidth = 1; x.beginPath(); for (var i = 0; i < 5; i++) { var a = 2.6 + i * 2.5; x.moveTo(a, 36); x.lineTo(a, 31.4); x.lineTo(a + 1.25, 31.4); x.lineTo(a + 1.25, 35.4); } x.stroke();
      for (i = 0; i < 13; i++) { x.fillStyle = '#d8c27a'; x.fillRect(0.6, 11 + i * 1.5, 1.3, 0.85); x.fillRect(w - 1.9, 11 + i * 1.5, 1.3, 0.85); }
    });
    var y = k.y, uc = igne(y, -3.81, -D / 2 + 1.4, 4, 1, 0, 0, -1);
    y.kutu(W - 2.4, 0.9, 20.4, 0, U + 0.45, 1.7, '#1d5f35', 'plastik'); y.kutu(7, 1, 7, 0.4, U + 1.3, -2.6, '#1b1d20', 'plastik'); y.kutu(4.4, 1, 4.4, -0.6, U + 1.3, 5.6, '#1b1d20', 'plastik'); y.kutu(3, 1, 1.4, 4, U + 1.3, 6.5, '#d4d7da', 'krom');
    [[-4, -11.5], [-1.5, -11.5], [1.5, -11.5], [4, -11.5]].forEach(function (q) { smd(y, q[0], q[1], 0, '#b08a5a', 1.6, 0.9); });
    var ms = new T.Mesh(new T.BoxGeometry(0.16, 0.07, 0.1), new T.MeshStandardMaterial({ color: '#eee', emissive: '#ff2a2a', emissiveIntensity: 0 })); ms.position.set(0.5, 0.21, -1.02); k.g.add(ms);
    return son(k, { VCC: uc[0], GND: uc[1], TXD: uc[2], RXD: uc[3] }, { led: ms.material });
  };

  /* ================= HC-SR501 PIR (32,7 x 24,5): kubbe +y yüzünde ================= */
  P.pir = function () {
    var W = 32.7, D = 24.5, k = kart(W, D, 1.2, '#123a76', '#15427f', [[-14, 0, 1.1], [14, 0, 1.1]], function (x, w, d) { yollar(x, w, d, '#225fae', 20, 3); }, function (x, w, d) { yollar(x, w, d, '#225fae', 60, 9); yazi(x, 'HC-SR501', w / 2, d * 0.72, 1.8); yazi(x, 'VCC OUT GND', w / 2, d - 4.4, 1.3); });
    var y = k.y, kub = [], i; for (i = 0; i <= 10; i++) { var a = i / 10 * Math.PI / 2; kub.push([11.5 * Math.cos(a), 5 + 10.5 * Math.sin(a)]); }
    y.yuva(23, 5, 23, 1, 0, U + 2.5, 0, '#eceeec', 'plastik'); y.torna([[11.5, 0]].concat(kub), 0, U, 0, '#f6f7f4', 'parlak', 0, 0, 0, 36);
    // Fresnel petekleri
    for (i = 0; i < 3; i++) { var r = 11.5 * Math.cos(0.35 + i * 0.38), h = 5 + 10.5 * Math.sin(0.35 + i * 0.38); y.ekle(new T.TorusGeometry(r + 0.05, 0.13, 5, 48), '#d5d8d3', 'plastik', 0, U + h, 0, Math.PI / 2, 0, 0); }
    for (i = 0; i < 10; i++) { var b = i / 10 * Math.PI * 2, nk = []; for (var j = 0; j <= 6; j++) { var q = j / 6 * 1.1 + 0.05; nk.push([11.55 * Math.cos(q) * Math.cos(b), U + 5 + 10.55 * Math.sin(q), 11.55 * Math.cos(q) * Math.sin(b)]); } y.tel(nk, 0.12, '#d5d8d3', 'plastik', 10); }
    // arka yüz: elemanlar ve iğneler
    y.it(0, 0, 0, Math.PI, 0, 0); y.it(0, -U, 0);
    soic(y, -9, 1, Math.PI / 2, 8, 3.9, 9.8); y.kutu(3.6, 1.6, 6.5, 11, U + 0.8, 4, '#1b1d20', 'plastik'); kondan(y, -14, -9, 1.8, 4.4); kondan(y, 13.8, -9.4, 1.8, 4.4); kondan(y, 13.8, 9.4, 1.8, 4.4);
    trimpotSari(-2); trimpotSari(6.5); function trimpotSari(px) { y.kutu(6.4, 4.4, 6.4, px, U + 2.2, -9, '#e08a1e', 'plastik'); y.sil(2, 2, 2.4, px, U + 3, -12.8, '#e7e0c8', 'plastik', Math.PI / 2, 0, 0); }
    [[2, 2], [4.5, 2], [2, 5], [4.5, 5], [-2, 4], [7, -2], [3, -3]].forEach(function (q, j) { smd(y, q[0], q[1], j % 2 ? 0 : Math.PI / 2); });
    y.cek(); y.cek();
    var uc = []; for (i = 0; i < 3; i++) { y.kutu(2.5, 2.5, 2.5, (i - 1) * 2.54, -1.25, 10.6, KARA, 'plastik'); y.kutu(0.64, 8, 0.64, (i - 1) * 2.54, -4, 10.6, ALTIN, 'metal'); uc.push({ p: [(i - 1) * 2.54, -2.6, 10.6], y: [0, -1, 0] }); }
    return son(k, { VCC: uc[0], OUT: uc[1], GND: uc[2] });
  };

  /* ================= DHT11 (15,5 x 31) ================= */
  P.dht = function () {
    var W = 15.5, D = 31, k = kart(W, D, 0.8, '#17191c', '#1c1f23', [], function (x, w) { yazi(x, 'DHT11', w / 2, 8, 1.7); yazi(x, 'S  V  G', w / 2, 4.9, 1.3); for (var i = 0; i < 4; i++) pad(x, w / 2 - 3.81 + i * 2.54, 10.4, 0.9); });
    var y = k.y, uc = igne(y, -2.54, -D / 2 + 1.4, 3, 1, 0, 0, -1), i, j;
    smd(y, 5.6, -9.4, Math.PI / 2, '#b08a5a', 1.7, 0.9); smd(y, -5.6, -9.4, Math.PI / 2, KARA, 1.7, 0.9);
    y.yuva(12.2, 5.6, 15.8, 0.8, 0, U + 2.8, 5.4, '#2a9fc4', 'plastik');
    for (i = 0; i < 4; i++) for (j = 0; j < 5; j++) if (!((i === 0 || i === 3) && (j === 0 || j === 4))) y.kutu(1.5, 0.1, 1.5, -3.9 + i * 2.6, U + 5.63, 0.2 + j * 2.6, '#0c3d4e', 'mat');
    return son(k, { S: uc[0], VCC: uc[1], GND: uc[2] });
  };

  /* ================= MQ-2 (32 x 20) ================= */
  P.mq2 = function () {
    var W = 32, D = 20, k = kart(W, D, 1, '#10427f', '#15508f', [[-13.6, -7.6, 1.3], [-13.6, 7.6, 1.3], [13.6, -7.6, 1.3], [13.6, 7.6, 1.3]], function (x, w, d) { yollar(x, w, d, '#2468b0', 26, 13); yazi(x, 'MQ-2', 7.6, d / 2, 2.5, '#fff', 'center', -Math.PI / 2); });
    var y = k.y, uc = igne(y, -W / 2 + 1.4, -3.81, 4, 0, 1, -1, 0), i;
    y.torna([[9.6, 0], [9.6, 1.6], [8.9, 2], [8.9, 8.6], [8.5, 9.2], [7.4, 9.4]], 3.6, U, 0, '#c9cdcf', 'metal', 0, 0, 0, 40);
    // tel kafes
    var t = EV.doku(64, 64, 2, function (x) { x.fillStyle = '#6c7274'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#d3d8d9'; x.lineWidth = 0.9; for (i = 0; i < 64; i += 2.6) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); } });
    var ms = new T.Mesh(new T.CircleGeometry(0.75, 32), new T.MeshStandardMaterial({ map: t, metalness: 0.85, roughness: 0.42 })); ms.rotation.x = -Math.PI / 2; ms.position.set(0.36, 1.098, 0); k.g.add(ms);
    smd(y, -9, -6.5, 0); smd(y, -9, 6.5, 0, '#b08a5a');
    var l = new T.Mesh(new T.BoxGeometry(0.16, 0.07, 0.1), new T.MeshStandardMaterial({ color: '#eee', emissive: '#ff3030', emissiveIntensity: 0 })); l.position.set(-0.62, 0.21, 0.72); k.g.add(l);
    return son(k, { VCC: uc[0], GND: uc[1], DO: uc[2], AO: uc[3] }, { led: l.material });
  };

  /* ================= RÖLE (43 x 17,5) ================= */
  P.role = function () {
    var W = 43, D = 17.5, k = kart(W, D, 0.8, '#0e3a66', '#124878', [], function (x, w, d) { yollar(x, w, d, '#1f639e', 26, 21); yazi(x, 'NO COM NC', w - 11, d / 2, 1.3, '#fff', 'center', -Math.PI / 2); });
    var y = k.y, uc = igne(y, -W / 2 + 1.4, -2.54, 3, 0, 1, -1, 0);
    y.yuva(19, 15.3, 15.4, 0.6, 1.5, U + 7.65, 0, '#1d6fb8', 'plastik');
    var t = EV.doku(19, 15.4, 12, function (x, w, h) { x.fillStyle = '#1d6fb8'; x.fillRect(0, 0, w, h); ['SRD-05VDC-SL-C', '10A 250VAC 10A 125VAC', '10A 30VDC 10A 28VDC'].forEach(function (s, i) { yazi(x, s, w / 2, 4 + i * 2.6, i ? 1.3 : 1.8, '#d8ebf8'); }); yazi(x, 'SONGLE', w / 2, 12.4, 1.8, '#d8ebf8'); });
    var ms = new T.Mesh(new T.PlaneGeometry(1.82, 1.46), new T.MeshStandardMaterial({ map: t, roughness: 0.42 })); ms.rotation.x = -Math.PI / 2; ms.position.set(0.15, 1.694, 0); k.g.add(ms);
    y.kutu(7.6, 10, 15.2, 16.6, U + 5, 0, '#1a63a8', 'plastik'); for (var i = 0; i < 3; i++) { y.sil(1.9, 1.9, 0.4, 16.4, U + 10.1, (i - 1) * 5.08, GUMUS, 'metal'); y.kutu(2.8, 0.3, 0.5, 16.4, U + 10.35, (i - 1) * 5.08, '#5a5f63', 'metal', 0, 0.6, 0); y.kutu(0.3, 3, 3, 20.45, U + 3.6, (i - 1) * 5.08, '#0a1c30', 'mat'); }
    smd(y, -12, -3, 0); smd(y, -12, 0, 0, '#b08a5a'); smd(y, -12, 3, 0); y.kutu(2.9, 1.1, 1.4, -14.5, U + 0.6, 5, '#1b1d20', 'plastik');
    function L(z, c) { var l = new T.Mesh(new T.SphereGeometry(0.13, 14, 10), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.05, roughness: 0.25 })); l.position.set(-1.72, 0.28, z); k.g.add(l); return l.material; }
    return son(k, { VCC: uc[0], GND: uc[1], IN: uc[2], COM: { p: [21, U + 3.6, 0], y: [1, 0, 0] }, NO: { p: [21, U + 3.6, -5.08], y: [1, 0, 0] } }, { led: L(0.62, '#ff2a30'), ledG: L(-0.62, '#35d05a') });
  };

  /* ================= 16x2 LCD (80 x 36) ================= */
  P.lcd = function () {
    var W = 80, D = 36, i, del = [[-37.5, -15.5, 1.5], [37.5, -15.5, 1.5], [-37.5, 15.5, 1.5], [37.5, 15.5, 1.5]];
    var k = kart(W, D, 0.8, '#0a5a34', '#0f6b3f', del, function (x, w, d) { yollar(x, w, d, '#17854f', 24, 17); del.forEach(function (q) { x.fillStyle = '#c9c3a0'; x.beginPath(); x.arc(q[0] + w / 2, q[1] + d / 2, 2.6, 0, 7); x.fill(); }); for (var j = 0; j < 16; j++) { x.fillStyle = '#d5c68b'; x.fillRect(8 + j * 2.54 - 0.9, 0.9, 1.8, 3.2); } yazi(x, '1', 5.4, 2.5, 1.6); yazi(x, '16', 49.4, 2.5, 1.6); });
    var y = k.y, uc = {}, ad = ['VSS', 'VDD', 'VO', 'RS', 'RW', 'EN', 'B0', 'B1', 'B2', 'B3', 'D4', 'D5', 'D6', 'D7', 'A', 'K'];
    // çerçeve: ortası açık siyah metal
    var s = yuvarDik(71.3, 24.2, 0.6), h = new T.Path(); h.moveTo(-32.6, -7.4); h.lineTo(-32.6, 7.4); h.lineTo(32.6, 7.4); h.lineTo(32.6, -7.4); h.closePath(); s.holes.push(h);
    var g = new T.ExtrudeGeometry(s, { depth: 6.2, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.5, bevelSegments: 2 }); g.rotateX(-Math.PI / 2); y.ekle(g, '#17191b', 'plastik', 0, U, 0.6);
    for (i = 0; i < 16; i++) { var px = -32 + i * 2.54; y.kutu(0.64, 7, 0.64, px, -2.6, -D / 2 + 2.5, ALTIN, 'metal'); uc[ad[i]] = { p: [px, -1.6, -D / 2 + 2.5], y: [0, -1, 0] }; }
    y.kutu(41, 2.4, 2.5, -12.95, -1.2, -D / 2 + 2.5, KARA, 'plastik');
    // camın altındaki görüntü: 16 x 2 karakter, 5 x 8 nokta
    var c = document.createElement('canvas'); c.width = 812; c.height = 184; var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso;
    var ekran = new T.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.12, roughness: 0.5 });
    var ms = new T.Mesh(new T.PlaneGeometry(6.52, 1.48), ekran); ms.rotation.x = -Math.PI / 2; ms.position.set(0, 0.74, 0.06); k.g.add(ms);
    var cam = new T.Mesh(new T.PlaneGeometry(6.52, 1.48), new T.MeshStandardMaterial({ color: '#0c140a', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.1 })); cam.rotation.x = -Math.PI / 2; cam.position.set(0, 0.79, 0.06); k.g.add(cam);
    return son(k, uc, { tuval: c, dokusu: t, ekran: ekran });
  };
  /** LCD belleğini (kod 4 bitlik yoldan yazar) noktalara çevirir. */
  EV.lcdCiz = function (c, L) {
    var x = c.getContext('2d'), F = window.AVR8.fontA00, n = 7.6, r, i, sx, sy;
    x.fillStyle = '#8fae1f'; x.fillRect(0, 0, c.width, c.height);
    var gr = x.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, 'rgba(20,40,0,.28)'); gr.addColorStop(0.5, 'rgba(255,255,160,.10)'); gr.addColorStop(1, 'rgba(20,40,0,.2)'); x.fillStyle = gr; x.fillRect(0, 0, c.width, c.height);
    for (r = 0; r < 2; r++) for (i = 0; i < 16; i++) {
      var h = L.acik ? L.ddram[r * 40 + i] : 32, px = 24 + i * 48, py = 23 + r * 72;
      for (sy = 0; sy < 8; sy++) { var b = h < 16 ? L.cgram[(h & 7) * 8 + sy] : F[h * 8 + sy]; for (sx = 0; sx < 5; sx++) { var ac = h < 16 ? b >> (4 - sx) & 1 : b >> sx & 1; x.fillStyle = ac ? '#18240a' : 'rgba(40,60,5,.10)'; x.fillRect(px + sx * n, py + sy * n, n - 0.9, n - 0.9); } }
    }
  };

  /* ================= SG90 SERVO: mil +y, gövde aşağıda ================= */
  P.servo = function () {
    var g = new T.Group(), y = new Yapi(), m = '#2349b8';
    y.yuva(22.7, 22.5, 12.2, 0.8, 0, -11.25, 0, m, 'parlak'); y.kutu(32.2, 2.4, 12, 0, -6.4, 0, m, 'parlak'); y.kutu(22.8, 0.4, 12.3, 0, -17.6, 0, '#1a388f', 'plastik');
    y.sil(5.9, 5.9, 4, -5.4, 2, 0, m, 'parlak'); y.sil(2.6, 2.6, 4, 1.2, 2, 0, m, 'parlak'); y.sil(2.3, 2.3, 3, -5.4, 5.3, 0, '#e9e6dc', 'plastik', 0, 0, 0, 20);
    [-14, 14].forEach(function (x) { y.sil(1.2, 1.2, 0.3, x, -5.1, 0, '#0d1c4a', 'mat'); });
    [[-10.4, -5], [10.4, -5], [-10.4, 5], [10.4, 5]].forEach(function (q) { y.sil(0.9, 0.9, 0.3, q[0], 0.1, q[1], GUMUS, 'metal'); });
    y.bitir(g);
    var t = EV.doku(18, 12, 14, function (x, w, h) { x.fillStyle = '#16181a'; x.fillRect(0, 0, w, h); x.fillStyle = '#d6c27e'; x.fillRect(0, 0, w, 4.4); yazi(x, 'Tower Pro', w / 2, 2.3, 2.6, '#101214'); yazi(x, 'Micro Servo', w / 2, 6.4, 2, '#e6e6e0'); yazi(x, '9g  SG90', w / 2, 9.4, 2.2, '#e6e6e0'); });
    [1, -1].forEach(function (s) { var ms = new T.Mesh(new T.PlaneGeometry(1.8, 1.2), new T.MeshStandardMaterial({ map: t, roughness: 0.35, metalness: 0.2 })); ms.position.set(0, -1.35, 0.614 * s); if (s < 0) ms.rotation.y = Math.PI; g.add(ms); });
    var kol = new T.Group(), k = new Yapi(); k.sil(3.5, 3.5, 2.2, 0, 1.1, 0, '#f0efe9', 'plastik'); k.yuva(16, 1.5, 4.2, 1, 8.5, 1.5, 0, '#f0efe9', 'plastik'); k.sil(1.3, 1.3, 1.2, 0, 2.5, 0, GUMUS, 'metal'); k.bitir(kol); kol.position.set(-0.54, 0.6, 0); g.add(kol);
    return { g: g, uc: { K: { p: [11.4, -18, 0], y: [1, 0, 0] } }, kol: kol };
  };

  /* ================= NEOPIXEL HALKA (12 LED, dış çap 37) ================= */
  P.halka = function () {
    var g = new T.Group(), y = new Yapi(), s = new T.Shape(), h = new T.Path(), leds = [], i; s.absarc(0, 0, 18.6, 0, Math.PI * 2); h.absarc(0, 0, 11.6, 0, Math.PI * 2, true); s.holes.push(h);
    var ge = new T.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false, curveSegments: 40 }); ge.rotateX(-Math.PI / 2); y.ekle(ge, '#121417', 'plastik');
    for (i = 0; i < 12; i++) {
      var a = -Math.PI / 2 + i / 12 * Math.PI * 2, px = Math.cos(a) * 15.1, pz = Math.sin(a) * 15.1;
      y.kutu(5, 1.5, 5, px, U + 0.75, pz, '#eceae4', 'plastik', 0, -a, 0);
      var m = new T.MeshStandardMaterial({ color: '#d9d2b4', emissive: '#000', roughness: 0.3 }), ms = new T.Mesh(new T.CircleGeometry(0.19, 20), m); ms.rotation.x = -Math.PI / 2; ms.position.set(px * 0.1, 0.315, pz * 0.1); g.add(ms); leds.push(ms);
      var b = a + Math.PI / 12; y.kutu(1.6, 0.6, 0.9, Math.cos(b) * 15.1, U + 0.3, Math.sin(b) * 15.1, '#b08a5a', 'mat', 0, -b, 0);
    }
    y.bitir(g);
    return { g: g, leds: leds, uc: { V: { p: [-2.6, 1, 17.6], y: [0, 0, 1] }, DIN: { p: [0, 1, 17.9], y: [0, 0, 1] }, G: { p: [2.6, 1, 17.6], y: [0, 0, 1] } } };
  };

  /* ================= Küçük elemanlar ================= */
  P.buzzer = function () { var g = new T.Group(), y = new Yapi(); y.torna([[0, 0], [6, 0], [6, 8.9], [5.6, 9.4], [1.5, 9.4], [1.5, 8.4], [0, 8.4]], 0, 0, 0, '#17191b', 'plastik', 0, 0, 0, 32); y.kutu(0.5, 6, 0.5, -3.8, -3, 0, GUMUS, 'metal'); y.kutu(0.5, 6, 0.5, 3.8, -3, 0, GUMUS, 'metal'); y.kutu(2, 0.1, 0.4, -3.8, 9.42, 0, '#e8e8e8', 'mat'); y.kutu(0.4, 0.1, 2, -3.8, 9.42, 0, '#e8e8e8', 'mat'); y.bitir(g); return { g: g, uc: { P: { p: [-3.8, -3, 0], y: [0, -1, 0] }, N: { p: [3.8, -3, 0], y: [0, -1, 0] } } }; };
  /** 5 mm LED, mercek +y, bacaklar aşağıda. bacak: bacak boyu */
  P.led = function (c, bacak) {
    bacak = bacak || 20; var g = new T.Group(), y = new Yapi(), pr = [[0, 0], [2.9, 0], [2.9, 1], [2.5, 1], [2.5, 6.1]], i;
    for (i = 1; i <= 7; i++) { var a = i / 7 * Math.PI / 2; pr.push([2.5 * Math.cos(a), 6.1 + 2.5 * Math.sin(a)]); }
    var ge = new T.LatheGeometry(pr.map(function (q) { return new T.Vector2(q[0] * 0.1, q[1] * 0.1); }), 24), m = new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.05, roughness: 0.18, transparent: true, opacity: 0.9 });
    var ms = new T.Mesh(ge, m); ms.castShadow = false; g.add(ms);
    y.kutu(0.5, bacak, 0.5, -1.27, -bacak / 2, 0, GUMUS, 'metal'); y.kutu(0.5, bacak * 0.88, 0.5, 1.27, -bacak * 0.44, 0, GUMUS, 'metal'); y.kutu(1.6, 2.2, 0.4, 0.7, 2.6, 0, '#8f8f8f', 'metal'); y.bitir(g);
    return { g: g, mal: m, uc: { A: { p: [-1.27, -bacak + 3, 0], y: [0, -1, 0] }, K: { p: [1.27, -bacak * 0.88 + 3, 0], y: [0, -1, 0] } } };
  };
  P.ldr = function (bacak) {
    bacak = bacak || 20; var g = new T.Group(), y = new Yapi(); y.sil(2.5, 2.5, 2, 0, 1, 0, '#8c3b22', 'plastik'); y.kutu(0.5, bacak, 0.5, -1.27, -bacak / 2, 0, GUMUS, 'metal'); y.kutu(0.5, bacak, 0.5, 1.27, -bacak / 2, 0, GUMUS, 'metal'); y.bitir(g);
    var t = EV.doku(10, 10, 12, function (x) { x.fillStyle = '#d9a77a'; x.fillRect(0, 0, 10, 10); x.strokeStyle = '#7c2416'; x.lineWidth = 0.9; x.beginPath(); for (var i = 0; i < 6; i++) { var q = 1.4 + i * 1.45; x.moveTo(i % 2 ? 1.2 : 2, q); x.lineTo(i % 2 ? 8 : 8.8, q); if (i < 5) { var e = i % 2 ? 1.6 : 8.4; x.moveTo(e, q); x.lineTo(e, q + 1.45); } } x.stroke(); });
    var ms = new T.Mesh(new T.CircleGeometry(0.235, 24), new T.MeshStandardMaterial({ map: t, roughness: 0.25 })); ms.rotation.x = -Math.PI / 2; ms.position.y = 0.203; g.add(ms);
    return { g: g, uc: { A: { p: [-1.27, -bacak + 3, 0], y: [0, -1, 0] }, K: { p: [1.27, -bacak + 3, 0], y: [0, -1, 0] } } };
  };
  /** 330 ohm direnç: turuncu, turuncu, kahverengi, altın */
  P.direnc = function () {
    var g = new T.Group(), y = new Yapi(), R = Math.PI / 2; y.torna([[0, -3.2], [1, -3.1], [1.25, -2.4], [1, -1.7], [1, 1.7], [1.25, 2.4], [1, 3.1], [0, 3.2]], 0, 1.2, 0, '#d8b98a', 'plastik', 0, 0, R, 16);
    [[-2.3, '#e8641b', 1.27], [-1, '#e8641b', 1.03], [0.2, '#6b3a1c', 1.03], [2.3, '#caa23c', 1.27]].forEach(function (q) { y.sil(q[2], q[2], 0.55, q[0], 1.2, 0, q[1], 'plastik', 0, 0, R, 16); });
    y.sil(0.28, 0.28, 54, 0, 1.2, 0, GUMUS, 'metal', 0, 0, R, 6); y.bitir(g); return { g: g, uc: {} };
  };

  /* ================= TOPRAK NEM SENSÖRÜ: çatal (20 x 60) ve karşılaştırıcı kartı ================= */
  P.catal = function () {
    var g = new T.Group(), y = new Yapi(), s = new T.Shape(); s.moveTo(-10, -30); s.lineTo(-10, 24); s.lineTo(-7, 30); s.lineTo(-4, 24); s.lineTo(-4, -10); s.absarc(0, -10, 4, Math.PI, 0, false); s.lineTo(4, 24); s.lineTo(7, 30); s.lineTo(10, 24); s.lineTo(10, -30); s.closePath();
    var ge = new T.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false, curveSegments: 12 }); ge.rotateX(Math.PI / 2); ge.translate(0, 1.6, 0); y.ekle(ge, '#a6a79c', 'plastik');
    y.kutu(19.9, 1.72, 14, 0, 0.8, -23, '#15171a', 'plastik'); var i; [-7, 7].forEach(function (x) { y.kutu(3.4, 0.1, 36, x, 1.66, 4, '#8b8d83', 'metal'); for (i = 0; i < 7; i++) y.sil(0.7, 0.7, 0.2, x + (i % 2 ? 1 : -1), 1.7, -12 + i * 5.4, '#d9d6c6', 'metal', 0, 0, 0, 10); });
    var uc = igne(y, -1.27, -28.6, 2, 1, 0, 0, -1, 7); y.bitir(g); return { g: g, uc: { A: uc[0], B: uc[1] } };
  };
  P.lm393 = function () {
    var W = 36, D = 15, k = kart(W, D, 0.8, '#10407c', '#154f92', [[7, 0, 2.2]], function (x, w, d) { yollar(x, w, d, '#2467b2', 24, 27); yazi(x, 'AO DO GND VCC', w - 5.6, d / 2, 1.3, '#fff', 'center', -Math.PI / 2); });
    var y = k.y, a = igne(y, W / 2 - 1.4, 3.81, 4, 0, -1, 1, 0), b = igne(y, -W / 2 + 1.4, -1.27, 2, 0, 1, -1, 0, 8);
    trimpot(y, -2, -2.6); soic(y, -2, 4.7, 0, 4, 3.6, 4.9); [[-12, -5], [-12, -1.7], [-12, 1.7], [-12, 5], [9.6, -5.5], [12, -5.5], [9.6, 5.5], [12, 5.5]].forEach(function (q, i) { smd(y, q[0], q[1], i > 3 ? Math.PI / 2 : 0, i % 3 ? KARA : '#b08a5a', 2.2, 1.3); });
    return son(k, { AO: a[0], DO: a[1], GND: a[2], VCC: a[3], A: b[0], B: b[1] });
  };
  P.yagmur = function () {
    var W = 54, D = 40, k = kart(W, D, 0.8, '#1a1d16', '#20241a', [[-24, -17, 1.6], [24, -17, 1.6], [-24, 17, 1.6], [24, 17, 1.6]], function (x, w, d) {
      x.strokeStyle = '#d99a4a'; x.lineWidth = 1.5; x.strokeRect(4, 3.6, 0.01, d - 7.2); x.beginPath(); x.moveTo(7.4, 3); x.lineTo(7.4, d - 3); x.moveTo(w - 4, 3); x.lineTo(w - 4, d - 3); for (var i = 0; i < 19; i++) { var px = 9 + i * 2.15; x.moveTo(px + 0.9, i % 2 ? 3 : 6); x.lineTo(px + 0.9, i % 2 ? d - 6 : d - 3); } x.stroke();
      x.beginPath(); x.moveTo(7.4, d - 3); x.lineTo(w - 6, d - 3); x.moveTo(9, 3); x.lineTo(w - 4, 3); x.stroke(); yazi(x, 'Raindrops module', 3.2, d / 2, 2.4, '#eee', 'center', -Math.PI / 2); yazi(x, 'MH-RD', w - 1.8, d / 2 + 9, 2, '#eee', 'center', -Math.PI / 2);
    });
    igne(k.y, W / 2 - 1.2, -1.27, 2, 0, 1, 1, 0, 6); return son(k);
  };
  P.rc522 = function () {
    var W = 60, D = 39.5, k = kart(W, D, 1, '#0c3c6e', '#114b84', [[-15, -17, 1.6], [-15, 17, 1.6], [26, -12.5, 1.6], [26, 12.5, 1.6]], function (x, w, d) {
      yollar(x, 24, d, '#1f66a8', 46, 31); x.strokeStyle = '#1c5c9a'; x.lineWidth = 0.7; for (var i = 0; i < 4; i++) x.strokeRect(25 + i * 1.3, 1.6 + i * 1.3, w - 27 - i * 2.6, d - 3.2 - i * 2.6);
      x.strokeStyle = '#eef3f6'; x.lineWidth = 0.9; x.fillStyle = '#eef3f6'; x.beginPath(); x.arc(41, d / 2, 1, 0, 7); x.fill(); for (i = 1; i < 6; i++) { [-Math.PI / 2, Math.PI / 2].forEach(function (a) { x.beginPath(); x.arc(41, d / 2, 1 + i * 2.1, a - 0.85, a + 0.85); x.stroke(); }); } yazi(x, 'RFID-RC522', w - 4.6, d / 2, 2.5, '#fff', 'center', -Math.PI / 2);
    });
    var y = k.y; y.kutu(6, 1, 6, -19, U + 0.5, -1, '#1b1d20', 'plastik'); kristal(y, -22, -15, 0); [[-25, -8], [-22, -8], [-19, -8], [-16, -8], [-25, 7], [-22, 7], [-19, 7], [-16, 7], [-25, 11], [-22, 11], [-19, 11], [-16, 11], [-12, -4], [-12, -1], [-12, 2], [-12, 5]].forEach(function (q, i) { smd(y, q[0], q[1], i < 12 ? Math.PI / 2 : 0, i % 3 ? KARA : '#b08a5a', 1.8, 1); });
    return son(k);
  };
  P.anahtarlik = function () {
    var g = new T.Group(), y = new Yapi(), s = new T.Shape(); s.absarc(0, 4, 15.5, -0.38, Math.PI + 0.38, false); s.lineTo(-6, -17); s.absarc(0, -17, 6, Math.PI, Math.PI * 2, false); s.closePath(); var h = new T.Path(); h.absarc(0, -17.5, 2.6, 0, Math.PI * 2, true); s.holes.push(h);
    var ge = new T.ExtrudeGeometry(s, { depth: 3, bevelEnabled: true, bevelSize: 1, bevelThickness: 1, bevelSegments: 3, curveSegments: 20 }); ge.rotateX(Math.PI / 2); ge.translate(0, 4, 0); y.ekle(ge, '#1f4fd0', 'plastik'); y.ekle(new T.TorusGeometry(12, 0.35, 6, 40), '#2a5cde', 'plastik', 0, 5, 4, Math.PI / 2, 0, 0);
    y.ekle(new T.TorusGeometry(11.5, 0.8, 8, 40), GUMUS, 'krom', 0, 3.6, -29, Math.PI / 2 - 0.12, 0, 0); y.bitir(g); return { g: g, uc: {} };
  };
  P.pompa = function () {
    var g = new T.Group(), y = new Yapi(); y.sil(12, 12, 30, 0, 15, 0, '#1c1f22', 'plastik', 0, 0, 0, 32); y.sil(12.3, 12.3, 8, 0, 4, 0, '#e9ebe8', 'plastik', 0, 0, 0, 32); for (var i = 0; i < 12; i++) { var a = i / 12 * 6.283; y.kutu(1.6, 5, 0.5, Math.cos(a) * 12.3, 4, Math.sin(a) * 12.3, '#15171a', 'mat', 0, Math.PI / 2 - a, 0); }
    y.sil(3.6, 3.6, 10, 0, 34, 0, '#e9ebe8', 'plastik'); y.bitir(g); return { g: g, uc: { A: { p: [-7, 30, 0], y: [0, 1, 0] }, B: { p: [7, 30, 0], y: [0, 1, 0] }, SU: { p: [0, 39, 0], y: [0, 1, 0] } } };
  };
  /** n'li erkek iğne şeridi (5V ve GND dağıtımı) */
  P.serit = function (n, c) { var g = new T.Group(), y = new Yapi(), uc = {}; for (var i = 0; i < n; i++) { var x = (i - (n - 1) / 2) * 2.54; y.yuva(2.4, 2.5, 2.5, 0.4, x, 1.25, 0, c || KARA, 'plastik'); y.kutu(0.64, 8.5, 0.64, x, 4.4, 0, ALTIN, 'metal'); uc[i] = { p: [x, 3.4, 0], y: [0, 1, 0] }; } y.bitir(g); return { g: g, uc: uc }; };
  P.vida = function (n) { var g = new T.Group(), y = new Yapi(), s = 5; function R() { s = (s * 16807) % 2147483647; return s / 2147483647; } for (var i = 0; i < (n || 30); i++) { var a = R() * 6.28, r = Math.sqrt(R()) * 11; y.it(Math.cos(a) * r, 1.4 + R() * 3, Math.sin(a) * r, Math.PI / 2 + (R() - 0.5) * 0.8, 0, R() * 6.28); y.sil(0.9, 0.7, 7, 0, 0, 0, '#3a3d40', 'metal', 0, 0, 0, 8); y.sil(1.9, 1.5, 1.2, 0, 4, 0, '#2c2e31', 'metal', 0, 0, 0, 12); y.cek(); } y.bitir(g); return { g: g, uc: {} }; };
  P.usb = function () {
    var g = new T.Group(), y = new Yapi(), m = '#1f6fe0', nk = [], i; for (i = 0; i <= 60; i++) { var a = i / 60 * Math.PI * 4; nk.push([Math.sin(a) * 46, 2.4 + (i % 30 > 14 ? 2.4 : 0), Math.sin(a * 2) * 13 * (1 + 0.06 * i / 60)]); } nk.push([-20, 3, -16], [-40, 3, -15]); nk.unshift([-42, 3, 15], [-20, 3, 16]);
    y.tel(nk, 2, m, 'parlak', 260); y.yuva(18, 8, 12, 2, -50, 4.2, 15, m, 'parlak'); y.kutu(12, 4.6, 12, -64, 4.2, 15, GUMUS, 'krom'); y.yuva(20, 9, 11, 2, -50, 4.6, -15, m, 'parlak'); y.kutu(9, 8, 8.4, -63, 4.6, -15, GUMUS, 'krom'); y.ekle(new T.TorusGeometry(5, 0.7, 6, 20), '#15171a', 'plastik', 0, 3, 0, 0, Math.PI / 2, 0);
    y.bitir(g); return { g: g, uc: {} };
  };
  P.jumper = function (c) { var g = new T.Group(), y = new Yapi(); (c || ['#16181b', '#8b9095', '#16181b', '#16181b']).forEach(function (q, i) { var o = i * 3; y.tel([[-34 + o * 0.6, 2, -16 + o * 1.6], [-20, 3 + i, 6 + o], [-4 + o, 3, 17 + i], [14, 4, 2 + o], [24 - o, 3, -14 + i]], 0.65, q, 'plastik', 40); y.yuva(2.5, 2.5, 14, 0.4, -36 + o * 0.9, 2, -22 + o * 1.1, '#16181b', 'plastik', 0, -0.35, 0); }); y.bitir(g); return { g: g, uc: {} }; };
})();
