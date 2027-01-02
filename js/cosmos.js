/* ==========================================================
   CALLAHAN // cosmos.js — Uzay yolculuğu arka planı
   Arkada gerçek Samanyolu durur; sayfa kaydıkça kamera Dünya'dan
   ayrılır, gezegenlerin yanından geçer ve galaksi merkezine döner.
   Yüzeyler gerçek ölçümlerden gelir (kaynaklar: img/cosmos/KAYNAK.md).
   - Işık gezegen başına hesaplanır: gün/gece sınırı, atmosfer,
     okyanus yansıması, krater kabartması, halka ve uydu gölgeleri
   - Dokular sırası geldikçe iner; açılışı geciktirmez
   - Kalite cihaza göre seçilir: açılışta ekran kartına birkaç kare
     çizdirip süresini ölçer, sonra kare hızını izler. Kademeler:
     0 tam · 1 ve 2 düşük çözünürlük · 2+ sade gölgelendirici ·
     3 ayrıca 30 kare/sn · 4 düz görsel (WebGL kapanır)
   - Opak panelin (.pf-govde) altında kalan şerit hiç çizilmez
   - Hareketsizken 30 kare/sn; sekme gizliyken ve film açıkken durur
   - Hareket azaltma tercihinde tek kare; WebGL2 yoksa düz görsel
   - Göktaşı, şimşek, asteroit gibi canlı ayrıntılar: js/cosmos-life.js
   <body data-gezegen="saturn,neptune"> sayfanın durağını seçer.
   <body data-cosmos="calm"> okuma sayfalarında sahneyi kısar.
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.register) return;
  var VER = '?v=20270105a', DIR = 'img/cosmos/';

  /* ---------- Gölgelendiriciler ---------- */
  var HEAD = '#version 300 es\nprecision highp float;\n';
  var DITHER = 'float n1(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }\n' +
    // üçgen dağılımlı titreşim: koyu geçişlerde basamak görünmez
    // Bazı bilgisayarlarda tam (13,11,12) rengindeki pikseller siyah görünüyor (renk anahtarı kullanan bir program): o ton biraz maviye kaydırılır
    'vec3 dit(vec3 c){ vec3 q = c*255.-vec3(13.,11.,11.); c.b += (q.b < 0. ? -.007 : .0095)*clamp(1.7-.5*max(abs(q.r),abs(q.g)), 0., 1.)*clamp(3.-.4*abs(q.b), 0., 1.); c += (n1(gl_FragCoord.xy)+n1(gl_FragCoord.xy+71.7)-1.)/255.;\n' +
    '  vec3 k = floor(c*255.+.5); return k == vec3(13.,11.,12.) ? vec3(13.,11.,14.)/255. : c; }\n' +
    'uniform vec4 scr; uniform vec2 res; uniform float yan; float veil(){ float y = scr.w > 0. ? smoothstep(scr.w+.05, scr.w-.20, gl_FragCoord.y/res.y) : 1.; return 1. - scr.z*y*smoothstep(scr.y+.14-.025*yan, scr.y-.08*(1.-yan), abs(gl_FragCoord.x/res.x-scr.x)); }\n';

  var SKY_V = '#version 300 es\nin vec2 a; out vec2 v; void main(){ v = a; gl_Position = vec4(a,0.,1.); }';
  var SKY_F = HEAD + DITHER + [
    'in vec2 v; out vec4 o; uniform sampler2D way, noi; uniform vec3 F, X, Y; uniform float expo;',
    'void main(){',
    '  vec3 d = normalize(F + X*v.x + Y*v.y);',
    '  float l = atan(d.y, d.x), b = asin(clamp(d.z, -1., 1.));',
    '  vec2 uv = vec2(.5 - l/6.2831853, .5 - b/1.6755161);',
    '  vec3 c = textureLod(way, vec2(uv.x, clamp(uv.y, .004, .996)), 0.).rgb;',
    '  c *= smoothstep(.0, .10, uv.y)*smoothstep(1., .90, uv.y);',
    // çözülemeyen yıldızların ince tanesi: yalnızca parlak şeritte belirir
    '  float g = textureLod(noi, uv*vec2(27.3,7.7), 0.).r, h = textureLod(noi, uv.yx*mat2(5.1,1.3,-1.9,17.7)+.37, 0.).r;',
    '  float y = dot(c, vec3(.3,.5,.2)); c = pow(c, vec3(2.45))*(1.05 + .9*(g*h-.25)*smoothstep(.12,.5,y));',
    '  c = c*expo*veil() + vec3(.0007,.0009,.0015);',
    '  c *= 1. - .30*dot(v,v)*.5;',
    '  c = 1.-exp(-c); o = vec4(dit(pow(c, vec3(1./2.2))), 1.);',
    '}'].join('\n');

  // Yıldızlar: s<.5 gökküresine sabit, değilse kameranın yakınındaki toz (kaydırdıkça akar)
  var STAR_V = '#version 300 es\n' + [
    'in vec4 a, b; uniform vec3 F, X, Y; uniform vec2 inv, off; uniform float t, px, gain, s; uniform vec4 scr; out vec3 c; out float k, sz;',
    'void main(){',
    '  vec2 p; float z = 1.;',
    '  if (s < .5) { z = dot(a.xyz, F); p = vec2(dot(a.xyz, X)*inv.x, dot(a.xyz, Y)*inv.y)/max(z, 1e-3); }',
    '  else p = fract(a.xy + off*a.z)*2.2-1.1;',
    '  gl_Position = z > .05 ? vec4(p, 0., 1.) : vec4(3.,3.,0.,1.);',
    '  float m = smoothstep(scr.y+.14, scr.y-.08, abs(p.x*.5+.5-scr.x));',
    '  c = b.rgb; k = b.w*gain*(.90+.10*sin(t*(.7+fract(a.x*97.)*1.6)+a.y*60.))*(1.-.55*step(.01,scr.z)*m);',
    '  sz = a.w; gl_PointSize = a.w*px;',
    '}'].join('\n').replace('in vec4 a, b;', 'layout(location=0) in vec4 a; layout(location=1) in vec4 b;');
  var STAR_F = HEAD + 'in vec3 c; in float k, sz; out vec4 o; void main(){ vec2 p = gl_PointCoord*2.-1.; float r = dot(p,p); if (r > 1.) discard; float e = 1.-r; o = vec4((mix(c, vec3(1.), .6*exp(-r*18.))*exp(-r*(sz > 6. ? 26. : 5.5))*(sz > 6. ? 1.5 : 1.) + c*exp(-r*4.5)*(sz > 6. ? .16 : .0))*k*e, 0.); }';

  var BODY_V = '#version 300 es\nin vec2 a; uniform vec3 at; uniform vec2 res2; uniform float ext; out vec2 d; void main(){ d = a*ext; vec2 p = at.xy + vec2(d.x, -d.y)*at.z; gl_Position = vec4(p.x/res2.x*2.-1., 1.-p.y/res2.y*2., 0., 1.); }';
  var BODY = HEAD + DITHER + [
    'in vec2 d; out vec4 o; uniform sampler2D A, B, C, noi, det, isik, ince; uniform vec2 zen; uniform vec3 L; uniform mat3 M; uniform float px, spin, t, vis, expo; uniform vec4 S;',
    'vec2 uv, gx, gy; vec3 q, E, U; float r, mu, nv; vec3 N; vec2 e;',
    'void geo(vec2 p){',
    '  r = length(p); e = p/max(r, 1e-5); float k = min(r, .99995); N = vec3(e*k, sqrt(1.-k*k)); q = M*N; mu = dot(N, L); nv = N.z;',
    '  uv = vec2(atan(q.x, q.z)/6.2831853 + .5 + spin, acos(clamp(q.y,-1.,1.))/3.14159265);',
    '  gx = dFdx(uv); gy = dFdy(uv); gx.x -= floor(gx.x+.5); gy.x -= floor(gy.x+.5);',
    '  E = normalize(vec3(q.z, 0., -q.x)+1e-6); U = cross(q, E);',
    '}',
    '#ifdef LITE',                                   // zayıf cihaz: tek kademeli okuma, canlı ayrıntı döngüleri yok
    '#define HN 0', '#define QN 0',
    'float lod(sampler2D s, vec2 k){ vec2 z = vec2(textureSize(s,0))*k; vec2 a = gx*z, b = gy*z; float m = max(dot(a,a), dot(b,b)), n = min(dot(a,a), dot(b,b)); return max(.5*log2(mix(n, m, .38)+1e-9)-.30, 0.); }',   // eğik bakışta iki eksenin arası: bulanıklaşmaz
    'vec3 T(sampler2D s, vec2 p){ return textureLod(s, p, lod(s, vec2(1.))).rgb; }',
    'float R(sampler2D s, float i, float n){ return textureLod(s, vec2(uv.x, (clamp(uv.y,.004,.996)+i)/n), lod(s, vec2(1.,1./n))).r; }',
    'float grain(vec2 k){ return textureLod(noi, uv*k, lod(noi, k)).r; }',
    'float K1(sampler2D s, vec2 p, vec2 k){ return textureLod(s, p*k, lod(s, k)).r; }',
    '#else',
    '#define HN 3', '#define QN 4',
    'vec3 T(sampler2D s, vec2 p){ return textureGrad(s, p, gx, gy).rgb; }',
    // tek görselde üst üste duran katmanlar
    'float R(sampler2D s, float i, float n){ return textureGrad(s, vec2(uv.x, (clamp(uv.y,.004,.996)+i)/n), gx*vec2(1.,1./n), gy*vec2(1.,1./n)).r; }',
    'float grain(vec2 k){ return textureGrad(noi, uv*k, gx*k, gy*k).r; }',
    'float K1(sampler2D s, vec2 p, vec2 k){ return textureGrad(s, p*k, gx*k, gy*k).r; }',
    '#endif',
    'vec3 bump(vec2 s){ return normalize(q - s.x*E - s.y*U)*M; }',
    'vec3 tone(vec3 c){ c = 1.-exp(-c*expo); return pow(c, vec3(1./2.2)); }',
    // c: yüzey, h: diskin dışına taşan ışıma
    'void put(vec3 c, vec3 h, float a){ float k = veil(); float hm = max(h.r,h.b); vec3 s = tone(max(c,0.)*k)*a + tone(max(h,0.)*k)*smoothstep(.00002,.0060,hm)*(1.-a); o = vec4(dit(s)*vis, a*vis); if (a <= 0. && hm < .00004) o = vec4(0.); }',
    'float disc(){ return clamp((1.-r)/px+.5, 0., 1.); }',
    // göktaşı çarpmaları (cosmos-life.js besler). H: yön + boy, K: parlama, kor, iz, yaş (sn)
    'uniform vec4 H[3], K[3]; float hr, sd; vec2 hw; vec3 hd;',
    'bool hit(int i){',
    '  if (H[i].w <= 0. || dot(N,H[i].xyz) <= 0.) return false;',
    '  vec3 v = N-H[i].xyz*dot(N,H[i].xyz); float l = length(v); hr = l/H[i].w; if (hr > 90.) return false; hd = v/max(l,1e-5);',
    '  vec3 w = vec3(M[0][1],M[1][1],M[2][1]), ax = normalize(cross(H[i].xyz, w)); hw = vec2(dot(hd,ax), dot(hd,cross(H[i].xyz,ax))); sd = dot(H[i].xyz,w)*7.31; return true;',
    '}',
    'float nz(vec2 p){ return textureLod(noi, p, 0.).r; }',
    // patlamanın yüzeye vuran ışığı: yerin biraz üstünde duran nokta kaynak
    'vec3 flash(int i, vec3 n){ vec3 p = H[i].xyz*(1.+H[i].w*6.)-N; float q = dot(p,p)/(H[i].w*H[i].w*36.); return vec3(1.,.80,.58)*K[i].x*max(dot(n,normalize(p)),0.)/(q*(1.+q*.07)); }',
    // ışınsal saçılma: her yöne başka uzunlukta kollar
    'float rays(int i){ float f = nz(hw*.055+sd), g = nz(hw*.017-sd), len = 1.5+10.*f*f*(.35+g), k = K[i].w*8.+.6; return exp(-hr/len*1.5)*smoothstep(k, k*.55, hr); }',
    // çukurun kenarı güneşi alır, içi gölgede kalır
    'vec3 rim(int i){ return hd*mix(-1.15*hr, .55*exp(-(hr-1.)*2.1), smoothstep(.82,1.12,hr))*K[i].z; }',
    'vec3 hot(float e){ return vec3(1., .07+.62*e, .008+.62*e*e)*e*(.9+2.4*e); }',
    'vec3 ember(int i){ float e = K[i].y; if (e < .004 || hr > 9.) return vec3(0.); float f = nz(hw*hr*.021+sd), c = smoothstep(.18,.80,f+e*.55); return hot(e)*(exp(-hr*hr*1.7)*c + .7*smoothstep(.72,.97,f)*exp(-hr*.75)*e); }',
    'float ring(int i, float v, float d){ float a = K[i].w; return exp(-pow((hr-v*(1.-exp(-a*1.1)))/(.7+a*1.5), 2.))*exp(-a*d); }',
    '#ifdef EARTH',
    // geniş bulut kütlesi (B) + uydu görüntüsünden ince doku (ince): yakından da kabarık ve keskin
    'float kabar(float c, float f){ return mix(c, clamp(c*(.42+1.20*f) + (f-.52)*.72*smoothstep(.02,.30,c)*(1.-.5*c), 0., 1.), zen.y); }',
    'float bulut(vec2 p){ float c = T(B, p).r; return zen.y <= 0. || c < .012 ? c : kabar(c, mix(K1(ince, p+.31, vec2(6.,3.)), K1(ince, p, vec2(20.,10.)), .66)); }',
    'uniform vec4 Z[3]; uniform float zs;',   // şimşekler: yön + şiddet, bulut hücresinin boyu
    'uniform vec4 Q[4]; uniform vec3 Qc[4];',   // dışarıdan gelen ışıklar (yilbasi-sahne.js): konum + erim, renk
    'void main(){',
    '  geo(d); float x = max(r-1., 0.), m2 = dot(vec3(e,0.),L), g = smoothstep(-.30,.55,m2);',
    '  vec3 hl = (vec3(.26,.52,1.)*exp(-x*95.)*.62 + vec3(.07,.22,.72)*exp(-x*46.)*.10)*g + vec3(.05,.13,.15)*exp(-x*130.)*.10; hl *= pow(clamp(1.-x/.15,0.,1.), 3.);',
    '  if (r > 1.+px) { put(vec3(0.), hl, 0.); return; }',
    '  vec3 day = T(A, uv); day *= day; if (zen.x > 0.) { float k = 2.*K1(det, uv, vec2(1.)); day *= mix(1., k*k, zen.x); }',   // 8K kabartma ve arazi ayrıntısı
    '  vec2 drift = vec2(t*.00005, 0.); float cl = bulut(uv+drift);',
    '  vec3 c = vec3(0.); float ng = smoothstep(.04,-.16,mu);',
    '  if (mu > -.05) {',                                                                               // gündüz yüzü
    '    vec3 Lb = M*L; float cs = max(length(q.xz), .12);',
    '    vec2 so = vec2(dot(Lb,E)/cs*.159, -dot(Lb,U)*.318);',
    '#ifdef LITE',
    '    float sh = T(B, uv+drift+so*.010/max(mu,.22)).r, shn = sh;',
    '#else',
    '    float sh = T(B, uv+drift+so*.0085/max(mu,.22)).r, shn = cl; if (cl > .012 && zen.y > 0.) { vec2 pn = uv+drift+so*.0024/max(mu,.30); shn = kabar(T(B, pn).r, K1(ince, pn, vec2(20.,10.))); }',   // yere düşen gölge ve bulutun kendi kabarıklığı
    '#endif',
    '    float lit = pow(clamp((mu+.05)/1.05, 0., 1.), 1.02); vec3 sun = mix(vec3(1.,.72,.55), vec3(1.,.985,.96), smoothstep(-.03,.20,mu));',
    '    c = day*lit*(1.-.62*sh)*1.15;',
    // güneşin okyanustaki yansıması (GGX, dalga pürüzü)
    '    if (mu > 0.) {',
    '      float sea = R(C,1.,2.); vec3 nn = N;',
    '#ifndef LITE',
    '      if (sea > .02 && zen.y > 0.) nn = bump((vec2(K1(ince, uv, vec2(33.,16.)), K1(ince, uv+.37, vec2(29.,14.)))-.5)*.07*sea*zen.y);',   // rüzgârın bozduğu parıltı
    '#endif',
    '       vec3 h = normalize(L+vec3(0.,0.,1.));',
    '      float nh = max(dot(nn,h),0.), a2 = .030, D = a2/(3.1416*pow(nh*nh*(a2-1.)+1., 2.)), Fr = .02+.98*pow(1.-h.z, 5.);',
    '      c += sun*D*Fr*sea*(1.-cl)*smoothstep(0.,.12,mu)*mix(.10,.80,smoothstep(-.45,.25,L.z));',
    '    }',
    '    c = mix(c, vec3(.86,.90,.96)*lit*clamp(.86+.55*(cl-sh)+.95*(cl-shn), .12, 1.7), clamp(cl*1.05,0.,.94))*sun;',
    '  }',
    // gece yüzü: şehir ışıkları, bulutların arkasında soluklaşır
    '  if (ng > 0.) {',
    '    float city = R(C,0.,2.), sp = city > .02 ? .25+2.2*smoothstep(.80-.55*city, 1., grain(vec2(31.,16.))) : 0.;',
    '    float sg = city*city*sp; if (zen.x > 0.) { float y = K1(isik, uv, vec2(1.)); sg = mix(sg, y*y*(.26+1.10*y), zen.x); }',
    '    c += vec3(1.,.63,.31)*sg*ng*(1.-.75*cl)*1.5*smoothstep(0.,.25,nv) + ng*(day*vec3(.4,.7,1.2)*.007 + vec3(.35,.5,.8)*cl*.0040);',
    '  }',
    '  for (int i = 0; i < HN; i++) {',
    '    if (hit(i)) c += (day*.5 + .012 + cl*.6)*flash(i, N).ggg*vec3(.84,1.02,1.);',
    // şimşek bulutun içinden aydınlatır: bulut dokusu ışığı biçimlendirir
    '    if (Z[i].w > 0.) { vec3 v = N-Z[i].xyz; float q = dot(v,v)/(zs*zs); if (q < 9.) c += Z[i].w*(vec3(.42,.60,1.)*exp(-q*1.6)*(.22+1.5*cl*cl)*(.12+1.9*grain(vec2(1.7,.85))*grain(vec2(5.,2.5))) + vec3(.80,.90,1.)*exp(-q*14.)*(.10+.5*grain(vec2(2.6,1.3)))); }',
    '  }',
    '  for (int i = 0; i < QN; i++) if (Q[i].w > 0.) { vec3 v = Q[i].xyz-N; float q = dot(v,v)/(Q[i].w*Q[i].w); c += (day*.55+.010+cl*.55)*Qc[i]*max(dot(N,normalize(v))+.12,0.)/(1.+q*4.); }',
    // hava: disk içinde kenara doğru kalınlaşır, dışında üstel söner
    '  float f = pow(1.-nv, 4.4)*1.12, s = smoothstep(-.16,.42,mu); c = c*(1.-.45*f*s) + vec3(.16,.40,.95)*f*s*.62 + vec3(1.,.42,.18)*f*exp(-(mu+.01)*(mu+.01)/.0036)*.12;',
    '  put(c, hl, disc());',
    '}',
    '#endif',
    '#ifdef MOON',
    'void main(){',
    '  geo(d); if (r > 1.+px) { o = vec4(0.); return; } float al = R(A,0.,3.); al *= .91+.18*grain(vec2(12.,6.)); vec2 s = (vec2(R(A,1.,3.), R(A,2.,3.))-.5)*.8;',
    '  s += (vec2(grain(vec2(15.,8.)), grain(vec2(14.,7.)))-.5)*.09; vec3 n = bump(s*1.55), lit = vec3(0.), em = vec3(0.);',
    '  for (int i = 0; i < HN; i++) if (hit(i)) { float k = rays(i)*K[i].z; al = mix(al, min(al*1.2+.20, .95), k); al *= 1.-(.30+.55*K[i].y)*K[i].z*smoothstep(1.15,.4,hr); n = normalize(n+rim(i)); lit += flash(i,n); em += ember(i); }',
    '  float m = max(dot(n,L),0.); float li = m/(m+max(n.z,.08))*1.55*smoothstep(-.03,.16,mu);',   // Ay tozu: kenarda kararmaz
    '  vec3 c = al*al*vec3(1.,.965,.92)*li*1.5 + al*al*vec3(.35,.55,.9)*.010*(1.-smoothstep(-.1,.2,mu));',
    '  c += (al*al+.02)*lit + em;',
    '  put(c, vec3(0.), disc());',
    '}',
    '#endif',
    '#ifdef MARS',
    'void main(){',
    '  geo(d); float x = max(r-1.,0.); vec3 hl = vec3(.55,.42,.36)*exp(-x*130.)*.24*smoothstep(-.15,.5,dot(vec3(e,0.),L))*pow(clamp(1.-x/.10,0.,1.), 3.);',
    '  if (r > 1.+px) { put(vec3(0.), hl, 0.); return; }',
    '  vec3 al = T(A, uv); al = pow(al, vec3(2.5,2.54,2.55)); al = mix(vec3(dot(al, vec3(.3,.55,.15))), al, .80); al *= .90+.20*grain(vec2(17.,9.)); vec2 s = (vec2(R(B,0.,2.), R(B,1.,2.))-.5)*.333;',
    '  s += (vec2(grain(vec2(20.,10.)), grain(vec2(19.,9.)))-.5)*.022; vec3 n = bump(s*3.1), lit = vec3(0.), em = vec3(0.);',
    '  for (int i = 0; i < HN; i++) if (hit(i)) { al *= 1.-.62*min(rays(i)*1.25,1.)*K[i].z; n = normalize(n+rim(i)); lit += flash(i,n) + vec3(1.,.86,.72)*ring(i, 24., 2.1)*.55; em += ember(i); }',
    '  float m = max(dot(n,L),0.), li = pow(m,.86)*smoothstep(-.05,.18,mu);',
    '  vec3 c = al*li*1.75*mix(vec3(1.,.72,.55), vec3(1.), smoothstep(0.,.3,mu));',
    '  c += (al+.012)*lit + em;',
    '  float f = pow(1.-nv, 3.6), k = smoothstep(-.10,.45,mu); c = c*(1.-.3*f) + vec3(.62,.44,.33)*f*k*.30;',
    '  put(c, hl, disc());',
    '}',
    '#endif',
    '#if defined(GAS) || defined(SATURN)',
    // Shoemaker-Levy 9 izleri gibi: koyu göbek, ince halka, tek yana savrulan hilal
    'void scar(int i, inout vec3 al, inout vec3 em){',
    '  float a = K[i].w, g = 1.-exp(-a*.55), w = nz(hw*.011+sd+hr*.0012), h = hr*(1.+.46*(w-.5)), s = nz(hw*hr*.0046-sd);',
    '  float k = exp(-pow(h/(1.25*g+.2), 2.)*1.1)*1.05 + exp(-pow((h-2.5*g)/.42, 2.))*.13 + exp(-pow((h-3.3*g)/1.15, 2.))*.70*smoothstep(-.25,.95,hw.x*.9+hw.y*.44)*(.55+.6*s);',
    '  em += (al+.02)*flash(i, N) + hot(K[i].y)*smoothstep(.08,.6,K[i].y)*exp(-hr*hr*.75);',
    '  al *= mix(vec3(1.), vec3(.24,.17,.14), min(k,1.)*K[i].z*.86);',
    '}',
    '#endif',
    '#ifdef GAS',
    'void main(){',
    '  geo(d); float x = max(r-1.,0.); vec3 hl = HAZE*1.3*exp(-x*120.)*smoothstep(-.2,.5,dot(vec3(e,0.),L))*pow(clamp(1.-x/.10,0.,1.), 3.);',
    '  if (r > 1.+px) { put(vec3(0.), hl, 0.); return; }',
    '  float la = uv.y*3.14159; uv.x += .010*sin(t*.021+la*9.)*sin(la*26.);',               // kuşaklar birbirine göre kayar
    '  vec3 al = T(A, uv); al *= al;',
    '#ifndef PLAIN',
    '  al *= .95+.10*grain(vec2(6.,17.));',
    '#endif',
    '  vec3 em = vec3(0.); for (int i = 0; i < HN; i++) if (hit(i)) scar(i, al, em);',
    '  float li = pow(clamp((mu+.03)/1.03,0.,1.), .92)*mix(.60, 1., pow(nv,.55));',
    // uydunun gölgesi: yüzeyden güneşe giden ışın uyduya değiyor mu?
    '  vec3 w = S.xyz-N; float k = dot(w,L), ds = sqrt(max(dot(w,w)-k*k,0.)); li *= S.w > 0. && k > 0. ? mix(.05, 1., smoothstep(S.w*.62, S.w*1.22, ds)) : 1.;',
    '  float f = pow(1.-nv, 3.); vec3 c = al*li*GAIN*mix(vec3(1.,.74,.56), vec3(1.), smoothstep(0.,.35,mu)); c = c*(1.-.35*f) + HAZE*f*smoothstep(-.12,.5,mu) + em;',
    '  put(c, hl, disc());',
    '}',
    '#endif',
    '#ifdef SATURN',
    // B: halka kesiti (x: yarıçap; r: parlaklık, g: örtücülük). S.xy = sin/cos açıklık
    'vec2 band(float p, float w){ return textureLod(B, vec2((p-1.20)/1.12, .5), max(0., log2(w*1024./1.12))).rg*step(1.20,p)*step(p,2.32); }',
    'uniform vec2 rot;',
    'void main(){',
    '  const float ob = .915; vec2 d = vec2(d.x*rot.x+d.y*rot.y, d.y*rot.x-d.x*rot.y); vec2 p = vec2(d.x, d.y/ob); geo(p); vec3 Q = vec3(0., S.y, S.x);',
    '  float ln = dot(L,Q); vec3 c = vec3(0.); if (r < 1.+px) {',
    '  vec3 al = T(A, uv); al *= al; al *= .97+.06*grain(vec2(1.,7.)); vec3 em = vec3(0.); for (int i = 0; i < HN; i++) if (hit(i)) scar(i, al, em);',
    '  float li = pow(clamp((mu+.03)/1.03,0.,1.), .95)*mix(.58, 1., pow(nv,.5));',
    '  float k = -dot(N,Q)/ln; vec3 P = N+L*k; float rs = length(P);',
    '  float op = k > 0. ? band(rs, .02).g : 0.; li *= 1.-.80*op;',                                       // halkaların gezegene düşen gölgesi
    '  c = al*li*1.18*mix(vec3(1.,.76,.55), vec3(1.), smoothstep(0.,.35,mu)); float f = pow(1.-nv,3.); c = c*(1.-.35*f) + vec3(.50,.44,.34)*f*smoothstep(-.1,.5,mu)*.10 + em;',
    '  c += al*vec3(1.,.92,.8)*.006*smoothstep(.25,-.2,mu)*pow(abs(dot(N,Q)),.6)*nv;',                      // halkalardan geceye seken ışık
    '  }',
    '  float a = disc();',
    '  vec3 g = vec3(d, -d.y*S.y/S.x); float rr = length(g), fw = px*sqrt(1.+pow(g.y/S.x/max(rr,.1),2.)/S.x*.25); vec2 v = band(rr, fw*1.6);',
    '  float b = dot(g,L), ds = sqrt(max(rr*rr-b*b,0.)); float sh = b < 0. ? smoothstep(.955,1.03,ds) : 1.;', // gezegenin halkalara düşen gölgesi
    '  float ph = .80+.35*pow(max(dot(normalize(g),L),0.),2.); vec3 rc = mix(vec3(.62,.52,.41), vec3(.93,.86,.76), v.r)*v.r*v.r*.62*sh*ph*(ln > 0. ? 1. : .28) + vec3(.004);',
    '  float ra = v.g*(g.z > 0. ? 1. : 1.-a); rc = tone(rc*veil()); vec3 pc = tone(max(c,0.)*veil())*a;',
    '  o = vec4(dit(mix(pc, rc, ra)), a+(1.-a)*ra)*vis; if (a+ra < .002) o = vec4(0.);',
    '}',
    '#endif'].join('\n') + '\n';
  function body(def, sade) { return BODY.replace(HEAD, HEAD + (def + (sade ? ';LITE' : '')).split(';').map(function (x) { return '#define ' + x + '\n'; }).join('')); }

  /* ---------- Gezegenler ----------
     x: ekran genişliğine, r: kısa kenara oranla; l: ışığın yönü; lat/lon: görüş merkezi; hz: derece/sn */
  var P = {
    earth:   { def: 'EARTH', tex: [['earth', 3], ['cloud', 1], ['earthx', 1]], x: 0.80, y: 0.40, r: 0.29, l: [0.80, 0.30, 0.40], lat: 14, lon: -30, roll: 12, hz: 0.2, ext: 1.15, expo: 1.05 },
    moon:    { def: 'MOON', tex: [['moon', 1]], x: 0.13, y: 0.47, r: 0.25, l: [0.86, 0.26, 0.24], lat: 6, lon: 8, roll: -14, hz: 0.12, ext: 1.02, expo: 0.95 },
    mars:    { def: 'MARS', tex: [['mars', 3], ['marsx', 1]], x: 0.93, y: 0.50, r: 0.46, l: [-0.74, 0.40, 0.34], lat: 8, lon: -72, roll: 20, hz: 0.28, ext: 1.12, expo: 0.92 },
    jupiter: { def: 'GAS;GAIN 1.02;HAZE vec3(.16,.15,.14)*.5', tex: [['jupiter', 3]], x: 0.05, y: 0.50, r: 0.60, l: [0.80, 0.26, 0.40], lat: -8, lon: 40, roll: -7, hz: 0.75, ext: 1.12, expo: 0.92 },
    saturn:  { def: 'SATURN', tex: [['saturn', 3, 1]], x: 0.80, y: 0.47, r: 0.215, l: [-0.60, 0.36, 0.56], lat: 17, lon: 0, roll: 17, hz: 0.6, ext: 2.36, expo: 1.0, open: 17 },
    neptune: { def: 'GAS;PLAIN;GAIN 1.25;HAZE vec3(.10,.24,.42)*.55', tex: [['neptune', 3, 1]], x: 0.15, y: 0.48, r: 0.24, l: [0.84, 0.34, -0.16], lat: -20, lon: 60, roll: 24, hz: 0.5, ext: 1.12, expo: 0.95 }
  };
  var ROUTE = ['earth', 'moon', 'mars', 'jupiter', 'saturn', 'neptune'];
  // kısa sayfalarda durak sayısı azalır
  var SHORT = { 1: ['earth'], 2: ['earth', 'saturn'], 3: ['earth', 'moon', 'saturn'], 4: ['earth', 'moon', 'jupiter', 'saturn'], 5: ['earth', 'moon', 'mars', 'jupiter', 'saturn'], 6: ROUTE };

  function build(gl, vs, fs) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (d) {
      var s = gl.createShader(d[0]); gl.shaderSource(s, d[1]); gl.compileShader(s); gl.attachShader(p, s);
    });
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    return { p: p, u: null };
  }
  /** Bağlama sonucunu ilk kullanımda okur; tarayıcı bu arada arka planda derleyebilir. */
  function ready(gl, o) {
    if (o.u) return o;
    if (!gl.getProgramParameter(o.p, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error(gl.getProgramInfoLog(o.p) + gl.getAttachedShaders(o.p).map(function (s) { return gl.getShaderInfoLog(s) || ''; }).join('\n'));
    }
    o.u = {};
    var n = gl.getProgramParameter(o.p, gl.ACTIVE_UNIFORMS) || 0;
    for (var i = 0; i < n; i++) { var nm = gl.getActiveUniform(o.p, i).name; o.u[nm] = gl.getUniformLocation(o.p, nm); }
    return o;
  }

  /** Görseli ana iş parçacığını bekletmeden çözer. */
  function image(src) {
    var g = window.CX_DOKU;   // teslim kopyası: dokular js/dokular.js içinde gömülü, istenen boy yoksa öteki kullanılır
    if (g) return new Promise(function (ok, no) { var v = g[src] || g[src + '-s'] || g[src.replace(/-s$/, '')], im = new Image(); if (!v) { no(new Error(src)); return; } im.onload = function () { ok(im); }; im.onerror = function () { no(new Error(src)); }; im.src = v; });
    var url = DIR + src + '.webp' + VER;
    function tag() { return new Promise(function (ok, no) { var im = new Image(); im.decoding = 'async'; im.onload = function () { ok(im); }; im.onerror = function () { no(new Error(src)); }; im.src = url; }); }
    if (!window.createImageBitmap || !window.fetch) return tag();
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(src); return r.blob(); }).then(function (b) {
      return createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    }).catch(tag);
  }

  function rng(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mix(a, b, k) { return a + (b - a) * k; }
  function ease(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
  var RAD = Math.PI / 180;

  /** Kamera ekseninden gezegen eksenine dönüş (eğim + yatıklık), gl için sütun sıralı. */
  function turn(lat, roll) {
    var a = lat * RAD, r = roll * RAD, ca = Math.cos(a), sa = Math.sin(a), cr = Math.cos(r), sr = Math.sin(r);
    return new Float32Array([cr, -sr * ca, sr * sa, sr, cr * ca, -cr * sa, 0, sa, ca]);
  }

  CX.register('cosmos', function () {
    var cv = CX.$('#cosmos');
    if (!cv || !cv.getContext) return;
    var calm = document.body.getAttribute('data-cosmos') === 'calm';   // okuma sayfaları: daha sönük
    var own = (document.body.getAttribute('data-gezegen') || '').split(',').filter(function (k) { return P[k]; });
    var coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
    // tarayıcı yakınlaştırması css pikselini büyütür: masaüstünde gerçek piksele bakılır, yoksa yakınlaştırılmış büyük ekran telefon sanılır
    function oran() { return window.devicePixelRatio || 1; }
    var small = Math.min(window.innerWidth, window.innerHeight) * (coarse ? 1 : oran()) < 700;
    var conn = navigator.connection || {};
    var DUZ = 4, KEY = 'cx_kalite', kal = -1, GUN = 864e5;
    function bildir(n) { // öteki canlandırmalar da bu kademeye uyar (sensor.js, yilbasi-sahne.js, css)
      if (kal === n) return; kal = n; document.documentElement.setAttribute('data-kalite', String(n));
      document.dispatchEvent(new CustomEvent('cx:kalite', { detail: n }));
    }
    CX.kalite = function () { return Math.max(0, kal); };
    var kilit = false;   // bir üst kademe bu cihazda denendi ve takıldı: sonraki ziyaretlerde hemen değil, bir süre sonra yeniden denenir
    function yaz(n, k) { try { localStorage.setItem(KEY, n + '.' + Date.now() + (k ? '.k2' : '.a2')); } catch (e) { /* yoksay */ } }
    function oku() { // son ölçüm üç gün geçerli
      try { var a = (localStorage.getItem(KEY) || '').split('.'), n = parseInt(a[0], 10); if (!(n >= 0 && n <= DUZ && Date.now() - a[1] < 3 * GUN && /^[ak]2$/.test(a[2]))) return -1; kilit = a[2] === 'k2'; return n; } catch (e) { return -1; }
    }
    function plain() { cv.classList.add('plain', 'on'); bildir(DUZ); }
    var kayit = oku();
    if (conn.saveData || kayit === DUZ) { plain(); return; }

    function boot() {
      var gl = null;
      try { gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'default' }); } catch (e) { gl = null; }
      if (!gl) { plain(); return; }
      // ekran kartı yoksa çizimi işlemci yapar: sayfanın tamamı ağırlaşır, düz görsele geç
      var dbg = gl.getExtension('WEBGL_debug_renderer_info'), ad = String(gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
      if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(ad)) { kapat(gl); plain(); return; }
      image('milky' + (small ? '-s' : '')).then(function (im) {
        CX.safe('cosmos', function () { run(gl, im); })();
        if (!CX.cosmos) plain();
      }).catch(function (e) { if (window.console) console.warn('[CX:cosmos]', e); plain(); });
    }

    /** WebGL'i bırakır; aynı yere boş bir tuval koyar. */
    function kapat(gl) {
      var eski = cv, x = gl.getExtension('WEBGL_lose_context'); cv = eski.cloneNode(false); cv.classList.remove('on');
      eski.parentNode.insertBefore(cv, eski); void cv.offsetWidth; eski.removeAttribute('id'); eski.id = 'cosmos-eski'; eski.classList.remove('on');
      setTimeout(function () { eski.remove(); if (x) x.loseContext(); }, 1500);
    }

    function run(gl, wayImg) {
      var aniso = null, par = null;
      // büyük dokular: geniş ekran, yeterli bellek ve hızlı bağlantı
      var rich = !small && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096 && !(navigator.deviceMemory && navigator.deviceMemory < 4) && !/2g|3g/.test(conn.effectiveType || '');
      var sky, star, way, noi, blank, quad, stars, motes, lost = false, gen = 0;
      var NS = small ? 4200 : 9000, NM = small ? 26 : 60;
      var life = null, alive = false, view = null;      // canlı ayrıntılar (cosmos-life.js)
      var ince = null, inceVar = 0;                     // bulutların ince dokusu
      var nano = null;                                  // tıklanınca yayılan plaka dalgası (cosmos-nano.js)
      var yenile = null;                                // gezegenin baştan oluşması (cosmos-yenile.js)
      var gezPerde = 1;                                 // gezegenlere ek kısma ve sütun kenarında bitiş: telefon kapağında 0, başka her yerde 1
      var sahne = { perde: 1, isik: [] }, yer = null;   // dış denetim: metin perdesi, ek ışıklar; Dünya'nın son yeri
      var NONE = new Float32Array(12), B = {}, moonlet = { def: 'GAS;PLAIN;GAIN 1.1;HAZE vec3(0.)', tex: [['europa', 3, 1]] };

      function texture(img, ch, o) {
        var t = gl.createTexture(), f = ch === 1 ? gl.RED : gl.RGB; o = o || {};
        gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        if (o.w) gl.texImage2D(gl.TEXTURE_2D, 0, ch === 1 ? gl.R8 : gl.RGB8, o.w, o.h, 0, f, gl.UNSIGNED_BYTE, img);
        else gl.texImage2D(gl.TEXTURE_2D, 0, ch === 1 ? gl.R8 : gl.RGB8, f, gl.UNSIGNED_BYTE, img);
        if (!o.flat) gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.flat ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.clamp ? gl.CLAMP_TO_EDGE : gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, o.tile ? gl.REPEAT : gl.CLAMP_TO_EDGE);
        if (aniso && !o.flat && !o.tile) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, small ? 2 : 4);
        return t;
      }

      /** Satürn halkalarının kesiti: C, B, Cassini boşluğu, A ve Encke aralığı. */
      function rings() {
        var n = 1024, d = new Uint8Array(n * 3), r = rng(4242), w = [], i, k;
        for (k = 0; k < 6; k++) { w[k] = []; for (i = 0; i < 1100; i++) w[k][i] = r(); }
        function ns(x, f, k) { x *= f; var j = x | 0, u = x - j; u = u * u * (3 - 2 * u); return mix(w[k][j % 1100], w[k][(j + 1) % 1100], u); }
        for (i = 0; i < n; i++) {
          var p = 1.20 + 1.12 * i / (n - 1), x = i / n, f = ns(x, 60, 0) * 0.4 + ns(x, 170, 1) * 0.35 + ns(x, 420, 2) * 0.25, b = 0, o = 0;
          if (p > 1.235 && p < 1.525) { b = 0.30 + 0.24 * f + 0.10 * (p - 1.235) / 0.29; o = 0.10 + 0.24 * f; }
          else if (p >= 1.525 && p < 1.95) { k = (p - 1.525) / 0.425; b = 0.70 + 0.34 * f + 0.10 * k; o = 0.78 + 0.26 * f + (k > 0.35 ? 0.1 : -0.12); }
          else if (p >= 1.95 && p < 2.027) { b = 0.24 + 0.12 * f; o = 0.05 + 0.10 * f; }
          else if (p >= 2.027 && p < 2.269) { b = 0.72 + 0.20 * f; o = 0.70 + 0.18 * f; if (Math.abs(p - 2.214) < 0.0035) { b = 0.1; o = 0.05; } }
          else if (Math.abs(p - 2.306) < 0.003) { b = 0.5; o = 0.16; }
          d[i * 3] = clamp(b, 0, 1) * 255; d[i * 3 + 1] = clamp(o, 0, 1) * 255;
        }
        return texture(d, 3, { w: n, h: 1, clamp: true });
      }

      function setup() {
        gen++; B = {}; ince = null; inceVar = 0;
        aniso = gl.getExtension('EXT_texture_filter_anisotropic'); par = gl.getExtension('KHR_parallel_shader_compile');
        sky = build(gl, SKY_V, SKY_F); star = build(gl, STAR_V, STAR_F);
        quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        way = texture(wayImg, 3, { flat: true });
        var r = rng(90210), i, nd = new Uint8Array(65536);
        for (i = 0; i < 65536; i++) nd[i] = r() * 255;
        noi = texture(nd, 1, { w: 256, h: 256, tile: true });
        blank = texture(new Uint8Array(4), 1, { w: 2, h: 2, flat: true });
        // yıldızlar galaksi düzlemine yığılır; renkleri gerçekteki gibi soluk mavi-beyaz ile sıcak beyaz arası
        var d = new Float32Array((NS + NM) * 8);
        for (i = 0; i < NS + NM; i++) {
          var o = i * 8, near = i >= NS, m = Math.pow(r(), 9), big = i < NS * 0.0035;
          var l = r() * Math.PI * 2, b = r() < 0.62 ? (r() + r() + r() - 1.5) * 0.36 : Math.asin(r() * 2 - 1), h = r();
          var c = h < 0.30 ? [0.74, 0.84, 1] : h < 0.68 ? [0.95, 0.97, 1] : h < 0.90 ? [1, 0.94, 0.84] : [1, 0.85, 0.70];
          if (near) { d[o] = r(); d[o + 1] = r(); d[o + 2] = 0.35 + r() * 0.75; d[o + 3] = 2 + r() * 1.6; }
          else { d[o] = Math.cos(b) * Math.cos(l); d[o + 1] = Math.cos(b) * Math.sin(l); d[o + 2] = Math.sin(b); d[o + 3] = big ? 10 + r() * 9 : 2.6 + m * 2.4; }
          d[o + 4] = c[0]; d[o + 5] = c[1]; d[o + 6] = c[2]; d[o + 7] = near ? 0.20 + r() * 0.22 : big ? 0.75 + r() * 0.25 : 0.24 + 0.74 * Math.pow(r(), 3) + m * 0.2;
        }
        stars = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, stars); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
      }

      /* ---------- Gezegen yükleme: sırası yaklaşınca, kaydırma durulunca ---------- */
      var queue = [], busyUp = false;
      function pump() {
        if (busyUp || !queue.length || lost) return;
        if (performance.now() - active < 180 && queue[0].wait++ < 12) { setTimeout(pump, 90); return; }   // kaydırma sürerken takılma yaratma
        busyUp = true; var j = queue.shift();
        (window.requestIdleCallback || function (f) { setTimeout(f, 16); })(CX.safe('cosmos-up', function () {
          busyUp = false; if (j.gen === gen && !lost) j.run(); pump();
        }), { timeout: 400 });
      }
      function load(k, big) {
        var p = k === 'europa' ? moonlet : P[k], b = B[k];
        if (!b) b = B[k] = { t: [], big: null, vis: 0, def: p.def, sade: level >= SADE, prog: build(gl, BODY_V, body(p.def, level >= SADE)), yeni: null, ok: false };
        if (b.big !== null && (b.big || !big)) return;
        b.big = !!big; var g = gen, got = [];
        Promise.all(p.tex.map(function (x) { return image(x[0] + (x[2] || big ? '' : '-s')); })).then(function (im) {
          im.forEach(function (one, i) {
            queue.push({ gen: g, wait: 0, run: function () {
              got[i] = texture(one, p.tex[i][1]); if (one.close) one.close();
              if (i < im.length - 1) return;
              var old = b.t; b.t = got; b.ok = true; old.forEach(function (t) { gl.deleteTexture(t); });
              if (k === 'saturn') b.t[1] = rings();
              still();
            } });
          });
          pump();
        }).catch(function (e) { if (window.console) console.warn('[CX:cosmos]', k, e); });
      }

      /** Dünya'nın yakın plan ayrıntısı: bulut dokusu herkese; 8K arazi kabartması ve şehir ışıkları yalnızca güçlü bilgisayara, parça parça. */
      function ayrinti(b) {
        var g = gen;
        if (!b.ince) {
          b.ince = true;
          image('cloud-ince').then(function (im) { queue.push({ gen: g, wait: 0, run: function () { ince = texture(im, 1, { tile: true }); if (im.close) im.close(); still(); } }); pump(); }).catch(function () { /* ayrıntısız sürer */ });
        }
        if (b.ek || !b.big || level > 1 || !rich || coarse || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 8192 || (navigator.deviceMemory && navigator.deviceMemory < 8)) return;
        b.ek = []; b.zen = 0; var hepsi = [], kalan = 16;
        ['det', 'isik'].forEach(function (ad, k) {
          var t = hepsi[k] = gl.createTexture(), P2 = [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]];
          gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 14, gl.R8, 8192, 4096); P2.forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });
          if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        });
        (function sira(i) {   // tek tek iner ve yüklenir: kaydırırken takılma olmaz
          if (i >= 16 || g !== gen || lost) return;
          var k = i >> 3, n = i & 7;
          image('earth-' + (k ? 'isik' : 'det') + '-' + n).then(function (im) {
            queue.push({ gen: g, wait: 0, run: function () {
              gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, hepsi[k]); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
              gl.texSubImage2D(gl.TEXTURE_2D, 0, (n & 3) * 2048, (n >> 2) * 2048, gl.RED, gl.UNSIGNED_BYTE, im); if (im.close) im.close();
              if (n === 7) gl.generateMipmap(gl.TEXTURE_2D);
              if (!--kalan) { b.ek = hepsi; still(); }
              sira(i + 1);
            } }); pump();
          }).catch(function () { hepsi.forEach(function (t) { gl.deleteTexture(t); }); });
        })(0);
      }

      /* ---------- Kalite kademeleri ---------- */
      var LV = [1, 0.8, 0.62, 0.48], SADE = 2, level = 0, tavan = 0;
      if (kayit >= 0) { level = kayit; if (kilit) tavan = kayit; }
      else if ((navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)) level = 2;
      /** Tam çözünürlükte bir karesi c0 ms süren cihaza uygun kademe. */
      function sec(c0) {
        for (var n = 0; n < LV.length; n++) if (c0 * LV[n] * LV[n] * (n >= SADE ? 0.6 : 1) <= (n === LV.length - 1 ? 19 : 8.5)) return n;
        return DUZ;
      }
      var W = 0, H = 0, dpr = 1, frozen = false, fizik = 0, sonOran = 0, birim = 1;
      function resize() {
        W = window.innerWidth; H = cv.clientHeight || window.innerHeight;
        sonOran = oran(); fizik = W * sonOran;
        // masaüstünde sınır toplam piksele bakar: sayfa yakınlaşınca (oran büyür, W küçülür) çizim aynı netlikte kalır
        dpr = Math.min(sonOran, Math.max(small ? 2 : 1.5, coarse ? 0 : Math.sqrt(3.3e6 / (W * H)))) * LV[Math.min(level, LV.length - 1)];
        // çok büyük ekranlarda piksel sayısını sınırla (yaklaşık 3,6 milyon)
        dpr = Math.min(dpr, Math.sqrt(3.6e6 / (W * H)));
        // yıldız, nano plaka ve parçacık ölçüsü: gezegenler gibi ekrana göre sabit kalır, yakınlaştırınca irileşmez (olağan ekranda 1)
        birim = coarse ? 1 : clamp(Math.max(H * sonOran / 1047, Math.min(sonOran, 1.25)), 0.8, 2) / sonOran;
        var cw = Math.max(2, Math.round(W * dpr)), ch = Math.max(2, Math.round(H * dpr));
        if (cv.width === cw && cv.height === ch) return;        // boy aynıysa tuvale dokunma: dokunmak içini siler
        cv.width = cw; cv.height = ch;
        gl.viewport(0, 0, cv.width, cv.height);
      }

      /* ---------- Durum ---------- */
      var T = 40, last = 0, born = 0, raf = 0, active = 0, route = ['earth'], S = 1;
      var mx = 0, my = 0, lx = 0, ly = 0, sy = window.scrollY, ssy = sy, scrollMax = 1, kapak = null, rotaOran = 0, yapis = 0, kay = 0, kayP = 0;   // kay, kayP: yakınlaştırınca sayfa uzayıp kısalsa da gezegen ve gökyüzü yerinde kalsın diye eklenen pay
      function measure() {
        scrollMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        var kp = CX.$('.pf-kapak'), kr = kp && kp.getBoundingClientRect();   // ana sayfa kapağı: Dünya'nın ufku buradan doğar
        kapak = kr ? { top: kr.top + window.scrollY + 64, h: kr.height - 64 } : null;
        var U = scrollMax / Math.max(1, H), n = clamp(Math.round(U / (coarse ? 2.2 : 1.6)), 1, 6);
        // yakınlaştırırken durak sayısı değişmesin: yoksa ekrandaki gezegen birden başkasına döner
        var ara = U / route.length, sabit = rotaOran && rotaOran !== oran() && ara > 0.6 && ara < 5;
        if (!sabit) { route = own.length ? own.slice(0, Math.max(1, n)) : SHORT[n]; rotaOran = oran(); }
        S = Math.max(sabit ? 0.6 : 1.1, U / route.length);        // iki durak arası (ekran boyu cinsinden)
      }

      /** Gezegenin o anki yeri. w: durağa uzaklık (-1 alttan giriyor, 0 tam karşıda, 1 üstten çıkıyor). */
      function pose(k, i, u) {
        var p = P[k], w = (u - i * S) / S, wide = W > H * 1.05, m = wide ? H : Math.min(H * 0.72, W * 1.15);
        var a = { k: k, w: w, R: p.r * m * Math.exp(w * 0.16), l: p.l, lat: p.lat, lon: p.lon, roll: p.roll };
        a.x = (wide ? p.x : 0.5 + (p.x - 0.5) * 1.05) * W + (p.x > 0.5 ? 1 : -1) * w * w * W * 0.03;
        a.y = H * (p.y - w * (wide ? 1.12 : 1.0));
        if (own.length && (p.x > 0.5) !== (i % 2 === 0)) {        // alt sayfalarda ilk durak hep sağda, başlığın karşısında
          a.x = W - a.x; a.l = [-p.l[0], p.l[1], p.l[2]]; a.roll = -p.roll;
        }
        if (k === 'earth' && i === 0) {
          // açılış: alttan yükselen dev gece ufku; kaydırdıkça Dünya'dan uzaklaşılır
          var e = ease(w / 0.62), R0 = Math.max(H * 1.02, W * (wide ? 0.68 : 1.25)), top = wide ? 0.60 : 0.66;
          a.R = Math.exp(mix(Math.log(R0), Math.log(p.r * m), e));
          a.x = mix(W * (wide ? 0.63 : 0.56), W * (wide ? p.x : 0.70), e);
          a.y = mix(H * top + R0, H * p.y, e) - Math.max(0, w - 0.34) * Math.max(0, w - 0.34) * H * 2.0;
          a.l = norm([mix(0.34, p.l[0], e), mix(0.44, p.l[1], e), mix(-0.83, p.l[2], ease(w / 0.8))]);
          if (kapak && wide) a.l = norm([mix(0.33, p.l[0], e), mix(0.49, p.l[1], e), mix(-0.78, p.l[2], ease(w / 0.8))]);   // geniş ekran: ufuk altta kalır, üstü açık gökyüzü
          else if (kapak) {
            R0 = W * 1.55; top = kapak.top + kapak.h * 0.42;
            a.R = Math.exp(mix(Math.log(R0), Math.log(p.r * m), e)); a.x = mix(W * 0.72, W * 0.70, e);
            a.y = mix(top + R0, H * p.y, e) - Math.max(0, w - 0.34) * Math.max(0, w - 0.34) * H * 2.0;
            a.l = norm([mix(0.30, p.l[0], e), mix(0.60, p.l[1], e), mix(-0.64, p.l[2], ease(w / 0.8))]);
          }
          a.lat = mix(-13, p.lat, e); a.lon = mix(43, p.lon, e); a.roll = mix(-6, p.roll, e);
        }
        a.l = norm(a.l);
        return a;
      }

      function basis(l, b, roll) {
        l *= RAD; b *= RAD; roll *= RAD;
        var cl = Math.cos(l), sl = Math.sin(l), cb = Math.cos(b), sb = Math.sin(b), c = Math.cos(roll), s = Math.sin(roll);
        var f = [cb * cl, cb * sl, sb], r = [sl, -cl, 0], n = [-sb * cl, -sb * sl, cb];
        return { f: f, x: [0, 1, 2].map(function (i) { return r[i] * c + n[i] * s; }), y: [0, 1, 2].map(function (i) { return n[i] * c - r[i] * s; }) };
      }

      function useQuad() {
        gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.disableVertexAttribArray(1);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
      }
      function sampler(o, n, unit, t) { if (o.u[n]) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t || blank); gl.uniform1i(o.u[n], unit); } }

      /** Canlı ayrıntılardan biri hata verirse yalnızca onlar susar, sahne sürer. */
      function living(fn, a, b, c) {
        if (!life || !alive) return;
        try { life[fn](a, b, c); } catch (err) { life = null; if (window.console) console.warn('[CX:cosmos-life]', err); }
        useQuad();
      }

      /** Kademe değişince gezegenin sadesi ya da tamı arka planda derlenir, hazır olunca yer değiştirir. */
      function uyarla(b) {
        var s = level >= SADE;
        if (b.yeni) { if (!par || gl.getProgramParameter(b.yeni.p, par.COMPLETION_STATUS_KHR)) { gl.deleteProgram(b.prog.p); b.prog = b.yeni; b.yeni = null; } }
        else if (b.sade !== s) { b.sade = s; b.yeni = build(gl, BODY_V, body(b.def, s)); }
      }
      function paint(b, p, a, sc, extra, e) {
        uyarla(b);
        var o = ready(gl, b.prog), u = o.u;
        gl.useProgram(o.p);
        sampler(o, 'A', 1, b.t[0]); sampler(o, 'B', 2, b.t[1]); sampler(o, 'C', 3, b.t[2]); sampler(o, 'noi', 4, noi);
        if (u.zen) { sampler(o, 'det', 5, b.ek && b.ek[0]); sampler(o, 'isik', 6, b.ek && b.ek[1]); sampler(o, 'ince', 7, ince); gl.uniform2f(u.zen, b.zen || 0, inceVar); }
        gl.uniform3f(u.at, a.x, a.y, a.R); gl.uniform2f(u.res2, W, H); gl.uniform2f(u.res, cv.width, cv.height); gl.uniform1f(u.ext, p.ext || 1.02);
        gl.uniform1f(u.px, 1 / (a.R * dpr)); a.spin = a.lon / 360 - ((T * (p.hz || 0)) % 360) / 360; gl.uniform1f(u.spin, a.spin); gl.uniform1f(u.t, T);
        gl.uniform1f(u.vis, b.vis * e); gl.uniform1f(u.expo, (p.expo || 1) * (calm ? 0.55 : 1));
        gl.uniform3f(u.L, a.l[0], a.l[1], a.l[2]); gl.uniformMatrix3fv(u.M, false, turn(a.lat, a.roll));
        gl.uniform4f(u.scr, sc[0], sc[1], Math.min(0.84, sc[2] * (1 + 0.28 * gezPerde)), sc[3]); gl.uniform1f(u.yan, gezPerde);   // gezegen gökyüzünden parlak: metnin arkasında, sütunun kenarına kadar daha çok kısılır
        if (u.S) gl.uniform4f(u.S, extra[0], extra[1], extra[2], extra[3]);
        if (u['Q[0]']) lamps(u, a);
        if (u['H[0]']) { if (a.k && life && alive && !(yenile && yenile.k === a.k)) living('mark', a, u, e);   // dağılmış gezegene göktaşı düşmez
           else { gl.uniform4fv(u['H[0]'], NONE); if (u['Z[0]']) gl.uniform4fv(u['Z[0]'], NONE); } }
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      /** Dışarıdan verilen ışıklar (CX.cosmos.sahne.isik): ekran konumu Dünya'nın eksenine çevrilir. */
      var Q4 = new Float32Array(16), Q3 = new Float32Array(12);
      function lamps(u, a) {
        Q4.fill(0);
        sahne.isik.slice(0, 4).forEach(function (l, i) {
          var x = (l.x - a.x) / a.R, y = -(l.y - a.y) / a.R, r2 = x * x + y * y;
          Q4.set([x, y, Math.sqrt(Math.max(0, 1 - r2)) + (l.h || 0.05), l.r / a.R], i * 4); Q3.set(l.c, i * 3);
        });
        gl.uniform4fv(u['Q[0]'], Q4); gl.uniform3fv(u['Qc[0]'], Q3);
      }

      function draw(now, dt) {
        var e = CX.reduced || !dt ? 1 : ease((now - born) / 1800), u = ssy / H, prog = clamp(ssy / scrollMax + kayP, 0, 1), wide = W >= 1100;
        var hero = 1 - ease(u / 0.8), end = ease((prog - 0.80) / 0.20) * (scrollMax > H ? 1 : 0), box = Math.min(W, 1200);
        // metin sütunu: [merkez, yarı genişlik, kısma, üst sınır (alttan oran, 0: hep)]
        var sc = wide ? [mix(0.5, 0.5 - box * 0.24 / W, hero), mix(box * 0.48, box * 0.31, hero) / W, mix(0.66, 0.74, hero), 0] : [0.5, 0.8, 0.68, 0];
        if (calm && wide) sc = [0.5, 400 / W, 0.74, 0];             // okuma sütunu ortada: arkası iyice kararır
        if (kapak) { sc[0] = 0.5; sc[1] = wide ? box * 0.48 / W : mix(sc[1], 0.8, hero); sc[2] = mix(sc[2], wide ? 0.74 : 0.62, hero); sc[3] = Math.max(0.001, 1 - (kapak.top + kapak.h - ssy) / H + (wide ? 0.08 : 0)); }   // kapak olduğu gibi kalır, altı kısılır
        sc[2] *= sahne.perde; gezPerde = kapak && !wide ? 1 - hero : 1;

        u += kay * S;
        /* gökyüzü: girişte Samanyolu'nun Kartal kolu, sonda galaksi merkezi */
        var j = Math.sin(prog * Math.PI), q = ease(prog);
        var C = basis(mix(24, 2, q) + 46 * j - lx * 1.6 + T * 0.03, mix(-9, -2, q) - 9 * j + ly * 1.2, mix(-38, 24, q) + 26 * j);
        var tf = Math.tan((W > H ? 33 : 38) * RAD), ax = tf * W / H;
        var X = C.x.map(function (v) { return v * ax; }), Y = C.y.map(function (v) { return v * tf; });
        gl.disable(gl.BLEND); useQuad(); ready(gl, sky); gl.useProgram(sky.p);
        sampler(sky, 'way', 0, way); sampler(sky, 'noi', 4, noi);
        gl.uniform3fv(sky.u.F, C.f); gl.uniform3fv(sky.u.X, X); gl.uniform3fv(sky.u.Y, Y); gl.uniform2f(sky.u.res, cv.width, cv.height);
        gl.uniform1f(sky.u.expo, (calm ? 0.17 : 0.29 + 0.09 * end) * e); gl.uniform4f(sky.u.scr, sc[0], sc[1], sc[2] * 1.05, sc[3]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        ready(gl, star); gl.useProgram(star.p); gl.bindBuffer(gl.ARRAY_BUFFER, stars);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
        gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
        gl.uniform3fv(star.u.F, C.f); gl.uniform3fv(star.u.X, C.x); gl.uniform3fv(star.u.Y, C.y); gl.uniform2f(star.u.inv, 1 / ax, 1 / tf);
        gl.uniform2f(star.u.off, -lx * 0.02 + T * 0.0012, u * 0.34); gl.uniform1f(star.u.t, T); gl.uniform1f(star.u.px, dpr * birim);
        gl.uniform4f(star.u.scr, sc[0], sc[1], sc[2], 0);
        gl.uniform1f(star.u.gain, (calm ? 0.55 : 0.92) * e); gl.uniform1f(star.u.s, 0); gl.drawArrays(gl.POINTS, 0, level > 2 ? NS * 0.6 | 0 : NS);
        gl.uniform1f(star.u.s, 1); gl.drawArrays(gl.POINTS, NS, NM);

        alive = !!dt && level < SADE;
        view = { F: C.f, X: C.x, Y: C.y, ax: ax, tf: tf, sc: sc, u: u, prog: prog, W: W, H: H, dpr: dpr, birim: birim, e: e, calm: calm, small: small, level: level, rush: Math.abs(sy - ssy) / H, age: (now - born) / 1000 };
        living('begin', view, dt);

        /* gezegenler: uzaktaki önce */
        var list = route.map(function (k, i) { return pose(k, i, u); });
        useQuad();
        yer = null; var gorunen = [];
        list.forEach(function (a, i) {
          var p = P[a.k], b = B[a.k];
          // doku boyu hızı az etkiler: geniş ekranda orta kademe de büyük görselleri alır; güçlü telefonda yalnızca Dünya
          var buyuk = rich ? level <= SADE : a.k === 'earth' && level === 0 && navigator.deviceMemory >= 8 && !conn.saveData && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096;
          if (Math.abs(a.w) < 1.75 && (i === 0 || now - born > 1500)) load(a.k, buyuk && (i > 0 || (b && b.ok && now - born > 2500)));
          if (!b || !b.ok) return;
          if (a.k === 'earth') { if (now - born > 2500) ayrinti(b); if (ince) inceVar = dt ? Math.min(1, inceVar + dt * 0.8) : 1; if (b.ek && b.ek.length) b.zen = dt ? Math.min(1, b.zen + dt * 0.6) : 1; }
          var ext = a.R * (p.ext || 1);
          if (a.y + ext < 0 || a.y - ext > H || a.x + ext < 0 || a.x - ext > W) { return; }
          b.vis = dt ? Math.min(1, b.vis + dt * 1.1) : 1;
          var near = 0.3 + a.R / H; a.x -= lx * 12 * near; a.y -= ly * 9 * near - Math.sin(T * 0.13 + i * 2) * 3;
          var ex = [0, 0, 0, 0], v = ease(b.vis) * e, yn = !!dt && !!yenile && yenile.k === a.k;
          if (yn) yenile.once();
          if (b.vis > 0.5) gorunen.push(a);
          if (a.k === 'earth') yer = { x: a.x, y: a.y, R: a.R, v: v };
          if (a.k === 'saturn') {
            var o = Math.sin(p.open * RAD), c = Math.cos(p.open * RAD), r = a.roll * RAD, cr = Math.cos(r), sr = Math.sin(r), l = a.l;
            ex = [o, c, 0, 0];
            // halka düzlemi yatay kalsın diye ekran döndürülür: ışık da aynı açıyla döner
            saturn(b, p, a, sc, ex, v, [l[0] * cr + l[1] * sr, -l[0] * sr + l[1] * cr, l[2]], r); if (yn) kur(a, now, v, sc); return;
          }
          var mo = null;
          if (a.k === 'jupiter') {
            load('europa');
            // Europa: gezegenin önünden ağır ağır geçer, gölgesi bulutlara düşer
            var th = -0.55 + a.w * 0.5 + Math.sin(T * 0.012) * 0.45, d = 1.75, m = [Math.sin(th + 0.95) * d, 0.10 + 0.05 * Math.sin(T * 0.02), Math.cos(th + 0.95) * d];
            ex = [m[0], m[1], m[2], 0.058]; mo = m;
          }
          paint(b, p, a, sc, ex, v); if (yn) kur(a, now, v, sc); else living('over', a);
          if (mo && B.europa && B.europa.ok) {
            B.europa.vis = b.vis;
            paint(B.europa, { hz: 0.4, ext: 1.05, expo: 0.95 }, { x: a.x + mo[0] * a.R, y: a.y - mo[1] * a.R, R: a.R * 0.058, l: a.l, lat: 0, lon: 30, roll: 0 }, sc, [0, 0, 0, 0], v);
          }
        });
        living('front');
        if (yenile && dt) yenile.sira(now, gorunen, view, level < 3 && !dene && (level <= tavan || settled || now - born > 45000) && now > zorla && now - kaydi > 900 && e === 1 && !(life && life.busy) && !(nano && nano.mesgul));
        sonGez = gorunen;
        if (nano && dt) try { nano.ciz(view, yenile && yenile.mesgul ? gorunen.filter(function (a) { return a.k !== yenile.k; }) : gorunen); } catch (err) { nano = null; if (window.console) console.warn('[CX:cosmos-nano]', err); }
      }
      /** Ayrı dokuya çizilmiş gezegeni plakalar ve parçacıklarla sahneye işler; hata olursa yalnızca bu efekt susar. */
      function kur(a, now, v, sc) {
        try { yenile.sonra(a, view, now, v * (calm ? 0.6 : 1), [sc[0], sc[1], Math.min(0.84, sc[2] * (1 + 0.28 * gezPerde)), sc[3], gezPerde]); }
        catch (err) { yenile.iptal(); yenile = null; if (window.console) console.warn('[CX:cosmos-yenile]', err); }
        useQuad();
      }
      var sonGez = [], kaydi = 0;   // görünen gezegenler, son kaydırma anı
      function saturn(b, p, a, sc, ex, v, l, r) {
        var o = ready(gl, b.prog); gl.useProgram(o.p);
        if (o.u.rot) gl.uniform2f(o.u.rot, Math.cos(r), Math.sin(r));
        var s = { k: a.k, x: a.x, y: a.y, R: a.R, l: l, lat: p.open, lon: a.lon, roll: 0, c: Math.cos(r), s: Math.sin(r), ob: 0.915, open: ex };
        paint(b, p, s, sc, ex, v); if (!(yenile && yenile.k === a.k)) living('over', s);
      }

      /* ---------- Döngü ---------- */
      var gaps = [], sum = 0, prev = 0, avg0 = 0, lev0 = 0, settled = false, agir = false, sinav = 0, sonra = 0, enIyi = 1e9, suc = 0, dene = null, yine = kilit ? 75000 : 1e12, takildi = 0, sus = 0;
      /** Kademe düşünce ya da takılınca: bir sonraki yükselme denemesi giderek daha geç, en çok üç kez. */
      function ertele(now) { yine = ++takildi > 3 ? 1e12 : now - born + 30000 * takildi; }
      function dur(now) { settled = true; ertele(now); }
      /** gap: iki tarayıcı karesi arası (ms). Yaklaşık bir saniyelik pencere yavaşsa, yavaşlığı ölçüsünde kademe düşer. */
      function judge(gap, now) {
        if (settled && now - born > yine) { settled = false; avg0 = suc = 0; }   // yavaşlık geçmiş olabilir: bir süre sonra yeniden bakılır
        if (settled || (!sinav && now - born < 4000)) return;
        if (gap > 1500) { gaps.length = sum = 0; return; }      // uyku, sekme değişimi
        gaps.push(gap); sum += gap;
        if (sum < 1000 || gaps.length < 8) return;
        gaps.sort(function (a, b) { return a - b; });           // tek tük takılmalar sayılmaz: en yavaş onda biri at
        var n = Math.ceil(gaps.length * 0.9), avg = 0, i; for (i = 0; i < n; i++) avg += gaps[i] / n;
        gaps.length = sum = 0;
        if (dene) {                                             // üst kademe deneniyor: akıcıysa kalır, değilse geri dönülür
          if (dene.iyi < 0) { dene.iyi = 0; return; }           // ilk saniye sayılmaz: tuval büyürken bir iki kare hep takılır
          if (avg > 20.5) {
            if (++dene.kotu < 2 && avg < 60) return;              // tek yavaş saniye denemeyi bozmaz
            tavan = dene.n; dene = null; yine = ++takildi > 2 ? 1e12 : now - born + 40000 * takildi; yaz(tavan, takildi > 1); go(tavan);
          }
          else if (++dene.iyi > 2) { dene = null; yaz(level); sonra = now + 4000; }
          return;
        }
        if (avg < 23) { avg0 = 0; suc = 0; return; }
        // tek bir yavaş saniye karar verdirmez: arka arkaya üç pencere beklenir (çok ağırsa iki)
        if (++suc < (avg > 90 ? 2 : 3)) return;
        // yavaşlık sahneden mi? Ekran kartı kareyi rahat çiziyorsa (başka sekme, dosya inmesi...) kalite boşuna düşmesin
        if (avg < 90 && suc < 8 && level < 3) { var c = sure(); enIyi = Math.min(enIyi, tam(c)); if (c < 9) return; }
        suc = 0;
        // düşük güç kipinde tarayıcı 30 kareye kilitlenir: kademe düşmek işe yaramadıysa geri al ve bırak
        if (avg0 && avg > avg0 * 0.88 && avg < 38) { dur(now); tavan = lev0; yaz(lev0); go(lev0); return; }
        if (level === LV.length - 1 && avg < 45) { dur(now); return; }
        // düz görsele geçmeden önce bir pencere daha bekle: geçici bir yoğunluk olabilir
        if (level === LV.length - 1 && !agir) { agir = true; return; }
        avg0 = avg; lev0 = level; tavan = Math.min(level < LV.length - 1 ? LV.length - 1 : DUZ, level + (avg > 90 ? 3 : avg > 45 ? 2 : 1)); yaz(Math.min(tavan, LV.length - 1)); ertele(now); sonra = now + 8000; go(tavan);   // kare hızından gelen karar kalıcı olarak düz görsele kilitlemez
      }
      /** Arka arkaya kare çizdirip bitmesini bekler; en hızlısı (ms). Uykudaki ekran kartı ilk kareleri yavaş çizer: uyanması için kısa bir süre sürer. */
      function sure() {
        var px = new Uint8Array(4), m = 1e9, i, t, bas = performance.now();
        function bekle() { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
        for (bekle(), i = 0; i < 24; i++) { t = performance.now(); draw(t, 1e-3); bekle(); m = Math.min(m, performance.now() - t); if (m > 120 || (i > 1 && performance.now() - bas > 80)) break; }
        return m;
      }
      function tam(c) { return c / (LV[level] * LV[level] * (level >= SADE ? 0.6 : 1)); }
      /** İlk gezegen görününce ölçer. Sonra sahne akıcıysa birer birer üst kademeyi dener: kararı ölçüm değil, gerçek akıcılık verir. */
      function olc(now) {
        if (!B.earth && !own.length) return;
        if (!sinav) {
          if (!Object.keys(B).some(function (k) { return B[k].ok && B[k].vis > 0; })) return;
          sinav = 1; sonra = now + 6000; enIyi = tam(sure());
          var n = Math.max(sec(enIyi), tavan); if (kayit >= 0 && enIyi < 90) n = level;   // bu cihazda denenmiş kademe varsa ona güven
          if (n >= DUZ) yaz(n); if (n !== level) go(n); return;
        }
        if (dene || settled || !level || (level <= tavan && now - born < yine) || now < sonra || now - active < 500 || queue.length || busyUp) return;
        var u = level - 1; sonra = now + 8000; enIyi = Math.min(enIyi, tam(sure()));
        if (enIyi * LV[u] * LV[u] * (u >= SADE ? 0.6 : 1) > 13.5) { if (++sinav > 3) { sinav = 1; tavan = level; yine = now - born + 180000; yaz(level, true); } return; }
        dene = { n: level, iyi: -1, kotu: 0 }; zorla = now + 4500; go(u);
      }
      var zorla = 0;
      function go(n) {
        level = n; gaps.length = sum = 0;
        if (n >= DUZ) { frozen = lost = true; yer = null; stop(); kapat(gl); plain(); return; }
        resize(); bildir(n); draw(performance.now(), 0);   // tuval boyu değişince içi boşalır: aynı karede yeniden çiz
      }
      function step(dt) {
        T += dt;
        var k = 1 - Math.exp(-dt * 2.6), k2 = 1 - Math.exp(-dt * 6.5);
        lx += (mx - lx) * k; ly += (my - ly) * k; var s0 = ssy; ssy += (sy - ssy) * k2;
        if (kay || kayP) { s0 = Math.exp(-Math.abs(ssy - s0) / H * 1.3); kay *= s0; kayP *= s0; }   // kaydırdıkça erir
      }
      function loop(now) {
        raf = 0;
        if (!CX.pageVisible || lost || frozen || paused) return;
        raf = requestAnimationFrame(loop);
        // tıklama dalgası ve gezegen yenilenmesi geçicidir: o sırada ve hemen ardından kalite kararı verilmez
        if ((yenile && yenile.mesgul) || (nano && nano.mesgul)) sus = now + 700;
        if (now < sus) gaps.length = sum = 0; else if (prev) judge(now - prev, now);
        prev = now;
        if (frozen) return;
        var busy = now < zorla || now - active < 1500 || now - born < 3200 || !!(life && life.busy) || !!(nano && nano.mesgul) || !!(yenile && yenile.mesgul);
        if (now - last < (busy && level < 3 ? 15 : level < 2 ? 31 : busy ? 31 : 41)) return;   // etkinken 60, dinlenirken 30 (zayıf cihazda 24) kare/sn
        var dt = Math.min(0.05, (now - last) / 1000); last = now;
        step(dt); draw(now, dt); if (now >= sus && !(yenile && yenile.mesgul)) olc(now);
      }
      var paused = false;
      function start() { if (!raf && CX.pageVisible && !paused && !lost && !frozen && !CX.reduced) { prev = 0; last = performance.now() - 16; raf = requestAnimationFrame(loop); } }
      function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
      function still() { if ((CX.reduced || frozen) && !lost) {
        ssy = sy; draw(performance.now(), 0);
        if (CX.reduced && !frozen && !sinav) { olc(performance.now()); if (!lost) draw(performance.now(), 0); }   // hareketsiz kipte de bir kez ölç
      } }

      window.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        mx = clamp(e.clientX / W * 2 - 1, -1, 1); my = clamp(e.clientY / H * 2 - 1, -1, 1); active = performance.now();
      }, { passive: true });
      window.addEventListener('scroll', function () { sy = Math.max(0, window.scrollY); active = kaydi = performance.now(); if (active < yapis) tut(); if (frozen || CX.reduced) requestAnimationFrame(still); }, { passive: true });
      var rt = 0, rw = window.innerWidth;
      /** Yakınlaştırmanın hemen ardından tarayıcı kaydırma yerini düzeltir: gezegen bundan da etkilenmez. */
      function tut() { var f = (ssy - sy) / H / S, g = (ssy - sy) / scrollMax; ssy = sy; if (sy > H * 0.05) { kay = clamp(kay + f, -0.7, 0.7); kayP = clamp(kayP + g, -0.3, 0.3); } }
      function sigdir() {
        var t = performance.now(), yakin = oran() !== sonOran, f = ssy / H / S + kay, g = ssy / scrollMax + kayP, r = route.join();
        rw = window.innerWidth; resize(); measure(); ssy = sy = Math.max(0, window.scrollY);
        var ayni = yakin && r === route.join() && ssy > H * 0.05; kay = ayni ? clamp(f - ssy / H / S, -0.7, 0.7) : 0; kayP = ayni ? clamp(g - ssy / scrollMax, -0.3, 0.3) : 0;
        yapis = t + 600; sus = t + 1500; active = t; last = Math.min(last, t - 40);      // sıradaki karede hemen çizilir; bu sırada kalite kararı verilmez
        still();
      }
      window.addEventListener('resize', function () {
        clearTimeout(rt);
        // tarayıcı yakınlaştırması: pencere aynı, yalnızca ölçü değişti. Beklemeden uyulur, gezegen yerinde kalır
        if (!coarse && oran() !== sonOran && Math.abs(window.innerWidth * oran() - fizik) < fizik * 0.03) { sigdir(); return; }
        rt = setTimeout(CX.safe('cosmos-resize', function () {
          // telefonda adres çubuğu açılıp kapanınca yalnızca yükseklik oynar: tuval yüksekliği sabit kalır
          if (!(coarse && window.innerWidth === rw)) { rw = window.innerWidth; sigdir(); } else { measure(); still(); }
        }), 150);
      });
      document.addEventListener('cx:visibility', function (e) { paused = !e.detail && !document.hidden; e.detail ? start() : stop(); });
      cv.addEventListener('webglcontextlost', function (e) { if (frozen) return; e.preventDefault(); lost = true; stop(); });
      cv.addEventListener('webglcontextrestored', CX.safe('cosmos-restore', function () { lost = false; setup(); if (life) life.reset(); if (nano) nano.sifirla(); if (yenile) yenile.sifirla(); resize(); start(); still(); }));

      setup(); resize(); measure(); setInterval(measure, 4000); bildir(level);
      if (window.ResizeObserver) { var ro = new ResizeObserver(function () { measure(); }); CX.$$('.pf-kapak').forEach(function (n) { ro.observe(n); }); ro.observe(document.body); }
      if (CX.cosmosLife && !CX.reduced) {
        life = CX.cosmosLife({ gl: gl, build: build, ready: ready, sampler: sampler, useQuad: useQuad, noise: function () { return noi; }, HEAD: HEAD + DITHER,
          turn: turn, clamp: clamp, mix: mix, ease: ease, norm: norm, open: function () { return alive && !paused && !lost; } });
      }
      if (CX.cosmosYenile && !CX.reduced) yenile = CX.cosmosYenile({ gl: gl, build: build, ready: ready, useQuad: useQuad, turn: turn, veil: HEAD + DITHER, acik: P.saturn.open });
      if (CX.cosmosNano && !CX.reduced) nano = CX.cosmosNano({ gl: gl, build: build, ready: ready, useQuad: useQuad });
      born = performance.now(); active = born;
      draw(born, 0);
      cv.classList.add('on');
      if (CX.reduced || frozen) still(); else start();
      CX.cosmos = {
        level: function () { return level; },
        sec: sec,
        life: function () { return life; },
        sahne: sahne,
        uyan: function () { active = performance.now(); last = Math.min(last, active - 40); },
        yer: function () { return yer; },
        yenile: function () { var t = !!yenile && level < 3 && yenile.hemen(sonGez, view); if (t) this.uyan(); return t; },   // görünen gezegeni hemen baştan kurar
        ready: function () { return Object.keys(B).filter(function (k) { return B[k].ok; }).map(function (k) { return k + (B[k].big ? '+' : '') + (B[k].zen ? '*' + B[k].zen.toFixed(1) : ''); }); },
        draw: function (t, s, x, y, dt) { T = t; ssy = sy = s; lx = mx = x || 0; ly = my = y || 0; draw(born + 1e5, dt || 0); },
        stop: function () { frozen = true; stop(); }
      };
    }

    function later() { (window.requestIdleCallback || function (f) { setTimeout(f, 120); })(CX.safe('cosmos', boot), { timeout: 900 }); }
    if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
  });
})();
