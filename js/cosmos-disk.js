/* ==========================================================
   CALLAHAN // cosmos-disk.js — Güneş sistemi sahnesi
   Güneş, ışığı alan toz diski, asteroitler ve gezegenlerin diske
   düşen gölgeleri gerçek bir uzayda durur; sayfa kaydıkça kamera
   geniş açıdan gezegenlere iner, en sonda dönüp Güneş'e bakar.
   - Uzay: Güneş (0,0,0), disk y = 0 düzlemi, birim = Güneş yarıçapı
   - Disk dokusu log-kutupsaldır: ışık hep merkezden geldiği için
     taşların ve akışların ışığı dokuya önceden işlenmiştir
   - Kamera duraklardan hesaplanır: gezegen ekranda nereye, ne boyda
     ve hangi ışıkla gelecekse kamera oraya konur
   - Çizim sırası ve gezegenler: js/cosmos.js
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX) return;
  var TAU = Math.PI * 2, RAD = Math.PI / 180, EL = 0.20;   // EL: güneş ışığının diske iniş eğimi

  /* ---------- Vektörler ---------- */
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function add(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
  function comb(a, x, b, y, c, z) { return [0, 1, 2].map(function (i) { return a[i] * x + b[i] * y + c[i] * z; }); }
  function mul(M, v) { return [dot(M[0], v), dot(M[1], v), dot(M[2], v)]; }                       // satırlar: M
  function mulT(M, v) { return comb(M[0], v[0], M[1], v[1], M[2], v[2]); }
  function mm(A, B) { return A.map(function (r) { return mulT(B, r); }); }                         // A·B
  function tr(M) { return [0, 1, 2].map(function (i) { return [M[0][i], M[1][i], M[2][i]]; }); }
  function quat(M) {
    var t = M[0][0] + M[1][1] + M[2][2], s;
    if (t > 0) { s = Math.sqrt(t + 1) * 2; return [(M[2][1] - M[1][2]) / s, (M[0][2] - M[2][0]) / s, (M[1][0] - M[0][1]) / s, s / 4]; }
    if (M[0][0] > M[1][1] && M[0][0] > M[2][2]) { s = Math.sqrt(1 + M[0][0] - M[1][1] - M[2][2]) * 2; return [s / 4, (M[0][1] + M[1][0]) / s, (M[0][2] + M[2][0]) / s, (M[2][1] - M[1][2]) / s]; }
    if (M[1][1] > M[2][2]) { s = Math.sqrt(1 + M[1][1] - M[0][0] - M[2][2]) * 2; return [(M[0][1] + M[1][0]) / s, s / 4, (M[1][2] + M[2][1]) / s, (M[0][2] - M[2][0]) / s]; }
    s = Math.sqrt(1 + M[2][2] - M[0][0] - M[1][1]) * 2; return [(M[0][2] + M[2][0]) / s, (M[1][2] + M[2][1]) / s, s / 4, (M[1][0] - M[0][1]) / s];
  }
  function rows(q) {
    var x = q[0], y = q[1], z = q[2], w = q[3];
    return [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]];
  }
  function slerp(a, b, k) {
    var d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = d < 0 ? -1 : 1, t, u, v; d = Math.min(1, Math.abs(d)); t = Math.acos(d);
    if (t < 1e-4) return b; u = Math.sin((1 - k) * t) / Math.sin(t); v = Math.sin(k * t) / Math.sin(t) * s;
    var r = a.map(function (x, i) { return x * u + b[i] * v; }), l = Math.hypot(r[0], r[1], r[2], r[3]); return r.map(function (x) { return x / l; });
  }

  /* ---------- Gökcisimleri: [uzaklık, açı, yükseklik, yarıçap] ---------- */
  var YER = {
    mercury: [1.9265, 2.5845, 0.031, 0.0194], venus: [2.3926, 2.5823, 0.0468, 0.0293], earth: [2.8199, 2.5878, 0.0946, 0.0557], moon: [2.7481, 2.6553, 0.0442, 0.0147], mars: [2.9099, 2.4781, 0.0501, 0.0294],
    jupiter: [3.3292, 2.5327, 0.2007, 0.1487], saturn: [3.2809, 2.8757, 0.1784, 0.0939], uranus: [3.3217, -2.8722, 0.1046, 0.0581], neptune: [4.7329, -2.6282, 0.1118, 0.0621]
  };
  // gezinti başlayınca duraklar yolun üstüne dizilir: o an geçerli yerler burada tutulur (js/cosmos.js yolKur)
  var KON = {};
  function yer(k) { if (KON[k]) return KON[k]; var p = YER[k]; return [p[0] * Math.cos(p[1]), p[2], p[0] * Math.sin(p[1])]; }
  /** Bir noktaya gelen güneş ışığının yönü (noktadan güneşe). */
  function gunes(P) { var r = Math.hypot(P[0], P[2]) || 1; return norm([-P[0] / r, EL, -P[2] / r]); }

  CX.cosmosDisk = function (o) {
    var gl = o.gl, small = o.small, clamp = o.clamp, mix = o.mix, ease = o.ease;

    /* ---------- Gölgelendiriciler ---------- */
    // Kamera ışını, diskle kesişme ve örtücülük: gökyüzü, güneş ve yıldızlar aynı hesabı kullanır
    var KAM = 'uniform vec3 F, X, Y, cam; uniform float son;\n' +
      'float ort(float r, float m){ return smoothstep(1.12, 1.62, r)*(1.-smoothstep(son*.50, son, r + (m-.42)*son*.22)); }\n';
    var DUNYA_F = o.HEAD + KAM + [
      'in vec2 v; out vec4 o; uniform sampler2D way, noi, diskT, serit, cakil, duman; uniform mat3 G; uniform float expo, dexp, faz, sky, asp; uniform vec4 pl[9], sun; uniform vec3 mavi; uniform int np; uniform float net;',
      'const float TAU = 6.2831853;',
      'float hash(vec2 p){ return n1(p); }',
      'vec3 gok(vec3 w, vec2 v){',
      '  vec3 d = G*w; float l = atan(d.y, d.x), b = asin(clamp(d.z, -1., 1.)); vec2 uv = vec2(.5 - l/TAU, .5 - b/1.6755161);',
      '  vec3 c = textureLod(way, vec2(uv.x, clamp(uv.y, .004, .996)), 0.).rgb; c *= smoothstep(.0, .10, uv.y)*smoothstep(1., .90, uv.y);',
      '  float g = textureLod(noi, uv*vec2(27.3,7.7), 0.).r, h = textureLod(noi, uv.yx*mat2(5.1,1.3,-1.9,17.7)+.37, 0.).r, y = dot(c, vec3(.3,.5,.2));',
      '  c = mix(vec3(y), c, 1.55); c = pow(max(c,0.), vec3(3.1))*(1.02 + .5*(g*h-.25)*smoothstep(.12,.5,y))*vec3(1.05,.98,1.02);',
      '  return c*1.9*sky; }',
      'void main(){',
      '  vec3 d = F + X*v.x + Y*v.y, w = normalize(d);',
      '  float dy = min(d.y, -1e-5), t = -cam.y/dy; vec2 P = cam.xz + d.xz*t, ax = dFdx(P), ay = dFdy(P); float r2 = dot(P,P), r = sqrt(r2);',
      // güneşe ekran uzaklığı: kızıl hale ve bulutsu
      '  vec2 e = (v-sun.xy)*vec2(asp,1.); float sd = length(e), sr = sun.z;',
      '  vec3 c = vec3(0.); float al = 0.;',
      '  if (d.y < -1e-5 && r < son*1.3) {',
      '    vec2 q = vec2(atan(P.y,P.x)/TAU + faz, log(r)/TAU), gx = vec2(P.x*ax.y-P.y*ax.x, dot(P,ax))/(r2*TAU), gy = vec2(P.x*ay.y-P.y*ay.x, dot(P,ay))/(r2*TAU); gx *= net; gy *= net;',
      '    float u0 = textureLod(duman, q*vec2(2.,9.), 0.).r, u1 = textureLod(duman, q*vec2(5.,3.)+.37, 0.).r;',
      '    q.y += (u1-.5)*.0040 + (textureLod(duman, q*vec2(37.,59.)+.7, 0.).r-.45)*.0021;',
      '    float m = textureGrad(diskT, q*vec2(1.,2.), gx*vec2(1.,2.), gy*vec2(1.,2.)).r;',
      '    float s1 = textureGrad(serit, q*7.+.21, gx*7., gy*7.).r, s2 = .41, g1 = .38, g2 = .38, iz = sqrt(length(gx)*length(gy));',
      // uzakta seçilemeyen ince katmanlar hiç okunmaz
      '    float w1 = smoothstep(.16, .07, iz*43.), w2 = smoothstep(.16, .06, iz*23.), w3 = smoothstep(.13, .05, iz*149.); if (w1 > 0.) s2 = mix(s2, textureGrad(serit, q*43., gx*43., gy*43.).r, w1);',
      '    if (w2 > 0.) g1 = mix(g1, textureGrad(cakil, q*23., gx*23., gy*23.).r, w2); if (w3 > 0.) g2 = mix(g2, textureGrad(cakil, q*149.+.4, gx*149., gy*149.).r, w3);',
      '    float k = smoothstep(.36, .60, u0), kk = smoothstep(.62, .40, u1);',
      '    float se = (.18+1.75*m)*mix(1., .15+1.85*s1, .55)*mix(1., .2+1.75*s2, .30);',
      '    float ca = mix(1., g1*2.6, .52+.44*k)*mix(1., g2*2.6, .50+.42*kk);',
      '    float L = se*ca*mix(.42, 1.45, smoothstep(.22,.66,u0));',
      // renk: içte altın, dışa doğru bakır, kahve ve soğuk gri
      '    float h = log(r); vec3 to = mix(vec3(1.,.66,.30), vec3(.92,.47,.20), smoothstep(.15,.85,h)); to = mix(to, vec3(.66,.40,.26), smoothstep(.7,1.5,h)); to = mix(to, vec3(.44,.37,.35), smoothstep(1.7,2.7,h));',
      '    float tz = smoothstep(.40,.72, textureLod(duman, q*vec2(3.,17.)+vec2(.2,u1*.05), 0.).r); L = mix(L, (.30+.75*m)*mix(.5,1.35,u0), tz*.70); L = mix(L, mix(.34,.62,u0), .62*(1.-exp(-t/(cam.y*13.))));',
      '    vec3 a = mix(to*vec3(.92,.74,.62), to, clamp(L*1.1,0.,1.));',
      '    float isik = 1.25/pow(r, 1.5);',
      // gezegenlerin gölgesi: diskten güneşe giden ışın gezegene değiyor mu?
      '    vec3 S = normalize(vec3(-P.x/r, ' + EL.toFixed(2) + ', -P.y/r)); float sh = 1., oc = 1.;',
      '    for (int i = 0; i < np; i++) { vec3 z = pl[i].xyz - vec3(P.x,0.,P.y); float R = pl[i].w, d2 = dot(z,z), R3 = R*R*R; if (d2 > R*R*900.) continue; oc *= 1.-.55*R3/max(d2*sqrt(d2), R3);',
      '      float b = dot(z,S); if (b > 0.) { float D = sqrt(max(d2-b*b,0.))/R; b /= R; sh *= mix(1., smoothstep(1.-.055*b, 1.03+.075*b, D), .96*exp(-b*.045)); } }',
      '    vec3 g = a*L*isik*sh;',
      // güneşe bakarken ince toz ışığı öne saçar
      '    float fs = pow(max(dot(normalize(w.xz), -P/r), 0.), 3.); g += a*fs*isik*(.10+.50*L*L)*sh*.75;',
      '    g += a*L*vec3(.030,.034,.050)*oc;',
      // güneşin eteği: erimiş, parlak iç kenar
      '    float ic = exp(-(r-1.)*4.2); g = g*(1.+ic*.8) + vec3(1.35,.56,.13)*ic*(.25+2.6*m*s1*1.6);',
      '    al = ort(r, m)*mix(1., .55+.75*L, smoothstep(son*.35, son*.8, r)); al = clamp(al, 0., 1.);',
      '    c = g*dexp;',
      '  }',
      '  if (al < .995) {',
      '    vec3 s = gok(w, v);',
      '    float a = atan(e.y,e.x)/TAU, du = textureLod(duman, vec2(a*2.+.1, log(sd+.02)*.35+.2), 0.).r, dv = textureLod(duman, w.xy*.55+w.z*.3, 0.).r;',
      '    float x = max(sd-sr, 0.)/max(sr,.06); s += (vec3(.62,.115,.018)*exp(-x*2.3)*(.02+1.15*du*du*dv) + vec3(.15,.016,.006)*exp(-x*.85)*du*dv*.55)*sun.w;',
      // mavi yıldızın çevresindeki ince bulutsu
      '    float bm = max(dot(w, mavi), 0.), bw = textureLod(duman, w.yz*1.7+w.x*.6, 0.).r*textureLod(duman, w.xz*4.1+w.y, 0.).r; s += vec3(.05,.17,.42)*smoothstep(.22,.55,bw)*pow(bm, 60.)*.35*sky;',
      '    c = mix(s, c, al);',
      '  }',
      // ufukta ince toz perdesi
      '  float uf = exp(-abs(w.y + cam.y*.12)*26.)*sun.w*exp(-sd*1.15); c += vec3(1.,.40,.12)*uf*.10*(1.-al*.5);',
      '  c = c*expo*veil() + vec3(.0005,.0007,.0012); c *= 1. - .16*dot(v,v);',
      '  o = vec4(dit(film(c)), 1.);',
      '}'].join('\n');

    // Güneş: kaynayan yüzey, kenar parlaması, alevler
    var GUNES_F = o.HEAD + KAM + [
      'in vec2 d; out vec4 o; uniform sampler2D plazma, duman; uniform float t, px, k, ext, uz; uniform vec4 at2; uniform vec2 rz;',
      'float P(vec2 p){ return textureLod(plazma, p, 0.).r; } float D(vec2 p){ return textureLod(duman, p, 0.).r; }',
      'void main(){',
      '  float r = length(d); vec2 e = d/max(r,1e-4); vec3 c = vec3(0.);',
      '  vec2 v = gl_FragCoord.xy/rz*2.-1.; vec3 w = F + X*v.x + Y*v.y; float q = w.y < -1e-5 ? -cam.y/w.y : 1e5; vec2 G = cam.xz+w.xz*q; float on = q < uz ? smoothstep(1.12,1.62,length(G))*(1.-smoothstep(son*.5,son,length(G))) : 0.;',
      '  float kn = clamp((1.-r)/px+.5, 0., 1.);',
      '  if (r < 1.+px) {',
      '    float rr = min(r,.9995), z = sqrt(1.-rr*rr); vec2 u = e*asin(rr)*.62; vec2 b = vec2(D(u*.55+t*.0016), D(u.yx*.55-t*.0013))-.5;',
      '    float a = P(u*1.05+b*.10+vec2(t*.0030,0.)), a2 = P(u*2.3-b*.16-vec2(0.,t*.0050)), g = D(u*.8-t*.001);',
      '    float h = a*1.05 + a2*.62 + (g-.42)*.95; h = h*1.12 - .05 + pow(1.-z, 2.2)*.75;',
      '    vec3 s = mix(vec3(1.05,.20,.012), vec3(1.9,.72,.075), smoothstep(.10,.52,h)); s = mix(s, vec3(2.8,1.85,.62), smoothstep(.42,.95,h)); s = mix(s, vec3(4.2,3.7,2.3), smoothstep(.90,1.55,h));',
      '    c += s*kn*(1.-on);',
      '  }',
      // alevler: kutupsal duman, yukarı doğru akar ve kıvrılır
      '  float x = max(r-1.,0.), A = atan(e.y,e.x)/6.2831853, wv = D(vec2(A*3., x*.35-t*.006))-.5; vec2 f = vec2(A*5.+wv*.16*(1.+x*3.), log(r+.02)*1.1-t*.010);',
      '  float n = D(f), n2 = P(f*vec2(1.,.8)*1.3+.3), n3 = P(vec2(A*4.+wv*.30, x*.9-t*.013)), bo = D(vec2(A*2.+.6, t*.0035));',
      '  float b = mix(1.-kn, 1., on); float al = pow(clamp(n*.65+n2*.55,0.,1.), 2.1)*exp(-x*(3.3+4.*(1.-bo)))*2.3 + pow(n3, 2.2)*exp(-x*(4.+7.*(1.-bo)))*1.9;',
      '  vec3 fl = mix(vec3(1.05,.13,.012), vec3(1.9,.78,.13), clamp(al*1.1,0.,1.))*al;',
      '  float ed = smoothstep(ext, ext*.55, r); vec3 gl = vec3(1.7,.70,.15)*exp(-x*9.) + vec3(1.05,.27,.035)*exp(-x*3.3)*.30 + vec3(.7,.13,.02)*exp(-x*1.3)*.07;',
      '  c += (fl*(1.-on)+gl*mix(1.,.42*exp(-max(length(G)-1.5,0.)*1.3),on))*b*ed;',
      '  c *= k*veil(); float a = kn*(1.-on); vec3 y = film(c); o = vec4(max(y+(n1(gl_FragCoord.xy)-.5)/255.*step(.002,y.r), 0.), a);',
      '}'].join('\n');

    // Işık taşması: gezegenlerin ve taşların üstüne vuran sıcak pus, uzaktan bakınca yıldız ışını
    var PUS_F = o.HEAD + 'in vec2 d; out vec4 o; uniform float k, ext, isin; void main(){ float r = length(d), m = max(1.-r/ext, 0.); vec3 c = (vec3(1.,.50,.16)*exp(-max(r-.7,0.)*1.05)*.30 + vec3(1.,.74,.42)*exp(-r*2.2)*.24)*m*m; vec2 a = abs(d); float s = exp(-a.y*9.)*exp(-a.x*.55) + exp(-a.x*9.)*exp(-a.y*.55); vec2 q = abs(vec2(d.x+d.y,d.x-d.y))*.7071; s += .5*(exp(-q.y*13.)*exp(-q.x*.9)+exp(-q.x*13.)*exp(-q.y*.9)); c += vec3(1.,.72,.42)*s*isin*m*m; c *= k*veil(); o = vec4(max(c+(n1(gl_FragCoord.xy)-.5)/255.*step(.002,c.r),0.), 0.); }';

    // Mavi yıldız: iğne ışınlar
    var YILDIZ_F = o.HEAD + KAM + 'in vec2 d; out vec4 o; uniform float k, t; void main(){ float r = length(d), m = max(1.-r, 0.); vec2 a = abs(d), q = abs(vec2(d.x+d.y,d.x-d.y))*.7071; float s = exp(-a.y*70.)*exp(-a.x*5.2) + exp(-a.x*70.)*exp(-a.y*4.6) + .42*(exp(-q.y*85.)*exp(-q.x*9.)+exp(-q.x*85.)*exp(-q.y*9.)); vec3 c = vec3(.10,.30,1.)*(s*1.15 + exp(-r*7.5)*.40 + exp(-r*3.)*.07) + vec3(.75,.88,1.)*(exp(-r*r*900.)*1.6 + s*s*.5); c *= m*m*k*(.94+.06*sin(t*1.7))*veil(); o = vec4(max(1.-exp(-c*1.5)+(n1(gl_FragCoord.xy)-.5)/255.*step(.003,c.b),0.), 0.); }';

    // Taşlar: önceden çizilmiş 8 taşın yüzey yönü, tonu ve örtüsü; ışık burada hesaplanır
    var TAS_V = '#version 300 es\nprecision highp float;\n' + [
      'layout(location=0) in vec2 a; layout(location=1) in vec4 b; layout(location=2) in vec4 c;',   // b: açı, uzaklık, yükseklik, boy  c: dönüş, hücre, hız, ton
      'uniform mat3 R; uniform vec3 cam; uniform vec2 inv, rz; uniform vec4 bol, bol2, gec; uniform float on; uniform float faz, t, golge, son, dexp; uniform vec4 pl[9]; uniform int np; out vec2 q; out vec3 L, isik; flat out float lod, cel, ton, sis; flat out vec2 cs; flat out float arka;',
      'void main(){',
      '  vec3 P, S; float f = 1., sz = b.w*bol2.x, r, hp = rz.y*.5*inv.y;',
      '  if (bol2.w > .5) { P = b.xyz; r = 2.6; S = bol.xyz; }',                                          // yakın taşlar: kamera ekseninde
      '  else {',
      '    float u = fract(b.x+faz/bol.z)-.5, th = bol.y+u*bol.z, y = b.z*bol2.y; r = max(bol.x+(b.y-.5)*bol.w, 1.12); f = smoothstep(.5,.40,abs(u))*(1.-smoothstep(son*.55,son*.85,r));',
      '    vec3 W = vec3(r*cos(th), y+sz*.6, r*sin(th)); vec3 l = normalize(vec3(-cos(th), ' + EL.toFixed(2) + ', -sin(th)));',
      '    float sh = 1.; for (int i = 0; i < np; i++) { vec3 z = pl[i].xyz-W; float k = dot(z,l), Q = pl[i].w; if (k < 0. || Q <= 0.) continue; float D = sqrt(max(dot(z,z)-k*k,0.)); sh *= mix(1., smoothstep(Q*.9, Q*1.1, D), .95); }',
      '    for (int i = 0; i < np; i++) if (pl[i].w > 0. && distance(pl[i].xyz, W) < pl[i].w*1.9+sz) f = 0.;',
      '    isik = vec3(sh);',
      '    if (golge > .5) { float g = W.y/' + EL.toFixed(2) + '; vec3 o1 = -vec3(l.x,0.,l.z)/length(l.xz), o2 = vec3(-o1.z,0.,o1.x); W = vec3(W.x,0.,W.z)+o1*g; float zm = -(R*(W-cam)).z; W += o1*a.y*sz*3.4 + o2*a.x*sz*1.05; f *= sh; vec3 v = R*(W-cam); q = a; lod = 0.; cel = 0.; ton = .62*f*smoothstep(1.6,4.,sz*hp/distance(W,cam)); L = vec3(0.); cs = vec2(1.,0.); sis = 1.; arka = 1.;',
      '      gl_Position = f < .02 || zm < .03+sz*8. || sz/zm*hp < 1.6 ? vec4(3.,3.,0.,1.) : vec4(v.xy*inv/-v.z, 0., 1.); return; }',
      '    P = R*(W-cam); S = normalize(R*l + normalize(-P)*on);',
      '  }',
      '  float z = -P.z, pxs = sz/max(z,1e-3)*hp;',                                                         // taşın ekrandaki yarıçapı (piksel)
      '  if (gec.w > 0. && z > gec.z) f = 0.;',                                                             // ikinci geçiş: yalnızca gezegenin önündekiler
      '  float bu = bol2.w > .5 ? c.z : bol2.z*max(0., 1.-z/(bol2.z*1.0+1e-4))*0.; sis = smoothstep(.55,1.3,pxs);',
      '  pxs = max(pxs, .8); float an = c.x + t*(bol2.w > .5 ? .05 : c.z); cs = vec2(cos(an), sin(an));',
      '  q = a*(1.+bu*.10); vec2 p = vec2(q.x*cs.x-q.y*cs.y, q.x*cs.y+q.y*cs.x)*pxs*1.13;',
      '  L = vec3(S.x*cs.x+S.y*cs.y, -S.x*cs.y+S.y*cs.x, S.z); lod = bu; cel = c.y; ton = c.w; arka = max(-S.z,0.);',
      '  if (bol2.w > .5) isik = vec3(1.); isik *= 1.7/pow(r,1.5)*dexp; sis *= f;',
      '  vec2 so = P.xy*inv/max(z,1e-3), sc = so + p/(rz*.5); gl_Position = f < .01 || z < .01 || any(greaterThan(abs(so), vec2(1.15)+pxs*2.4/rz)) ? vec4(3.,3.,0.,1.) : vec4(sc, 0., 1.);',
      '}'].join('\n');
    var TAS_F = o.HEAD + [
      'in vec2 q; in vec3 L, isik; flat in float lod, cel, ton, sis, arka; flat in vec2 cs; out vec4 o; uniform sampler2D kaya; uniform float golge, expo;',
      'float K(vec2 p, float n){ return texture(kaya, vec2(p.x, (p.y+n)*.25), lod).r; }',
      'void main(){',
      '  if (golge > .5) { float r = dot(q,q); if (r > 1.) discard; float y = q.y*.5+.5; o = vec4(0.,0.,0., smoothstep(1.,.25,r)*ton*(1.-.55*y)); return; }',
      '  if (abs(q.x) > 1. || abs(q.y) > 1.) discard;',
      '  vec2 u = clamp(q*vec2(.5,-.5)+.5, .012, .988); float cx = mod(cel,4.), cy = floor(cel/4.); vec2 p = vec2((cx+u.x)*.25, (cy+u.y)*.5);',
      '  float A = K(p,3.); A = lod > .5 ? smoothstep(.02,.98,A) : smoothstep(.30,.70,A); if (A < .01) discard;',
      '  vec2 n = vec2(K(p,0.), K(p,1.))*2.-1.; float nz = sqrt(max(1.-dot(n,n), .02)), al = K(p,2.); vec3 N = normalize(vec3(n*1.12, nz));',
      '  float m = dot(N, L), l = max(m,0.)*smoothstep(-.12,.25,dot(vec3(q.x,q.y,.35),L)+.25); al = al*al*1.9*ton;',
      '  vec3 c = vec3(1.,.60,.29)*al*l*isik*1.7;',
      '  c += vec3(1.,.55,.24)*isik*arka*pow(1.-nz, 2.5)*al*1.2;',                                           // arkadan gelen ışık kenarı yakar
      '  c += al*(vec3(.018,.022,.034) + vec3(.10,.05,.022)*isik*max(-N.y*cs.x-N.x*cs.y,0.)*.6);',           // diskten seken ışık
      '  c = film(c*expo*veil()); A *= sis; o = vec4(dit(c)*A, A);',
      '}'].join('\n');

    /* ---------- Kaynaklar ---------- */
    var pr = {}, dk = {}, gen = 0, buf = null, ybuf = null, quad = null, NT = small ? 1500 : 4200, hazir = 0, gorunur = 0;
    var DOKU = { diskT: ['disk', 1], serit: ['serit', 0], cakil: ['cakil', 1], duman: ['duman', 0], plazma: ['plazma', 0], kaya: ['kaya', 1] };
    function setup() {
      gen++; dk = {}; hazir = 0;
      pr = { dunya: o.build(gl, o.SKY_V, DUNYA_F), gunes: o.build(gl, o.BODY_V, GUNES_F), tas: o.build(gl, TAS_V, TAS_F), pus: o.build(gl, o.BODY_V, PUS_F), yildiz: o.build(gl, o.BODY_V, YILDIZ_F) };
      var r = o.rng(7331), d = new Float32Array(NT * 8), i, j;
      for (i = 0; i < NT; i++) {
        j = i * 8; var kume = r();
        d[j] = r(); d[j + 1] = kume < 0.62 ? 0.5 + (r() + r() + r() - 1.5) * 0.30 : r(); d[j + 2] = Math.pow(r(), 3) * (r() < 0.12 ? 3 : 1);
        d[j + 3] = 0.16 * Math.pow(1 - r() * 0.9985, -0.40); d[j + 4] = r() * TAU; d[j + 5] = (r() * 8) | 0; d[j + 6] = (r() - 0.5) * 0.16; d[j + 7] = 0.55 + r() * 0.75;
      }
      buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
      ybuf = gl.createBuffer(); quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    }
    /** Kare hızı düşerse önce yatık açıdaki doku süzmesi hafifler (en pahalı kısım). */
    var aniz = small ? 2 : 4, sev = 0;
    function kalite(n) {
      sev = n; var x = gl.getExtension('EXT_texture_filter_anisotropic'), a = n > 0 ? (n > 1 ? 1 : 2) : aniz; net = a > 2 ? 1 : a > 1 ? 0.8 : 0.6; if (!x) return;
      ['diskT', 'serit', 'cakil'].forEach(function (k) { if (!dk[k]) return; gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, dk[k]); gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, a); });
    }
    /** Dokular: hepsi gelince disk belirir; gelene kadar yalnızca gökyüzü görünür. */
    function yukle() {
      var g = gen, ad = Object.keys(DOKU);
      return Promise.all(ad.map(function (k) { return o.image(DOKU[k][0] + (small && DOKU[k][1] ? '-s' : '')); })).then(function (im) {
        ad.forEach(function (k, i) { o.queue(function () {
          if (g !== gen) return;
          dk[k] = o.texture(im[i], 1, { tile: true, aniso: k === 'kaya' ? 1 : aniz }); if (im[i].close) im[i].close();
          if (++hazir === ad.length) { kalite(sev); o.still(); }
        }); });
      });
    }

    /* ---------- Kamera ---------- */
    /** Gövdenin ekrandaki yerine göre bakış ekseni: z izleyiciye. */
    function yerel(v) { var z = norm([-v[0], -v[1], -v[2]]), x = norm(cross([0, 1, 0], z)); return [x, cross(z, x), z]; }
    function ekran(s, W, H, ax, tf, x, y, Rp, Rw) { var z = Rw * H / (2 * tf * Rp); return [(x / W * 2 - 1) * ax * z, (1 - y / H * 2) * tf * z, -z]; }
    /** Gezegen durağı: ışık (l) ve diskin yatıklığı (pit, rol) ekranda nasıl istendiyse kamera öyle kurulur. */
    function durak(k, s, W, H, ax, tf) {
      var C = yer(k), Rw = YER[k][3], pv = ekran(0, W, H, ax, tf, s.x, s.y, s.R, Rw), Lo = yerel(pv), Lv = norm(s.l);   // l: güneşin yönü, kamera eksenlerinde
      var pt = s.pit * RAD, rl = s.rol * RAD, up = mulT(Lo, [Math.sin(rl), Math.cos(rl) * Math.cos(pt), Math.cos(rl) * Math.sin(pt)]);
      var n1 = norm(add(up, Lv, -dot(up, Lv))), e = Math.atan(EL), ce = Math.cos(e), se = Math.sin(e), a2 = comb(n1, ce, Lv, se, Lv, 0), a1 = comb(Lv, ce, n1, -se, Lv, 0), a3 = cross(a1, a2);
      var f = Math.atan2(C[2], C[0]), b1 = [-Math.cos(f), 0, -Math.sin(f)], b2 = [0, 1, 0], b3 = cross(b1, b2);
      var R = [0, 1, 2].map(function (i) { return comb(b1, a1[i], b2, a2[i], b3, a3[i]); });
      return { R: R, p: add(C, mulT(R, pv), -1), Lo: Lo, z: -pv[2] };
    }
    /** Geniş açı: güneşin ekrandaki yeri ve diskin eğimi verilir. */
    function genis(s, W, H, ax, tf) {
      var pv = ekran(0, W, H, ax, tf, s.x, s.y, s.R, 1), pt = s.pit * RAD, rl = s.rol * RAD, a2 = norm([Math.sin(rl), Math.cos(rl) * Math.cos(pt), Math.cos(rl) * Math.sin(pt)]);
      var a1 = norm(add([1, 0, 0], a2, -a2[0])), a3 = cross(a1, a2), y = s.yon * RAD, b1 = [Math.cos(y), 0, Math.sin(y)], b2 = [0, 1, 0], b3 = cross(b1, b2);
      var R = [0, 1, 2].map(function (i) { return comb(b1, a1[i], b2, a2[i], b3, a3[i]); });
      return { R: R, p: mulT(R, pv).map(function (x) { return -x; }), z: -pv[2] };
    }
    /** İki kamera arasında uçuş. Yolun hızı en yakın cisme uzaklıkla orantılıdır: ayrılırken hızlanır, yanaşırken yavaşlar. */
    function arasi(a, b, k) {
      if (k <= 0) return a; if (k >= 1) return b;
      var d = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]) + 1e-6;
      var L = Math.exp(mix(Math.log(a.z / (b.z + d)), Math.log((a.z + d) / b.z), k)), kk = clamp((L * (b.z + d) - a.z) / (1 + L) / d, 0, 1);
      var p = comb(a.p, 1 - kk, b.p, kk, a.p, 0); p[1] += 4 * kk * (1 - kk) * d * 0.045;
      return { R: rows(slerp(quat(a.R), quat(b.R), k)), p: p, z: Math.min(a.z + kk * d, b.z + (1 - kk) * d), kk: kk };
    }
    /** Dünya noktasını ekrana indirir. */
    function izdusum(c, P, Rw, W, H, ax, tf) {
      var v = mul(c.R, add(P, c.p, -1)), z = -v[2]; if (z < 0.01) return null;
      return { v: v, z: z, x: (v[0] / z / ax * 0.5 + 0.5) * W, y: (0.5 - v[1] / z / tf * 0.5) * H, R: Rw / z * H / (2 * tf) };
    }

    /* ---------- Çizim ---------- */
    var G = null, faz = 0, PL = new Float32Array(36), NP = 0, net = 1, MAVI = norm([0, 1, 0]), v = null, Fv = [], c = null;
    function kam(u) { gl.uniform3fv(u.F, v.F); gl.uniform3fv(u.X, v.X); gl.uniform3fv(u.Y, v.Y); gl.uniform3fv(u.cam, c.p); gl.uniform1f(u.son, v.son); }
    function ortak(u) { gl.uniform4f(u.scr, v.sc[0], v.sc[1], v.sc[2], 0); gl.uniform2f(u.res, v.cw, v.ch); }
    function kutu(u, x, y, R, ext) { gl.uniform3f(u.at, x, y, R); gl.uniform2f(u.res2, v.W, v.H); gl.uniform1f(u.ext, ext); }
    /** view: kamera, ekran ve pozlama. Gökyüzü ile diski tek geçişte çizer. */
    function arka(view, dt) {
      v = view; c = v.c; faz += dt * 0.0042 * clamp(c.z, 0.05, 3); gorunur = hazir >= 6 ? Math.min(1, gorunur + (dt || 1) * 0.9) : 0;
      // gölge düşürebilecek gezegenler: silinmiş ya da çok uzakta küçücük kalanlar hesaba girmez
      NP = 0; Object.keys(YER).forEach(function (k) {
        var p = yer(k), g = v.gor ? v.gor(k) : 1, R = YER[k][3] * g, z = -mul(c.R, add(p, c.p, -1))[2]; if (g < 0.05 || (z > 0 && R / z < 0.006)) return;
        PL[NP * 4] = p[0]; PL[NP * 4 + 1] = p[1]; PL[NP * 4 + 2] = p[2]; PL[NP * 4 + 3] = R; NP++;
      });
      var s = v.gun = izdusum(c, [0, 0, 0], 1, v.W, v.H, v.ax, v.tf), q = o.ready(gl, pr.dunya), u = q.u;
      v.F = mulT(c.R, [0, 0, -1]); v.X = c.R[0].map(function (x) { return x * v.ax; }); v.Y = c.R[1].map(function (x) { return x * v.tf; });
      v.son = v.sonK * (0.02 + 0.98 * ease(gorunur));
      o.useQuad(); gl.useProgram(q.p); kam(u); ortak(u);
      o.sampler(q, 'way', 0, v.way); o.sampler(q, 'noi', 4, v.noi); o.sampler(q, 'diskT', 1, dk.diskT); o.sampler(q, 'serit', 2, dk.serit); o.sampler(q, 'cakil', 3, dk.cakil); o.sampler(q, 'duman', 5, dk.duman);
      gl.uniformMatrix3fv(u.G, false, G); gl.uniform1f(u.expo, v.expo); gl.uniform1f(u.dexp, v.dexp); gl.uniform1f(u.faz, faz / TAU); gl.uniform1f(u.sky, v.sky); gl.uniform1f(u.asp, v.W / v.H); gl.uniform4fv(u['pl[0]'], PL); gl.uniform1i(u.np, NP); gl.uniform1f(u.net, net); gl.uniform3fv(u.mavi, MAVI);
      if (s) gl.uniform4f(u.sun, s.x / v.W * 2 - 1, 1 - s.y / v.H * 2, s.R / v.H * 2, v.sunk * ease(gorunur)); else gl.uniform4f(u.sun, 9, 9, 0.1, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function gunesCiz(T) {
      var s = v.gun; if (!s || gorunur <= 0) return;
      o.useQuad(); var q, u, e = 3.6, k = ease(gorunur) * v.e;
      if (s.x + s.R * e > 0 && s.x - s.R * e < v.W) {
        q = o.ready(gl, pr.gunes); u = q.u; gl.useProgram(q.p); kam(u); ortak(u); kutu(u, s.x, s.y, s.R, e); o.sampler(q, 'plazma', 1, dk.plazma); o.sampler(q, 'duman', 5, dk.duman);
        gl.uniform1f(u.t, T); gl.uniform1f(u.px, 1 / (s.R * v.dpr)); gl.uniform1f(u.k, v.sunk * k); gl.uniform1f(u.uz, s.z); gl.uniform2f(u.rz, v.cw, v.ch); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }
    function yildizCiz(T) {
      var w = mul(c.R, MAVI), z = -w[2]; if (z < 0.1) return;
      var x = (w[0] / z / v.ax * 0.5 + 0.5) * v.W, y = (0.5 - w[1] / z / v.tf * 0.5) * v.H, r = clamp(Math.min(v.W, v.H) * 0.15, 60, 150); if (x < -r || x > v.W + r || y < -r || y > v.H + r) return;
      o.useQuad(); var q = o.ready(gl, pr.yildiz), u = q.u; gl.useProgram(q.p); ortak(u); kutu(u, x, y, r, 1); gl.uniform1f(u.k, v.e * (v.calm ? 0.4 : 0.95)); gl.uniform1f(u.t, T); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function pus() {
      var s = v.gun; if (!s || gorunur <= 0) return; o.useQuad(); var q = o.ready(gl, pr.pus), u = q.u, R = Math.max(s.R, v.H * 0.05), e = 5; if (s.x + R * e < 0 || s.x - R * e > v.W) return;
      gl.useProgram(q.p); ortak(u); kutu(u, s.x, s.y, R, e); gl.uniform1f(u.k, v.sunk * v.e * ease(gorunur) * 0.62); gl.uniform1f(u.isin, clamp(1 - s.R / (v.H * 0.16), 0, 1) * 0.5); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    /** Taş alanı. a: {r, f, en, boy, s, h, n} disk üzerindeki bölge; gec: yalnızca bu uzaklıktan yakındakiler. */
    function taslar(a, T, gec, golge) {
      if (gorunur <= 0.2) return;
      var q = o.ready(gl, pr.tas), u = q.u; gl.useProgram(q.p); ortak(u);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, a.yakin ? ybuf : buf); if (a.yakin) gl.bufferData(gl.ARRAY_BUFFER, a.yakin, gl.DYNAMIC_DRAW);
      [1, 2].forEach(function (i) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, (i - 1) * 16); gl.vertexAttribDivisor(i, 1); });
      o.sampler(q, 'kaya', 1, dk.kaya);
      var R = c.R; gl.uniformMatrix3fv(u.R, false, [R[0][0], R[1][0], R[2][0], R[0][1], R[1][1], R[2][1], R[0][2], R[1][2], R[2][2]]); gl.uniform3fv(u.cam, c.p);
      gl.uniform2f(u.inv, 1 / v.ax, 1 / v.tf); gl.uniform2f(u.rz, v.cw, v.ch); gl.uniform1f(u.faz, faz); gl.uniform1f(u.t, T); gl.uniform1f(u.golge, golge ? 1 : 0); gl.uniform1f(u.son, v.son); gl.uniform1f(u.dexp, v.dexp); gl.uniform1f(u.expo, v.expo); gl.uniform1f(u.on, v.on);
      gl.uniform4fv(u['pl[0]'], PL); gl.uniform1i(u.np, NP); gl.uniform4f(u.gec, 0, 0, gec || 0, gec ? 1 : 0);
      if (a.yakin) { gl.uniform4f(u.bol, a.l[0], a.l[1], a.l[2], 0); gl.uniform4f(u.bol2, 1, 1, 0, 1); }
      else { gl.uniform4f(u.bol, a.r, a.f, a.en, a.boy); gl.uniform4f(u.bol2, a.s, a.h, 0, 0); }
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, a.yakin ? a.yakin.length / 8 : Math.round(NT * (a.n || 1) * (v.level > 1 ? 0.5 : 1)));
      gl.vertexAttribDivisor(1, 0); gl.vertexAttribDivisor(2, 0); gl.disableVertexAttribArray(2);
    }

    return {
      YER: YER, KON: KON, KAM: KAM, setup: setup, yukle: yukle, durak: durak, genis: genis, arasi: arasi, cross: cross, dondur: function (a, b, k) { return rows(slerp(quat(a), quat(b), k)); }, izdusum: izdusum, yerel: yerel, yer: yer, gunes: gunes, mul: mul, mulT: mulT, mm: mm, tr: tr, dot: dot, add: add, norm: norm,
      arka: arka, gunesCiz: gunesCiz, yildizCiz: yildizCiz, pus: pus, taslar: taslar, kalite: kalite, kam: kam, hazir: function () { return hazir >= 6; }, gorunur: function () { return gorunur; },
      gok: function (g) { G = g; }, mavi: function (d) { MAVI = d; }
    };
  };
})();
