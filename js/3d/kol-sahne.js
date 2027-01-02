/* ==========================================================================
   ROBOT KOL: sayfadaki 3D model görüntüleyicisi (window.KolSahne)
   Kitin fotoğrafıyla aynı açıdan başlar. Model döndürülür, dört servo ayrı
   ayrı oynatılır, parçalarına ayrılır, seçilen parça öne çıkarılır.
   ========================================================================== */
(function () {
  'use strict';
  const T = window.THREE, CX = window.CX; if (!T || !CX) return;
  const PI = Math.PI, rad = PI / 180, kis = (v, a, b) => v < a ? a : v > b ? b : v, V = (x, y, z) => new T.Vector3(x, y, z);

  /* Servo açısı (derece) ile modelin açısı arasındaki bağ. 90 derece kolun orta duruşudur. */
  const SERVO = {
    taban: { a: 0, u: 180, r: 90, m: (d) => (d - 90) * rad }, omuz: { a: 45, u: 150, r: 109, m: (d) => (90 - d) * rad }, dirsek: { a: 25, u: 130, r: 77, m: (d) => (d - 90) * rad }, kiskac: { a: 0, u: 90, r: 11, m: (d) => d / 90 }
  };
  /* Parçalara ayırınca her grubun kayacağı yön (mm) */
  const AC = { tabla: [0, -46, 0], 'servo-taban': [0, -24, 0], 'servo-omuz': [0, 0, 62], 'servo-dirsek': [0, 0, -62], ust: [6, 26, 0], kaldirac: [0, 6, -34], arkabag: [-34, 6, -46], onkol: [10, 62, 0], ucgen: [-6, 84, 44], paralel1: [-44, 20, 62], paralel2: [34, 84, 30], bilek: [56, 26, 0], kiskac: [14, 0, 0], 'servo-kiskac': [0, 40, 0], ceneY: [18, 0, 14], ceneU: [18, 0, -14], cark: [0, -22, 0] };
  const AD = { pleksi: ['Pleksi parça', 'Acrylic part'], vida: ['M3 vida', 'M3 screw'], somun: ['M3 somun', 'M3 nut'], servo: ['SG90 servo', 'SG90 servo'], kablo: ['Servo kablosu', 'Servo cable'], uno: ['Arduino Uno (kitte yok)', 'Arduino Uno (not in the kit)'] };

  function oda(r) {                          // pleksinin yansıttığı stüdyo: ince ışık şeritleri
    const s = new T.Scene(); s.add(new T.Mesh(new T.BoxGeometry(10, 10, 10), new T.MeshBasicMaterial({ color: 0x14161b, side: T.BackSide }))); const k = (x, y, z, w, h, g, c) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c || 0xffffff).multiplyScalar(g), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    k(0, 4.9, 1, 5, 2.6, 9); k(-4.9, 1.6, 1, 1.1, 6, 7, 0xe3ecff); k(4.9, .6, -1, 1.2, 6, 5, 0xfff2e6); k(1, 1.4, -4.9, 7, .9, 6, 0xdfe8ff); k(-2, .4, 4.9, 5, 1.6, 2.2); k(3, -2, 4.9, 3, .5, 2.4, 0xff5a6a); const p = new T.PMREMGenerator(r), e = p.fromScene(s, .015).texture; p.dispose(); return e;
  }

  function Sahne(kap, sc) {
    const S = this, r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }), tuval = r.domElement; S.tuval = tuval; tuval.setAttribute('role', 'img'); tuval.tabIndex = 0; kap.appendChild(tuval); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    const s = new T.Scene(), kam = new T.PerspectiveCamera(21.2, 1, 60, 4000); s.environment = oda(r); const gl = new T.DirectionalLight(0xffffff, 2.1); gl.position.set(160, 360, 210); gl.castShadow = true; gl.shadow.mapSize.setScalar(1024); Object.assign(gl.shadow.camera, { left: -190, right: 190, top: 190, bottom: -190, near: 60, far: 800 }); gl.shadow.bias = -.0006; gl.shadow.normalBias = .5; gl.shadow.radius = 4; const ar = new T.DirectionalLight(0xbfd2ff, 1.9); ar.position.set(-260, 130, -240); s.add(gl, ar, new T.HemisphereLight(0xffffff, 0x3a3f48, .55));
    const A = window.KolModel(); s.add(A.kok); const uno = window.KolModel.uno(A.M); A.kok.add(uno); const kab = window.KolModel.kablolar(A); A.kok.add(kab.grup); A.kok.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
    { // zemin: ortası aydınlık, kenara doğru yok olan daire ve ölçü halkaları
      const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), g = x.createRadialGradient(256, 256, 20, 256, 256, 256); g.addColorStop(0, 'rgba(176,184,198,.7)'); g.addColorStop(.42, 'rgba(120,128,144,.46)'); g.addColorStop(.78, 'rgba(70,77,92,.13)'); g.addColorStop(1, 'rgba(60,66,80,0)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); x.strokeStyle = 'rgba(255,255,255,.2)'; for (let i = 1; i < 5; i++) { x.globalAlpha = 1 - i * .2; x.beginPath(); x.arc(256, 256, i * 54, 0, 7); x.stroke(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const z = new T.Mesh(new T.CircleGeometry(152, 64).rotateX(-PI / 2), new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .5, metalness: 0, envMapIntensity: .25, depthWrite: false })); z.position.set(-6, -9.6, 0); z.receiveShadow = true; z.renderOrder = -1; s.add(z); S.zemin = z; }

    /* ---------- Duruş ---------- */
    const d = { taban: 90, omuz: 109, dirsek: 77, kiskac: 11 }, h = Object.assign({}, d); let ac = 0, acH = 0, secili = null, bagli = false; const ilk = new Map(); Object.keys(AC).forEach((k) => { if (A.G[k]) ilk.set(k, A.G[k].position.clone()); });
    const sabit = ['tabla', 'servo-taban', 'servo-omuz', 'servo-dirsek', 'ust', 'kaldirac', 'kiskac', 'servo-kiskac', 'ceneY', 'ceneU', 'cark'];
    function uygula() {
      sabit.forEach((k) => A.G[k] && A.G[k].position.copy(ilk.get(k))); A.poz(SERVO.taban.m(d.taban), SERVO.omuz.m(d.omuz), SERVO.dirsek.m(d.dirsek)); A.kiskacAc(SERVO.kiskac.m(d.kiskac)); const e = ac * ac * (3 - 2 * ac); if (e > 0) Object.keys(AC).forEach((k) => { const g = A.G[k]; if (g) { g.position.x += AC[k][0] * e; g.position.y += AC[k][1] * e; g.position.z += AC[k][2] * e; } }); S.zemin.position.y = -9.6 - 46 * e;
      A.kok.updateMatrixWorld(true); kab.grup.visible = e < .02; kab.guncel(); uno.visible = bagli && e < .5;
    }
    // kıskaç gövdeye ya da tablaya girmesin: gerçek kolda da servo burada dayanır
    function sigar(o, di) { const M = window.KolModel.O, a = SERVO.omuz.m(o), b = SERVO.dirsek.m(di), x = M.S[0] + Math.sin(a) * M.K1 + Math.cos(b) * M.K2, y = M.S[1] + Math.cos(a) * M.K1 + Math.sin(b) * M.K2; return y > 12 && (x > 74 || y > 98); }
    /** Servoyu ayarlar, kolun gerçekten gidebildiği açıyı döndürür */
    S.ayar = (k, v) => { v = kis(v, SERVO[k].a, SERVO[k].u); if (k === 'omuz' || k === 'dirsek') { const u = (q) => k === 'omuz' ? sigar(q, h.dirsek) : sigar(h.omuz, q), y = v > h[k] ? 1 : -1; let q = h[k]; while (Math.abs(v - q) >= 1 && u(q + y)) q += y; if (Math.abs(v - q) >= 1) v = q; } h[k] = v; uyan(); return v; }; S.ayarlar = () => Object.assign({}, h); S.sifirla = () => { Object.keys(h).forEach((k) => { h[k] = SERVO[k].r; }); hk.az = 58.7 * rad; hk.el = 30.1 * rad; hk.u = 1; S.don = false; uyan(); };
    S.ayir = (v) => { acH = v ? 1 : 0; uyan(); }; S.bagla = (v) => { bagli = v; kab.bagli(v); uygula(); S.sec(secili); uyan(); };
    // seçilen parça türü gerçek görünür, kalanlar cam gibi solar
    const soluk = new T.MeshPhysicalMaterial({ color: 0x9aa6ba, transparent: true, opacity: .1, roughness: .4, metalness: 0, depthWrite: false }), asil = new Map(); A.kok.traverse((m) => { if (m.isMesh) asil.set(m, m.material); });
    S.sec = (k) => { secili = k; A.kok.traverse((m) => { if (!m.isMesh) return; if (!asil.has(m)) asil.set(m, m.material); let p = m, t = null; while (p && !t) { t = p.userData.parca; p = p.parent; } m.material = !k || t === k ? asil.get(m) : soluk; m.castShadow = m.material !== soluk; }); uyan(); };

    /* ---------- Kamera: sürükleyince döner ---------- */
    const hk = { az: 58.7 * rad, el: 30.1 * rad, u: 1 }, k = { az: hk.az, el: hk.el, u: 1 }; let sur = null, hiz = 0, son = 0, id = 0, gorunur = false, canli = 0, w = 0, y = 0; S.don = !CX.reduced; const par = new Map();
    function kamera() { const b = V(6 + 6 * ac, 52 + 10 * ac, 4), u = 800 * k.u * (1 + ac * .42) * Math.max(1, 1.02 / kam.aspect); kam.position.set(Math.cos(k.el) * Math.cos(k.az), Math.sin(k.el), Math.cos(k.el) * Math.sin(k.az)).multiplyScalar(u).add(b); kam.lookAt(b); }
    tuval.addEventListener('pointerdown', (e) => { par.set(e.pointerId, [e.clientX, e.clientY]); tuval.setPointerCapture(e.pointerId); sur = [e.clientX, e.clientY, 0]; S.don = false; hiz = 0; if (par.size === 2) { const q = Array.from(par.values()); sur[3] = Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]); } tuval.classList.add('tut'); uyan(); });
    tuval.addEventListener('pointermove', (e) => { if (!sur) { if (e.pointerType === 'mouse') bak(e); return; } par.set(e.pointerId, [e.clientX, e.clientY]); if (par.size === 2) { const q = Array.from(par.values()), l = Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]); if (sur[3]) hk.u = kis(hk.u * sur[3] / l, .38, 1.5); sur[3] = l; uyan(); return; } const x = e.clientX - sur[0], yy = e.clientY - sur[1]; hiz = x * .006; hk.az += x * .0075; if (e.pointerType === 'mouse') hk.el = kis(hk.el + yy * .006, -.12, 1.45); sur[0] = e.clientX; sur[1] = e.clientY; sur[2] += Math.abs(x) + Math.abs(yy); uyan(); });
    const bit = (e) => { par.delete(e.pointerId); if (!par.size) { if (sur && sur[2] < 6 && e.type === 'pointerup') bak(e); sur = null; tuval.classList.remove('tut'); } else if (sur) { const q = Array.from(par.values())[0]; sur = [q[0], q[1], 99]; } }; ['pointerup', 'pointercancel'].forEach((o) => tuval.addEventListener(o, bit)); tuval.addEventListener('pointerleave', () => { if (sc.ad) sc.ad(''); });
    tuval.addEventListener('wheel', (e) => { if (!e.ctrlKey && document.activeElement !== tuval) return; e.preventDefault(); hk.u = kis(hk.u * (1 + Math.sign(e.deltaY) * .06), .38, 1.5); uyan(); }, { passive: false });
    tuval.addEventListener('keydown', (e) => { const q = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (q) { hk.az += q[0]; hk.el = kis(hk.el + q[1], -.12, 1.45); } else if (e.key === '+' || e.key === '-') hk.u = kis(hk.u * (e.key === '+' ? .9 : 1.1), .38, 1.5); else return; e.preventDefault(); S.don = false; uyan(); });
    S.yakin = (c) => { hk.u = kis(hk.u * c, .38, 1.5); uyan(); };
    const ray = new T.Raycaster(), fr = new T.Vector2(); function bak(e) { if (!sc.ad) return; const b = tuval.getBoundingClientRect(); fr.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(fr, kam); const l = ray.intersectObjects([A.kok], true).find((x) => x.object.visible && x.object.material !== soluk); let t = null, p = l && l.object, g = null; while (p) { if (!t && p.userData.parca) t = p.userData.parca; if (!g && p.name) g = p.name; p = p.parent; } sc.ad(t ? CX.pick({ tr: AD[t][0], en: AD[t][1] }) + (t === 'servo' ? { 'servo-taban': CX.pick({ tr: ', taban', en: ', base' }), 'servo-omuz': CX.pick({ tr: ', omuz', en: ', shoulder' }), 'servo-dirsek': CX.pick({ tr: ', dirsek', en: ', elbow' }), 'servo-kiskac': CX.pick({ tr: ', kıskaç', en: ', gripper' }) }[g] || '' : '') : ''); }

    /* ---------- Döngü: yalnızca görünürken ve bir şey değişince çizer ---------- */
    function uyan() { canli = 40; if (!id && gorunur && !S.dur) id = requestAnimationFrame(kare); } S.uyan = uyan;
    function kare(t) {
      id = 0; if (!gorunur || S.dur || document.hidden) { son = 0; return; } const dt = son ? Math.min(.05, (t - son) / 1000) : .016; son = t; let oynar = false; const e = Math.min(1, dt * 9);
      if (S.don && !sur) { hk.az += dt * .16; canli = 2; } else if (!sur && Math.abs(hiz) > .0004) { hk.az += hiz; hiz *= Math.pow(.02, dt); canli = 2; } ['az', 'el', 'u'].forEach((a) => { k[a] += (hk[a] - k[a]) * e; });
      Object.keys(d).forEach((a) => { const f = h[a] - d[a]; if (Math.abs(f) > .02) { d[a] += kis(f * 9 * dt, -260 * dt, 260 * dt); oynar = true; } }); if (Math.abs(acH - ac) > .001) { ac += kis(acH - ac, -dt * 1.1, dt * 1.1); oynar = true; } if (oynar) { uygula(); canli = 6; }
      kamera(); r.render(s, kam); if (--canli > 0) id = requestAnimationFrame(kare); else son = 0;
    }
    function boyut() { const a = kap.clientWidth, b = kap.clientHeight; if (!a || !b || (a === w && b === y)) return; w = a; y = b; r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); r.setSize(a, b, false); kam.aspect = a / b; kam.updateProjectionMatrix(); uyan(); }
    new ResizeObserver(boyut).observe(kap); new IntersectionObserver((l) => { gorunur = l[0].isIntersecting; uyan(); }, { rootMargin: '80px' }).observe(kap); document.addEventListener('visibilitychange', uyan); uygula(); boyut(); gorunur = true; kamera(); r.render(s, kam); S.goster = () => { uygula(); kamera(); r.render(s, kam); }; S.ic = { A: A, d: d, hk: hk, k: k, kam: kam };
  }
  window.KolSahne = { Sahne: Sahne, SERVO: SERVO };
})();
