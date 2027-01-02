/* SON EMİR: komutla açılan uzay filmi. Zaman çizelgesi, köprü kamerası, oynatıcı. S: müzik saniyesi, dosya zamanı = S + 6. */
import { Motor, T, doku, indir, paket, KATV } from './motor.js?v=20270101a';
import { Gok } from './gok.js?v=20270101a';
import { Kopru, ekranDoku } from './kopru.js?v=20270101a';
import { Goz } from './goz.js?v=20270101a';
import { Parca, h1 } from './parca.js?v=20270101a';
import { katAc, katDizi, fircaDoku, KATMAN } from './kisi.js?v=20270101a';
import { KISI_DOSYA } from './kisiler.js?v=20270101a';
import { KATMANY } from './sehir.js?v=20270101a';
import { Uzay } from './uzay.js?v=20270101a';
import { Yer } from './yer.js?v=20270101a';
import './yercekim.js?v=20270101a';
import { Sayfa, Toz, Akis, fotograf } from './sayfa.js?v=20270103a';

const V3 = (x, y, z) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), kar = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, yum = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
const KOK = new URL('../../', import.meta.url).href, D = KOK + 'img/cosmos/', F = KOK + 'film/', SES = KOK + 'audio/film/', SUR = new URL(import.meta.url).search; // SUR: sürüm eki, film dosyaları güncellenince önbellekte eskisi kalmasın
/* Müzik zamanı (S) ile film zamanı (z) arasındaki eşleme: ölçü başlarında, uyumu denk yerlerde atlanır. Kendi şarkısıyla izleyen için de aynıdır. */
export const KURGU = [[-6, 9.849], [22.636, 45.012], [70.584, 115.337], [134.516, 182.465], [195.252, 227.217], [240.003, 293.2]];
const KZ = []; { let t = 0; for (const [a, b] of KURGU) { KZ.push(t); t += b - a; } KZ.push(t); }
export const SURE = KZ[KZ.length - 1];
export const zS = (z) => { let i = KURGU.length - 1; while (i > 0 && z < KZ[i]) i--; return KURGU[i][0] + z - KZ[i]; };
export const Sz = (S) => { for (let i = 0; i < KURGU.length; i++) { if (S < KURGU[i][0]) return KZ[i]; if (S < KURGU[i][1]) return KZ[i] + S - KURGU[i][0]; } return SURE; };

/* ---------- Replikler ---------- */
export const REPLIK = [
  [30.2, 33.4, 'FİLO', 'Her şeye hazırız. Emrinizi bekliyoruz, efendim.', 'We are ready for everything. Awaiting your orders, sir.'],
  [40.8, 44.0, 'KOMUTAN', 'Bunun bir gün yaşanacağını biliyordum.', 'I knew this day would come.'],
  [71.6, 73.9, 'KOMUTAN', 'Türümüz için en doğrusu bu.', 'This is what is right for our kind.'],
  [79.2, 80.6, 'KOMUTAN', 'Başlatın.', 'Begin.'],
  [84.7, 87.6, 'FİLO', 'Emir alındı! Bütün gemiler Dünya’ya!', 'Order received! All ships to Earth!'],
  [136.6, 139.6, 'ASTRONOT', 'Merkez... bunlar yıldız değil.', 'Control... those are not stars.'],
  [173.6, 175.1, 'FİLO', 'Yol açık, efendim.', 'The way is clear, sir.'],
  [199.4, 202.2, 'ÇOCUK', 'Anne, bak! Yıldız kayıyor.', 'Mom, look! A shooting star.'],
  [213.2, 216.0, 'BALIKÇI', 'Hayırdır inşallah...', 'God willing, it is nothing...'],
  [250.4, 252.2, 'ANNE', 'Elimi bırakma.', 'Do not let go of my hand.'],
  [275.4, 278.5, 'FİLO', 'Efendim... aşağıda çocuklar vardı.', 'Sir... there were children down there.'],
  [281.0, 282.8, 'KOMUTAN', 'Türümüz için...', 'For our kind...'],
];
const KIM = { 'FİLO': 'FLEET', KOMUTAN: 'COMMANDER', ASTRONOT: 'ASTRONAUT', 'BALIKÇI': 'FISHERMAN', 'ÇOCUK': 'CHILD', ANNE: 'MOTHER' };

/* ---------- Çekimler: [başlangıç, tür, ad, seçenek, renk ayarı] ---------- */
const kop = { poz: 1.5, kon: 1.14, vin: .42, bl: .045 }, uz = { poz: 1.12, kon: 1.20, sat_: 1.12, boya: 0, ciz: 0, bl: .040, ks: .34, vin: .30 }, sah = { poz: 2.4, kon: 1.30, sat_: 1.1 }, kara = { poz: 2.6, kon: 1.34, sat_: 1.04 };
export const CEKIM = [
  [6.2, 'k', 'gozden', 0, kop], [22.636, 'k', 'gozden', { kay: 3.649 }, kop], [29.4, 'k', 'dinle', 0, kop], [34.8, 'k', 'disari', 0, { ...kop, bl: .032 }], [39.9, 'k', 'yan', 0, kop],
  [70.584, 'k', 'omuz', 0, kop], [75.4, 'k', 'kumanda', 0, kop], [78.6, 'k', 'basla', 0, kop], [81.3, 'k', 'dugme', 0, kop], [83.4, 'k', 'alarm', 0, kop],
  [88, 'u', 'firlatma', 0, uz], [94.6, 'u', 'gecit', 0, uz], [101, 'u', 'mekik', 0, uz], [107.4, 'k', 'akis', 0, kop], [112.2, 'u', 'sessiz', 0, uz],
  [134.516, 'y', 'kupol', 0, { poz: 1.75, kon: 1.08 }], [141, 'u', 'uyanis', 0, uz], [144.1, 'u', 'catisma', 0, uz], [151.6, 'u', 'salvo', 0, uz], [157.7, 'u', 'binek', 0, uz], [163, 'u', 'uyduPat', 0, uz], [168.3, 'u', 'mekikPat', 0, uz], [173.3, 'k', 'yol', 0, kop],
  [176.1, 'y', 'cocukYuz', { bak: 9 }, sah], [195.252, 'y', 'kizGozu', { hava: 'alaca' }, sah], [203, 'y', 'balkon', 0, { poz: 1.5, kon: 1.08 }], [212.2, 'y', 'balikci', 0, { poz: 1.6, kon: 1.12, sat_: 1.08 }], [217.6, 'u', 'giris', 0, uz], [222.6, 'y', 'kokpit', 0, { poz: 1.4, kon: 1.1 }],
  [240.003, 'u', 'carpma', 0, { poz: 1.3, kon: 1.1 }], [245, 'k', 'yuzAtes', 0, { ...kop, poz: 1.3, kon: 1.12 }], [248, 'y', 'kizGozu', { hava: 'kara' }, kara], [254.4, 'k', 'yuzSon', 0, { ...kop, poz: 1.15, kon: 1.16 }], [258, 'y', 'kizGozu', { hava: 'kara', vur: 12.55, kn: 1.45 }, { poz: 1.6, kon: 1.2 }],
  [272, 'x', 'siyah'], [279.2, 'k', 'yalniz', 0, kop], [284.3, 'x', 'baslik'], [288.9, 's', 'donus'],
];
const BAZ = { bl: .055, se: .02, esik: .9, poz: 1, vin: .35, gren: .014, ks: .26, sat_: 1.06, kon: 1, kar: 0, ca: .0018, flas: 0, odak: null, odakR: 0, har: .5, isin: 0, alfa: 1, boya: .0, boyaR: 1.6, ciz: .0 };

/* ---------- Yükleme ---------- */
export async function yukle(say) {
  let n = 0, top = 0; const kisiler = ['komutan', 'kiz', 'anne', 'astro', 'balikci', 'adam'], KD = [...new Set([...kisiler, 'pilot'].flatMap((k) => KISI_DOSYA[k]))], adet = 37 + (KATMAN.length + KATMANY.length) * 2 + KD.length + kisiler.length, ad = (s) => { say && say(Math.min(1, n / adet), s); }; const al = async (u, s) => { const b = await indir(u.startsWith(F) ? u + SUR : u); top += b.byteLength; n++; ad(s); return b; };
  const dk = async (u, o, s) => [await al(u, s), o], pk = async (u, s) => paket(await al(u, s)); const rep = { sarS: T.RepeatWrapping, an: 8 };
  // geniş bellekli bilgisayarda patlamalar iki kat ayrıntılı doku kullanır
  const yuk = !matchMedia('(pointer: coarse)').matches && (navigator.deviceMemory || 8) >= 8 && !(navigator.connection && navigator.connection.saveData);
  const PT = (k) => 'patla-' + k + (yuk ? 'b' : '') + '.webp';
  const b4 = yuk ? '' : '-s', R1 = { duz: true, tek: true, an: 8 }; const [ba, bb, bh, bi, gun, bulut, gece, yol, p1, p2, p3, py, yd, kp, km, sahil, balkon, veri] = await Promise.all([dk(F + 'bulut-a' + b4 + '.webp', R1, 'bulut-a'), dk(F + 'bulut-b' + b4 + '.webp', R1, 'bulut-b'), dk(F + 'bulut-h.webp', { ...R1, an: 1 }, 'bulut-h'), dk(F + 'bulut-ince.webp', { ...R1, sar: T.RepeatWrapping }, 'bulut-ince'), dk(D + 'earth.webp', rep, 'earth.webp'), dk(D + 'cloud.webp', { ...rep, duz: true }, 'cloud.webp'), dk(D + 'earthx.webp', { ...rep, duz: true }, 'earthx.webp'), dk(D + 'milky.webp', { duz: true }, 'milky.webp'), dk(F + PT('1'), { duz: true }, PT('1')), dk(F + PT('2'), { duz: true }, PT('2')), dk(F + PT('3'), { duz: true }, PT('3')), dk(F + PT('yer'), { duz: true }, PT('yer')), dk(F + 'yer.webp', { an: 4 }, 'yer.webp'), pk(F + 'kopru.bin', 'kopru.bin'), pk(F + 'komutan.bin', 'komutan.bin'), pk(F + 'sahil.bin', 'sahil.bin'), pk(F + 'balkon.bin', 'balkon.bin'), al(F + 'veri.json', 'veri.json').then((b) => JSON.parse(new TextDecoder().decode(b)))]);
  const kisi = { dk: {} }, uydu = {}, arac = {}, ic = {}; let kat, katY; const bina = {}, elde = {}; await Promise.all([katAc((f) => al(F + 'katy/' + f, f), yuk ? 1024 : 512, KATMANY).then((q) => { katY = q; }), pk(F + 'bina.bin', 'bina.bin').then((p) => { Object.assign(bina, p); }), pk(F + 'sokak.bin', 'sokak.bin').then((p) => { Object.assign(bina, p); }), pk(F + 'elde.bin', 'elde.bin').then((p) => { Object.assign(elde, p); }), ...['anne', 'astro', 'balikci', 'adam'].map((k) => pk(F + k + '.bin', k + '.bin').then((p) => { kisi[k + 'P'] = p; })), katAc((f) => al(F + 'kat/' + f, f), yuk ? 1024 : 512).then((q) => { kat = q; }), ...KD.map((f) => al(F + f + '.webp', f + '.webp').then((b) => doku(b, { an: 4, duz: /n$/.test(f) })).then((x) => { kisi.dk[f] = x; })), ...kisiler.map((k) => al(F + k + '.json', k + '.json').then((b) => { kisi[k] = JSON.parse(new TextDecoder().decode(b)); })), pk(F + 'kiz.bin', 'kiz.bin').then((p) => { kisi.kizP = p; }), pk(F + 'kumanda.bin', 'kumanda.bin').then((p) => { kisi.kumanda = p; }), ...['kupol', 'kokpit', 'tekne'].map((k) => pk(F + k + '2.bin', k + '2.bin').then((p) => { if (p.ekran) { ic[k + 'E'] = p.ekran; delete p.ekran; } Object.assign(ic, p); })), ...['uydu', 'mekik2', 'fuze2', 'avci2', 'ana2'].map((k) => pk(F + k + '.bin', k + '.bin').then((p) => { Object.assign(k === 'uydu' ? uydu : arac, p); })), ...['avci_a', 'avci_n'].map((f) => al(F + f + '.webp', f + '.webp').then((b) => doku(b, { an: 4, duz: /n$/.test(f) })).then((x) => { kisi.dk[f] = x; }))]);
  const t = {}; for (const [k, v] of Object.entries({ ba, bb, bh, bi, gun, bulut, gece, yol, p1, p2, p3, py, yd })) t[k] = await doku(v[0], v[1]); return { t, kat, katY, bina, elde, kisi, uydu, arac, kp, km, ic, set: { sahil, balkon }, veri, top };
}

/* ---------- Köprü çekimleri ---------- */
const ag = (veri, k, t) => { const a = veri.agiz[k]; if (!a || t < 0) return 0; const f = t * 25, i = Math.floor(f); if (i >= a.length - 1) return 0; return (a[i] + (a[i + 1] - a[i]) * (f - i)) / 99; };
const kirp = (t, per = 4.3, f = 0) => { const q = (t + f) % per; return q < .20 ? Math.sin(q / .20 * Math.PI) : 0; };
const KOPRU = {
  /* gözünden, sonra başının yanından geriye: birinci şahıstan üçüncü şahsa */
  gozden(u, c, K) { const x = kar(1.5, 10.3, u), nk = kar(.42, .74, x); // nk: netlik pencereden komutana geçer
    const a = V3(.0, 2.0, -.32), b = V3(.62, 2.06, .16), d = V3(-.10, 2.0, 1.50), e = V3(-.86, 1.86, 2.25); const q = (p, r, s, w, t) => { const m = 1 - t; return V3(0, 0, 0).addScaledVector(p, m * m * m).addScaledVector(r, 3 * m * m * t).addScaledVector(s, 3 * m * t * t).addScaledVector(w, t * t * t); }; c.position.copy(q(a, b.multiplyScalar(1), d, e, x)); const n = Math.sin(u * 1.55) * .004 * (1 - x); c.position.y += n; c.fov = mix(46, 36, x); c.lookAt(mix(.10 + .10 * Math.sin(u * .5), .10, x), mix(1.80 + n, 1.72, x), -3); c.rotateZ(.01 * Math.sin(u * .6) * (1 - x)); K.yuz({ don: -.10 * kar(7, 10, u), egil: -.03 }); return { od: x > .015 ? [mix(12, 2.6, nk), mix(.05, .10, nk)] : null, flasK: 7, flas: .97 * Math.exp(-u * 7), har: .5 }; },
  genis(u, c, K) { const x = kar(-2, 9, u); c.fov = 34; c.position.set(mix(-2.35, -1.75, x), mix(1.25, 1.42, x), mix(3.7, 3.0, x)); c.lookAt(mix(.55, .42, x), mix(1.92, 1.86, x), -3); K.yuz({ don: -.06 }); return { har: .4 }; },
  dinle(u, c, K) { const x = kar(-1, 7, u); c.fov = 21; c.position.set(mix(-.86, -.72, x), 1.97, mix(-1.72, -1.62, x)); c.lookAt(mix(.05, .03, x), 1.955, -.1); const d = kar(1.1, 2.1, u) * (1 - kar(4.7, 5.8, u)); K.yuz({ don: mix(-.02, .20, d), egil: -.05 * d, kirp: kirp(u, 3.7, 1.2), cat: .25 + .2 * d }); return { od: [1.72, 1.1], har: .3, gk: .95, yz: [1.93, 0, .52] }; },
  yan(u, c, K, k) { const x = kar(-1, 10, u); c.fov = 24; c.position.set(mix(1.10, .98, x), mix(1.985, 1.965, x), mix(.30, .20, x)); c.lookAt(mix(-.20, -.16, x), 1.950, mix(-.30, -.27, x)); const a = ag(k.veri, 'k1', u - .9); K.yuz({ don: -.10 - .12 * kar(.1, 1.3, u), egil: .02 - .05 * kar(.3, 1.1, u) + .015 * a, agiz: a * .54, kirp: kirp(u, 4.6, .4), cat: .2 }); return { od: [1.12, 1.0], har: .3, yz: [1.93, 0, .52] }; },
  disari(u, c, K, k) { const x = kar(-1, 10, u); c.fov = mix(26, 30, x); c.position.set(mix(.42, 1.35, x), mix(2.10, 2.62, x), mix(-3.4, -6.6, x)); c.lookAt(mix(.03, 0, x), mix(1.80, 1.70, x), 0); { const q = K.cam.material.uniforms; q.uK.value = 15; q.uL.value = .3; q.uEnv.value = k.gokKup().texture; } K.yuz({ kirp: kirp(u, 4.1, 2), don: .05 * Math.sin(u * .6) }); return { od: [c.position.distanceTo(V3(0, 1.9, -.1)), .10], har: .4, gk: .85 }; },
  omuz(u, c, K, k) { const x = kar(-1, 10, u); c.fov = 30; c.position.set(mix(-.66, -.56, x), mix(2.10, 2.08, x), mix(1.02, .88, x)); c.lookAt(mix(.62, .50, x), 1.76, -3); const a = ag(k.veri, 'k2', u - 1.016); K.yuz({ don: .10 + .62 * kar(.1, 1.2, u) - .3 * kar(3.7, 4.8, u), egil: -.03 + .014 * a, agiz: a * .54, kirp: kirp(u, 4.4, 1) }); return { od: [1.35, .30], har: .3 }; },
  kumanda(u, c, K, k) { K.poz('B'); const x = kar(-1, 7.4, u), p = K.kumYer(); c.fov = 24; c.position.set(p.x + mix(.60, .45, x), p.y + mix(.30, .22, x), p.z - mix(.60, .50, x)); c.lookAt(p.x - .02, p.y - .015, p.z + .03); K.yuz({ egil: -.3 }); return { od: [c.position.distanceTo(p), 1.6], har: .3, dn: 1, gn: .8, gk: 1.15, al: .12, pr: .5 }; },
  basla(u, c, K, k) { K.poz('B'); const x = kar(-.5, 3, u); c.fov = 17; c.position.set(mix(-.30, -.24, x), 1.985, mix(-1.62, -1.54, x)); c.lookAt(.0, 1.972, -.1); const a = ag(k.veri, 'k3', u - .6); K.yuz({ don: .0, egil: -.02 + .02 * a, agiz: a * .50, cat: .5, kirp: kirp(u, 5, 3.2) }); return { od: [1.50, 1.1], har: .3, gk: .74, pr: .30, yz: [1.93, 0, .52] }; },
  dugme(u, c, K, k) { K.poz('B'); const x = kar(-.4, 2.2, u), p = K.kumYer(), b = clamp((u - .92) / .64); c.fov = 14.5; c.position.set(p.x + mix(.46, .42, x), p.y + mix(.235, .205, x), p.z - mix(.30, .28, x)); c.lookAt(p.x - .008, p.y + .002, p.z + .026); K.yuz({ bas: b, egil: -.3 }); return { od: [c.position.distanceTo(p) - .02, 2.0], har: .3, dn: .42, gn: 2, pr: .5, al: u > 1.58 ? 1.1 : .12, sars: u > 1.56 ? .3 * Math.exp(-(u - 1.56) * 5) : 0 }; },
  alarm(u, c, K) { K.poz('B'); const x = kar(-.5, 5, u); c.fov = 36; c.position.set(mix(-1.25, -1.0, x), mix(1.32, 1.42, x), mix(-2.05, -2.35, x)); c.lookAt(.12, mix(1.62, 1.70, x), .4); const n = .5 + .5 * Math.sin(u * 3.93 - 1.2); K.yuz({ don: -.05, egil: .02, cat: .4, kirp: kirp(u, 3.9, 1.7) }); return { od: [2.35, .35], har: .4, al: .35 + .9 * n, pr: .12, flas: .55 * Math.exp(-u * 7), sars: .35 * Math.exp(-u * 1.8) + .05, isikC: [1, .1, .06] }; },
  akis(u, c, K, k) { const x = kar(-.5, 5.4, u); c.fov = 38; c.position.set(mix(-.35, .10, x), mix(1.45, 1.55, x), mix(3.3, 2.6, x)); c.lookAt(.18, 1.86, -3); k.filo(u, 1); const n = .5 + .5 * Math.sin(u * 3.93); K.yuz({}); return { od: [3.0, .06], har: .5, al: .25 + .5 * n, pr: .10, fl: .05, sars: .05 }; },
  siluet(u, c, K, k, o) { const g = o || 0, x = kar(-.5, 4, u); c.fov = 30; if (g) { c.position.set(mix(1.25, 1.10, x), 1.86, mix(1.9, 1.7, x)); c.lookAt(-.55, 1.80, -3); } else { c.position.set(mix(-1.15, -.95, x), 1.78, mix(2.0, 1.75, x)); c.lookAt(.45, 1.82, -3); } const f = k.patlat(u, g + 1, g ? 1 : 0); K.yuz({ don: g ? .1 : -.1 }); return { od: [2.3, .10], har: .4, pr: .05, al: .12, ek: .7, fl: f, sars: .1 * f }; },
  yol(u, c, K, k) { const x = kar(-.5, 4, u); c.fov = 20; c.position.set(mix(-.62, -.55, x), 1.975, mix(-1.42, -1.36, x)); c.lookAt(.03, 1.962, -.1); const f = .55 * Math.pow(h1(Math.floor(u * 2.3)), 2) * Math.exp(-((u * 2.3) % 1) * 2); K.yuz({ don: .08, egil: -.05 * kar(1.2, 2.2, u), kirp: kirp(u, 5, 3.2), cat: .3 }); return { od: [1.42, 1.1], har: .3, pr: .16, al: .10, fl: f, gk: .82, yz: [1.93, 0, .52] }; },
  yuzAtes(u, c, K, k) { const x = kar(-.5, 3.4, u); c.fov = 16; c.position.set(mix(.42, .36, x), 1.99, -1.42); c.lookAt(-.01, 1.972, -.1); const f = .12 + .20 * h1(Math.floor(u * 6)) * (.6 + .4 * Math.sin(u * 19)); K.yuz({ don: -.05, kirp: kirp(u, 5, 3), cat: .55 }); return { od: [1.38, 1.2], har: .3, pr: .08, dn: .5, fl: f * 2, flc: [1, .40, .16], fly: [.90, .05, -.40], gk: .20, yz: [1.93, 0, .52] }; },
  /* yalnız gözler: önce pencereye bakar, göz kırpar, sonra bakışı yere iner */
  yuzSon(u, c, K, k) { const x = kar(-.5, 4, u), in_ = kar(1.75, 2.35, u); c.fov = mix(5.3, 4.1, x); c.position.set(mix(-.15, -.12, x), 1.995, -.95); c.lookAt(.004, mix(2.004, 2.001, x), -.1); const f = .14 + .13 * h1(Math.floor(u * 5)) * (.6 + .4 * Math.sin(u * 17)); const kp = u > 1.15 && u < 1.50 ? Math.sin((u - 1.15) / .35 * Math.PI) : 0; const q = Math.floor(u * 2.1), b = [.035 * (h1(q + 3) - .5) * 2 * (1 - in_) - .05 * in_, .02 * (h1(q + 11) - .5) * 2 * (1 - in_) - .30 * in_]; K.yuz({ egil: -.035 * in_, kirp: Math.max(kp, .50 * in_), cat: .3, bak: b, pup: .40 - .04 * in_ }); return { od: [.87, 1.0], har: .3, pr: .05, dn: .5, fl: .16 + f * 2.2, flc: [1, .36, .13], fly: [-.95, -.06, -.26], gk: .06, yz: [1.93, 0, .52] }; },
  yalniz(u, c, K, k) { K.poz('A'); const x = kar(-1, 6, u); c.fov = mix(27, 31, x); c.position.set(mix(-.40, -.52, x), mix(1.93, 1.98, x), mix(1.55, 2.6, x)); c.lookAt(.16, 1.80, -3); const a = ag(k.veri, 'k4b', u - 1.8); K.yuz({ egil: -.26 * kar(.2, 1.6, u) + .012 * a, don: -.12, agiz: a * .6 }); return { od: [2.2, .10], har: .3, pr: .10, dn: .35, ek: .4, kar: 1 - kar(0, 1.2, u) + kar(4.3, 5.1, u), gn: 1.4 }; },
};

/* ---------- Sahne: bütün çekimleri çizen nesne ---------- */
export class Sahne {
  constructor(tuval, Y, o = {}) {
    const M = this.M = new Motor(tuval, { w: 64, h: 27, ms: o.ms === undefined ? 4 : o.ms, sakla: o.sakla }); const t = Y.t; this.veri = Y.veri; let s = 7; const rn = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    const G = this.G = new Gok(M, { ba: t.ba, bb: t.bb, bh: t.bh, bi: t.bi, gun: t.gun, bulut: t.bulut, gece: t.gece, yol: t.yol }), ek = ekranDoku(rn); this.katU = KATV(); this.kat = katDizi(M, Y.kat); this.katU.uKatA.value = this.kat.a; this.katU.uKatN.value = this.kat.n; this.katU.uKatS.value = this.kat.s; const fir = M.fir = fircaDoku(); this.K = new Kopru(M, G, { kopru: Y.kp, kom: { pk: Y.km, isk: Y.kisi.komutan, dk: Y.kisi.dk }, kumanda: Y.kisi.kumanda, kat: this.kat, katU: this.katU, firca: fir, J: Y.veri.komutan, gece: t.gece, ekran: ek }); const P = this.P = new Parca(M, { p1: t.p1, p2: t.p2, p3: t.p3, py: t.py }); this.U = new Uzay(M, G, P, { arac: Y.arac, uydu: Y.uydu, gJ: Y.veri.gemiler, kat: this.kat, dk: Y.kisi.dk, firca: fir }); this.Y = new Yer(M, G, P, { doku: t.yd, yol: t.yol, ekran: ek, agiz: Y.veri.agiz, kat: this.kat, ic: Y.ic, katY: katDizi(M, Y.katY, KATMANY), bina: Y.bina, elde: Y.elde, kisi: Y.kisi, firca: fir }); for (const k in Y.set) this.Y.kurSet(k, Y.set[k], Y.veri[k]);
    this.Z = new Goz(M); this.akis = new Akis(M); this.E = new T.Matrix4(); this.on = null; this.kam = null; this.sakin = !!o.sakin; this.kg = (h, c, a, y) => G.cek(h, c, a, y);
  }
  /* köprüden görülen filo ve patlamalar */
  /* gemiden Dünya'ya inen filo: yay çizen yollar, önde küçük alev, arkada genişleyip sönen iz */
  filo(u) {
    const P = this.P, v5 = V3(); for (let i = 0; i < 72; i++) {
      const s = i * 2.3 + 1, w = (u * .20 + h1(s)) % 1, q = w * w, x0 = (h1(s * 3) - .5) * 90, sg = x0 < 0 ? -1 : 1, a = [x0, 30 + 26 * h1(s * 5), 40], m = [x0 * 1.5 + sg * (14 + 46 * h1(s * 11)), 26 + 34 * h1(s * 13), -190], b = [-60 + 90 * h1(s * 7), -40 - 60 * h1(s * 9), -620];
      const f = (t, v) => { const k = 1 - t, A = k * k, B = 2 * k * t, C = t * t, z = Math.sin(t * 9 + s) * 1.6 * t; return v.set(a[0] * A + m[0] * B + b[0] * C + z, a[1] * A + m[1] * B + b[1] * C, a[2] * A + m[2] * B + b[2] * C); };
      const p = f(q, V3()); if (p.z > -14) continue; const d = f(q + .004, v5).sub(p).normalize(), k = kar(1, .78, w), th = h1(s * 17), L = .10 + .07 * th;
      P.ek(8, p.x, p.y, p.z, .55, 1, .66, .36, 2.0 * k, u, 0, th, -d.x, -d.y, -d.z, 7); P.ek(0, p.x, p.y, p.z, 1.1, 1, .80, .58, .9 * k, 0);
      P.iz(22, (n, v) => f(Math.max(0, q - L * n / 21), v), (r) => .16 + .62 * Math.pow(r, .7), (r, c) => { const y = Math.exp(-r * 9); c[0] = .9 * y; c[1] = .5 * y; c[2] = .22 * y; c[3] = .62 * k * Math.pow(1 - r, 1.3) * Math.min(1, r * 12 + .3); }, 3 + .39 * th, 0, (n, r) => (q - L * r) * 60 + th * 40);
      P.iz(8, (n, v) => f(Math.max(0, q - L * .22 * n / 7), v), (r) => .13 * (1 - r * .6), (r, c) => { c[0] = 1; c[1] = .72; c[2] = .46; c[3] = 1.5 * k * Math.pow(1 - r, 1.6); });
    }
  }
  patlat(u, n, ates) { const P = this.P; let I = 0; for (let i = 0; i < 9; i++) { const s = n * 11 + i * 3.7, t = -.8 + i * .42 + h1(s) * .3; const p = [(h1(s * 3) - .35) * 190, 10 + (h1(s * 5) - .5) * 80, -240 - 160 * h1(s * 7)]; I += P.patla(u, { p, t, b: 13 + 15 * h1(s * 9), s: 2.4, n: s, k: 26, h: .8 }); } return Math.min(1.1, I * .8); }
  kopruKur(ad, u, S, o) {
    const K = this.K, G = this.G, g = G.u; K.kur(); G.don(K.GD.clone().negate(), 18, -35, .3).yama(K.GD.clone().negate(), 0, .5, .92); g.uYildiz.value = .35; g.uDunK.value = 1; g.uKarart.value = 0; g.uVurN.value = 0; K.I.uT.value = S; K.poz('A'); K.goster(true); { const q = K.cam.material.uniforms; q.uK.value = .5; q.uL.value = 2.6; } for (const h of K.holo) h.rotation.y = S * .25;
    if (S > 200) { let n = 0; for (let i = 0; i < 20; i++) { const y = S - 203 - i * 2.6; if (y < 0) continue; const a = -.9 + 1.5 * h1(i * 3.1), b = -.75 + 1.3 * h1(i * 5.7); const v = g.uVur.value[n]; v.copy(K.GD).negate().normalize(); v.x += a * .85; v.y += b * .85; v.normalize(); v.w = Math.min(y, 9); n++; } g.uVurN.value = n; g.uKarart.value = .55 * kar(205, 270, S); }
    const c = K.kamera; c.up.set(0, 1, 0); const P = this.P; P.u.uGunC.value.set(4, 3.6, 3.2); P.u.uOrtR.value.set(.02, .03, .05); K.cam.material.uniforms.uEnv.value = K.I.uEnv.value; const r = KOPRU[ad](u, c, K, this, o); K.durum({ al: r.al, pr: r.pr, fl: r.fl, flc: r.flc, fly: r.fly, dn: r.dn, ek: r.ek, gn: r.gn, gk: r.gk }); K.s.updateMatrixWorld(true); { const y = r.yz; this.M.golge(K.s, K.I.uGun.value, y ? V3(0, y[0], y[1]) : V3(0, 1.25, 0), y ? y[2] : 1.35, K.I); } if (!this.kEnv) { this.kEnv = true; const v = g.uVurN.value; g.uVurN.value = 0; K.env(); g.uVurN.value = v; } return r;
  }
  gokKup() { if (!this.gkup) { const G = this.G, g = G.u; this.K.kur(); G.don(this.K.GD.clone().negate(), 18, -35, .3).yama(this.K.GD.clone().negate(), 0, .5, .92); g.uYildiz.value = .35; g.uKarart.value = 0; g.uVurN.value = 0; this.gkup = this.M.kupCek(null, V3(0, 0, 0), 512, this.kg); } return this.gkup; }
  gozKur(ad, u, S) {
    const M = this.M, G = this.G; if (ad === 'goz') { this.gokKup(); const x = yum(-1, 11, u), q = Math.floor(u * 1.7), a = h1(q) - .5, b = h1(q + 9) - .5, k = kirp(u, 4.6, 1.6); return { f: this.Z.cek({ env: this.gkup.texture, zum: mix(.70, .37, x), yer: [mix(.0, .01, x), mix(-.02, -.02, x)], bak: [.012 * a, .010 * b], kirp: k, pup: .30 - .05 * kar(2, 7, u) + .008 * Math.sin(u * 5), envK: 11, lod: 0, k1: [.36, .48, .74], k2: [.22, .17, .12], k3: [.010, .015, .025], t: u, genc: 0, ir1: [.15, .25, .36], ir2: [.34, .30, .22], ten: [.52, .33, .25] }) }; }
    const Y = this.Y; Y.t = S; Y.temiz(); Y.hava('kara'); const g = Y.gu; let n = 0; for (let i = 0; i < 12; i++) { const s = i * 3.7 + 1, w = (u * .42 + h1(s)) % 1.3; const a = V3((h1(s * 2) - .5) * 1.9 + .3, 1.35, -.75 - h1(s * 3) * .5).normalize(), b = V3((h1(s * 2) - .5) * 1.7, .03 + .42 * h1(s * 4), -1).normalize(), h = a.clone().lerp(b, Math.min(w, 1)).normalize(), k = a.clone().lerp(b, Math.max(0, Math.min(w, 1) - .34)).normalize(); g.uIzA.value[n].set(k.x, k.y, k.z, w > 1 ? Math.max(0, 1 - (w - 1) * 4) : 1); g.uIzB.value[n].set(h.x, h.y, h.z, 1); n++; } g.uIzN.value = n; g.uInce.value = .42; let R = this.ckup; if (!R) R = this.ckup = M.kupCek(null, V3(0, 1, 0), 384, Y.gok); else M.kupYenile(R, null, V3(0, 1, 0), Y.gok); g.uIzN.value = 0; g.uInce.value = 1;
    const x = yum(-.6, 5, u), p = h1(Math.floor(u * 3.1)), f = .75 + .35 * Math.pow(p, 2) + .12 * Math.sin(u * 7); return { f: this.Z.cek({ env: R.texture, zum: mix(.66, .44, x), yer: [0, -.01], bak: [.01 * Math.sin(u * 1.3), .03 + .008 * Math.sin(u * 2.1)], kirp: kirp(u, 4.4, 2.3) * .9, pup: mix(.46, .30, kar(.3, 2.4, u)), envK: 7, lod: 0, k1: [.80 * f, .34 * f, .18 * f], k2: [.40 * f, .17 * f, .08 * f], k3: [.035, .012, .012], genc: 1, ir1: [.17, .075, .028], ir2: [.30, .15, .05], ten: [.60, .37, .28], t: u }) };
  }
  /* bir kare. S: müzik saniyesi; en: kutu en/boy */
  kare(S, dt, zorla) {
    let i = 0; if (zorla === undefined) { while (i < CEKIM.length - 1 && S >= CEKIM[i + 1][0]) i++; } else i = zorla; const [s0, tur, ad, o, ay] = CEKIM[i], u = S - s0 + ((o && o.kay) || 0), M = this.M, P = this.P; if (tur === 'x' || tur === 's') { this.kam = null; return tur; }
    const yeni = this.cek !== i; this.cek = i; const A = M.w / M.h, ork = Math.pow(2.39 / A, A < 2.3 ? .62 : 0); let r, k, c; Object.assign(M.ayar, BAZ, ay || {});
    if (tur === 'g') { r = this.gozKur(ad, u, S); c = this.K.kamera; M.ayar.har = 0; k = { gok: (h) => r.f(h), kam: c, t: S }; }
    else {
      const X = tur === 'k' ? this.K : tur === 'u' ? this.U : this.Y; c = X.kamera; c.aspect = A; P.basla(c, M.h); if (tur === 'y') X.yn = false; r = tur === 'k' ? this.kopruKur(ad, u, S, o) : X.kur(ad, u, S, o); P.bitir(); const sr = (r.sars || 0) * (this.sakin ? .15 : 1); if (sr > 0) { c.rotateX((Math.sin(S * 61) + Math.sin(S * 37.3 + 1)) * .0045 * sr); c.rotateY((Math.sin(S * 53 + 2) + Math.sin(S * 41.7)) * .0045 * sr); c.rotateZ(Math.sin(S * 47 + 4) * .006 * sr); } c.fov = 2 * Math.atan(Math.tan(c.fov * Math.PI / 360) * ork) * 180 / Math.PI; c.updateProjectionMatrix(); c.updateMatrixWorld();
      k = { gok: tur === 'k' ? X.gok : tur === 'u' ? X.gok : X.uz ? this.kg : X.gok, sahne: X.s, kam: c, t: S, parca: P.m.visible || P.im.visible ? [P.S] : null }; if (tur === 'k') k.yansi = { kok: X.k, I: X.I, gizle: [X.zemin, X.cam] }; else if (tur === 'y' && X.yn) k.yansi = X.yansi();
      M.ayar.yk = r.hy || 0; M.ayar.odak = r.od ? new T.Vector4(r.od[0], r.od[1], 1, 0) : null; if (!yeni && this.on && dt > 0 && dt < .12) { k.eski = this.on; M.ayar.har = (r.har || 0) * clamp(.02 / dt, .2, 1.4) * (dt > .045 ? .6 : 1); } else M.ayar.har = 0;
    }
    if (r.flasR) M.ayar.flasC.set(...r.flasR); else M.ayar.flasC.setScalar(r.flasK || 1.4); M.ayar.flas = (r.flas || 0) * (this.sakin ? .35 : 1); M.ayar.kar = clamp(r.kar || 0); M.kare(k); if (tur !== 'g') { this.on = (this.on || new T.Matrix4()).multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); } else this.on = null; return tur;
  }
  /* ısıtma: her çekimi küçük karede bir kez çiz (gölgelendirici derlemesi ve doku yüklemesi) */
  async isit(say) { const L = CEKIM.map((q, i) => [q, i]).filter(([q]) => q[1] !== 'x' && q[1] !== 's'), gor = new Set(); let n = 0; for (const [q, i] of L) { const k = q[1] + q[2]; n++; if (gor.has(k)) continue; gor.add(k); this.kare(q[0] + 1.2, 0, i); this.cek = -1; say && say(n / L.length); await new Promise((r) => setTimeout(r, 0)); } this.on = null; this.kEnv = false; }
  at() { this.M.at(); }
}

/* ---------- Oynatıcı ---------- */
const el = (t, c, m) => { const e = document.createElement(t); if (c) e.className = c; if (m) e.textContent = m; return e; };
const SESK = REPLIK.filter((r) => r[0] < 272).map((r) => [r[0], r[1]]); // kendi müziğinle izlerken müziğin kısılacağı aralıklar

/* Ses: ya hazır karışım (audio öğesi) ya da kullanıcının kendi dosyası + konuşma ve efekt kaydı (Web Audio) */
class Ses {
  constructor(o) { this.o = o; this.sus = false; this.hazir = false; this.son = -1; }
  async kur() {
    const o = this.o; if (o.dosya && (window.AudioContext || window.webkitAudioContext)) { const X = this.x = o.baglam || new (window.AudioContext || window.webkitAudioContext)(); const [a, b] = await Promise.all([o.dosya.arrayBuffer().then((q) => X.decodeAudioData(q)), indir(SES + 'turumuz-icin-efekt.mp3').then((q) => X.decodeAudioData(q.buffer ? q.buffer.slice(q.byteOffset, q.byteOffset + q.byteLength) : q))]); this.t = [a, b]; this.g = X.createGain(); this.g.connect(X.destination); this.hazir = true; return; }
    const a = this.a = o.oge || new Audio(); a.preload = 'auto'; a.src = SES + 'turumuz-icin.mp3'; await new Promise((r) => { const b = setTimeout(r, 9000), k = () => { clearTimeout(b); r(); }; a.addEventListener('canplaythrough', k, { once: true }); a.addEventListener('error', k, { once: true }); a.load(); }); this.hazir = true;
  }
  baslat(z) {
    if (this.a) { try { if (Math.abs(this.a.currentTime - z) > .3) this.a.currentTime = z; } catch (e) { /* henüz konumlanamıyor */ } this.a.muted = this.sus; const p = this.a.play(); if (p && p.catch) p.catch(() => { /* ses izni yoksa film sessiz sürer */ }); return; }
    if (!this.x) return; this.durdur(); const X = this.x; if (X.state === 'suspended') X.resume(); const n = X.currentTime + .06, m = X.createGain(), e = X.createGain(), v = .62, at = (S) => n + Math.max(0, Sz(S) - z), D = this.t[0].duration; m.connect(this.g); e.connect(this.g); this.g.gain.value = this.sus ? 0 : 1; e.gain.value = .95; this.k = [];
    // şarkı: kurgu parçaları ölçü başlarında kısa geçişle birleşir
    KURGU.forEach(([a, b], i) => { const z0 = KZ[i], z1 = KZ[i + 1]; if (z1 <= z || a >= 272) return; const S0 = Math.max(0, a, a + z - z0), q0 = n + z0 + S0 - a - z, bit = Math.min(b, 272.02), q1 = n + z0 + bit - a - z; if (S0 >= D - .1 || q1 <= q0) return; const A = X.createBufferSource(), g = X.createGain(); A.buffer = this.t[0]; A.connect(g); g.connect(m); g.gain.setValueAtTime(i && S0 === a ? 0 : 1, q0); if (i && S0 === a) g.gain.linearRampToValueAtTime(1, q0 + .025); if (bit === b) { g.gain.setValueAtTime(1, q1); g.gain.linearRampToValueAtTime(0, q1 + .09); } A.start(q0, S0); A.stop(q1 + .1); this.k.push(A); });
    m.gain.setValueAtTime(v, n); for (const [a, b] of SESK) { if (Sz(b) < z) continue; m.gain.setTargetAtTime(v * .45, at(a - .3), .12); m.gain.setTargetAtTime(v, at(b + .2), .35); } if (Sz(272) > z) { m.gain.setTargetAtTime(v * .4, at(270.55), .05); m.gain.setTargetAtTime(0, at(272), .012); } else m.gain.setValueAtTime(0, n);
    // siyahtan sonra şarkının sonu uzaktan ve boğuk döner, başlıkta açılır
    if (D > 283 && z < Sz(287)) { const S0 = Math.max(277.6, zS(z)), A = X.createBufferSource(), f = X.createBiquadFilter(), g = X.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(700, n); f.frequency.setValueAtTime(700, at(280.5)); f.frequency.exponentialRampToValueAtTime(6000, at(285) + .01); g.gain.setValueAtTime(0, n); g.gain.setValueAtTime(0, at(277.6)); g.gain.linearRampToValueAtTime(v * .22, at(279.4) + .02); g.gain.linearRampToValueAtTime(v * .26, at(281) + .03); g.gain.linearRampToValueAtTime(v * .62, at(284.5) + .04); g.gain.setValueAtTime(v * .62, at(287) + .05); g.gain.linearRampToValueAtTime(0, at(288.8) + .06); A.buffer = this.t[0]; A.connect(f); f.connect(g); g.connect(this.g); A.start(at(S0), S0); A.stop(at(288.9) + .1); this.k.push(A); }
    const B = X.createBufferSource(); B.buffer = this.t[1]; B.connect(e); B.start(n, Math.min(z, this.t[1].duration - .1)); this.k.push(B); this.n0 = n - z;
  }
  zaman() { if (this.a) return this.a.paused || this.a.readyState < 3 || this.a.ended ? -1 : this.a.currentTime; if (this.x && this.k) return this.x.state === 'running' ? this.x.currentTime - this.n0 : -1; return -1; }
  durdur() { if (this.a) this.a.pause(); if (this.k) { this.k.forEach((q) => { try { q.stop(); q.disconnect(); } catch (e) { /* zaten durmuş */ } }); this.k = null; } }
  sustur(v) { this.sus = v; if (this.a) this.a.muted = v; if (this.g) this.g.gain.value = v ? 0 : 1; }
  at() { this.durdur(); if (this.a) { this.a.removeAttribute('src'); this.a.load(); } if (this.x) this.x.close && this.x.close(); this.t = null; }
}

let acik = null;
export const calisiyor = () => !!acik;
/* o: {dil:'tr'|'en', sakin, dosya, baglam, oge, say(oran,ad), bitti(atlandi), merkez:[x,y], elle} */
export async function oyna(o = {}) {
  if (acik) return false; const O = acik = { bitti: false }; let Y, X, ses; const L = (a, b) => (o.dil === 'en' ? b : a), say = o.say || (() => {});
  const tuval = el('canvas', 'uz-gl'); tuval.setAttribute('aria-hidden', 'true'); const dok = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  try { ses = new Ses(o); const [y] = await Promise.all([yukle((p, ad) => say(p * .82, ad)), ses.kur()]); Y = y; X = new Sahne(tuval, Y, { ms: dok ? 2 : 4, sakin: o.sakin, sakla: o.sakla }); if (!o.isitma) await X.isit((p) => say(.82 + p * .18, L('sahneler', 'scenes'))); } catch (e) { acik = null; if (X) X.at(); if (ses) ses.at(); throw e; }
  say(1, ''); if (O.iptal) { acik = null; X.at(); ses.at(); return false; }
  const kok = el('div', 'film uz'), ust = el('i', 'uz-b uz-ust'), alt = el('i', 'uz-b uz-alt'), kim = el('b'), soz = el('span'), yazi = el('p', 'film-sub'), bas = el('div', 'uz-baslik'), kart = el('strong', '', L('SON EMİR', 'THE LAST ORDER')), altk = el('span', '', L('callahan.exe sundu', 'presented by callahan.exe')), ctl = el('div', 'film-ctl'), bS = el('button', 'film-btn', L('Ses açık', 'Sound on')), bA = el('button', 'film-btn', L('Atla', 'Skip') + ' · Esc');
  bas.append(kart, altk); yazi.append(kim, soz); bS.type = bA.type = 'button'; bS.setAttribute('aria-pressed', 'true'); ctl.append(bS, bA); kok.append(tuval, ust, alt, bas, yazi, ctl); kok.setAttribute('role', 'dialog'); kok.setAttribute('aria-modal', 'true'); kok.setAttribute('aria-label', L('Son Emir kısa filmi', 'The Last Order short film')); document.body.append(kok); document.documentElement.classList.add('film-on', 'uz-on'); document.documentElement.classList.remove('uz-don');
  const M = X.M, say_ = new Sayfa(), odak = document.activeElement; let toz = null, z = 0, son = 0, raf = 0, dur = false, satir = -1, bos = 0, yav = 0, q = o.kalite || (dok ? .8 : 1), kutu = null, karanlik = false, geri = false, olc = [], merkez = o.merkez || [innerWidth / 2, innerHeight / 2], sonCek = -1;
  const boyut = () => { const w = kok.clientWidth, h = kok.clientHeight, A = Math.min(2.39, Math.max(w / h, 1.25)), d = Math.min(window.devicePixelRatio || 1, 2); let bw = w, bh = w / A; if (bh > h) { bh = h; bw = h * A; } const tav = dok ? 1.15e6 : 3.2e6; let k = d * q; if (bw * bh * k * k > tav * q * q) k = Math.sqrt(tav * q * q / (bw * bh)); kutu = { w: Math.round(bw * k), h: Math.round(bh * k), k, x: Math.round((w - bw) / 2 * k), y: Math.round((h - bh) / 2 * k), W: Math.round(w * k), H: Math.round(h * k), bh: (h - bh) / 2 }; M.kutu = kutu; M.w = 0; M.boyut(kutu.w, kutu.h); X.on = null; ust.style.height = alt.style.height = Math.max(0, kutu.bh).toFixed(1) + 'px'; };
  const altyazi = (S) => { let n = -1; for (let i = 0; i < REPLIK.length; i++) if (S >= REPLIK[i][0] - .05 && S < REPLIK[i][1]) n = i; if (n === satir) return; satir = n; yazi.classList.toggle('on', n >= 0); if (n >= 0) { const r = REPLIK[n]; kim.textContent = L(r[2], KIM[r[2]]); soz.textContent = L(r[3], r[4]); yazi.dataset.who = r[2]; } };
  const tam = () => { const r = M.r; r.setRenderTarget(null); r.setViewport(0, 0, kutu.W, kutu.H); r.clear(true, false, false); };
  const tozKur = () => { if (toz) return; const or = Math.min(window.devicePixelRatio || 1, 1.5); let f; try { f = fotograf(or); } catch (e) { f = document.createElement('canvas'); f.width = f.height = 8; f.getContext('2d').fillRect(0, 0, 8, 8); } toz = new Toz(M, f, [innerWidth, innerHeight], merkez, dok ? 60000 : 170000); };
  const ciz = (S, dt) => {
    const film = S >= 6.2 && S < 288.9; kok.classList.toggle('solid', film); altyazi(S); const A = kutu.W / kutu.H, bk = kar(4.6, 6.1, S) * (1 - kar(289.0, 290.4, S)); ust.style.transform = `scaleY(${bk.toFixed(4)})`; alt.style.transform = `scaleY(${bk.toFixed(4)})`; bas.style.opacity = (kar(284.5, 285.3, S) * (1 - kar(287.9, 288.8, S))).toFixed(3); if (S > 284 && S < 289) bas.style.letterSpacing = mix(.30, .40, (S - 284) / 5).toFixed(4) + 'em';
    if (film !== karanlik) { karanlik = film; document.dispatchEvent(new CustomEvent('cx:visibility', { detail: !film })); }
    if (S < 6.2) {
      if (S < 2) { say_.gizle(false); say_.poz(kar(-5.4, 1.7, S), S + 6, o.sakin); tam(); if (S > 1.55) tozKur(); return; }
      tozKur(); say_.gizle(true); say_.derin(o.sakin ? 0 : .9 * Math.pow(kar(2, 6.2, S), 2)); tam(); toz.ciz(S - 2, kutu.k); const h = kar(3.3, 5.7, S); if (S > 3.2) X.akis.ciz({ as: A, t: (S - 3.2) * mix(.25, 1.15, h) , h, al: kar(3.4, 4.9, S), b: Math.pow(kar(4.2, 6.2, S), 3), g: kar(3.6, 5, S) }); return;
    }
    if (S >= 288.9) {
      const t = S - 288.9; tozKur(); tam(); say_.derin(o.sakin ? 0 : .9 * (1 - kar(0, 2.6, t))); const h = 1 - kar(.0, 1.3, t); if (t < 1.8) X.akis.ciz({ as: A, t: t * mix(.9, .3, kar(0, 1.8, t)), h: h * .8, al: (1 - kar(.7, 1.8, t)), b: 0, g: 1 - kar(0, 1.4, t) }); const y = 2.32 * (1 - yum(.5, 3.55, t)); if (t > .3 && y > .004) toz.ciz(y, kutu.k); const g = y <= .004; if (!g) say_.gizle(true); if (g) { say_.gizle(false); if (!geri) { geri = true; say_.P.forEach((p) => { p.n.style.transform = p.tr; }); } } return;
    }
    const tur = X.kare(S, dt); if (tur === 'x') { M.r.setRenderTarget(null); M.r.setViewport(0, 0, kutu.W, kutu.H); M.r.setClearColor(0, 1); M.r.clear(true, false, false); M.r.setClearColor(0, 0); }
  };
  const uyar = () => { // kesme anlarında çözünürlüğü ölçüme göre ayarla
    if (o.elle || !olc.length) return; const s = olc.slice().sort((a, b) => a - b), m = s[Math.floor(s.length * .6)]; olc = []; let y = q; if (m > .030) y = q * .74; else if (m > .021) y = q * .87; else if (m < .0125 && q < 1 && !dok) y = Math.min(1, q * 1.12); y = Math.max(.34, y); if (Math.abs(y - q) > .02) { q = y; boyut(); } };
  const tik = (n) => {
    raf = 0; if (acik !== O || dur) return; const dt = Math.min(.1, (n - son) / 1000 || 0); son = n; z += dt; const a = ses.zaman(); if (a >= 0) { const f = a - z; z += Math.abs(f) > .25 ? f : f * .08; } if (z >= SURE) { bitir(false); return; }
    try { if (X.cek !== sonCek) { if (olc.length > 24) uyar(); sonCek = X.cek; olc.length = 0; } else if (dt > .004) olc.push(dt); ciz(zS(z), dt); } catch (e) { if (window.console) console.warn('[CX:uzay]', e); bitir(true); return; }
    yav = yav * .94 + dt * .06; if (yav > .055 && q > .36 && z > 13) { q = Math.max(.34, q * .72); yav = .02; olc.length = 0; boyut(); } raf = requestAnimationFrame(tik);
  };
  const git = (t) => { z = Math.min(Math.max(t, 0), SURE - .2); X.on = null; if (z < 7.6 && toz && S_() < 2) { /* sayfa yeniden görünür */ } if (!dur && !o.elle) ses.baslat(z); ciz(zS(z), 0); }, S_ = () => zS(z);
  const basla_ = () => { if (o.elle) return; dur = false; son = performance.now(); ses.baslat(z); if (!raf) raf = requestAnimationFrame(tik); }, bekle = () => { dur = true; cancelAnimationFrame(raf); raf = 0; ses.durdur(); };
  const uyan = () => { kok.classList.add('ui'); clearTimeout(bos); bos = setTimeout(() => kok.classList.remove('ui'), 2600); };
  const tus = (e) => { const k = e.key; if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); bitir(true); } else if (k === 'Tab') { e.preventDefault(); (document.activeElement === bA ? bS : bA).focus(); uyan(); } else if (k === 'ArrowRight' || k === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); git(z + (k === 'ArrowRight' ? 5 : -5)); } else if (k === ' ' && document.activeElement !== bS && document.activeElement !== bA) { e.preventDefault(); if (dur) basla_(); else bekle(); } else if ((e.ctrlKey || e.metaKey) && /^k$/i.test(k)) { e.preventDefault(); e.stopPropagation(); } };
  const gor = () => { if (document.hidden) bekle(); else basla_(); }, engel = (e) => e.preventDefault(), yb = () => { boyut(); if (dur || o.elle) ciz(zS(z), 0); };
  function bitir(atla) { if (O.bitti) return; O.bitti = true; cancelAnimationFrame(raf); clearTimeout(bos); window.removeEventListener('keydown', tus, true); window.removeEventListener('resize', yb); document.removeEventListener('visibilitychange', gor); ses.at(); say_.birak(); if (toz) toz.at(); X.at(); kok.remove(); { const h = document.documentElement.classList; h.add('uz-don'); h.remove('film-on', 'uz-on'); setTimeout(() => h.remove('uz-don'), 900); } if (karanlik) document.dispatchEvent(new CustomEvent('cx:visibility', { detail: !document.hidden })); acik = null; if (odak && odak.focus) odak.focus({ preventScroll: true }); if (o.bitti) o.bitti(atla); }
  O.dur = () => bitir(true); O.git = git; O.X = X; O.ses = ses; O.bilgi = () => ({ z, q, w: M.w, h: M.h, yav, cek: X.cek });
  bA.addEventListener('click', () => bitir(true)); bS.addEventListener('click', () => { const v = !ses.sus; ses.sustur(v); bS.setAttribute('aria-pressed', String(!v)); bS.textContent = v ? L('Ses kapalı', 'Sound off') : L('Ses açık', 'Sound on'); });
  window.addEventListener('keydown', tus, true); window.addEventListener('resize', yb); document.addEventListener('visibilitychange', gor); kok.addEventListener('pointermove', uyan); kok.addEventListener('pointerdown', uyan); kok.addEventListener('wheel', engel, { passive: false }); kok.addEventListener('touchmove', engel, { passive: false });
  document.dispatchEvent(new CustomEvent('cx:overlay')); boyut(); uyan(); bA.focus({ preventScroll: true }); son = performance.now(); if (document.hidden) dur = true; else basla_(); return true;
}
export const kumanda = { git: (t) => acik && acik.git && acik.git(t), dur: () => { if (acik) { if (acik.dur) acik.dur(); else acik.iptal = true; } }, bilgi: () => acik && acik.bilgi && acik.bilgi(), ic: () => acik };

