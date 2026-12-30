/* Köprü seti: gemi içi, komutan, kumanda, pencere, holo masalar */
import { T, malzeme, isik, ORTAK, tuvalDoku, KATV } from './motor.js?v=20261231a';
import { boyaIsik, fircaDoku, esya } from './kisi.js?v=20261231a';
import { komutan, eldeTut, eldeYaz, dugmeYeri } from './kisiler.js?v=20261231a';
import { h1 } from './parca.js?v=20261231a';

const V3 = (x, y, z) => new T.Vector3(x, y, z);
export const olcek = (h) => { const a = new Float32Array(8); (h.ls || []).forEach((q, i) => { a[i] = q; }); return a; };
/* ekran yazıları: tek tuvalde 8 pano (4x2) */
export function ekranDoku(rnd) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#020608'; g.fillRect(0, 0, 2048, 1024); const R = rnd;
  const mono = (s) => { g.font = s + 'px ui-monospace,Consolas,monospace'; };
  const pano = (i, ad, fn) => { const x = (i % 4) * 512, y = (i >> 2) * 512; g.save(); g.beginPath(); g.rect(x + 8, y + 8, 496, 496); g.clip(); g.translate(x, y); g.fillStyle = '#04141a'; g.fillRect(8, 8, 496, 496); g.strokeStyle = 'rgba(120,220,240,.10)'; g.lineWidth = 1; for (let k = 1; k < 16; k++) { g.beginPath(); g.moveTo(k * 32, 8); g.lineTo(k * 32, 504); g.moveTo(8, k * 32); g.lineTo(504, k * 32); g.stroke(); } g.fillStyle = 'rgba(150,235,255,.95)'; mono(24); g.fillText(ad, 24, 42); g.fillStyle = 'rgba(150,235,255,.35)'; g.fillRect(24, 54, 464, 2); fn(); g.restore(); };
  const sat = (x, y, w, a) => { g.fillStyle = 'rgba(150,235,255,' + a + ')'; g.fillRect(x, y, w, 7); };
  pano(0, 'YÖRÜNGE', () => { g.translate(256, 290); g.strokeStyle = 'rgba(140,230,255,.9)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 105, 0, 7); g.stroke(); g.lineWidth = 1.5; for (let k = 0; k < 6; k++) { g.save(); g.rotate(k * .52); g.strokeStyle = 'rgba(140,230,255,' + (.25 + k * .09) + ')'; g.beginPath(); g.ellipse(0, 0, 135 + k * 12, 50 + k * 14, 0, 0, 7); g.stroke(); g.restore(); } for (let k = 0; k < 26; k++) { const a = R() * 6.28, r = 118 + R() * 70; g.fillStyle = R() < .3 ? '#ff5a3c' : '#bff4ff'; g.fillRect(r * Math.cos(a) - 3, r * .62 * Math.sin(a) - 3, 7, 7); } });
  pano(1, 'FİLO DURUMU', () => { for (let k = 0; k < 13; k++) { sat(24, 76 + k * 32, 110 + R() * 120, .55); sat(290, 76 + k * 32, 190, .14); g.fillStyle = R() < .2 ? '#ff6a4a' : '#7be6ff'; g.fillRect(290, 76 + k * 32, 190 * (.45 + R() * .55), 7); } });
  pano(2, 'HEDEF AĞI', () => { for (let k = 0; k < 40; k++) { const x = 40 + R() * 430, y = 80 + R() * 400; g.strokeStyle = 'rgba(255,96,64,' + (.3 + R() * .7) + ')'; g.lineWidth = 2; const s = 6 + R() * 12; g.strokeRect(x - s, y - s, s * 2, s * 2); if (R() < .4) { g.beginPath(); g.moveTo(x, y); g.lineTo(256, 280); g.stroke(); } } });
  pano(3, 'TELSİZ', () => { for (let j = 0; j < 4; j++) { g.strokeStyle = j === 1 ? '#ffd2a0' : '#8fefff'; g.lineWidth = 2.5; g.beginPath(); for (let x = 24; x < 490; x += 3) { const a = Math.sin(x * .021 * (j + 1)) * Math.exp(-Math.pow((x - 250 - j * 20) / 130, 2)); const y = 120 + j * 100 + a * 38 * Math.sin(x * .31 + j) + (R() - .5) * 5; x === 24 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); } });
  pano(4, 'REAKTÖR', () => { for (let k = 0; k < 30; k++) { const h = 60 + 280 * Math.pow(Math.sin(k * .21), 2) * (.7 + R() * .3); g.fillStyle = 'rgba(120,225,250,' + (.35 + k / 55) + ')'; g.fillRect(28 + k * 15.4, 480 - h, 10, h); } });
  pano(5, 'YÜZEY TARAMA', () => { for (let k = 0; k < 22; k++) { g.strokeStyle = 'rgba(140,230,255,' + (.12 + k * .03) + ')'; g.lineWidth = 1.6; g.beginPath(); for (let x = 16; x < 496; x += 6) { const y = 110 + k * 17 - 42 * Math.exp(-Math.pow((x - 190 - k * 5) / 60, 2)) - 26 * Math.exp(-Math.pow((x - 360 + k * 3) / 40, 2)) * Math.sin(k * .5) + Math.sin(x * .05 + k) * 3; x === 16 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); } });
  pano(6, 'ATIŞ SIRASI', () => { mono(20); for (let k = 0; k < 14; k++) { g.fillStyle = k < 4 ? '#ff6a4a' : 'rgba(160,238,255,.8)'; g.fillText('FZ-' + (100 + (R() * 800 | 0)) + '  ' + (R() * 90).toFixed(2) + '  ' + (R() * 180).toFixed(2), 28, 88 + k * 30); g.fillRect(420, 74 + k * 30, 60 * R(), 14); } });
  pano(7, 'YAŞAM DESTEK', () => { g.translate(256, 290); for (let k = 0; k < 5; k++) { g.lineWidth = 14; g.strokeStyle = 'rgba(120,225,250,.12)'; g.beginPath(); g.arc(0, 0, 60 + k * 26, 0, 7); g.stroke(); g.strokeStyle = 'rgba(150,235,255,' + (.35 + k * .12) + ')'; g.beginPath(); g.arc(0, 0, 60 + k * 26, -1.57, -1.57 + 6.28 * (.35 + R() * .6)); g.stroke(); } });
  return tuvalDoku(c, { an: 4 });
}
/* holo küre: masanın üstünde dönen Dünya */
const HV = `in vec3 position; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; out vec3 n,w,p; void main(){p=position;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=normalize(mat3(modelMatrix)*position);gl_Position=projectionMatrix*viewMatrix*q;}`;
const HF = `precision highp float;precision highp sampler2D;in vec3 n,w,p;out vec4 o;uniform vec3 cameraPosition,uR;uniform sampler2D uGece;uniform float uT,uK,uAl;void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);float f=pow(1.-abs(dot(N,V)),2.2);vec3 e=normalize(p);vec2 u=vec2(atan(e.x,e.z)/6.2831853+.5,asin(clamp(e.y,-1.,1.))/3.14159265+.5);float s=textureLod(uGece,vec2(u.x,u.y*.5),1.).r;float k=smoothstep(.45,.55,1.-s);float l=max(smoothstep(.965,1.,cos(u.x*150.8)),smoothstep(.965,1.,cos(u.y*75.4)));float t=.75+.25*sin(p.y*260.-uT*7.);float a=(f*.9+k*.55+l*.10+.03)*t*(gl_FrontFacing?1.:.35);vec3 c=mix(uR,vec3(1.,.22,.12),uAl);o=vec4(c*a*uK,0.);}`;
/* pencere camı: hafif yansıma + toz */
const CF = `precision highp float;precision highp sampler2D;precision highp samplerCube;in vec3 n,w,p;out vec4 o;uniform vec3 cameraPosition;uniform samplerCube uEnv;uniform sampler2D uGur;uniform float uK,uDis,uL;void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);if(dot(N,V)<0.)N=-N;vec3 R=reflect(-V,N);float f=.02+.98*pow(1.-max(dot(N,V),0.),5.);vec3 e=textureLod(uEnv,R,uL).rgb;float d=texture(uGur,w.xy*.23).b*texture(uGur,w.xy*1.7).r;vec3 c=e*min(f*uK*.55,1.);c+=e*d*.0016;o=vec4(c,min(f*uK*.6,.9)*uDis);}`;

export class Kopru {
  constructor(M, G, V) {
    this.M = M; this.G = G; const I = this.I = isik(); I.uGur.value = M.gur; I.uEkran.value = V.ekran; const P = V.kopru, K = V.komutan; const s = this.s = new T.Scene(), k = this.k = new T.Group(); s.add(k); const mk = (g, m, ad) => { const q = new T.Mesh(g, m); q.name = ad; m.uniforms.uGs = { value: olcek(P[ad].h) }; q.frustumCulled = false; k.add(q); return q; };
    this.J = V.J;
    this.govde = mk(P.kopru.g, malzeme(I, { PISMIS: 1, PISMIS2: 1, EKRAN: 1, INCE: 1, KAT: 1, UV: P.kopru.h.u !== undefined }, V.katU), 'kopru');
    this.zemin = mk(P.zemin.g, malzeme(I, { PISMIS: 1, PISMIS2: 1, YANSI: 1 }, V.katU), 'zemin');
    // komutan: kemikli gövde, elinde kumanda
    const kg = this.kg = new T.Group(); kg.rotation.y = Math.PI; kg.position.y = .317; k.add(kg); const B = this.B = boyaIsik(I); B.uFir.value = V.firca; const A = this.A = komutan(B, V.kom); kg.add(A.g);
    const R = this.kum = new T.Group(), g1 = esya(B, V.kat, V.kumanda.kumanda, { olc: 7, hat: .8 }), g2 = esya(B, V.kat, V.kumanda.dugme, { olc: 7, hat: .8 }); R.add(g1, g2); this.dugme = g2; A.g.add(R); A.k.koy(A.poz.B); eldeTut(A.k, R, 'R', { y: -.040, u: -.012 });
    { const h = R.userData.elK; this.kumP = V3(0, .06, 0).applyMatrix4(new T.Matrix4().compose(A.k.P[h], A.k.Q[h], V3(1, 1, 1)).multiply(R.userData.el)).multiply(V3(-1, 1, -1)).add(V3(.017, kg.position.y + .047, .071)); } // kumandanın sahnedeki yeri: yakın planların kamerası buna göre durur
    R.traverse((q) => { q.frustumCulled = false; });
    // holo masalar
    this.holo = []; for (const q of [-1, 1]) { const u = { uR: { value: V3(.25, .8, 1) }, uGece: { value: V.gece }, uT: I.uT, uK: { value: .8 }, uAl: { value: 0 } }; const h = new T.Mesh(new T.SphereGeometry(.30, 48, 32), new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: HV, fragmentShader: HF, uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, premultipliedAlpha: true })); h.position.set(q * 4.75, 1.42, -.55); h.renderOrder = 6; k.add(h); this.holo.push(h); }
    // cam
    const a = [V3(-8.2, .55, -3.0), V3(8.2, .55, -3.0), V3(8.2, 7.0, -.9), V3(-8.2, 7.0, -.9)], cg = new T.BufferGeometry(); cg.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 1, 2, 0, 2, 3].flatMap((i) => a[i].toArray())), 3)); const cn = V3().crossVectors(V3().subVectors(a[1], a[0]), V3().subVectors(a[3], a[0])).normalize();
    this.cam = new T.Mesh(cg, new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: HV.replace('n=normalize(mat3(modelMatrix)*position)', `n=vec3(${cn.x.toFixed(5)},${cn.y.toFixed(5)},${cn.z.toFixed(5)})`), fragmentShader: CF, uniforms: { uEnv: { value: null }, uGur: I.uGur, uK: { value: 1 }, uDis: { value: 0 }, uL: { value: 2.6 } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })); this.cam.renderOrder = 4; this.cam.frustumCulled = false; k.add(this.cam);
    this.kamera = new T.PerspectiveCamera(35, 2.39, .05, 2000); this.GD = V3(-.3484, -.2954, -1.6389); this.GS = V3(.85, .25, -.45).normalize();
    this.gok = (h, c, ay, yz_) => G.cek(h, c, ay, yz_); this.poz('A'); this.durum({});
  }
  kumYer() { return this.kumP.clone(); }
  poz(p) { this.p = p; this.kum.visible = p === 'B'; return this; }
  /* duruş ve ifade: don/egil/yat baş açıları (film ekseni), agiz, kirp, cat, bas: düğmeye basış */
  yuz(o = {}) {
    const A = this.A, k = A.k, S = this.I.uT.value, n = Math.sin(S * 1.35), e = (a, x, y, z) => k.eks(a, x, y, z); k.koy(A.poz[this.p]); e('Spine1', -.006 * n, 0, 0); e('Spine2', -.008 * n, .02 * Math.sin(S * .31), 0);
    const x = -(o.egil || 0), y = o.don || 0, z = -(o.yat || 0); e('Spine2', 0, y * .12, 0); { const q = new T.Quaternion().setFromEuler(new T.Euler(x * .4, y * .36, z * .4, 'YXZ')), r = q.clone().invert(); k.don('Neck', q); k.don('L Clavicle', r); k.don('R Clavicle', r); } e('Head', x * .6, y * .52, z * .6);
    if (this.p === 'B') { this.dugme.position.z = -.0030 * (o.bas || 0); k.basparmak('R', dugmeYeri(k, this.kum, o.bas || 0)); eldeYaz(k, this.kum); }
    A.yuz({ ag: o.agiz || 0, kirp: (o.kirp || 0) * 1.1, cat: o.cat || 0, yuv: o.buz || 0, bas: o.agiz ? 0 : .12, gen: (o.agiz || 0) * .25, bak: o.bak || [.030 * (h1(Math.floor(S * 1.3)) - .5) * 2, .016 * (h1(Math.floor(S * 1.3) + 7) - .5) * 2], pup: o.pup }); A.yaz();
  }
  goster(v) { this.kg.visible = v; }
  /* ışık durumu. al: kırmızı alarm 0-1, pr: beyaz ışıklar, fl: dışarıdaki patlama, ek: ekranlar */
  durum(d) {
    const I = this.I, g = I.uG.value, dnk = d.dn === undefined ? 1 : d.dn, al = d.al || 0, pr = d.pr === undefined ? .42 : d.pr;
    g[0].set(.30, .56, 1).multiplyScalar(60 * (d.dn === undefined ? 1 : d.dn)); g[1].set(.78, .90, 1).multiplyScalar(pr); g[2].set(1, .045, .025).multiplyScalar(al * (d.alk === undefined ? .30 : d.alk)); g[3].set(1, .93, .82).multiplyScalar(d.gn === undefined ? 4.5 : d.gn); g[4].set(1, .62, .34).multiplyScalar((d.fl || 0) * 22); g[5].set(.42, .86, 1).multiplyScalar(d.ek === undefined ? 1.1 : d.ek);
    if (d.flc) g[4].set(...d.flc).multiplyScalar((d.fl || 0) * 22);
    I.uOrt.value.set(.10, .16, .26).multiplyScalar(.55 + .5 * dnk).addScaledVector(V3(.5, .03, .02), al * .35).addScaledVector(V3(.6, .75, 1), pr * .22); I.uSis.value.set(.010, .018, .030).multiplyScalar(1 + (d.fl || 0) * 1.2).add(V3(.05, .002, .001).multiplyScalar(al * .6)); I.uSisP.value.set(.020, .12, 1.5, 0); I.uEnvK.value = d.env === undefined ? 1 : d.env; I.uEnvM.value = 5;
    // pencereden giren güneş: komutana yandan sert ışık
    I.uGun.value.set(.80, .30, -.52).normalize(); I.uGunC.value.set(1, .88, .72).multiplyScalar(d.gk === undefined ? 1.15 : d.gk);
    for (const h of this.holo) { h.material.uniforms.uAl.value = al; }
    { const Y = this.B.uYon.value, C = this.B.uYonC.value, fl = d.fl || 0, fc = d.flc || [1, .62, .36], sn = Math.min(2, fl), ek = d.ek === undefined ? 1 : d.ek, dn = d.dn === undefined ? 1 : d.dn; const y = (i, x, a, z, w) => { const l = Math.hypot(x, a, z); Y[i].set(x / l, a / l, z / l, w); };
      y(0, .80, .30, -.52, .05); C[0].copy(I.uGunC.value).multiplyScalar(1.7); y(1, -.55, -.10, -.83, .30); C[1].set(.22, .46, .95).multiplyScalar(.55 * dn); y(2, -.35, .75, .55, .15); C[2].set(.70, .84, 1).multiplyScalar(.9 * pr);
      y(3, .25, .70, .65, .25); C[3].set(1, .06, .03).multiplyScalar(al * 1.1); y(4, ...(d.fly || [.05, .12, -.99]), d.fly ? .12 : .35); C[4].set(...fc).multiplyScalar(sn * 2.2); y(5, .30, -.55, -.45, .40); C[5].set(.20, .62, .80).multiplyScalar(.16 * ek); }
  }
  kur() { // ortam küpü ve ölçekler
    const u = this.G.u; u.uDP.value.copy(this.GD); u.uIs.value.copy(this.GS); this.kup = null;
  }
  env() { const I = this.I; this.kup0 = this.kup0 || this.bosKup(); I.uEnv.value = this.kup0; this.kg.visible = false; const z = this.zemin.material.uniforms.uYansi.value; const R = this.kup || (this.kup = new T.WebGLCubeRenderTarget(192, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: true, colorSpace: T.NoColorSpace })); this.zemin.visible = false; this.cam.visible = false; this.M.kupYenile(R, this.s, V3(0, 1.9, -.4), this.gok); this.zemin.visible = this.cam.visible = this.kg.visible = true; I.uEnv.value = R.texture; }
  bosKup() { const R = new T.WebGLCubeRenderTarget(4, { type: T.HalfFloatType }); return R.texture; }
}
