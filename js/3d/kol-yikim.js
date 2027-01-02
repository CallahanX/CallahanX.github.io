/* ==========================================================================
   ROBOT KOL: yıkılabilir dünya (window.KolYikim)
   Haritadaki her parça hem fizik motorunda bir cisim hem de ekranda bir
   örnektir. Burada parçaların hasarı, kırılması, kesilmesi ve patlaması var.
   Kolun kendisi, başlıklar ve ekran düğmeleri kol-oyun.js içindedir.
   ========================================================================== */
(function () {
  'use strict';
  const T = window.THREE, KH = window.KolHarita, KE = window.KolEfekt, KF = window.KolFizik; if (!T || !KH || !KE || !KF) return;
  const PI = Math.PI, R = Math.random, ara = (a, b) => a + R() * (b - a), H = KH.H;

  /* y: yoğunluk, d: dayanım, ses, mik: mıknatısa karşılık, toz: toz rengi payı, cam: kırılınca cam saçar */
  const MAL = {
    beton: { y: 2.2, d: 1.5, ses: 'beton', mik: .3, toz: 1 }, tugla: { y: 1.8, d: 1.15, ses: 'beton', mik: .12, toz: 1, renk: [.58, .44, .38] }, cam: { y: 1.1, d: .2, ses: 'cam', mik: 0, toz: .1, cam: 1 }, metal: { y: 2, d: 5, ses: 'metal', mik: 1, toz: .1 },
    kont: { y: 1.3, d: 8, ses: 'metal', mik: 1, toz: .15 }, sac: { y: 1.1, d: 1.7, ses: 'metal', mik: 1, toz: .15 }, ahsap: { y: .7, d: .5, ses: 'ahsap', mik: 0, toz: .3, renk: [.6, .42, .24] }, panel: { y: 1, d: 1.2, ses: 'metal', mik: .6, toz: .3 },
    arac: { y: 1.7, d: 1.6, ses: 'metal', mik: 1, toz: 0 }, patlayici: { y: 1, d: .9, ses: 'metal', mik: 1, toz: 0 }, agac: { y: .5, d: .5, ses: 'ahsap', mik: 0, toz: 0, renk: [.2, .34, .13] }, ince: { y: .9, d: .6, ses: 'metal', mik: 1, toz: 0 }
  };
  const PENCERELI = (h) => h >= 16 && h < 46 || h === H.sera;

  /** Aynı şekilden çok sayıda çizen havuz. Silinen yer en sondaki örnekle doldurulur. */
  function Havuz(geo, mat, max, ek) {
    const g = geo.clone(), m = this.mesh = new T.InstancedMesh(g, mat, max); this.ek = ek; this.n = []; this.max = max; ek.forEach((e) => { const a = new T.InstancedBufferAttribute(new Float32Array(max * e[1]), e[1]); a.setUsage(T.DynamicDrawUsage); g.setAttribute(e[0], a); this[e[0]] = a; });
    m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = true;
  }
  Havuz.prototype.ekle = function (n) { if (this.n.length >= this.max) return false; n.hv = this; n.s = this.n.length; this.n.push(n); this.mesh.count = this.n.length; this.nitelik(n); return true; };
  Havuz.prototype.sil = function (n) { const s = this.n.pop(); if (s !== n) { s.s = n.s; this.n[n.s] = s; this.nitelik(s); s.ciz = true; } this.mesh.count = this.n.length; n.hv = null; };
  Havuz.prototype.nitelik = function (n) {
    const c = n.renk; this.mesh.instanceColor.setXYZ(n.s, c.r, c.g, c.b); this.mesh.instanceColor.needsUpdate = true;
    if (this.aHc) { const u = n.uv, k = n.s * 4; this.aUv.array[k] = u[0]; this.aUv.array[k + 1] = u[1]; this.aUv.array[k + 2] = u[2]; this.aUv.array[k + 3] = u[3]; this.aUv.needsUpdate = true; this.aHc.array[k] = n.on; this.aHc.array[k + 1] = n.arka; this.aHc.array[k + 2] = n.yan; this.aHc.array[k + 3] = n.isi; this.aHc.needsUpdate = true; } else if (this.aIsi) { this.aIsi.array[n.s] = n.isi; this.aIsi.needsUpdate = true; }
  };
  /** Köşeleri oynatılmış kutu: kırık parçalar düzgün kutu gibi durmasın */
  function kirikSekil(t) {
    const r = KH.rasgele(t * 97 + 3), g = new T.BoxGeometry(1, 1, 1, 2, 2, 2), p = g.attributes.position, ek = {}; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)], a = k.join(); if (!ek[a]) { const kose = k.filter((v) => Math.abs(v) > .4).length; ek[a] = k.map((v) => Math.abs(v) > .4 ? v * (1 - r() * (kose > 2 ? .34 : kose > 1 ? .2 : .05)) : v + (r() - .5) * .22); } p.setXYZ(i, ek[a][0], ek[a][1], ek[a][2]); }
    const q = g.toNonIndexed(), asil = q.attributes.normal.array.slice(); q.computeVertexNormals(); const n = q.attributes.normal; for (let i = 0; i < n.count; i++) { const e = [0, 1, 2].find((k) => Math.abs(asil[i * 3 + k]) > .9), v = [n.getX(i), n.getY(i), n.getZ(i)]; v[e] = Math.sign(asil[i * 3 + e]) * Math.max(.78, Math.abs(v[e])); const l = Math.hypot(v[0], v[1], v[2]); n.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); } return q;
  }

  function Dunya(o) {                          // o: {r: çizici, sahne, harita, kalite, ses}
    const W = this, HA = KH.liste[o.harita], az = o.kalite < 1, MAX = az ? 820 : o.kalite > 1 ? 1700 : 1250, D = W.D = new KF.Dunya(MAX, HA.g), kok = W.kok = new T.Group(), atik = []; W.HA = HA; W.zaman = 0; o.sahne.add(kok); W.MAL = MAL;
    const gur = o.gur, atlas = o.atlas, rast = KH.rasgele(4242), F = o.fx, S = o.ses; let binaNo = 0;
    const sakla = (x) => { atik.push(x); return x; };

    /* ---------- Işık, gökyüzü, zemin ---------- */
    const gk = KH.gok(HA.gok, gur); kok.add(gk); sakla(gk.material); sakla(gk.geometry); W.gok = gk;
    { const s = new T.Scene(), k = KH.gok(HA.gok, gur); s.add(k); const kart = (x, y, z, w, h, c, g) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(g), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }; kart(-40, 34, 20, 60, 12, HA.gunes.renk, HA.havasiz ? 2.6 : 2); kart(-30, 16, -50, 10, 46, 0xbfd2ff, HA.havasiz ? 1.6 : 1.1); kart(40, 46, 30, 40, 10, 0xffffff, .9); const pm = new T.PMREMGenerator(o.r), e = pm.fromScene(s, 0, .1, 500); pm.dispose(); s.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); o.sahne.environment = e.texture; o.sahne.environmentIntensity = HA.cevre; sakla(e); }
    o.sahne.fog = new T.Fog(HA.sis[0], HA.sis[1], HA.sis[2]);
    const gl = W.gunes = new T.DirectionalLight(HA.gunes.renk, HA.gunes.guc), gy = new T.Vector3().fromArray(HA.gunes.yon).normalize(); gl.position.copy(gy).multiplyScalar(40).add(new T.Vector3(4, 0, 0)); gl.target.position.set(4, 0, 0); kok.add(gl, gl.target, new T.HemisphereLight(HA.gokIsik[0], HA.gokIsik[1], HA.gokIsik[2] * 2));
    gl.castShadow = true; const sc = gl.shadow; sc.mapSize.setScalar(az ? 1024 : 2048); Object.assign(sc.camera, { left: -15.5, right: 15.5, top: 15, bottom: -15, near: 8, far: 75 }); sc.bias = -.0006; sc.normalBias = .03; sakla(sc);
    // zemindeki izler: yanık, çatlak ve toz bu küçük tuvale damgalanır
    const iz = sakla(new T.WebGLRenderTarget(az ? 512 : 1024, az ? 512 : 1024, { depthBuffer: false })), izS = new T.Scene(), izK = new T.OrthographicCamera(-16, 16, 16, -16, -1, 1), dm = sakla(new T.ShaderMaterial({ depthTest: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.MaxEquation, uniforms: { c: { value: new T.Vector4() }, g: { value: gur }, s: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec4 c;uniform sampler2D g;uniform float s;varying vec2 v;void main(){float r=length(v),a=atan(v.y,v.x);float n=texture2D(g,v*.45+s).r,n2=texture2D(g,vec2(a*1.1+s,.3+s)).r;float f=smoothstep(1.,.1,r+(n-.5)*.9+(n2-.5)*.5);float k=abs(fract(a*1.91+n*.5+s)-.5)*2.;float q=smoothstep(.1*(1.-r),0.,abs(k-.5)*(.25+r))*smoothstep(1.,.3,r+n2*.5-.25);gl_FragColor=vec4(f*c.x,max(q,q*f)*c.y,f*c.z,1.);}' })), dq = new T.Mesh(sakla(new T.PlaneGeometry(2, 2)), dm); izS.add(dq); { const e = o.r.getRenderTarget(); o.r.setRenderTarget(iz); o.r.setClearColor(0, 1); o.r.clear(); o.r.setRenderTarget(e); }
    const izKuyruk = []; W.damga = (x, z, r, yanik, catlak, toz) => { if (Math.abs(x) < 17 && Math.abs(z) < 17 && izKuyruk.length < 24) izKuyruk.push([x, z, r, yanik || 0, catlak || 0, toz || 0]); };
    W.damgala = () => { if (!izKuyruk.length) return; const e = o.r.getRenderTarget(), ac = o.r.autoClear; o.r.autoClear = false; o.r.setRenderTarget(iz); izKuyruk.splice(0, 8).forEach((q) => { dq.position.set(q[0], -q[1], 0); dq.scale.set(q[2], q[2], 1); dm.uniforms.c.value.set(q[3], q[4], q[5], 0); dm.uniforms.s.value = R(); o.r.render(izS, izK); }); o.r.setRenderTarget(e); o.r.autoClear = ac; };
    { const n = az ? 1024 : 2048, t = new KH.Tuval(n), r = KH.rasgele(77); t.dunya(n / 44, () => HA.zemin(t, r)); t.kir(gur.image, .5 * HA.kir, 9); t.kir(gur.image, .35 * HA.kir, 3); t.kir(gur.image, .5, 7, 1);
      const m = sakla(new T.MeshStandardMaterial({ map: sakla(KH.doku(t.k[0], true, 8)), roughnessMap: sakla(KH.doku(t.k[1], false, 4)), metalnessMap: null, emissiveMap: HA.lamba ? sakla(KH.doku(t.k[2], true, 4)) : null, emissive: HA.lamba ? 0xffffff : 0, emissiveIntensity: .75, normalMap: sakla(KH.kabartma(t.k[3], 1024, HA.havasiz ? .034 : .022)), roughness: 1, metalness: 0 })); m.metalnessMap = m.roughnessMap; m.metalness = 1;
      m.onBeforeCompile = (s) => { s.uniforms.uIz = { value: iz.texture }; s.uniforms.uGur = { value: gur }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vDn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDn=vec2(position.x,-position.y);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uIz,uGur;varying vec2 vDn;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat dg=texture2D(uGur,vDn*.9).r*.5+texture2D(uGur,vDn*3.7).r*.5;diffuseColor.rgb*=.72+.56*dg;vec4 iz=abs(vDn.x)<16.&&abs(vDn.y)<16.?texture2D(uIz,vec2(vDn.x,-vDn.y)/32.+.5):vec4(0.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.31,.29)*(.6+dg*.8),iz.b*.75);diffuseColor.rgb*=(1.-.9*iz.r)*(1.-.82*iz.g);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor*(.8+.4*dg),.95,max(iz.r,iz.b));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=diffuseColor.rgb*3.2;'); };
      const sag = HA.deniz ? HA.deniz + .5 : 22, g = sakla(new T.PlaneGeometry(22 + sag, 44)); g.translate((sag - 22) / 2, 0, 0); { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + 22) / 44, (p.getY(i) + 22) / 44); } const y = new T.Mesh(g, m); y.rotation.x = -PI / 2; y.receiveShadow = true; kok.add(y); W.zeminMesh = y;
      if (!HA.havasiz) { const gw = HA.deniz ? 200 + HA.deniz : 500, dg = new T.Mesh(sakla(new T.PlaneGeometry(gw, 500)), sakla(new T.MeshStandardMaterial({ color: HA.deniz ? 0x94938e : HA.karo ? 0xffffff : 0x5d5a5c, map: HA.karo ? sakla(KH.karo(HA.karo, gw, 500)) : null, roughness: .95 }))); dg.rotation.x = -PI / 2; dg.position.set(HA.deniz ? HA.deniz - gw / 2 : 0, -.03, 0); kok.add(dg); } }
    if (HA.deniz) { const n = sakla(KH.kabartma(gur.image, 256, .03)); n.wrapS = n.wrapT = T.RepeatWrapping; n.repeat.set(26, 60); W.dalga = n; const m = new T.Mesh(sakla(new T.PlaneGeometry(260, 600)), sakla(new T.MeshStandardMaterial({ color: 0x0f3a4c, roughness: .16, metalness: .1, normalMap: n, normalScale: new T.Vector2(.5, .5), envMapIntensity: 1.3 }))); m.rotation.x = -PI / 2; m.position.set(HA.deniz + 130, -.55, 0); kok.add(m); const d = new T.Mesh(sakla(new T.BoxGeometry(.5, .8, 200)), sakla(new T.MeshStandardMaterial({ color: 0x6e6d68, roughness: .9 }))); d.position.set(HA.deniz + .25, -.38, 0); kok.add(d); }
    HA.arka({}, gur).forEach((m) => { kok.add(m); sakla(m.geometry); sakla(m.material); });

    /* ---------- Parça havuzları ---------- */
    const km = sakla(KH.kutuMalzeme(atlas, HA.isikGuc)), mm = sakla(KH.modelMalzeme()), HV = {}, kutuEk = [['aUv', 4], ['aHc', 4]];
    const havuz = (ad, g, m, n, e) => { const h = HV[ad] = new Havuz(g, m, n, e); kok.add(h.mesh); sakla(h.mesh.geometry); sakla(h.mesh); return h; }; havuz('kutu', new T.BoxGeometry(1, 1, 1), km, az ? 800 : 2200, kutuEk); for (let i = 0; i < 4; i++) havuz('kirik' + i, kirikSekil(i), km, az ? 170 : 420, kutuEk);
    const MO = o.modeller || (o.modeller = KH.modeller()); W.kutuMalzeme = km;

    const nq = new T.Quaternion(), ng = new T.Quaternion(), YU = new T.Vector3(0, 1, 0), m4 = new T.Matrix4(), v1 = new T.Vector3(), v2 = new T.Vector3();
    function cisim(n, c) {                     // fizik cismi + ekrandaki örnek
      const h = HV[n.hvAd]; if (!h || h.n.length >= h.max) return -1; n.hac = 8 * c.hx * c.hy * c.hz * (n.dolu || 1); const M = MAL[n.mal]; c.m = Math.max(.01, n.hac * M.y); c.surtunme = n.mal === 'metal' ? .45 : .68; c.sekme = n.mal === 'metal' ? .12 : .04; c.nesne = n; const i = D.ekle(c); if (i < 0) return -1;
      n.i = i; n.kut = c.m; n.es = M.d * 5.9 * Math.pow(n.hac, .7); if (n.can === undefined) n.can = 1; n.ciz = true; n.bx = c.x; n.by = c.y; n.bz = c.z; h.ekle(n); return i;
    }
    /** Dokulu kutu. on/arka/yan: atlas hücreleri, uv: hücrenin görünen kısmı */
    W.kutu = (k) => {
      nq.setFromAxisAngle(YU, k.yaw || 0); if (k.yat) nq.multiply(ng.fromArray(KH.YAT)); const q = nq.toArray(), n = { hvAd: 'kutu', mal: k.mal || 'beton', on: k.on, arka: k.arka, yan: k.yan, uv: k.uv || [0, 0, 1, 1], renk: new T.Color(k.renk === undefined ? 0xffffff : k.renk), isi: 0, bina: k.bina || 0, kat: 0, ilk: !k.hayalet, seviye: 0, dolu: k.mal === 'kont' ? .45 : k.yat && k.hz > .04 ? .8 : 1 };
      if (k.hayalet) { n.hx = k.hx; n.hy = k.hy; n.hz = k.hz; n.p = [k.x, k.y, k.z]; n.q = q; HV.kutu.ekle(n); n.ciz = true; return n; }
      const i = cisim(n, { x: k.x, y: k.y, z: k.z, hx: k.hx, hy: k.hy, hz: k.hz, q: q, uyku: 1 }); n.dogus = .12 + k.y * .09 + rast() * .16; return i < 0 ? null : n;
    };
    W.model = (ad, k) => {
      const m = MO[ad]; if (!HV[ad]) havuz(ad, m.g, mm, ad === 'varil' || ad === 'oto' ? 40 : 30, [['aIsi', 1]]); const s = k.k || 1, l = k.ol || [s, s, s], h = k.ol ? k.ol : m.y.map((v) => v * s); nq.setFromAxisAngle(YU, k.yaw || 0);
      const n = { hvAd: ad, model: ad, ol: h.map((v, i) => v / m.y[i]), mal: m.mal, buyuk: m.buyuk, plaka: m.plaka, renk: new T.Color(k.renk === undefined ? 0xffffff : k.renk), isi: 0, bina: k.bina || 0, ilk: true, seviye: 0, dolu: ad === 'silo' || ad === 'govde' ? .3 : ad === 'tank' ? .4 : ad === 'agac' ? .5 : ad === 'canak' ? .2 : .6, dogus: .3 + (k.y || 0) * .09 + rast() * .5 }; void l;
      return cisim(n, { x: k.x, y: k.y === undefined ? h[1] + .001 : k.y, z: k.z, hx: h[0], hy: h[1], hz: h[2], q: nq.toArray(), uyku: 1 }) < 0 ? null : n;
    };
    W.duvar = (x, y, z, hx, hy, hz) => D.ekle({ x: x, y: y, z: z, hx: hx, hy: hy, hz: hz });
    HA.kur({ az: az, duvar: W.duvar, r: rast, kutu: W.kutu, model: W.model, yeniBina: () => ++binaNo });
    // kolun oturduğu kaide: kımıldamaz, çizimi kol-oyun.js içindedir
    D.ekle({ x: -1.7, y: .14, z: 0, hx: 4.05, hy: .16, hz: 2.85 }); D.ekle({ x: 0, y: 1.5, z: 0, hx: 1.25, hy: 1.3, hz: 1.25 });
    W.toplam = 0; W.yikik = 0; W.ilkler = []; D.sira.forEach((i) => { const n = D.nesne[i]; if (n && n.ilk) { W.toplam += n.kut; n.x0 = D.px[i]; n.y0 = D.py[i]; n.z0 = D.pz[i]; W.ilkler.push(n); } });

    /* ---------- Serpinti: küçük kırıntılar (fiziği basit: düşer, seker, durur) ---------- */
    const SN = az ? 320 : 900, sg = new T.TetrahedronGeometry(1, 0), sm = new T.InstancedMesh(sakla(sg), sakla(new T.MeshStandardMaterial({ roughness: .75, metalness: .05, flatShading: true })), SN), ser = new Float32Array(SN * 14), st = new Uint8Array(SN); let si = 0, sCanli = 0; sm.frustumCulled = false; sm.castShadow = !az; sm.receiveShadow = true; sm.instanceMatrix.setUsage(T.DynamicDrawUsage); sm.instanceColor = new T.InstancedBufferAttribute(new Float32Array(SN * 3), 3); { m4.makeScale(0, 0, 0); for (let i = 0; i < SN; i++) sm.setMatrixAt(i, m4); } kok.add(sm); sakla(sm);
    function serp(x, y, z, vx, vy, vz, b, c, cam) { const i = si; si = (si + 1) % SN; if (!st[i]) sCanli++; st[i] = cam ? 2 : 1; ser.set([x, y, z, vx, vy, vz, ara(-3, 3), ara(-3, 3), ara(-3, 3), ara(-14, 14), ara(-14, 14), b, ara(5, 12), 0], i * 14); sm.instanceColor.setXYZ(i, c[0], c[1], c[2]); sm.instanceColor.needsUpdate = true; }
    function serpAdim(dt) {
      if (!sCanli) return; const eu = new T.Euler(); for (let i = 0; i < SN; i++) { if (!st[i]) continue; const k = i * 14; if ((ser[k + 12] -= dt) <= 0) { st[i] = 0; sCanli--; m4.makeScale(0, 0, 0); sm.setMatrixAt(i, m4); continue; } const b = ser[k + 11] * Math.min(1, ser[k + 12] * 1.5); if (!ser[k + 13]) { ser[k + 4] += D.g * dt; ser[k] += ser[k + 3] * dt; ser[k + 1] += ser[k + 4] * dt; ser[k + 2] += ser[k + 5] * dt; ser[k + 6] += ser[k + 9] * dt; ser[k + 7] += ser[k + 10] * dt; if (ser[k + 1] < b * .4 && ser[k + 4] < 0) { ser[k + 1] = b * .4; if (ser[k + 4] > -.9) ser[k + 13] = 1; ser[k + 4] *= -.32; ser[k + 3] *= .55; ser[k + 5] *= .55; ser[k + 9] *= .5; ser[k + 10] *= .5; } } else if (ser[k + 12] > 1) continue;
        m4.makeRotationFromEuler(eu.set(ser[k + 6], ser[k + 7], ser[k + 8])); m4.scale(v1.set(b, b * (st[i] === 2 ? .12 : .6), b)); m4.setPosition(ser[k], ser[k + 1], ser[k + 2]); sm.setMatrixAt(i, m4); } sm.instanceMatrix.needsUpdate = true;
    }

    /* ---------- Toz, kıvılcım, alev ---------- */
    const pan = (x, z) => o.pan ? o.pan(x, z) : 0, TZ = HA.toz, yg = HA.havasiz ? .25 : 1;
    W.toz = (x, y, z, b, n, guc, renk) => { const c = renk || TZ; for (let i = 0; i < n; i++) { const a = R() * 6.28, s = ara(.2, 1) * (guc || 1), k = ara(.8, 1.1); F.bulut.ekle({ x: x + ara(-.3, .3) * b, y: Math.max(.05, y + ara(-.2, .3) * b), z: z + ara(-.3, .3) * b, vx: Math.cos(a) * s, vy: ara(.1, .9) * s, vz: Math.sin(a) * s, om: ara(1.4, 3.4) * (HA.havasiz ? .7 : 1), b0: b * ara(.25, .4), b1: b * ara(.9, 1.6), sur: HA.havasiz ? .3 : 1.7, yc: HA.havasiz ? -.8 : .06, c: [c[0] * k, c[1] * k, c[2] * k], a: ara(.22, .5) }); } };
    W.kivilcim = (x, y, z, n, hiz, c, nx, ny, nz) => { for (let i = 0; i < n; i++) { const a = R() * 6.28, e = ara(-.4, 1), s = hiz * ara(.25, 1); F.kiv.ekle({ x: x, y: y, z: z, vx: Math.cos(a) * s * (1 - Math.abs(e) * .5) + (nx || 0) * s, vy: e * s + (ny || 0) * s, vz: Math.sin(a) * s * (1 - Math.abs(e) * .5) + (nz || 0) * s, om: ara(.25, 1), b0: ara(.006, .017), b1: 1.5, sur: .8, yc: D.g * .8, c: c || [9, 4.4, 1.3], a: 1 }); } };
    const isiklar = [0, 1].map(() => { const l = new T.PointLight(0xff9a4a, 0, 16, 1.6); kok.add(l); l.om = 0; return l; }); let isikNo = 0;
    W.cak = (x, y, z, g, renk) => { const l = isiklar[isikNo = (isikNo + 1) % 2]; l.position.set(x, y, z); l.color.set(renk || 0xff9a4a); l.g = g; l.om = 1; };
    W.sars = 0; W.dalgaFx = null;

    /* ---------- Kırılma ---------- */
    const yerel = [0, 0, 0];
    function yerelden(i, a, b, c) { const k = i * 9, M = D.R; yerel[0] = D.px[i] + M[k] * a + M[k + 1] * b + M[k + 2] * c; yerel[1] = D.py[i] + M[k + 3] * a + M[k + 4] * b + M[k + 5] * c; yerel[2] = D.pz[i] + M[k + 6] * a + M[k + 7] * b + M[k + 8] * c; return yerel; }
    /** Parçayı dünyadan kaldırır, yıkım payına yazar */
    function kaldir(n) { if (n.olu) return; n.olu = true; if (n.ilk && !n.sayildi) { n.sayildi = true; W.yikik += n.kut; } D.komsuUyandir(n.i, .12); D.sil(n.i); n.hv.sil(n); W.kirilan++; if (W.birakildi) W.birakildi(n); }
    W.kirilan = 0; W.kaldir = kaldir;
    /** Kutuyu e ekseninde (0 x, 1 y, 2 z) t oranından ikiye böler; iki parçanın tarifini döndürür */
    function bol(p, e, t) {
      const h = [p.hx, p.hy, p.hz][e], a = Object.assign({}, p, { uv: p.uv.slice(), c: p.c.slice() }), b = Object.assign({}, p, { uv: p.uv.slice(), c: p.c.slice() }), ad = ['hx', 'hy', 'hz'][e]; a[ad] = h * t; b[ad] = h * (1 - t); a.c[e] = p.c[e] - h * (1 - t); b.c[e] = p.c[e] + h * t;
      if (e < 2) { a.uv[e + 2] = p.uv[e + 2] * t; b.uv[e] = p.uv[e] + p.uv[e + 2] * t; b.uv[e + 2] = p.uv[e + 2] * (1 - t); } else { a.on = H.beton; b.arka = H.beton; } return [a, b];
    }
    const tarif = (n) => ({ hx: D.hx[n.i], hy: D.hy[n.i], hz: D.hz[n.i], c: [0, 0, 0], uv: n.uv, on: n.on, arka: n.arka, yan: n.yan });
    /** Tarif listesindeki parçaları ana cismin yerine koyar */
    function dagit(n, liste, duzgun, sac, isi) {
      const i = n.i, q = [D.qx[i], D.qy[i], D.qz[i], D.qw[i]], V = [D.vx[i], D.vy[i], D.vz[i]], Wv = [D.wx[i], D.wy[i], D.wz[i]], P = [D.px[i], D.py[i], D.pz[i]], yer = liste.map((p) => yerelden(i, p.c[0], p.c[1], p.c[2]).slice()), c = [], say = D.sira.length; kaldir(n);
      liste.forEach((p, k) => {
        const hac = 8 * p.hx * p.hy * p.hz, y = yer[k], r = [y[0] - P[0], y[1] - P[1], y[2] - P[2]], v = [V[0] + Wv[1] * r[2] - Wv[2] * r[1], V[1] + Wv[2] * r[0] - Wv[0] * r[2], V[2] + Wv[0] * r[1] - Wv[1] * r[0]];
        if (hac < .0022 || Math.max(p.hx, p.hy, p.hz) < .07 || say > MAX - 60) { ufala(n, y[0], y[1], y[2], v, Math.max(2, Math.min(7, hac * 200))); return; }
        const f = { hvAd: duzgun ? 'kutu' : 'kirik' + Math.floor(R() * 4), mal: n.mal, on: p.on, arka: p.arka, yan: p.yan, uv: p.uv, renk: n.renk, isi: isi || n.isi * .8, bina: n.bina, seviye: n.seviye + (duzgun ? .5 : 1), dolu: n.dolu, kesildi: W.zaman, sonuk: n.sonuk }; if (f.isi <= 0 && (n.sonuk || !duzgun && R() < .7)) { f.isi = -.001; f.sonuk = true; }
        const d = 1 / (Math.hypot(r[0], r[1], r[2]) + .1), s = sac * R(); if (cisim(f, { x: y[0], y: y[1], z: y[2], hx: p.hx * .985, hy: p.hy * .985, hz: p.hz * .985, q: q, vx: v[0] + r[0] * d * s, vy: v[1] + r[1] * d * s, vz: v[2] + r[2] * d * s, wx: Wv[0] + ara(-1, 1) * sac, wy: Wv[1] + ara(-1, 1) * sac, wz: Wv[2] + ara(-1, 1) * sac }) >= 0) c.push(f); else ufala(n, y[0], y[1], y[2], v, 4);
      }); return c;
    }
    const RK = (n) => { const r = MAL[n.mal].renk, c = n.renk, p = n.mal === 'beton' ? [.56, .54, .51] : r || [.6 * c.r, .6 * c.g, .6 * c.b]; return p; };
    function ufala(n, x, y, z, v, say) { const c = RK(n); for (let i = 0; i < say; i++) { const k = ara(.6, 1.2); serp(x + ara(-.1, .1), Math.max(.03, y + ara(-.1, .1)), z + ara(-.1, .1), v[0] * .8 + ara(-1.6, 1.6), v[1] * .7 + ara(0, 2.4), v[2] * .8 + ara(-1.6, 1.6), ara(.02, .065), [c[0] * k, c[1] * k, c[2] * k]); } }
    function camSac(n, say, hiz) { const i = n.i; for (let k = 0; k < say; k++) { const u = ara(-1, 1) * D.hx[i], w = ara(-1, 1) * D.hy[i], p = yerelden(i, u, w, D.hz[i] + .03), m = i * 9, s = ara(.4, 2.4) * (hiz || 1); serp(p[0], p[1], p[2], D.R[m + 2] * s + ara(-.8, .8) + D.vx[i] * .5, D.R[m + 5] * s + ara(-.3, 1.6), D.R[m + 8] * s + ara(-.8, .8) + D.vz[i] * .5, ara(.018, .05), [.5, .68, .78], 1); } S.carp('cam', .45, pan(D.px[i], D.pz[i])); }

    /** Parçayı kırar. ek: {sac: saçılma hızı, isi: kızgınlık} */
    W.kir = (n, ek) => {
      if (!n || n.olu || n.i === undefined) return; ek = ek || {}; const i = n.i, x = D.px[i], y = D.py[i], z = D.pz[i], M = MAL[n.mal], g = Math.min(1, .25 + n.hac * 2.2); if (n.mal === 'patlayici') return W.patla(n); if (n.model) return modelKir(n, ek);
      S.carp(M.ses, g, pan(x, z)); if (M.toz) W.toz(x, y, z, .35 + n.hac * 1.6, Math.round((az ? 2 : 3) + Math.min(5, n.hac * 14)) * (M.toz > .5 ? 1 : .4), .9, M.renk); ufala(n, x, y, z, [D.vx[i], D.vy[i], D.vz[i]], Math.round((az ? 3 : 6) + Math.min(10, n.hac * 30))); if (!n.seviye && PENCERELI(n.on) || M.cam) camSac(n, az ? 5 : 12); if (M.ses === 'metal') W.kivilcim(x, y, z, az ? 5 : 12, 4);
      if (n.seviye >= 2 || n.hac < .006 || W.yavas && n.seviye >= 1) { kaldir(n); return; }
      let p = [tarif(n)]; const hedef = n.seviye >= 1 || W.yavas ? 2 : n.hac > .3 ? 5 : n.hac > .1 ? 4 : 3; while (p.length < hedef) { let b = 0; p.forEach((q, k) => { if (q.hx * q.hy * q.hz > p[b].hx * p[b].hy * p[b].hz) b = k; }); const q = p.splice(b, 1)[0], h = [q.hx, q.hy, q.hz], e = h[0] * ara(.8, 1.2) > h[1] ? (h[0] > h[2] ? 0 : 2) : (h[1] > h[2] ? 1 : 2); p = p.concat(bol(q, e, n.mal === 'ahsap' ? ara(.25, .75) : ara(.34, .66))); }
      dagit(n, p, false, ek.sac === undefined ? 1.1 : ek.sac, ek.isi);
    };
    function modelKir(n, ek) {
      const i = n.i, x = D.px[i], y = D.py[i], z = D.pz[i], p = pan(x, z); if (n.plaka) { S.carp('metal', .9, p); W.toz(x, y, z, .9, az ? 4 : 8, 1.6, n.model === 'silo' ? [.72, .6, .36] : undefined); W.kivilcim(x, y, z, 16, 5); const V = [D.vx[i], D.vy[i], D.vz[i]], hx = D.hx[i], hy = D.hy[i], pl = n.plaka, renk = n.renk; kaldir(n); for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; nq.setFromAxisAngle(YU, a + PI / 2); cisim({ hvAd: 'kirik' + k % 4, mal: 'sac', on: pl, arka: H.celik, yan: H.celik, uv: [k / 6, 0, .5, 1], renk: renk, isi: ek.isi || 0, seviye: 1 }, { x: x + Math.cos(a) * hx * .86, y: y, z: z - Math.sin(a) * hx * .86, hx: hx * .5, hy: hy * .9, hz: .03, q: nq.toArray(), vx: V[0] + Math.cos(a) * ara(.5, 2), vy: V[1] + ara(0, 1), vz: V[2] - Math.sin(a) * ara(.5, 2), wx: ara(-2, 2), wy: ara(-2, 2), wz: ara(-2, 2) }); } return; }
      if (n.mal === 'agac') { S.carp('ahsap', .5, p); for (let k = 0; k < (az ? 8 : 20); k++) { const c = ara(.7, 1.4); serp(x + ara(-.25, .25), y + ara(0, .4), z + ara(-.25, .25), ara(-1.5, 1.5), ara(.3, 2.5), ara(-1.5, 1.5), ara(.02, .05), [.2 * c, .33 * c, .11 * c], 1); } if (n.seviye++ > 1) kaldir(n); else n.can = 1; return; }
      if (n.seviye++ === 0) { S.carp('metal', .6, p); n.can = 1.2; n.isi = -.001; n.renk = n.renk.clone().multiplyScalar(.38); n.ol = n.ol.slice(); if (n.mal === 'arac') { n.ol[1] *= .74; D.hy[i] *= .76; camSac(n, 6, 1); } n.hv.nitelik(n); n.ciz = true; W.kivilcim(x, y, z, 10, 4); D.uyandir(i); if (n.mal === 'arac' && (ek.isi || R() < .22)) n.fitil = W.zaman + ara(.1, .9); }
      else if (n.mal === 'arac') { S.carp('metal', .8, p); ufala({ mal: 'metal', renk: n.renk }, x, y, z, [D.vx[i], D.vy[i], D.vz[i]], 10); n.can = 3; } else { ufala({ mal: 'metal', renk: n.renk }, x, y, z, [0, 0, 0], 6); kaldir(n); }
    }

    /** Bıçak ya da ışın kesiği: dünya noktasından, N düzlem normaline en yakın eksende */
    W.kes = (n, x, y, z, nx, ny, nz, isi) => {
      if (n.olu || n.model || W.zaman - (n.kesildi || -9) < .16) return false; const i = n.i, k = i * 9, M = D.R, h = [D.hx[i], D.hy[i], D.hz[i]], a = [0, 1, 2].map((e) => Math.abs(M[k + e] * nx + M[k + 3 + e] * ny + M[k + 6 + e] * nz)); let e = a[0] >= a[1] && a[0] >= a[2] ? 0 : a[1] >= a[2] ? 1 : 2; if (h[e] < .07) e = h[0] > h[1] ? 0 : 1; if (h[e] < .09) { W.kir(n, { isi: isi }); return true; }
      const l = (x - D.px[i]) * M[k + e] + (y - D.py[i]) * M[k + 3 + e] + (z - D.pz[i]) * M[k + 6 + e], t = (l + h[e]) / (2 * h[e]); if (t < .04 || t > .96) return false; const p = dagit(n, bol(tarif(n), e, Math.max(.14, Math.min(.86, t))), true, .5, isi); p.forEach((f) => { f.can = n.can * .8; if (!isi) { f.isi = n.isi; f.hv.nitelik(f); } }); S.carp(MAL[n.mal].ses, .3, pan(x, z)); if (PENCERELI(n.on)) ufala(n, x, y, z, [0, 0, 0], 3); return true;
    };

    /** Çevreye itme ve hasar */
    W.sok = (x, y, z, r, guc, hasar, yukari, haric) => {
      const L = D.sira.slice(); let n = 0; for (let q = 0; q < L.length; q++) { const i = L[q], m = D.nesne[i]; if (!m || D.tip[i] !== 1 || m.olu || m === haric) continue; let a = D.px[i] - x, b = D.py[i] - y, c = D.pz[i] - z; const kx = Math.max(0, Math.abs(a) - (D.a1[i] - D.a0[i]) * .4), ky = Math.max(0, Math.abs(b) - (D.b1[i] - D.b0[i]) * .4), kz = Math.max(0, Math.abs(c) - (D.c1[i] - D.c0[i]) * .4), d = Math.sqrt(kx * kx + ky * ky + kz * kz); if (d > r) continue; const f = 1 - d / r, l = Math.hypot(a, b, c) + .15; a /= l; b = b / l + (yukari || 0); c /= l; const dv = guc * f / (1 + D.im[i] ** -1 * .22) * D.im[i] ** -1; n++;
        D.it(i, D.px[i] + ara(-.3, .3) * D.hx[i], D.py[i] + ara(-.3, .3) * D.hy[i], D.pz[i] + ara(-.3, .3) * D.hz[i], a * dv, b * dv, c * dv); const hs = hasar * f * f / Math.max(.15, MAL[m.mal].d); m.can -= hs; if (m.mal === 'patlayici' && hs > .5) m.fitil = m.fitil || W.zaman + ara(.06, .34); else if (m.can < 0) W.kir(m, { sac: 1.5 + guc * .18 * f }); } return n;
    };
    /** Patlama. n verilirse o parça patlar; yoksa x,y,z ve büyüklük */
    W.patla = (n, X, Y, Z, buy) => {
      let x = X, y = Y, z = Z, g = buy || 1; if (n) { x = D.px[n.i]; y = D.py[n.i]; z = D.pz[n.i]; g = n.buyuk ? 1.3 : .72; if (n.mal === 'arac') { n.fitil = 0; n.patladi = true; D.it(n.i, x + .1, y, z, 0, n.kut * 6, 0); } else kaldir(n); }
      const k = az ? .55 : 1, r = 2.7 * g; for (let i = 0; i < 30 * k * g; i++) { const a = R() * 6.28, e = ara(-.2, 1), s = ara(1, 7) * g; F.bulut.ekle({ x: x + ara(-.2, .2) * g, y: Math.max(.1, y + ara(-.1, .3) * g), z: z + ara(-.2, .2) * g, vx: Math.cos(a) * s * (1 - e * .4), vy: e * s * .9 + .8, vz: Math.sin(a) * s * (1 - e * .4), om: ara(.55, 1.5), b0: ara(.15, .4) * g, b1: ara(.7, 1.5) * g, sur: 3.2, yc: 1.2 * yg, c: [.09, .08, .075], a: .9, isi: ara(.9, 1.5) }); }
      for (let i = 0; i < 16 * k * g; i++) { const a = R() * 6.28, s = ara(.3, 2.2) * g; F.bulut.ekle({ x: x + ara(-.4, .4) * g, y: y + ara(.1, .9) * g, z: z + ara(-.4, .4) * g, vx: Math.cos(a) * s, vy: ara(.7, 2.4) * g, vz: Math.sin(a) * s, om: ara(2.2, 5), b0: ara(.3, .6) * g, b1: ara(1.3, 2.5) * g, sur: 1.3, yc: .35 * yg, c: [.16, .15, .145], a: ara(.45, .8), isi: ara(0, .4) }); }
      if (y < 2.2) for (let i = 0; i < 20 * k; i++) { const a = i / (20 * k) * 6.28, s = ara(4, 8) * g; F.bulut.ekle({ x: x + Math.cos(a) * .3, y: .12, z: z + Math.sin(a) * .3, vx: Math.cos(a) * s, vy: ara(.1, .5), vz: Math.sin(a) * s, om: ara(1, 2.2), b0: .25 * g, b1: ara(.9, 1.5) * g, sur: 2.6, yc: .05, c: TZ, a: .45 }); }
      W.kivilcim(x, y, z, Math.round(70 * k * g), 13 * g, [14, 6, 1.8]); for (let i = 0; i < 26 * k; i++) { const a = R() * 6.28, s = ara(2, 8) * g; serp(x, y + .1, z, Math.cos(a) * s, ara(2, 8) * g, Math.sin(a) * s, ara(.02, .06), [.14, .13, .12]); } W.cak(x, y + .5, z, 130 * g); if (y < 1.6) W.damga(x, z, 1.9 * g, .95, .9, .3); S.patlama(Math.min(1, .6 + g * .3), pan(x, z)); W.sars = Math.min(1.6, W.sars + .6 * g); if (g > .8) W.dalgaFx = { x: x, y: y, z: z, t: 0, g: Math.min(1, g * .7) };
      W.sok(x, y, z, r, 9 * g, 2.3 * g, .4, n);
    };

    /* ---------- Bir fizik adımı ---------- */
    W.adim = (dt) => {
      W.zaman += dt; D.adimla(dt, az || W.yavas ? 7 : 9); const L = D.sira; let moloz = 0;
      for (let q = L.length - 1; q >= 0; q--) {
        const i = L[q]; if (i === undefined) continue; const n = D.nesne[i]; if (!n || n.olu) continue; if (n.fitil && W.zaman > n.fitil) { n.fitil = 0; W.patla(n); continue; } if (D.uyku[i]) continue; n.ciz = true;
        // yerinden oynayan parça, üstünde uyuyanları uyandırır
        const a = D.px[i] - n.bx, b = D.py[i] - n.by, c = D.pz[i] - n.bz; if (!n.koptu && a * a + b * b + c * c > .0009) { D.komsuUyandir(i, .07); n.bx = D.px[i]; n.by = D.py[i]; n.bz = D.pz[i]; if (Math.abs(a) + Math.abs(b) + Math.abs(c) > .0001 && (n.oy = (n.oy || 0) + 1) > 12) n.koptu = true; }
        if (D.py[i] < -3 || Math.abs(D.px[i]) > 60 || Math.abs(D.pz[i]) > 60) { kaldir(n); continue; }
        const J = D.darbe[i]; if (J > n.es * .4) { const t = J / n.es, v = Math.abs(D.vy[i]) + Math.abs(D.vx[i]) + Math.abs(D.vz[i]); if (v > .5) { S.carp(MAL[n.mal].ses, Math.min(1, J * .12), pan(D.px[i], D.pz[i])); moloz += J; if (J > 1.2 && D.kim[i] === -1 && MAL[n.mal].toz > .5 && R() < .5) { W.toz(D.dx[i], .08, D.dz[i], .3 + Math.min(.8, J * .06), 2, 1); if (n.hac > .05) W.damga(D.dx[i], D.dz[i], ara(.3, .7), 0, 0, .5); } } if (t > 1) { n.can -= (t - 1) * .8; if (n.mal === 'patlayici' && t > 2.2) n.fitil = n.fitil || W.zaman + .05; if (n.can < 0) W.kir(n); } }
      }
      if (moloz > 16) S.moloz(moloz * .012, 0); if (moloz > 30) W.sars = Math.min(1, W.sars + moloz * .0016); serpAdim(dt);
      // deniz kıyısından düşenler
      if (HA.deniz) for (let q = L.length - 1; q >= 0; q--) { const i = L[q], n = D.nesne[i]; if (n && !n.olu && D.px[i] > HA.deniz + .6) { W.toz(D.px[i], .1, D.pz[i], .6, 8, 2, [.8, .9, .95]); kaldir(n); } }
    };
    /** Ekrandaki örnekleri günceller */
    const sq = new T.Quaternion(), sp = new T.Vector3(), ss = new T.Vector3(); let acilis = 0; W.hazir = false;
    W.ciz = (dt) => {
      if (!W.hazir) { acilis += dt; if (acilis > 2.1) W.hazir = true; }
      for (const ad in HV) { const h = HV[ad]; let d = false; for (let s = 0; s < h.n.length; s++) { const n = h.n[s]; if (n.isi > 0) { n.isi = Math.max(0, n.isi - dt * .22); if (n.sonuk && !n.isi) n.isi = -.001; const a = h.aHc || h.aIsi; a.array[h.aHc ? s * 4 + 3 : s] = n.isi; a.needsUpdate = true; } if (!n.ciz && W.hazir) continue; n.ciz = false; d = true; let k = 1, y = 0; if (!W.hazir && n.dogus !== undefined) { k = Math.max(0, Math.min(1, (acilis - n.dogus) / .42)); const e = 1 - Math.pow(1 - k, 3); y = (1 - e) * 1.1; k = e; }
        if (n.p) { sp.fromArray(n.p); sq.fromArray(n.q); ss.set(n.hx * 2, n.hy * 2, n.hz * 2); } else { const i = n.i; sp.set(D.px[i], D.py[i] + y, D.pz[i]); sq.set(D.qx[i], D.qy[i], D.qz[i], D.qw[i]); if (n.model) ss.fromArray(n.ol); else ss.set(D.hx[i] * 2, D.hy[i] * 2, D.hz[i] * 2); } if (k < 1) ss.multiplyScalar(Math.max(.0001, k)); h.mesh.setMatrixAt(s, m4.compose(sp, sq, ss)); } if (d) h.mesh.instanceMatrix.needsUpdate = true; }
      isiklar.forEach((l) => { if (l.om > 0) { l.om = Math.max(0, l.om - dt * 2.6); l.intensity = l.g * l.om * l.om * l.om; } else l.intensity = 0; }); if (W.dalga) { W.dalga.offset.x += dt * .02; W.dalga.offset.y += dt * .035; } W.sars = Math.max(0, W.sars - dt * (1.1 + W.sars));
    };
    /** Yıkım yüzdesi: yerinden ayrılan ya da kırılan parçaların kütle payı */
    W.yuzde = () => { W.ilkler.forEach((n) => { if (n.sayildi) return; const i = n.i; if (Math.abs(D.px[i] - n.x0) + Math.abs(D.py[i] - n.y0) + Math.abs(D.pz[i] - n.z0) > .7) { n.sayildi = true; W.yikik += n.kut; } }); return Math.min(1, W.yikik / W.toplam); };
    W.at = () => { o.sahne.remove(kok); atik.forEach((x) => x.dispose && x.dispose()); isiklar.forEach((l) => l.dispose()); };
  }
  window.KolYikim = { Dunya: Dunya, MAL: MAL };
})();
