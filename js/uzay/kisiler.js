/* Filmdeki kişiler: yükleme, duruşlar, ifadeler */
import { T } from './motor.js?v=20261231a';
import { Kisi, kapsuller } from './kisi.js?v=20261231a';

const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), DQ = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ'));
const TARIF = {
  komutan: { doku: { govde: ['kom_g', 'kom_gn'], bas: ['kom_b', 'kom_bn'], pal: ['kom_p'] }, ayar: { govde: { ton: [1.1, 1.1, 1.1], fk: 5 }, bas: { ten: 1, fk: 4 }, ek: { dk: 'pal', cift: 1, fk: 6 }, sac: { dk: 'pal', cift: 1, fk: 9, hat: .8 } } },
  anne: { doku: { govde: ['anne_g', 'anne_gn'], bas: ['anne_b', 'anne_bn'], sac: ['anne_s'] }, ayar: { govde: { fk: 5 }, bas: { ten: 1, fk: 4, sert: .5 }, sac: { alfa: '.45', fk: 8, it: '.0045', sert: .6 } } },
  kiz: { doku: { govde: ['kiz_g', 'kiz_gn'], bas: ['kiz_b', 'kiz_bn'] }, ayar: { govde: { fk: 5, ton: [.85, .85, .87] }, bas: { ten: 1, fk: 4, sert: .4 } } },
  astro: { doku: { govde: ['ast_g', 'ast_gn'], bas: ['ast_b', 'ast_bn'], sac: ['ast_s'] }, ayar: { govde: { fk: 5 }, bas: { ten: 1, fk: 4, sert: .6 }, sac: { alfa: '.45', fk: 8, it: '.0045', sert: .6 } } },
  balikci: { doku: { govde: ['bal_g', 'bal_gn'], bas: ['bal_b', 'bal_bn'] }, ayar: { govde: { fk: 5 }, bas: { ten: 1, fk: 4, sert: .5 } } },
  adam: { doku: { govde: ['adam_g', 'adam_gn'] }, ayar: { govde: { fk: 5 } } },
  pilot: { doku: { govde: ['pil_g', 'adam_gn'] }, ayar: { govde: { fk: 5 } } },
};
export const KISI_DOSYA = Object.fromEntries(Object.entries(TARIF).map(([k, t]) => [k, [...new Set(Object.values(t.doku).flat())]]));
/* V: { pk, isk, dk: {ad: doku} } */
export function kisiKur(I, ad, V) { const t = TARIF[ad], D = {}; for (const k in t.doku) D[k] = { a: V.dk[t.doku[k][0]], n: t.doku[k][1] ? V.dk[t.doku[k][1]] : null }; return new Kisi(I, { parca: V.pk, isk: V.isk, doku: D, ayar: t.ayar }); }

/* kollar aşağıda, rahat duruş */
export function rahat(k, o = {}) {
  k.sifir(); const om = o.om === undefined ? .06 : o.om;
  for (const [t, s] of [['L', 1], ['R', -1]]) { const S = k.P[k.i(t + ' UpperArm')]; k.uzan(t + ' UpperArm', t + ' Forearm', t + ' Hand', V3(S.x + s * (.10 + om), S.y - k.boyKol * .97, S.z + .05), V3(S.x + s * .5, S.y - .3, S.z - .5)); k.el(t, V3(s * .02, -1, .10), V3(-s, -.05, -.1)); for (let f = 1; f < 5; f++) k.parmak(t, f, .22 + f * .05, .30, .22); }
  return k;
}
const KISI = {
  /* eller arkada, omuzlar geride */
  arkada(k) {
    k.sifir(); k.eks('Spine1', -.03, 0, 0); k.eks('L Clavicle', 0, .10, .02); k.eks('R Clavicle', 0, -.10, -.02);
    for (const [t, s, y, z] of [['L', 1, 1.000, -.215], ['R', -1, 1.030, -.245]]) { const S = k.P[k.i(t + ' UpperArm')]; k.uzan(t + ' UpperArm', t + ' Forearm', t + ' Hand', V3(s * .115, y, z), V3(S.x + s * .75, S.y - .35, S.z - .42)); k.el(t, V3(-s, -.16, -.10), V3(0, s > 0 ? -.2 : .1, 1)); for (let f = 1; f < 5; f++) k.parmak(t, f, .35, .55, .4); }
    return k;
  },
  /* sağ elde kumanda, sol kol aşağıda */
  kumanda(k, h) {
    k.sifir(); const om = .05; k.eks('Spine2', .03, .05, 0); { const t = 'L', s = 1, S = k.P[k.i(t + ' UpperArm')]; k.uzan(t + ' UpperArm', t + ' Forearm', t + ' Hand', V3(S.x + s * (.10 + om), S.y - k.boyKol * .96, S.z + .04), V3(S.x + s * .5, S.y - .3, S.z - .5)); k.el(t, V3(s * .02, -1, .10), V3(-s, -.05, -.1)); for (let f = 1; f < 5; f++) k.parmak(t, f, .30 + f * .05, .42, .3); }
    const t = 'R', S = k.P[k.i('R UpperArm')]; k.uzan('R UpperArm', 'R Forearm', 'R Hand', h, V3(S.x - .62, S.y - .46, S.z - .04)); k.el('R', V3(.34, .06, .93), V3(.90, .10, -.34)); // yumruk: avuç içe, başparmak üstte
    for (let f = 1; f < 5; f++) k.parmak('R', f, .80 + .03 * f, 1.12, .74); return k;
  }
};
export function komutan(I, V) {
  const K = kisiKur(I, 'komutan', V), k = K.k; k.boyKol = k.P0[k.i('L UpperArm')].distanceTo(k.P0[k.i('L Forearm')]) + k.P0[k.i('L Forearm')].distanceTo(k.P0[k.i('L Hand')]); K.poz = { A: KISI.arkada(k).sakla(), B: KISI.kumanda(k, V3(-.215, 1.190, .375)).sakla() }; return K;
}
const kolBoy = (k) => { k.boyKol = k.P0[k.i('L UpperArm')].distanceTo(k.P0[k.i('L Forearm')]) + k.P0[k.i('L Forearm')].distanceTo(k.P0[k.i('L Hand')]); };
/* kız: sağ elde dondurma, sol eli annesinde. h: tutuşan ellerin yeri (kendi model uzayı), d: dondurmanın yeri */
export function kizDurus(k, h, d) {
  if (!k.boyKol) kolBoy(k); k.sifir(); k.eks('Spine1', .02, 0, 0); { const S = k.P[k.i('L UpperArm')]; k.uzan('L UpperArm', 'L Forearm', 'L Hand', h, V3(S.x + .25, S.y - .4, S.z - .35)); k.el('L', V3(-.10, .82, .45), V3(.35, .40, -.85), .5); for (let f = 1; f < 5; f++) k.parmak('L', f, .62 + .04 * f, .80, .5); }
  const S = k.P[k.i('R UpperArm')]; k.uzan('R UpperArm', 'R Forearm', 'R Hand', d, V3(S.x - .30, S.y - .50, S.z - .05)); k.el('R', V3(.50, .20, .80), V3(.80, .05, -.50)); for (let f = 1; f < 5; f++) k.parmak('R', f, .72 + .04 * f, 1.10, .75); return k;
}
/* bileği, avuç ortası c noktasına gelecek biçimde götür; il: parmak yönü, av: avuç normali, dr: dirsek noktası */
const avucOrta = (k, t, w = .55) => k.P[k.i(t + ' Finger2')].clone().add(k.P[k.i(t + ' Finger3')]).multiplyScalar(.5 * w).addScaledVector(k.P[k.i(t + ' Hand')], 1 - w);
export function avucGotur(k, t, c, il, av, dr, bk = .62, w = .55) { let h = c.clone(); for (let n = 0; n < 14; n++) { k.uzan(t + ' UpperArm', t + ' Forearm', t + ' Hand', h, dr); k.el(t, il, av, n ? .3 : bk); h.add(c).sub(avucOrta(k, t, w)); } return k; }
/* a-b eksenli, r yarıçaplı bir sapı tut: sap parmak diplerinden geçer, parmaklar ve başparmak yüzeye oturur. o: {p: tutulan yer 0..1, il, av, dr, et: avuç kalınlığı} */
export function sapTut(k, t, a, b, r, o) {
  const c = a.clone().lerp(b, o.p === undefined ? .5 : o.p), u = b.clone().sub(a).normalize(), av = o.av.clone().normalize(), et = o.et || .015; av.addScaledVector(u, -av.dot(u)).normalize(); const il = o.il ? o.il.clone() : V3().crossVectors(u, av); if (!o.il && o.yon && il.dot(o.yon) < 0) il.negate(); avucGotur(k, t, c.clone().addScaledVector(av, -(r + et)), il, av, o.dr, o.bk, o.w || .93); const F = kapsuller([[a, b, r]].concat(o.ek || [])); k.kavra(t, F, { r: o.pr || .0098, mx: [1.5, 1.8, 1.2] });
  if (o.bas !== false) { const w = k.P[k.i(t + ' Finger1')].clone().sub(c); const y = c.clone().addScaledVector(u, w.dot(u) + (o.bk0 || 0)).addScaledVector(av, (r + .010) * (o.bas || .75)).addScaledVector(il.normalize(), (r + .010) * .5); k.basparmak(t, y, .026); } return k;
}
/* kız ile annesi el ele: avuç avuca, annenin parmakları küçük elin sırtına sarılır. c: ellerin buluştuğu yer (dünya) */
export function elEle(K, A, c) {
  const k = K.k, a = A.k; for (const q of [k, a]) if (!q.boyKol) kolBoy(q); K.g.updateMatrixWorld(true); A.g.updateMatrixWorld(true); const Ki = K.g.matrixWorld.clone().invert(), Ai = A.g.matrixWorld.clone().invert();
  const Sk = k.P[k.i('L UpperArm')], Sa = a.P[a.i('R UpperArm')]; // avuçların arası: iki elin yarı kalınlıkları
  avucGotur(k, 'L', c.clone().add(V3(-.004, -.004, .020)).applyMatrix4(Ki), V3(.93, -.22, .12), V3(.05, .10, 1), V3(Sk.x + .22, Sk.y - .5, Sk.z - .22)); avucGotur(a, 'R', c.clone().add(V3(0, .006, -.018)).applyMatrix4(Ai), V3(-.10, -.97, -.06), V3(.10, 0, -1), V3(Sa.x - .4, Sa.y - .3, Sa.z - .5));
  const KA = Ki.clone().multiply(A.g.matrixWorld), AK = Ai.clone().multiply(K.g.matrixWorld), o = K.g.scale.x; k.kavra('L', a.elYuzey('R', [.020 / o, .0085 / o], KA, { parmak: false }), { r: .0088, uc: .017 }); a.kavra('R', k.elYuzey('L', [.0150 * o, .0070 * o], AK), { r: .0098 });
  { const e = k.P[k.i('L Finger1')].clone().lerp(k.P[k.i('L Finger11')], .3).addScaledVector(k.avuc('L'), -.016 / o).applyMatrix4(AK); a.basparmak('R', e, .026); const f = a.P[a.i('R Hand')].clone().lerp(a.P[a.i('R Finger3')], .42).addScaledVector(a.avuc('R'), .043).applyMatrix4(KA); k.basparmak('L', f, .020); } return [k, a];
}
/* sol kolu başka bir duruştan al */
export function solKol(k, p) { for (const i of k.alt[k.i('L Clavicle')]) k.L[i].copy(p.L[i]); k.hesap(k.alt[k.i('L Clavicle')]); return k; }
/* anne: sağ eli kızında, sol kolu aşağıda */
export function anneDurus(k, h) {
  if (!k.boyKol) kolBoy(k); rahat(k, { om: .03 }); const S = k.P[k.i('R UpperArm')]; k.uzan('R UpperArm', 'R Forearm', 'R Hand', h, V3(S.x - .5, S.y - .4, S.z - .5)); k.el('R', V3(-.10, -.95, .15), V3(.15, -.1, 1)); for (let f = 1; f < 5; f++) k.parmak('R', f, .50 + .05 * f, .80, .5); return k;
}
/* balkondaki adam (yalnız gövde): sağ elde çay tabağı, sol el korkulukta. h: korkuluk noktası, c: tabağın altı */
export function adamDurus(k, h, c) {
  if (!k.boyKol) kolBoy(k); k.sifir(); k.eks('Spine1', .10, 0, 0); let S = k.P[k.i('L UpperArm')]; k.uzan('L UpperArm', 'L Forearm', 'L Hand', h, V3(S.x + .5, S.y - .35, S.z - .2)); k.el('L', V3(-.30, -.10, .95), V3(-.05, -1, -.12)); for (let f = 1; f < 5; f++) k.parmak('L', f, .42 + .05 * f, .75, .55);
  S = k.P[k.i('R UpperArm')]; k.uzan('R UpperArm', 'R Forearm', 'R Hand', c, V3(S.x - .35, S.y - .6, S.z - .1)); k.el('R', V3(.62, .10, .78), V3(-.10, 1, -.05), .75); for (let f = 1; f < 5; f++) k.parmak('R', f, .16 + .04 * f, .30, .25); return k;
}
/* oturan gövde: kalça yüksekliği y, dizler, ayaklar */
const otur = (k, y, dz, ay, az, acik = .16) => { k.kay.set(0, y, 0); k.hesap(k.sira); for (const [t, s] of [['L', 1], ['R', -1]]) { const H = k.P[k.i(t + ' Thigh')]; k.uzan(t + ' Thigh', t + ' Calf', t + ' Foot', V3(s * acik, ay, az), V3(s * (acik + .06), H.y + .6, dz + .5)); } };
/* istasyondaki astronot: ağırlıksız, sağ eli pencere kenarında, sol eli tutamakta */
export function astroDurus(k) {
  if (!k.boyKol) kolBoy(k); k.sifir(); k.eks('Pelvis', .10, 0, 0); k.eks('Spine1', .06, 0, 0);
  for (const [t, s] of [['L', 1], ['R', -1]]) { const H = k.P[k.i(t + ' Thigh')]; k.uzan(t + ' Thigh', t + ' Calf', t + ' Foot', V3(H.x + s * .03, H.y - .62, H.z - .28), V3(H.x + s * .1, H.y - .3, H.z + 1)); }
return k;
}
/* astronotun elleri: sağ eli kulaklıkta (baş nereye dönerse izler), sol eli yuvarlak pencerenin kenarında. W: model -> dünya, hal: [merkez, yarıçap, açı] */
export function astroEl(k, W, hal) {
  const h = k.i('Head'), q = k.Q[h].clone().multiply(k.Q0[h].clone().invert()), bs = (v) => v.sub(k.P0[h]).applyQuaternion(q).add(k.P[h]), yn = (v) => v.applyQuaternion(q); let S = k.P[k.i('R UpperArm')];
  avucGotur(k, 'R', bs(V3(-.128, 1.606, .008)), yn(V3(.10, .80, -.52)), yn(V3(1, .02, .10)), V3(S.x - .34, S.y - .55, S.z + .42), .62, .80); for (let f = 1; f < 5; f++) k.parmak('R', f, .05 + .04 * f, .20, .14); k.basparmak('R', bs(V3(-.100, 1.560, .044)), .024);
  const I = W.clone().invert(), [c, r, a] = hal, Y = []; for (let i = -9; i <= 9; i++) Y.push(V3(c.x + r * Math.cos(a + i * .05), c.y + r * Math.sin(a + i * .05), c.z).applyMatrix4(I)); const K = []; for (let i = 0; i < 18; i++) K.push([Y[i], Y[i + 1], .014]);
  const yn2 = (x, y, z) => V3(x, y, z).transformDirection(I), ca = Math.cos(a), sa = Math.sin(a); S = k.P[k.i('L UpperArm')]; avucGotur(k, 'L', V3(c.x + (r + .012) * ca, c.y + (r + .012) * sa, c.z + .032).applyMatrix4(I), yn2(-ca, -sa, -.25), yn2(ca * .25, sa * .25, -1), V3(S.x + .5, S.y - .6, S.z + .1), .62, .90); k.kavra('L', kapsuller(K), { r: .0098, mx: [1.3, 1.5, .9] }); return k;
}
/* balıkçı: sandalda oturur, elleri küreklerde. h: kürek ucu (model uzayı) */
export function balikciDurus(k, y, h) {
  if (!k.boyKol) kolBoy(k); k.sifir(); otur(k, y, .4, .055, .46, .17); k.eks('Spine', .10, 0, 0); k.eks('Spine1', .10, 0, 0);
  for (const [t, s] of [['L', 1], ['R', -1]]) { const S = k.P[k.i(t + ' UpperArm')], d = V3(s * h.x, h.y, h.z), u = V3(s * .80, h.y - .215, -.24).sub(d).normalize(); sapTut(k, t, d.clone().addScaledVector(u, -.10), d.clone().addScaledVector(u, .30), .0185, { p: .235, av: V3(s * -.10, -1, .12), yon: V3(0, 0, 1), dr: V3(S.x + s * .42, S.y - .6, S.z - .05), et: .019, pr: .0135, bas: 1 }); } return k;
}
/* pilot: sol el gaz kolunda, sağ el lövyede */
export function pilotDurus(k, y, sol, sag) {
  if (!k.boyKol) kolBoy(k); k.sifir(); otur(k, y, .5, .24, .70, .17); let S = k.P[k.i('L UpperArm')]; sapTut(k, 'L', sol.clone().add(V3(.030, 0, 0)), sol.clone().add(V3(-.030, 0, 0)), .033, { av: V3(-.05, -1, .10), yon: V3(0, 0, 1), dr: V3(S.x + .35, S.y - .6, S.z - .1), et: .019, pr: .0135, bas: .3 });
  S = k.P[k.i('R UpperArm')]; sapTut(k, 'R', sag, sag.clone().add(V3(0, .135, .016)), .0245, { p: .52, av: V3(.95, 0, .25), yon: V3(0, 0, 1), dr: V3(S.x - .35, S.y - .6, S.z - .1), et: .019, pr: .0135, bas: .6 }); return k;
}
/* tabağı parmakların üstüne koy; elle birlikte gider ama dik durur */
export function avucta(k, g, o = {}) { const n = V3(0, 1, 0), c = V3(0, 0, 0); for (const f of [1, 2, 3]) c.add(k.P[k.i('R Finger' + f + '1')]); c.multiplyScalar(1 / 3).addScaledVector(n, o.n === undefined ? .016 : o.n); g.position.set(c.x + (o.x || 0), c.y, c.z + (o.z || 0)); g.rotation.set(o.ex || 0, o.d || 0, o.ez || 0); return g; }
/* kumandayı sağ yumruğa oturt (kemik uzayında bir kez, sonra elle birlikte gider) */
export function eldeTut(k, g, t, o = {}) { const h = k.i(t + ' Hand'), u = k.P[k.i(t + ' Finger2')].clone().sub(k.P[h]).normalize(), n = k.avuc(t), y = V3().crossVectors(u, n).normalize().multiplyScalar(t === 'R' ? 1 : -1), c = V3(0, 0, 0); for (const f of [1, 2, 3, 4]) c.add(k.P[k.i(t + ' Finger' + f)]); c.multiplyScalar(.25).addScaledVector(n, o.n === undefined ? .026 : o.n).addScaledVector(u, o.u || 0).addScaledVector(y, o.y || 0); const x = V3().crossVectors(y, u).normalize(); const m = new T.Matrix4().makeBasis(x, y, V3().crossVectors(x, y)).setPosition(c); const H = new T.Matrix4().compose(k.P[h], k.Q[h], V3(1, 1, 1)); g.userData.el = H.invert().multiply(m); g.userData.elK = h; return g; }
export function eldeYaz(k, g) { const h = g.userData.elK; g.matrixAutoUpdate = false; g.matrix.compose(k.P[h], k.Q[h], V3(1, 1, 1)).multiply(g.userData.el); g.matrixWorldNeedsUpdate = true; }
/* düğmenin üst noktası (model uzayı); b: basılma 0..1 */
export function dugmeYeri(k, g, b = 0) { const h = g.userData.elK; return V3(0, .1012 + .010 - .0068 * b, .003).applyMatrix4(g.userData.el).applyQuaternion(k.Q[h]).add(k.P[h]); }
export { KISI };
