/* ==========================================================================
   ROBOT KOL: yıkım simülasyonunun fizik motoru (window.KolFizik)
   Hazır kütüphane değildir, bu sayfa için yazıldı. Kutu ve küre şeklindeki
   katı cisimleri çözer:
   1. Geniş evre: kutular x ekseninde sıralanır, yalnızca üst üste gelenler bakılır.
   2. Dar evre: iki kutu 15 eksende ayrılabiliyor mu diye sınanır (SAT); ayrılmıyorsa
      değen yüzler kırpılır ve en çok dört temas noktası bulunur.
   3. Çözücü: her temas noktasına itme uygulanır, birkaç tur tekrarlanır. Bir önceki
      karenin itmesiyle başlandığı için üst üste duran parçalar titremez.
   4. Uyku: duran parça grupları (adalar) hesaptan çıkar, dokununca uyanır.
   ========================================================================== */
(function () {
  'use strict';
  const F = Float32Array, CMAX = 7000, BETA = .22, PAY = .006, ESIK = .28;

  function Dunya(max, yer) {
    const n3 = () => new F(max), D = this;
    D.max = max; D.n = 0; D.g = yer === undefined ? -14 : yer; D.bos = [];
    D.px = n3(); D.py = n3(); D.pz = n3(); D.qx = n3(); D.qy = n3(); D.qz = n3(); D.qw = n3(); D.vx = n3(); D.vy = n3(); D.vz = n3(); D.wx = n3(); D.wy = n3(); D.wz = n3();
    D.hx = n3(); D.hy = n3(); D.hz = n3(); D.im = n3(); D.ix = n3(); D.iy = n3(); D.iz = n3(); D.R = new F(max * 9); D.W = new F(max * 9);
    D.a0 = n3(); D.a1 = n3(); D.b0 = n3(); D.b1 = n3(); D.c0 = n3(); D.c1 = n3();           // AABB
    D.tip = new Uint8Array(max);      // 0 boş, 1 hareketli, 2 sabit, 3 sürülen (robot kol)
    D.kure = new Uint8Array(max); D.uyku = new Uint8Array(max); D.sure = n3(); D.sur = n3(); D.sek = n3(); D.darbe = n3(); D.dx = n3(); D.dy = n3(); D.dz = n3(); D.kim = new Int16Array(max); D.grup = new Int16Array(max); D.nesne = new Array(max).fill(null);
    D.sira = []; D.ip = []; D.onbellek = new Map(); D.adim = 0; D.cn = 0; D.uyanik = 0;
    const c = () => new F(CMAX); D.cA = new Int16Array(CMAX); D.cB = new Int16Array(CMAX);
    ['nx', 'ny', 'nz', 'ax', 'ay', 'az', 'bx', 'by', 'bz', 'sx', 'sy', 'sz', 'ux', 'uy', 'uz', 'jn', 'js', 'ju', 'mn', 'ms', 'mu', 'hedef', 'srt'].forEach((k) => { D['c_' + k] = c(); });
    D.cM = new Array(CMAX); D.cK = new Uint8Array(CMAX); D.ata = new Int16Array(max); D.adaMin = n3();
  }
  const Pr = Dunya.prototype;

  /** Yeni cisim. o: {x,y,z, hx,hy,hz, q:[x,y,z,w], m (0 = sabit), surtunme, sekme, kure, surulen, uyku, grup} */
  Pr.ekle = function (o) {
    const D = this; let i = D.bos.length ? D.bos.pop() : D.n < D.max ? D.n++ : -1; if (i < 0) return -1;
    D.px[i] = o.x; D.py[i] = o.y; D.pz[i] = o.z; const q = o.q || [0, 0, 0, 1]; D.qx[i] = q[0]; D.qy[i] = q[1]; D.qz[i] = q[2]; D.qw[i] = q[3];
    D.vx[i] = o.vx || 0; D.vy[i] = o.vy || 0; D.vz[i] = o.vz || 0; D.wx[i] = o.wx || 0; D.wy[i] = o.wy || 0; D.wz[i] = o.wz || 0;
    D.hx[i] = o.hx; D.hy[i] = o.hy === undefined ? o.hx : o.hy; D.hz[i] = o.hz === undefined ? o.hx : o.hz; D.kure[i] = o.kure ? 1 : 0;
    const m = o.m || 0; D.tip[i] = o.surulen ? 3 : m ? 1 : 2;
    if (m) { D.im[i] = 1 / m; if (o.kure) { D.ix[i] = D.iy[i] = D.iz[i] = 1 / (.4 * m * o.hx * o.hx); } else { const a = D.hx[i] * D.hx[i], b = D.hy[i] * D.hy[i], c = D.hz[i] * D.hz[i]; D.ix[i] = 3 / (m * (b + c)); D.iy[i] = 3 / (m * (a + c)); D.iz[i] = 3 / (m * (a + b)); } }
    else D.im[i] = D.ix[i] = D.iy[i] = D.iz[i] = 0;
    D.sur[i] = o.surtunme === undefined ? .6 : o.surtunme; D.sek[i] = o.sekme || 0; D.uyku[i] = o.uyku && m ? 1 : 0; D.sure[i] = 0; D.darbe[i] = 0; D.kim[i] = -1; D.grup[i] = o.grup || 0; D.nesne[i] = o.nesne || null;
    D.don(i); D.sira.push(i); return i;
  };
  Pr.sil = function (i) { const D = this; if (!D.tip[i]) return; D.komsuUyandir(i); D.tip[i] = 0; D.nesne[i] = null; D.uyku[i] = 0; const k = D.sira.indexOf(i); if (k >= 0) D.sira.splice(k, 1); D.bos.push(i); };

  /** Dönüş matrisi, dünya eylemsizliği ve AABB */
  Pr.don = function (i) {
    const D = this, R = D.R, W = D.W, k = i * 9, x = D.qx[i], y = D.qy[i], z = D.qz[i], w = D.qw[i];
    const r0 = R[k] = 1 - 2 * (y * y + z * z), r1 = R[k + 1] = 2 * (x * y - w * z), r2 = R[k + 2] = 2 * (x * z + w * y), r3 = R[k + 3] = 2 * (x * y + w * z), r4 = R[k + 4] = 1 - 2 * (x * x + z * z), r5 = R[k + 5] = 2 * (y * z - w * x), r6 = R[k + 6] = 2 * (x * z - w * y), r7 = R[k + 7] = 2 * (y * z + w * x), r8 = R[k + 8] = 1 - 2 * (x * x + y * y);
    if (D.im[i] > 0) { const a = D.ix[i], b = D.iy[i], c = D.iz[i]; W[k] = r0 * r0 * a + r1 * r1 * b + r2 * r2 * c; W[k + 1] = W[k + 3] = r0 * r3 * a + r1 * r4 * b + r2 * r5 * c; W[k + 2] = W[k + 6] = r0 * r6 * a + r1 * r7 * b + r2 * r8 * c; W[k + 4] = r3 * r3 * a + r4 * r4 * b + r5 * r5 * c; W[k + 5] = W[k + 7] = r3 * r6 * a + r4 * r7 * b + r5 * r8 * c; W[k + 8] = r6 * r6 * a + r7 * r7 * b + r8 * r8 * c; }
    let ex, ey, ez; const hx = D.hx[i], hy = D.hy[i], hz = D.hz[i], A = Math.abs;
    if (D.kure[i]) ex = ey = ez = hx; else { ex = A(r0) * hx + A(r1) * hy + A(r2) * hz; ey = A(r3) * hx + A(r4) * hy + A(r5) * hz; ez = A(r6) * hx + A(r7) * hy + A(r8) * hz; }
    const p = .012; D.a0[i] = D.px[i] - ex - p; D.a1[i] = D.px[i] + ex + p; D.b0[i] = D.py[i] - ey - p; D.b1[i] = D.py[i] + ey + p; D.c0[i] = D.pz[i] - ez - p; D.c1[i] = D.pz[i] + ez + p;
  };
  Pr.uyandir = function (i) { if (this.tip[i] === 1) { this.uyku[i] = 0; this.sure[i] = 0; } };
  Pr.komsuUyandir = function (i, pay) {
    const D = this, p = pay || .05; for (let j = 0; j < D.n; j++) if (D.tip[j] === 1 && D.uyku[j] && j !== i && D.a0[j] < D.a1[i] + p && D.a1[j] > D.a0[i] - p && D.b0[j] < D.b1[i] + p && D.b1[j] > D.b0[i] - p && D.c0[j] < D.c1[i] + p && D.c1[j] > D.c0[i] - p) D.uyandir(j);
  };
  /** Bir noktadan itme. Uyuyan cismi uyandırır. */
  Pr.it = function (i, x, y, z, jx, jy, jz) {
    const D = this, m = D.im[i]; if (!m) return; D.uyandir(i); D.vx[i] += jx * m; D.vy[i] += jy * m; D.vz[i] += jz * m;
    const a = x - D.px[i], b = y - D.py[i], c = z - D.pz[i], tx = b * jz - c * jy, ty = c * jx - a * jz, tz = a * jy - b * jx, k = i * 9, W = D.W;
    D.wx[i] += W[k] * tx + W[k + 1] * ty + W[k + 2] * tz; D.wy[i] += W[k + 3] * tx + W[k + 4] * ty + W[k + 5] * tz; D.wz[i] += W[k + 6] * tx + W[k + 7] * ty + W[k + 8] * tz;
  };

  /* ---------- Dar evre ---------- */
  const M = { n: 0, nx: 0, ny: 0, nz: 0, p: new F(8 * 4) }, AA = new F(9), BB = new F(9), C = new F(9), Q = new F(9), dA = new F(3), dB = new F(3), hA = new F(3), hB = new F(3);
  let P1 = new F(64), P2 = new F(64);
  function kirp(say, k, s, lim) {            // çokgeni s*koord[k] <= lim yarı düzlemine kırpar
    let n = 0; for (let i = 0; i < say; i++) {
      const a = i * 3, b = ((i + 1) % say) * 3, da = s * P1[a + k] - lim, db = s * P1[b + k] - lim;
      if (da <= 0) { P2[n * 3] = P1[a]; P2[n * 3 + 1] = P1[a + 1]; P2[n * 3 + 2] = P1[a + 2]; n++; }
      if (da * db < 0) { const t = da / (da - db); P2[n * 3] = P1[a] + (P1[b] - P1[a]) * t; P2[n * 3 + 1] = P1[a + 1] + (P1[b + 1] - P1[a + 1]) * t; P2[n * 3 + 2] = P1[a + 2] + (P1[b + 2] - P1[a + 2]) * t; n++; }
    }
    const g = P1; P1 = P2; P2 = g; return n;
  }
  function kutuKutu(D, a, b) {
    const R = D.R, ka = a * 9, kb = b * 9, dx = D.px[b] - D.px[a], dy = D.py[b] - D.py[a], dz = D.pz[b] - D.pz[a];
    for (let i = 0; i < 3; i++) { AA[i * 3] = R[ka + i]; AA[i * 3 + 1] = R[ka + 3 + i]; AA[i * 3 + 2] = R[ka + 6 + i]; BB[i * 3] = R[kb + i]; BB[i * 3 + 1] = R[kb + 3 + i]; BB[i * 3 + 2] = R[kb + 6 + i]; }
    hA[0] = D.hx[a]; hA[1] = D.hy[a]; hA[2] = D.hz[a]; hB[0] = D.hx[b]; hB[1] = D.hy[b]; hB[2] = D.hz[b];
    for (let i = 0; i < 3; i++) { const i3 = i * 3; dA[i] = dx * AA[i3] + dy * AA[i3 + 1] + dz * AA[i3 + 2]; dB[i] = dx * BB[i3] + dy * BB[i3 + 1] + dz * BB[i3 + 2]; for (let j = 0; j < 3; j++) { const v = AA[i3] * BB[j * 3] + AA[i3 + 1] * BB[j * 3 + 1] + AA[i3 + 2] * BB[j * 3 + 2]; C[i3 + j] = v; Q[i3 + j] = Math.abs(v) + 1e-6; } }
    let en = -1e9, yuz = -1, s;
    for (let i = 0; i < 3; i++) { s = Math.abs(dA[i]) - hA[i] - hB[0] * Q[i * 3] - hB[1] * Q[i * 3 + 1] - hB[2] * Q[i * 3 + 2]; if (s > 0) return 0; if (s > en) { en = s; yuz = i; } }
    for (let j = 0; j < 3; j++) { s = Math.abs(dB[j]) - hB[j] - hA[0] * Q[j] - hA[1] * Q[3 + j] - hA[2] * Q[6 + j]; if (s > 0) return 0; if (s > en + .002) { en = s; yuz = 3 + j; } }
    let ek = -1e9, ei = 0, ej = 0;
    for (let i = 0; i < 3; i++) { const i1 = (i + 1) % 3, i2 = (i + 2) % 3; for (let j = 0; j < 3; j++) {
      const c = C[i * 3 + j], l2 = 1 - c * c; if (l2 < .004) continue; const j1 = (j + 1) % 3, j2 = (j + 2) % 3, l = Math.sqrt(l2);
      s = (Math.abs(dA[i2] * C[i1 * 3 + j] - dA[i1] * C[i2 * 3 + j]) - hA[i1] * Q[i2 * 3 + j] - hA[i2] * Q[i1 * 3 + j] - hB[j1] * Q[i * 3 + j2] - hB[j2] * Q[i * 3 + j1]) / l; if (s > 0) return 0; if (s > ek) { ek = s; ei = i; ej = j; }
    } }
    if (ek > en * .8 + .006) {               // kenar - kenar
      const A3 = ei * 3, B3 = ej * 3; let nx = AA[A3 + 1] * BB[B3 + 2] - AA[A3 + 2] * BB[B3 + 1], ny = AA[A3 + 2] * BB[B3] - AA[A3] * BB[B3 + 2], nz = AA[A3] * BB[B3 + 1] - AA[A3 + 1] * BB[B3], l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz); if (nx * dx + ny * dy + nz * dz < 0) l = -l; nx *= l; ny *= l; nz *= l;
      let ax = D.px[a], ay = D.py[a], az = D.pz[a], bx = D.px[b], by = D.py[b], bz = D.pz[b];
      for (let i = 0; i < 3; i++) { const i3 = i * 3; if (i !== ei) { const g = (nx * AA[i3] + ny * AA[i3 + 1] + nz * AA[i3 + 2] > 0 ? 1 : -1) * hA[i]; ax += AA[i3] * g; ay += AA[i3 + 1] * g; az += AA[i3 + 2] * g; } if (i !== ej) { const g = (nx * BB[i3] + ny * BB[i3 + 1] + nz * BB[i3 + 2] > 0 ? -1 : 1) * hB[i]; bx += BB[i3] * g; by += BB[i3 + 1] * g; bz += BB[i3 + 2] * g; } }
      const ux = AA[A3], uy = AA[A3 + 1], uz = AA[A3 + 2], vx = BB[B3], vy = BB[B3 + 1], vz = BB[B3 + 2], wx = bx - ax, wy = by - ay, wz = bz - az, uv = ux * vx + uy * vy + uz * vz, uw = ux * wx + uy * wy + uz * wz, vw = vx * wx + vy * wy + vz * wz, q = 1 - uv * uv, t = (uw - uv * vw) / q, r = (uv * uw - vw) / q;
      M.n = 1; M.nx = nx; M.ny = ny; M.nz = nz; M.p[0] = (ax + ux * t + bx + vx * r) / 2; M.p[1] = (ay + uy * t + by + vy * r) / 2; M.p[2] = (az + uz * t + bz + vz * r) / 2; M.p[3] = -ek; return 1;
    }
    // yüz teması: dayanak yüz (X) ve karşı yüz (Y)
    const fa = yuz < 3, X = fa ? AA : BB, Y = fa ? BB : AA, hX = fa ? hA : hB, hY = fa ? hB : hA, e = fa ? yuz : yuz - 3, dd = fa ? dA[e] : -dB[e], sg = dd < 0 ? -1 : 1, e3 = e * 3, nx = X[e3] * sg, ny = X[e3 + 1] * sg, nz = X[e3 + 2] * sg;
    const u = (e + 1) % 3 * 3, v = (e + 2) % 3 * 3, ox = fa ? dx : -dx, oy = fa ? dy : -dy, oz = fa ? dz : -dz;
    let k = 0, kd = 1e9; for (let i = 0; i < 3; i++) { const q = Y[i * 3] * nx + Y[i * 3 + 1] * ny + Y[i * 3 + 2] * nz; if (-Math.abs(q) < kd) { kd = -Math.abs(q); k = q > 0 ? i + 3 : i; } }
    const kk = k % 3, ks = k > 2 ? -1 : 1, k1 = (kk + 1) % 3, k2 = (kk + 2) % 3, cx = ox + Y[kk * 3] * hY[kk] * ks, cy = oy + Y[kk * 3 + 1] * hY[kk] * ks, cz = oz + Y[kk * 3 + 2] * hY[kk] * ks;
    for (let i = 0; i < 4; i++) { const g = (i === 0 || i === 3 ? 1 : -1) * hY[k1], h = (i < 2 ? 1 : -1) * hY[k2], x = cx + Y[k1 * 3] * g + Y[k2 * 3] * h, y = cy + Y[k1 * 3 + 1] * g + Y[k2 * 3 + 1] * h, z = cz + Y[k1 * 3 + 2] * g + Y[k2 * 3 + 2] * h; P1[i * 3] = x * X[u] + y * X[u + 1] + z * X[u + 2]; P1[i * 3 + 1] = x * X[v] + y * X[v + 1] + z * X[v + 2]; P1[i * 3 + 2] = x * nx + y * ny + z * nz; }
    const hu = hX[u / 3], hv = hX[v / 3]; let m = kirp(4, 0, 1, hu); if (m) m = kirp(m, 0, -1, hu); if (m) m = kirp(m, 1, 1, hv); if (m) m = kirp(m, 1, -1, hv); if (!m) return 0;
    const he = hX[e]; let say = 0; for (let i = 0; i < m; i++) { const dr = he - P1[i * 3 + 2]; if (dr > -.004) { P2[say * 4] = P1[i * 3]; P2[say * 4 + 1] = P1[i * 3 + 1]; P2[say * 4 + 2] = P1[i * 3 + 2]; P2[say * 4 + 3] = dr; say++; } }
    if (!say) return 0;
    const bx = fa ? D.px[a] : D.px[b], by = fa ? D.py[a] : D.py[b], bz = fa ? D.pz[a] : D.pz[b]; let sec = 0;
    const yaz = (i) => { const q = P2[i * 4], r = P2[i * 4 + 1], w = P2[i * 4 + 2] + P2[i * 4 + 3] * .5, o = M.n++ * 4; M.p[o] = bx + X[u] * q + X[v] * r + nx * w; M.p[o + 1] = by + X[u + 1] * q + X[v + 1] * r + ny * w; M.p[o + 2] = bz + X[u + 2] * q + X[v + 2] * r + nz * w; M.p[o + 3] = P2[i * 4 + 3]; };
    M.n = 0; if (say <= 4) for (let i = 0; i < say; i++) yaz(i);
    else for (let y = 0; y < 4; y++) { const gu = y & 1 ? 1 : -1, gv = y & 2 ? 1 : -1; let b2 = -1e9, bi = 0; for (let i = 0; i < say; i++) { const d2 = P2[i * 4] * gu + P2[i * 4 + 1] * gv + P2[i * 4 + 3] * .4; if (d2 > b2) { b2 = d2; bi = i; } } if (!(sec >> bi & 1)) { sec |= 1 << bi; yaz(bi); } }
    const f = fa ? 1 : -1; M.nx = nx * f; M.ny = ny * f; M.nz = nz * f; return M.n;
  }
  function kureKutu(D, s, b, ters) {          // normal s'den b'ye; ters ise b'den s'ye
    const R = D.R, k = b * 9, dx = D.px[s] - D.px[b], dy = D.py[s] - D.py[b], dz = D.pz[s] - D.pz[b], r = D.hx[s], h = [D.hx[b], D.hy[b], D.hz[b]];
    const l = [dx * R[k] + dy * R[k + 3] + dz * R[k + 6], dx * R[k + 1] + dy * R[k + 4] + dz * R[k + 7], dx * R[k + 2] + dy * R[k + 5] + dz * R[k + 8]], c = [0, 0, 0]; let ic = true;
    for (let i = 0; i < 3; i++) { c[i] = Math.max(-h[i], Math.min(h[i], l[i])); if (c[i] !== l[i]) ic = false; }
    let n = [0, 0, 0], dr; if (ic) { let e = 0, m = 1e9; for (let i = 0; i < 3; i++) { const q = h[i] - Math.abs(l[i]); if (q < m) { m = q; e = i; } } n[e] = l[e] < 0 ? -1 : 1; dr = r + m; c[e] = n[e] * h[e]; }
    else { n = [l[0] - c[0], l[1] - c[1], l[2] - c[2]]; const d = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]); dr = r - d; if (dr < 0) return 0; n[0] /= d; n[1] /= d; n[2] /= d; }
    const gx = R[k] * n[0] + R[k + 1] * n[1] + R[k + 2] * n[2], gy = R[k + 3] * n[0] + R[k + 4] * n[1] + R[k + 5] * n[2], gz = R[k + 6] * n[0] + R[k + 7] * n[1] + R[k + 8] * n[2], f = ters ? 1 : -1;
    M.n = 1; M.nx = gx * f; M.ny = gy * f; M.nz = gz * f; M.p[0] = D.px[b] + R[k] * c[0] + R[k + 1] * c[1] + R[k + 2] * c[2]; M.p[1] = D.py[b] + R[k + 3] * c[0] + R[k + 4] * c[1] + R[k + 5] * c[2]; M.p[2] = D.pz[b] + R[k + 6] * c[0] + R[k + 7] * c[1] + R[k + 8] * c[2]; M.p[3] = dr; return 1;
  }
  function kureKure(D, a, b) { let x = D.px[b] - D.px[a], y = D.py[b] - D.py[a], z = D.pz[b] - D.pz[a]; const d = Math.sqrt(x * x + y * y + z * z) || 1e-6, r = D.hx[a] + D.hx[b]; if (d > r) return 0; x /= d; y /= d; z /= d; M.n = 1; M.nx = x; M.ny = y; M.nz = z; const q = D.hx[a]; M.p[0] = D.px[a] + x * q; M.p[1] = D.py[a] + y * q; M.p[2] = D.pz[a] + z * q; M.p[3] = r - d; return 1; }

  /** Zemin (y = 0 düzlemi) ile temas: en alttaki dört köşe */
  function zemin(D, a) {
    if (D.b0[a] > .01) return 0; M.nx = 0; M.ny = -1; M.nz = 0; M.n = 0;            // normal cisimden zemine
    if (D.kure[a]) { const dr = D.hx[a] - D.py[a]; if (dr < 0) return 0; M.p[0] = D.px[a]; M.p[1] = 0; M.p[2] = D.pz[a]; M.p[3] = dr; M.n = 1; return 1; }
    const R = D.R, k = a * 9, hx = D.hx[a], hy = D.hy[a], hz = D.hz[a]; let say = 0;
    for (let i = 0; i < 8; i++) { const x = i & 1 ? hx : -hx, y = i & 2 ? hy : -hy, z = i & 4 ? hz : -hz, Y = D.py[a] + R[k + 3] * x + R[k + 4] * y + R[k + 5] * z; if (Y < .004) { P2[say * 4] = D.px[a] + R[k] * x + R[k + 1] * y + R[k + 2] * z; P2[say * 4 + 1] = Y; P2[say * 4 + 2] = D.pz[a] + R[k + 6] * x + R[k + 7] * y + R[k + 8] * z; P2[say * 4 + 3] = -Y; say++; } }
    for (let i = 0; i < Math.min(4, say); i++) { let b = i; for (let j = i + 1; j < say; j++) if (P2[j * 4 + 3] > P2[b * 4 + 3]) b = j; for (let t = 0; t < 4; t++) { const v = P2[b * 4 + t]; P2[b * 4 + t] = P2[i * 4 + t]; P2[i * 4 + t] = v; M.p[i * 4 + t] = v; } M.n++; }
    return M.n;
  }

  /* ---------- Temas kaydı ---------- */
  function kaydet(D, a, b, dt) {
    const key = a * 2048 + (b < 0 ? 2047 : b); let m = D.onbellek.get(key); if (!m) { m = { n: 0, p: new F(28), t: 0 }; D.onbellek.set(key, m); }
    const esk = m.t === D.adim - 1 ? m.n : 0, E = m.p, yeni = D._y || (D._y = new F(28)); const im = D.im, W = D.W, ka = a * 9, kb = b * 9, xa = D.px[a], ya = D.py[a], za = D.pz[a], xb = b < 0 ? 0 : D.px[b], yb = b < 0 ? 0 : D.py[b], zb = b < 0 ? 0 : D.pz[b];
    const nx = M.nx, ny = M.ny, nz = M.nz, ma = D.uyku[a] ? 0 : im[a], mb = b < 0 || D.uyku[b] ? 0 : im[b]; let n = 0;
    // teğet eksenler
    let sx, sy, sz; if (Math.abs(nx) > .6) { const l = 1 / Math.sqrt(nx * nx + ny * ny); sx = ny * l; sy = -nx * l; sz = 0; } else { const l = 1 / Math.sqrt(ny * ny + nz * nz); sx = 0; sy = nz * l; sz = -ny * l; }
    const ux = ny * sz - nz * sy, uy = nz * sx - nx * sz, uz = nx * sy - ny * sx, srt = b < 0 ? Math.sqrt(D.sur[a] * .75) : Math.sqrt(D.sur[a] * D.sur[b]), sek = b < 0 ? D.sek[a] : Math.max(D.sek[a], D.sek[b]);
    for (let i = 0; i < M.n && D.cn < CMAX; i++) {
      const c = D.cn++, x = M.p[i * 4], y = M.p[i * 4 + 1], z = M.p[i * 4 + 2], dr = M.p[i * 4 + 3], ax = x - xa, ay = y - ya, az = z - za, bx = x - xb, by = y - yb, bz = z - zb;
      D.cA[c] = a; D.cB[c] = b; D.c_nx[c] = nx; D.c_ny[c] = ny; D.c_nz[c] = nz; D.c_sx[c] = sx; D.c_sy[c] = sy; D.c_sz[c] = sz; D.c_ux[c] = ux; D.c_uy[c] = uy; D.c_uz[c] = uz; D.c_ax[c] = ax; D.c_ay[c] = ay; D.c_az[c] = az; D.c_bx[c] = bx; D.c_by[c] = by; D.c_bz[c] = bz; D.c_srt[c] = srt;
      const kut = (qx, qy, qz) => { let s = ma + mb, tx, ty, tz; if (ma) { tx = ay * qz - az * qy; ty = az * qx - ax * qz; tz = ax * qy - ay * qx; s += tx * (W[ka] * tx + W[ka + 1] * ty + W[ka + 2] * tz) + ty * (W[ka + 3] * tx + W[ka + 4] * ty + W[ka + 5] * tz) + tz * (W[ka + 6] * tx + W[ka + 7] * ty + W[ka + 8] * tz); } if (mb) { tx = by * qz - bz * qy; ty = bz * qx - bx * qz; tz = bx * qy - by * qx; s += tx * (W[kb] * tx + W[kb + 1] * ty + W[kb + 2] * tz) + ty * (W[kb + 3] * tx + W[kb + 4] * ty + W[kb + 5] * tz) + tz * (W[kb + 6] * tx + W[kb + 7] * ty + W[kb + 8] * tz); } return s > 0 ? 1 / s : 0; };
      D.c_mn[c] = kut(nx, ny, nz); D.c_ms[c] = kut(sx, sy, sz); D.c_mu[c] = kut(ux, uy, uz);
      let vx = -D.vx[a] - (D.wy[a] * az - D.wz[a] * ay), vy = -D.vy[a] - (D.wz[a] * ax - D.wx[a] * az), vz = -D.vz[a] - (D.wx[a] * ay - D.wy[a] * ax); if (b >= 0) { vx += D.vx[b] + D.wy[b] * bz - D.wz[b] * by; vy += D.vy[b] + D.wz[b] * bx - D.wx[b] * bz; vz += D.vz[b] + D.wx[b] * by - D.wy[b] * bx; }
      const vn = vx * nx + vy * ny + vz * nz; D.c_hedef[c] = Math.min(3.5, BETA / dt * Math.max(0, dr - PAY)) + (vn < -1.2 ? -vn * sek : 0);
      let jn = 0, js = 0, ju = 0; for (let q = 0; q < esk; q++) { const o = q * 7, d = (E[o] - ax) * (E[o] - ax) + (E[o + 1] - ay) * (E[o + 1] - ay) + (E[o + 2] - az) * (E[o + 2] - az); if (d < .0025) { jn = E[o + 3]; js = E[o + 4]; ju = E[o + 5]; break; } }
      D.c_jn[c] = jn; D.c_js[c] = js; D.c_ju[c] = ju; D.cM[c] = m; D.cK[c] = i; const o = i * 7; yeni[o] = ax; yeni[o + 1] = ay; yeni[o + 2] = az; n++;
      if (jn || js || ju) uygula(D, c, jn, js, ju, ma, mb);
    }
    E.set(yeni); m.n = n; m.t = D.adim;
  }
  function uygula(D, c, jn, js, ju, ma, mb) {
    const a = D.cA[c], b = D.cB[c], W = D.W, x = D.c_nx[c] * jn + D.c_sx[c] * js + D.c_ux[c] * ju, y = D.c_ny[c] * jn + D.c_sy[c] * js + D.c_uy[c] * ju, z = D.c_nz[c] * jn + D.c_sz[c] * js + D.c_uz[c] * ju; let rx, ry, rz, tx, ty, tz, k;
    if (ma) { rx = D.c_ax[c]; ry = D.c_ay[c]; rz = D.c_az[c]; tx = ry * z - rz * y; ty = rz * x - rx * z; tz = rx * y - ry * x; k = a * 9; D.vx[a] -= x * ma; D.vy[a] -= y * ma; D.vz[a] -= z * ma; D.wx[a] -= W[k] * tx + W[k + 1] * ty + W[k + 2] * tz; D.wy[a] -= W[k + 3] * tx + W[k + 4] * ty + W[k + 5] * tz; D.wz[a] -= W[k + 6] * tx + W[k + 7] * ty + W[k + 8] * tz; }
    if (mb) { rx = D.c_bx[c]; ry = D.c_by[c]; rz = D.c_bz[c]; tx = ry * z - rz * y; ty = rz * x - rx * z; tz = rx * y - ry * x; k = b * 9; D.vx[b] += x * mb; D.vy[b] += y * mb; D.vz[b] += z * mb; D.wx[b] += W[k] * tx + W[k + 1] * ty + W[k + 2] * tz; D.wy[b] += W[k + 3] * tx + W[k + 4] * ty + W[k + 5] * tz; D.wz[b] += W[k + 6] * tx + W[k + 7] * ty + W[k + 8] * tz; }
  }

  /* ---------- Bir adım ---------- */
  Pr.adimla = function (dt, tur) {
    const D = this, S = D.sira, tip = D.tip, uy = D.uyku; D.adim++; D.cn = 0; let uyanik = 0;
    for (let q = 0; q < S.length; q++) { const i = S[q]; D.darbe[i] = 0; if (tip[i] === 1 && !uy[i]) { uyanik++; D.vy[i] += D.g * dt; const s = 1 - .12 * dt, w = 1 - .45 * dt; D.vx[i] *= s; D.vy[i] *= s; D.vz[i] *= s; D.wx[i] *= w; D.wy[i] *= w; D.wz[i] *= w; } }
    D.uyanik = uyanik;
    // geniş evre: x'e göre sıralı liste karede az değişir, araya sokma sıralaması hızlıdır
    const a0 = D.a0, a1 = D.a1; for (let i = 1; i < S.length; i++) { const v = S[i], k = a0[v]; let j = i - 1; while (j >= 0 && a0[S[j]] > k) { S[j + 1] = S[j]; j--; } S[j + 1] = v; }
    const durgun = (i) => tip[i] === 2 || uy[i];
    for (let p = 0; p < S.length; p++) {
      const a = S[p], da = durgun(a), la = a1[a]; if (tip[a] === 1 && !da && zemin(D, a)) kaydet(D, a, -1, dt);
      for (let q = p + 1; q < S.length; q++) {
        const b = S[q]; if (a0[b] > la) break; if (D.b0[b] > D.b1[a] || D.b1[b] < D.b0[a] || D.c0[b] > D.c1[a] || D.c1[b] < D.c0[a]) continue;
        if ((da && durgun(b)) || (tip[a] !== 1 && tip[b] !== 1) || (D.grup[a] && D.grup[a] === D.grup[b])) continue;
        const n = D.kure[a] ? (D.kure[b] ? kureKure(D, a, b) : kureKutu(D, a, b, false)) : D.kure[b] ? kureKutu(D, b, a, true) : kutuKutu(D, a, b); if (!n) continue;
        // uyuyan cisme yeterince hızlı değen onu uyandırır
        if (uy[a] !== uy[b] || tip[a] === 3 || tip[b] === 3) { const s = uy[a] ? a : b, h = uy[a] ? b : a; if (uy[s]) { const v = Math.abs(D.vx[h]) + Math.abs(D.vy[h]) + Math.abs(D.vz[h]) + .5 * (Math.abs(D.wx[h]) + Math.abs(D.wy[h]) + Math.abs(D.wz[h])); if (v > ESIK * 1.6) { D.uyandir(s); D.komsuUyandir(s, .02); } } }
        kaydet(D, a, b, dt);
      }
    }
    if (D.baglar) D.baglar(dt, 0);
    // itme çözücü: en sıcak döngü, diziler yerel adlarla tutulur
    const n = D.cn; tur = tur || 9;
    const cA = D.cA, cB = D.cB, IM = D.im, W = D.W, X = D.vx, Y = D.vy, Z = D.vz, P = D.wx, Q2 = D.wy, O = D.wz, NX = D.c_nx, NY = D.c_ny, NZ = D.c_nz, AX = D.c_ax, AY = D.c_ay, AZ = D.c_az, BX = D.c_bx, BY = D.c_by, BZ = D.c_bz, SX = D.c_sx, SY = D.c_sy, SZ = D.c_sz, UX = D.c_ux, UY = D.c_uy, UZ = D.c_uz, JN = D.c_jn, JS = D.c_js, JU = D.c_ju, MN = D.c_mn, MS = D.c_ms, MU = D.c_mu, HE = D.c_hedef, SR = D.c_srt;
    for (let t = 0; t < tur; t++) {
      for (let c = 0; c < n; c++) {
        const a = cA[c], b = cB[c], ma = uy[a] ? 0 : IM[a], mb = b < 0 || uy[b] ? 0 : IM[b]; if (ma === 0 && mb === 0) continue;
        const ax = AX[c], ay = AY[c], az = AZ[c], bx = BX[c], by = BY[c], bz = BZ[c], nx = NX[c], ny = NY[c], nz = NZ[c], sx = SX[c], sy = SY[c], sz = SZ[c], ux = UX[c], uy2 = UY[c], uz = UZ[c];
        let vx = -X[a] - Q2[a] * az + O[a] * ay, vy = -Y[a] - O[a] * ax + P[a] * az, vz = -Z[a] - P[a] * ay + Q2[a] * ax;
        if (b >= 0) { vx += X[b] + Q2[b] * bz - O[b] * by; vy += Y[b] + O[b] * bx - P[b] * bz; vz += Z[b] + P[b] * by - Q2[b] * bx; }
        const j0 = JN[c], s0 = JS[c], u0 = JU[c], lim = SR[c] * j0; let j = j0 + (HE[c] - vx * nx - vy * ny - vz * nz) * MN[c], r = s0 - (vx * sx + vy * sy + vz * sz) * MS[c], u = u0 - (vx * ux + vy * uy2 + vz * uz) * MU[c];
        if (j < 0) j = 0; r = r > lim ? lim : r < -lim ? -lim : r; u = u > lim ? lim : u < -lim ? -lim : u; JN[c] = j; JS[c] = r; JU[c] = u;
        const dj = j - j0, ds = r - s0, du = u - u0, x = nx * dj + sx * ds + ux * du, y = ny * dj + sy * ds + uy2 * du, z = nz * dj + sz * ds + uz * du;
        if (ma) { const tx = ay * z - az * y, ty = az * x - ax * z, tz = ax * y - ay * x, k = a * 9; X[a] -= x * ma; Y[a] -= y * ma; Z[a] -= z * ma; P[a] -= W[k] * tx + W[k + 1] * ty + W[k + 2] * tz; Q2[a] -= W[k + 1] * tx + W[k + 4] * ty + W[k + 5] * tz; O[a] -= W[k + 2] * tx + W[k + 5] * ty + W[k + 8] * tz; }
        if (mb) { const tx = by * z - bz * y, ty = bz * x - bx * z, tz = bx * y - by * x, k = b * 9; X[b] += x * mb; Y[b] += y * mb; Z[b] += z * mb; P[b] += W[k] * tx + W[k + 1] * ty + W[k + 2] * tz; Q2[b] += W[k + 1] * tx + W[k + 4] * ty + W[k + 5] * tz; O[b] += W[k + 2] * tx + W[k + 5] * ty + W[k + 8] * tz; }
      }
      if (D.baglar) D.baglar(dt, 1);
    }
    // itmeleri sakla, en güçlü darbeyi not et, adaları birleştir
    const ata = D.ata; for (let q = 0; q < S.length; q++) { const i = S[q]; ata[i] = i; D.adaMin[i] = 1e9; }
    const bul = (i) => { while (ata[i] !== i) { ata[i] = ata[ata[i]]; i = ata[i]; } return i; };
    for (let c = 0; c < n; c++) {
      const a = D.cA[c], b = D.cB[c], j = D.c_jn[c], m = D.cM[c], o = D.cK[c] * 7; m.p[o + 3] = j; m.p[o + 4] = D.c_js[c]; m.p[o + 5] = D.c_ju[c];
      if (j > D.darbe[a]) { D.darbe[a] = j; D.kim[a] = b; D.dx[a] = D.px[a] + D.c_ax[c]; D.dy[a] = D.py[a] + D.c_ay[c]; D.dz[a] = D.pz[a] + D.c_az[c]; } if (b >= 0 && j > D.darbe[b]) { D.darbe[b] = j; D.kim[b] = a; D.dx[b] = D.px[a] + D.c_ax[c]; D.dy[b] = D.py[a] + D.c_ay[c]; D.dz[b] = D.pz[a] + D.c_az[c]; }
      if (b >= 0 && tip[a] === 1 && tip[b] === 1 && !uy[a] && !uy[b]) { const x = bul(a), y = bul(b); if (x !== y) ata[x] = y; }
    }
    // konum güncelle
    for (let q = 0; q < S.length; q++) {
      const i = S[q]; if (tip[i] === 2 || uy[i] || !tip[i]) continue; if (tip[i] === 3) { D.don(i); continue; }
      const v2 = D.vx[i] * D.vx[i] + D.vy[i] * D.vy[i] + D.vz[i] * D.vz[i]; let w2 = D.wx[i] * D.wx[i] + D.wy[i] * D.wy[i] + D.wz[i] * D.wz[i]; if (v2 > 3600) { const k = 60 / Math.sqrt(v2); D.vx[i] *= k; D.vy[i] *= k; D.vz[i] *= k; } if (w2 > 900) { const k = 30 / Math.sqrt(w2); D.wx[i] *= k; D.wy[i] *= k; D.wz[i] *= k; w2 = 900; }
      D.px[i] += D.vx[i] * dt; D.py[i] += D.vy[i] * dt; D.pz[i] += D.vz[i] * dt;
      const h = dt * .5, x = D.wx[i] * h, y = D.wy[i] * h, z = D.wz[i] * h, qx = D.qx[i], qy = D.qy[i], qz = D.qz[i], qw = D.qw[i]; let a = qx + x * qw + y * qz - z * qy, b = qy + y * qw + z * qx - x * qz, c = qz + z * qw + x * qy - y * qx, d = qw - x * qx - y * qy - z * qz; const l = 1 / Math.sqrt(a * a + b * b + c * c + d * d); D.qx[i] = a * l; D.qy[i] = b * l; D.qz[i] = c * l; D.qw[i] = d * l; D.don(i);
      if (v2 < .07 && w2 < .5) { D.sure[i] += dt; D.vx[i] *= .94; D.vz[i] *= .94; D.wx[i] *= .92; D.wy[i] *= .92; D.wz[i] *= .92; } else D.sure[i] = Math.max(0, D.sure[i] - dt * 3); const r = bul(i); if (D.sure[i] < D.adaMin[r]) D.adaMin[r] = D.sure[i];
    }
    for (let q = 0; q < S.length; q++) { const i = S[q]; if (tip[i] === 1 && !uy[i] && D.adaMin[bul(i)] > .45) { uy[i] = 1; D.vx[i] = D.vy[i] = D.vz[i] = D.wx[i] = D.wy[i] = D.wz[i] = 0; } }
    if (D.adim % 120 === 0) D.onbellek.forEach((m, k) => { if (m.t < D.adim - 2) D.onbellek.delete(k); });
  };

  /** Işın: en yakın cisim. Dönen: {i, t, nx, ny, nz} ya da null. suz(i) false ise cisim atlanır. */
  Pr.isin = function (ox, oy, oz, dx, dy, dz, uzun, suz) {
    const D = this; let en = uzun, s = null;
    for (let q = 0; q < D.sira.length; q++) {
      const i = D.sira[q]; if (suz && !suz(i)) continue; const x = D.px[i] - ox, y = D.py[i] - oy, z = D.pz[i] - oz, r = D.kure[i] ? D.hx[i] : Math.hypot(D.hx[i], D.hy[i], D.hz[i]), b = x * dx + y * dy + z * dz, d2 = x * x + y * y + z * z - b * b; if (d2 > r * r || b + r < 0 || b - r > en) continue;
      if (D.kure[i]) { const t = b - Math.sqrt(r * r - d2); if (t > 0 && t < en) { en = t; s = { i: i, t: t, nx: (ox + dx * t - D.px[i]) / r, ny: (oy + dy * t - D.py[i]) / r, nz: (oz + dz * t - D.pz[i]) / r }; } continue; }
      const R = D.R, k = i * 9; let t0 = 0, t1 = en, e = -1, sg = 1; const h = [D.hx[i], D.hy[i], D.hz[i]]; let ok = true;
      for (let c = 0; c < 3 && ok; c++) { const p = x * R[k + c] + y * R[k + 3 + c] + z * R[k + 6 + c], f = dx * R[k + c] + dy * R[k + 3 + c] + dz * R[k + 6 + c]; if (Math.abs(f) < 1e-7) { if (Math.abs(p) > h[c]) ok = false; continue; } let a = (p - h[c]) / f, g = (p + h[c]) / f, y1 = -1; if (a > g) { const v = a; a = g; g = v; y1 = 1; } if (a > t0) { t0 = a; e = c; sg = y1; } if (g < t1) t1 = g; if (t0 > t1) ok = false; }
      if (ok && e >= 0 && t0 < en) { en = t0; s = { i: i, t: t0, nx: R[k + e] * sg, ny: R[k + 3 + e] * sg, nz: R[k + 6 + e] * sg }; }
    }
    return s;
  };
  window.KolFizik = { Dunya: Dunya };
})();
