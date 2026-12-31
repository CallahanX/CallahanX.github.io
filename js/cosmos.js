/* ==========================================================
   CALLAHAN // cosmos.js — Uzay yolculuğu arka planı
   Açılışta bütün Güneş sistemi görünür: güneş, ışığı alan toz diski
   ve asteroitler (js/cosmos-disk.js). Sayfa kaydıkça kamera sırayla
   gezegenlere iner, en sonda Neptün'den dönüp Güneş'e bakar.
   Yüzeyler gerçek ölçümlerden gelir (kaynaklar: img/cosmos/KAYNAK.md).
   - Işık gezegen başına hesaplanır: gün/gece sınırı, atmosfer,
     okyanus yansıması, krater kabartması, halka ve uydu gölgeleri
   - Dokular sırası geldikçe iner; açılışı geciktirmez
   - Kare hızını ölçer: cihaz zorlanırsa çözünürlüğü kademeli düşürür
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
  var VER = '?v=20261231d', DIR = 'img/cosmos/';

  /* ---------- Gölgelendiriciler ---------- */
  var HEAD = '#version 300 es\nprecision highp float;\n';
  var DITHER = 'float n1(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }\n' +
    // üçgen dağılımlı titreşim: koyu geçişlerde basamak görünmez
    'vec3 dit(vec3 c){ return c + (n1(gl_FragCoord.xy)+n1(gl_FragCoord.xy+71.7)-1.)/255.; }\n' +
    // sinema tonu: koyular derin kalır, parlaklar yumuşakça beyaza döner
    'vec3 film(vec3 c){ c = max(c, 0.)*.92; c = (c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c, 0., 1.), vec3(1./2.2)); }\n' +
    'uniform vec4 scr; uniform vec2 res; float veil(){ return 1. - scr.z*smoothstep(scr.y+.14, scr.y-.08, abs(gl_FragCoord.x/res.x-scr.x)); }\n';

  var SKY_V = '#version 300 es\nin vec2 a; out vec2 v; void main(){ v = a; gl_Position = vec4(a,0.,1.); }';
  // Yıldızlar: s<.5 gökküresine sabit, değilse kameranın yakınındaki toz (kaydırdıkça akar)
  var STAR_V = '#version 300 es\nprecision highp float;\n' + [
    'in vec4 a, b; KAM uniform mat3 Gi; uniform vec2 inv, off; uniform float t, px, gain, s; uniform vec4 scr, gun; uniform vec2 en; out vec3 c; out float k, sz;',
    'void main(){',
    '  vec2 p; float z = 1., ac = 1.;',
    '  if (s < .5) {',
    '    vec3 w = Gi*a.xyz; z = dot(w, F); p = vec2(dot(w, X)*inv.x*inv.x, dot(w, Y)*inv.y*inv.y)/max(z, 1e-3);',
    '    if (w.y < 0.) ac = 1.-ort(length(cam.xz-w.xz*cam.y/w.y), .42);',                                   // toz diskinin arkasında kalanlar
    '    float g = length((p-gun.xy)*en)/max(gun.z,.02); ac *= mix(1., smoothstep(1., 3.4, g), gun.w);',     // güneşin parıltısı yıldızları bastırır
    '  }',
    '  else p = fract(a.xy + off*a.z)*2.2-1.1;',
    '  gl_Position = z > .05 && ac > .02 ? vec4(p, 0., 1.) : vec4(3.,3.,0.,1.);',
    '  float m = smoothstep(scr.y+.14, scr.y-.08, abs(p.x*.5+.5-scr.x));',
    '  c = b.rgb; k = ac*b.w*gain*(.90+.10*sin(t*(.7+fract(a.x*97.)*1.6)+a.y*60.))*(1.-.55*step(.01,scr.z)*m);',
    '  sz = a.w; gl_PointSize = a.w*px;',
    '}'].join('\n').replace('in vec4 a, b;', 'layout(location=0) in vec4 a; layout(location=1) in vec4 b;');
  var STAR_F = HEAD + 'in vec3 c; in float k, sz; out vec4 o; void main(){ vec2 p = gl_PointCoord*2.-1.; float r = dot(p,p); if (r > 1.) discard; float e = 1.-r; o = vec4((mix(c, vec3(1.), .6*exp(-r*18.))*exp(-r*(sz > 6. ? 26. : 5.5))*(sz > 6. ? 1.5 : 1.) + c*exp(-r*4.5)*(sz > 6. ? .16 : .0))*k*e, 0.); }';

  var BODY_V = '#version 300 es\nin vec2 a; uniform vec3 at; uniform vec2 res2; uniform float ext; out vec2 d; void main(){ d = a*ext; vec2 p = at.xy + vec2(d.x, -d.y)*at.z; gl_Position = vec4(p.x/res2.x*2.-1., 1.-p.y/res2.y*2., 0., 1.); }';
  var BODY = HEAD + DITHER + [
    'in vec2 d; out vec4 o; uniform sampler2D A, B, C, noi; uniform vec3 L; uniform mat3 M; uniform float px, spin, t, vis, expo; uniform vec4 S; uniform vec3 gk, nd, sek;',
    'vec2 uv, gx, gy; vec3 q, E, U; float r, mu, nv; vec3 N; vec2 e;',
    'void geo(vec2 p){',
    '  r = length(p); e = p/max(r, 1e-5); float k = min(r, .99995); N = vec3(e*k, sqrt(1.-k*k)); q = M*N; mu = dot(N, L); nv = N.z;',
    '  uv = vec2(atan(q.x, q.z)/6.2831853 + .5 + spin, acos(clamp(q.y,-1.,1.))/3.14159265);',
    '  gx = dFdx(uv); gy = dFdy(uv); gx.x -= floor(gx.x+.5); gy.x -= floor(gy.x+.5);',
    '  E = normalize(vec3(q.z, 0., -q.x)+1e-6); U = cross(q, E);',
    '}',
    'vec3 T(sampler2D s, vec2 p){ return textureGrad(s, p, gx, gy).rgb; }',
    // tek görselde üst üste duran katmanlar
    'float R(sampler2D s, float i, float n){ return textureGrad(s, vec2(uv.x, (clamp(uv.y,.004,.996)+i)/n), gx*vec2(1.,1./n), gy*vec2(1.,1./n)).r; }',
    'float grain(vec2 k){ return textureGrad(noi, uv*k, gx*k, gy*k).r; }',
    'vec3 bump(vec2 s){ return normalize(q - s.x*E - s.y*U)*M; }',
    'vec3 tone(vec3 c){ return film(c*expo*gk); }',
    'vec3 doy(vec3 c, float k){ return max(mix(vec3(dot(c, vec3(.3,.55,.15))), c, k), 0.); }',
    // aydınlık toz diskinden gezegenin altına seken ışık
    'vec3 seken(vec3 al){ return al*sek*pow(max(.5-.5*dot(N,nd), 0.), 1.7); }',
    // c: yüzey, h: diskin dışına taşan ışıma
    'void put(vec3 c, vec3 h, float a){ float k = veil(); vec3 s = tone(max(c,0.)*k)*a + tone(max(h,0.)*k)*(1.-a); o = vec4(dit(s)*vis, a*vis); if (a <= 0. && max(h.r,h.b) < .0004) o = vec4(0.); }',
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
    'uniform vec4 Z[3]; uniform float zs;',   // şimşekler: yön + şiddet, bulut hücresinin boyu
    'uniform vec4 Q[4]; uniform vec3 Qc[4];',   // dışarıdan gelen ışıklar (yilbasi-sahne.js): konum + erim, renk
    'void main(){',
    '  geo(d); float x = max(r-1., 0.), m2 = dot(vec3(e,0.),L), g = smoothstep(-.30,.55,m2);',
    '  vec3 hl = (vec3(.26,.52,1.)*exp(-x*95.)*.62 + vec3(.07,.22,.72)*exp(-x*46.)*.10)*g + vec3(.05,.13,.15)*exp(-x*130.)*.10; hl *= pow(clamp(1.-x/.15,0.,1.), 3.);',
    '  if (r > 1.+px) { put(vec3(0.), hl, 0.); return; }',
    '  vec3 day = T(A, uv); day = doy(day*day, 1.22);',
    '  vec2 drift = vec2(t*.00005, 0.); float cl = T(B, uv+drift).r;',
    '  vec3 c = vec3(0.); float ng = smoothstep(.04,-.16,mu);',
    '  if (mu > -.05) {',                                                                               // gündüz yüzü
    '    vec3 Lb = M*L; float cs = max(length(q.xz), .12);',
    '    float sh = T(B, uv+drift+vec2(dot(Lb,E)/cs*.159, -dot(Lb,U)*.318)*.010/max(mu,.22)).r;',
    '    float lit = pow(clamp((mu+.05)/1.05, 0., 1.), 1.22); vec3 sun = mix(vec3(1.,.72,.55), vec3(1.,.985,.96), smoothstep(-.03,.20,mu));',
    '    c = day*lit*(1.-.62*sh)*1.15;',
    // güneşin okyanustaki yansıması (GGX, dalga pürüzü)
    '    if (mu > 0.) {',
    '      float sea = R(C,1.,2.); vec3 nn = bump((vec2(grain(vec2(17.,9.)), grain(vec2(19.,8.)))-.5)*.12*sea); vec3 h = normalize(L+vec3(0.,0.,1.));',
    '      float nh = max(dot(nn,h),0.), a2 = .030, D = a2/(3.1416*pow(nh*nh*(a2-1.)+1., 2.)), Fr = .02+.98*pow(1.-h.z, 5.);',
    '      c += sun*D*Fr*sea*(1.-cl)*smoothstep(0.,.12,mu)*mix(.10,.80,smoothstep(-.45,.25,L.z));',
    '    }',
    '    c = mix(c, vec3(.86,.90,.96)*lit*(.86+.9*(cl-sh)), clamp(cl*1.05,0.,.94))*sun;',
    '  }',
    // gece yüzü: şehir ışıkları, bulutların arkasında soluklaşır
    '  if (ng > 0.) {',
    '    float city = R(C,0.,2.), sp = city > .02 ? .25+2.2*smoothstep(.80-.55*city, 1., grain(vec2(31.,16.))) : 0.;',
    '    c += vec3(1.,.63,.31)*city*city*sp*ng*(1.-.75*cl)*1.5*smoothstep(0.,.25,nv) + ng*(day*vec3(.4,.7,1.2)*.007 + vec3(.35,.5,.8)*cl*.0040);',
    '  }',
    '  for (int i = 0; i < 3; i++) {',
    '    if (hit(i)) c += (day*.5 + .012 + cl*.6)*flash(i, N).ggg*vec3(.84,1.02,1.);',
    // şimşek bulutun içinden aydınlatır: bulut dokusu ışığı biçimlendirir
    '    if (Z[i].w > 0.) { vec3 v = N-Z[i].xyz; float q = dot(v,v)/(zs*zs); if (q < 9.) c += Z[i].w*(vec3(.42,.60,1.)*exp(-q*1.6)*(.22+1.5*cl*cl)*(.12+1.9*grain(vec2(1.7,.85))*grain(vec2(5.,2.5))) + vec3(.80,.90,1.)*exp(-q*14.)*(.10+.5*grain(vec2(2.6,1.3)))); }',
    '  }',
    '  for (int i = 0; i < 4; i++) if (Q[i].w > 0.) { vec3 v = Q[i].xyz-N; float q = dot(v,v)/(Q[i].w*Q[i].w); c += (day*.55+.010+cl*.55)*Qc[i]*max(dot(N,normalize(v))+.12,0.)/(1.+q*4.); }',
    // hava: disk içinde kenara doğru kalınlaşır, dışında üstel söner
    '  float f = pow(1.-nv, 3.2), s = smoothstep(-.16,.42,mu); c = c*(1.-.45*f*s) + vec3(.16,.40,.95)*f*s*.62 + vec3(1.,.42,.18)*f*exp(-pow((mu+.01)/.06, 2.))*.12;',
    '  c += seken(day+cl*.5);',
    '  put(c, hl, disc());',
    '}',
    '#endif',
    '#ifdef MOON',
    '#ifndef TINT',
    '#define TINT vec3(1.)',
    '#endif',
    'void main(){',
    '  geo(d); if (r > 1.+px) { o = vec4(0.); return; } float al = R(A,0.,3.); al *= .91+.18*grain(vec2(12.,6.)); vec2 s = (vec2(R(A,1.,3.), R(A,2.,3.))-.5)*.8;',
    '  s += (vec2(grain(vec2(15.,8.)), grain(vec2(14.,7.)))-.5)*.09; vec3 n = bump(s*1.55), lit = vec3(0.), em = vec3(0.);',
    '  for (int i = 0; i < 3; i++) if (hit(i)) { float k = rays(i)*K[i].z; al = mix(al, min(al*1.2+.20, .95), k); al *= 1.-(.30+.55*K[i].y)*K[i].z*smoothstep(1.15,.4,hr); n = normalize(n+rim(i)); lit += flash(i,n); em += ember(i); }',
    '  float m = max(dot(n,L),0.); float li = m/(m+max(n.z,.08))*1.55*smoothstep(-.03,.16,mu);',   // Ay tozu: kenarda kararmaz
    '  vec3 c = al*al*vec3(1.,.965,.92)*li*1.5 + al*al*vec3(.35,.55,.9)*.010*(1.-smoothstep(-.1,.2,mu));',
    '  c = c*TINT + (al*al+.02)*lit + em + seken(al*al*TINT);',
    '  put(c, vec3(0.), disc());',
    '}',
    '#endif',
    '#ifdef MARS',
    'void main(){',
    '  geo(d); float x = max(r-1.,0.); vec3 hl = vec3(.55,.42,.36)*exp(-x*130.)*.24*smoothstep(-.15,.5,dot(vec3(e,0.),L))*pow(clamp(1.-x/.10,0.,1.), 3.);',
    '  if (r > 1.+px) { put(vec3(0.), hl, 0.); return; }',
    '  vec3 al = T(A, uv); al = pow(al, vec3(2.5,2.54,2.55)); al = doy(al, .98); al *= .90+.20*grain(vec2(17.,9.)); vec2 s = (vec2(R(B,0.,2.), R(B,1.,2.))-.5)*.333;',
    '  s += (vec2(grain(vec2(20.,10.)), grain(vec2(19.,9.)))-.5)*.022; vec3 n = bump(s*3.1), lit = vec3(0.), em = vec3(0.);',
    '  for (int i = 0; i < 3; i++) if (hit(i)) { al *= 1.-.62*min(rays(i)*1.25,1.)*K[i].z; n = normalize(n+rim(i)); lit += flash(i,n) + vec3(1.,.86,.72)*ring(i, 24., 2.1)*.55; em += ember(i); }',
    '  float m = max(dot(n,L),0.), li = pow(m,.86)*smoothstep(-.05,.18,mu);',
    '  vec3 c = al*li*1.75*mix(vec3(1.,.72,.55), vec3(1.), smoothstep(0.,.3,mu));',
    '  c += (al+.012)*lit + em + seken(al);',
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
    '#ifdef TINT',
    '  al = dot(al, vec3(.3,.55,.15))*TINT;',
    '#endif',
    '#ifndef PLAIN',
    '  al = doy(al, 1.42); al *= mix(vec3(1.), al*2.4, .40);',
    '  al *= .95+.10*grain(vec2(6.,17.));',
    '#endif',
    '  vec3 em = vec3(0.); for (int i = 0; i < 3; i++) if (hit(i)) scar(i, al, em);',
    '  float li = pow(clamp((mu+.03)/1.03,0.,1.), .92)*mix(.60, 1., pow(nv,.55));',
    // uydunun gölgesi: yüzeyden güneşe giden ışın uyduya değiyor mu?
    '  vec3 w = S.xyz-N; float k = dot(w,L), ds = sqrt(max(dot(w,w)-k*k,0.)); li *= S.w > 0. && k > 0. ? mix(.05, 1., smoothstep(S.w*.62, S.w*1.22, ds)) : 1.;',
    '  float f = pow(1.-nv, 3.); vec3 c = al*li*GAIN*mix(vec3(1.,.74,.56), vec3(1.), smoothstep(0.,.35,mu)); c = c*(1.-.35*f) + HAZE*f*smoothstep(-.12,.5,mu) + em + seken(al);',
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
    '  vec3 al = T(A, uv); al = doy(al*al, 1.36); al *= mix(vec3(1.), al*2.2, .32); al *= .97+.06*grain(vec2(1.,7.)); vec3 em = vec3(0.); for (int i = 0; i < 3; i++) if (hit(i)) scar(i, al, em);',
    '  float li = pow(clamp((mu+.03)/1.03,0.,1.), .95)*mix(.58, 1., pow(nv,.5));',
    '  float k = -dot(N,Q)/ln; vec3 P = N+L*k; float rs = length(P);',
    '  float op = k > 0. ? band(rs, .02).g : 0.; li *= 1.-.80*op;',                                       // halkaların gezegene düşen gölgesi
    '  c = al*li*1.18*mix(vec3(1.,.76,.55), vec3(1.), smoothstep(0.,.35,mu)); float f = pow(1.-nv,3.); c = c*(1.-.35*f) + vec3(.50,.44,.34)*f*smoothstep(-.1,.5,mu)*.10 + em + seken(al);',
    '  c += al*vec3(1.,.92,.8)*.006*smoothstep(.25,-.2,mu)*pow(abs(dot(N,Q)),.6)*nv;',                      // halkalardan geceye seken ışık
    '  }',
    '  float a = disc();',
    '  vec3 g = vec3(d, -d.y*S.y/S.x); float rr = length(g), fw = px*sqrt(1.+pow(g.y/S.x/max(rr,.1),2.)/abs(S.x)*.25); vec2 v = band(rr, fw*1.6);',
    '  float b = dot(g,L), ds = sqrt(max(rr*rr-b*b,0.)); float sh = b < 0. ? smoothstep(.955,1.03,ds) : 1.;', // gezegenin halkalara düşen gölgesi
    '  float ph = .80+.35*pow(max(dot(normalize(g),L),0.),2.); vec3 rc = mix(vec3(.62,.52,.41), vec3(.93,.86,.76), v.r)*v.r*v.r*.62*sh*ph*(ln > 0. ? 1. : .28) + vec3(.004);',
    '  float ra = v.g*(g.z > 0. ? 1. : 1.-a); rc = tone(rc*veil()); vec3 pc = tone(max(c,0.)*veil())*a;',
    '  o = vec4(dit(mix(pc, rc, ra)), a+(1.-a)*ra)*vis; if (a+ra < .002) o = vec4(0.);',
    '}',
    '#endif'].join('\n') + '\n';
  function body(def) { return BODY.replace(HEAD, HEAD + def.split(';').map(function (x) { return '#define ' + x + '\n'; }).join('')); }

  /* ---------- Gezegenler ----------
     Durakta: x ekran genişliğine, r kısa kenara oranla; l: ışığın yönü; pit/rol: toz diskinin yatıklığı;
     lat/lon/roll: görünen yüz; hz: derece/sn. Uzaydaki yerleri js/cosmos-disk.js içinde (YER). */
  var P = {
    earth:   { def: 'EARTH', tex: [['earth', 3], ['cloud', 1], ['earthx', 1]], x: 0.80, y: 0.40, r: 0.29, l: [0.72, 0.30, 0.62], pit: 15, rol: 3, lat: 14, lon: -30, roll: 12, hz: 0.2, ext: 1.15, expo: 1.42 },
    moon:    { def: 'MOON', tex: [['moon', 1]], x: 0.13, y: 0.47, r: 0.25, l: [0.84, 0.30, 0.36], uz: 0.040, pit: 13, rol: -4, lat: 6, lon: 8, roll: -14, hz: 0.12, ext: 1.02, expo: 1.05 },
    mars:    { def: 'MARS', tex: [['mars', 3], ['marsx', 1]], x: 0.93, y: 0.50, r: 0.46, l: [0.60, 0.32, 0.74], uz: 0.032, pit: 14, rol: 5, lat: 8, lon: -72, roll: 20, hz: 0.28, ext: 1.12, expo: 0.98 },
    jupiter: { def: 'GAS;GAIN 1.25;HAZE vec3(.17,.14,.11)*.5', tex: [['jupiter', 3]], x: 0.05, y: 0.50, r: 0.60, l: [0.86, 0.28, 0.34], uz: 0.060, pit: 12, rol: -5, lat: -8, lon: 40, roll: -7, hz: 0.75, ext: 1.12, expo: 1.0 },
    saturn:  { def: 'SATURN', tex: [['saturn', 3, 1]], x: 0.80, y: 0.47, r: 0.215, l: [0.63, 0.32, 0.70], uz: 0.050, pit: 15, rol: 4, lat: 17, lon: 0, roll: 17, hz: 0.6, ext: 2.36, expo: 1.1, open: 17 },
    neptune: { def: 'GAS;PLAIN;GAIN 1.35;HAZE vec3(.10,.24,.42)*.6', tex: [['neptune', 3, 1]], x: 0.15, y: 0.48, r: 0.24, l: [0.84, 0.32, 0.36], uz: 0.040, son: 0.80, pit: 10, rol: -3, lat: -20, lon: 60, roll: 24, hz: 0.5, ext: 1.12, expo: 1.05 },
    // yalnızca geniş açıda görünen küçükler
    mercury: { def: 'MOON;TINT vec3(1.12,.90,.70)', tex: [['moon', 1]], mini: 1, l: [0.8, 0.3, 0.4], lat: 0, lon: 90, roll: 2, hz: 0.1, ext: 1.02, expo: 1.1 },
    venus:   { def: 'GAS;PLAIN;TINT vec3(3.1,2.2,1.15);GAIN 1.2;HAZE vec3(.30,.20,.08)', tex: [['neptune', 3, 1]], mini: 1, l: [0.8, 0.3, 0.4], lat: 0, lon: 0, roll: 3, hz: 0.2, ext: 1.12, expo: 1.0 },
    uranus:  { def: 'GAS;PLAIN;TINT vec3(1.5,2.5,2.7);GAIN 1.2;HAZE vec3(.10,.24,.28)', tex: [['neptune', 3, 1]], mini: 1, l: [0.8, 0.3, 0.4], lat: 0, lon: 0, roll: 80, hz: 0.4, ext: 1.12, expo: 1.0 }
  };
  // açılış: güneşin ekrandaki yeri (x genişliğe, y ve R yüksekliğe oranla), diskin eğimi ve bakış yönü
  var GENIS = { yatay: { x: 0.985, y: 0.33, R: 0.25, pit: 25, rol: -8, yon: 0 }, dikey: { x: 0.96, y: 0.20, R: 0.140, pit: 40, rol: -8, yon: 24 } };
  var ROUTE = ['genis', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'neptune'];
  // kısa sayfalarda durak sayısı azalır
  var SHORT = { 1: ['genis'], 2: ['genis', 'saturn'], 3: ['genis', 'earth', 'neptune'], 4: ['genis', 'earth', 'saturn', 'neptune'], 5: ['genis', 'earth', 'jupiter', 'saturn', 'neptune'], 6: ['genis', 'earth', 'mars', 'jupiter', 'saturn', 'neptune'], 7: ROUTE };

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
    var small = Math.min(window.innerWidth, window.innerHeight) < 700;
    var conn = navigator.connection || {};
    function plain() { cv.classList.add('plain', 'on'); }
    if (conn.saveData) { plain(); return; }

    function boot() {
      var gl = null;
      try { gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'default' }); } catch (e) { gl = null; }
      if (!gl) { plain(); return; }
      if (!CX.cosmosDisk) { plain(); return; }
      image('milky' + (small ? '-s' : '')).then(function (im) {
        CX.safe('cosmos', function () { run(gl, im); })();
        if (!CX.cosmos) plain();
      }).catch(function (e) { if (window.console) console.warn('[CX:cosmos]', e); plain(); });
    }

    function run(gl, wayImg) {
      var aniso = null;
      // büyük dokular: geniş ekran, yeterli bellek ve hızlı bağlantı
      var rich = !small && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096 && !(navigator.deviceMemory && navigator.deviceMemory < 4) && !/2g|3g/.test(conn.effectiveType || '');
      var star, way, noi, blank, quad, stars, motes, lost = false, gen = 0;
      var NS = small ? 4200 : 9000, NM = small ? 26 : 60;
      var D = CX.cosmosDisk({ gl: gl, small: small, build: build, ready: ready, sampler: sampler, useQuad: useQuad, texture: texture, image: image, rng: rng, HEAD: HEAD + DITHER, SKY_V: SKY_V, BODY_V: BODY_V,
        clamp: clamp, mix: mix, ease: ease, still: function () { still(); }, queue: function (f) { queue.push({ gen: gen, wait: 0, run: f }); pump(); } });
      var life = null, alive = false, view = null;      // canlı ayrıntılar (cosmos-life.js)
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
        if (aniso && !o.flat && (o.aniso || !o.tile)) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(o.aniso || (small ? 2 : 4), gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 1));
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
        gen++; B = {};
        aniso = gl.getExtension('EXT_texture_filter_anisotropic'); gl.getExtension('KHR_parallel_shader_compile');
        star = build(gl, STAR_V.replace('KAM ', '\n' + D.KAM), STAR_F); D.setup();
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
      /** boy: 0 uzaktan görünen küçük, 1 orta, 2 büyük doku. */
      var EK = ['-xs', '-s', ''];
      function load(k, boy) {
        var p = k === 'europa' ? moonlet : P[k], b = B[k];
        if (!b) b = B[k] = { t: [], boy: -1, vis: 0, prog: build(gl, BODY_V, body(p.def)), ok: false };
        if (b.boy >= boy) return;
        b.boy = boy; var g = gen, got = [];
        Promise.all(p.tex.map(function (x) { return image(x[0] + (x[2] ? '' : EK[k === 'jupiter' ? Math.max(boy, 1) : boy])); })).then(function (im) {
          im.forEach(function (one, i) {
            queue.push({ gen: g, wait: 0, run: function () {
              got[i] = texture(one, p.tex[i][1]); if (one.close) one.close();
              if (i < im.length - 1) return;
              if (b.boy > boy && b.ok) { got.forEach(function (t) { gl.deleteTexture(t); }); return; }
              var old = b.t; b.t = got; b.ok = true; old.forEach(function (t) { gl.deleteTexture(t); });
              if (k === 'saturn') b.t[1] = rings();
              still();
            } });
          });
          pump();
        }).catch(function (e) { if (window.console) console.warn('[CX:cosmos]', k, e); });
      }

      /* ---------- Kalite kademeleri ---------- */
      var LV = [1, 0.8, 0.62, 0.48], level = 0, KEY = 'cx_uzay';
      try { level = clamp(parseInt(sessionStorage.getItem(KEY), 10) || 0, 0, LV.length); } catch (e) { level = 0; }
      if (!level && navigator.deviceMemory && navigator.deviceMemory <= 2) level = 2;
      var W = 0, H = 0, dpr = 1, frozen = level >= LV.length;
      function resize() {
        W = window.innerWidth; H = cv.clientHeight || window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, small ? 2 : 1.5) * LV[Math.min(level, LV.length - 1)];
        // çok büyük ekranlarda piksel sayısını sınırla (yaklaşık 2,8 milyon)
        dpr = Math.min(dpr, Math.sqrt(2.8e6 / (W * H)));
        D.kalite(Math.min(level, 3));
        cv.width = Math.max(2, Math.round(W * dpr)); cv.height = Math.max(2, Math.round(H * dpr));
        gl.viewport(0, 0, cv.width, cv.height);
        tf = Math.tan((W > H ? 33 : 38) * RAD); ax = tf * W / H;
        var c = kamera('genis', 0, 0); YON = Math.atan2(c.p[2], c.p[0]);   // girişteki taş alanı kameranın önüne kurulur
      }

      /* ---------- Durum ---------- */
      var T = 40, last = 0, born = 0, raf = 0, active = 0, route = ['genis'], S = 1, ax = 1, tf = 1;
      var mx = 0, my = 0, lx = 0, ly = 0, sy = window.scrollY, ssy = sy, hiz = 0, scrollMax = 1;
      function measure() {
        scrollMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        var U = scrollMax / Math.max(1, H), n = clamp(Math.round(U / (coarse ? 2.2 : 1.35)), 1, 7);
        route = own.length ? own.slice(0, Math.max(1, n)) : SHORT[n];
        S = Math.max(1.1, U / route.length);                      // iki durak arası (ekran boyu cinsinden)
        yolKur();
      }

      /** Durağın kamerası. w: durağa uzaklık (-1 geliyor, 0 tam karşıda, 1 geçti). */
      function kamera(k, i, w) {
        var wide = W > H * 1.05, m = wide ? H : Math.min(H * 0.72, W * 1.15), c, p, x, l, rol, pit;
        if (k === 'genis') {
          // giriş: kaydırdıkça güneş yukarı çekilir, kamera diske yaklaşır
          p = GENIS[wide ? 'yatay' : 'dikey'];
          c = D.genis({ x: p.x * W, y: (p.y - w * 0.10) * H, R: p.R * H * Math.exp(w * 0.10), pit: p.pit - w * 3, rol: p.rol, yon: p.yon + w * 5 }, W, H, ax, tf);
          c.dexp = 0.82; c.sky = 0.16; c.sunk = 0.52; c.on = 0.95; c.dol = 0.70; c.son = 13; return c;
        }
        p = P[k]; x = wide ? p.x : 0.5 + (p.x - 0.5) * 1.05; l = p.l; rol = p.rol; pit = p.pit;
        if (own.length && (p.x > 0.5) !== (i % 2 === 0)) { x = 1 - x; rol = -rol; l = x > 0.5 ? [0.64, 0.30, 0.70] : [0.84, 0.30, 0.36]; }                       // alt sayfalarda ilk durak hep sağda, başlığın karşısında
        // güneş hep aynı yanda kalır: kamera hiç geri dönmez. Durakta gezegenin çevresinde hafif bir yay çizer
        var yan = x > 0.5 ? 1 : -1, az = yan * w * 9 * RAD, on = p.on || 0.25, dol = yan > 0 && w > 0 ? ease(w / 0.35) * 0.9 : 0, sn = 0;   // yanından geçerken karanlık yüzü kapkara kalmasın
        if (p.son && !own.length && i === route.length - 1 && w > 0) {
          // son durak: kamera gezegenin gece yüzüne dolanır, güneş arkasından doğar
          sn = ease(w / 0.9); az = 0; dol = 0; l = D.norm(l); var ps = D.norm([(p.son * 2 - 1) * ax, 0.07, -1]), a0 = Math.atan2(l[2], l[0]), a1 = Math.atan2(ps[2], ps[0]), an = mix(a0, a1, sn), ly0 = mix(l[1], ps[1], sn), yt = Math.sqrt(1 - ly0 * ly0);
          l = [Math.cos(an) * yt, ly0, Math.sin(an) * yt]; on = mix(on, 1.5, sn); dol = 0.5 * sn;
        }
        l = [l[0] * Math.cos(az) - l[2] * Math.sin(az), l[1], l[0] * Math.sin(az) + l[2] * Math.cos(az)];
        var g = sn ? 0 : w, gx = g < 0 ? g * (0.10 - g * 0.12) : g * 0.10, gr = g < 0 ? g * (0.35 - g * 0.9) : g * 0.35;
        c = D.durak(k, { x: (x + yan * gx) * W, y: H * (p.y - w * 0.03), R: p.r * m * Math.exp(gr), l: l, pit: pit, rol: rol }, W, H, ax, tf);
        var ro = D.yer(k); ro = Math.hypot(ro[0], ro[2]);
        c.dexp = Math.pow(ro / 2.0, 1.45) * 0.95; c.sky = 0.55; c.sunk = 0.8; c.on = calm ? 0.25 : on; c.dol = calm ? 0 : dol; c.son = 24; return c;
      }
      /** Yolu kurar: her durak, bir öncekinden bakınca ilerde küçük görünecek uzaklığa yerleşir. Kamera hep ileri akar. */
      var YOL = {}, ANAHTAR = '';
      function yolKur() {
        var ad = route.join() + W + 'x' + H; if (ad === ANAHTAR) return; ANAHTAR = ad;
        var once = null, m = Math.sqrt(W * H); YOL = {}; KUTUP = {}; Object.keys(D.KON).forEach(function (k) { delete D.KON[k]; });
        route.forEach(function (k, i) {
          if (k === 'genis') return;
          var R = D.YER[k][3], h = D.YER[k][2], p = P[k], q;
          if (!once) q = D.yer(k);
          else {
            var z = R * H / (2 * tf * (p.uz || 0.04) * m), ile = D.norm([-once.R[2][0], 0, -once.R[2][2]]), sag = [-ile[2], 0, ile[0]];
            q = D.add(D.add(once.p, ile, z), sag, (p.x > 0.5 ? 1 : -1) * R * 1.5); q[1] = h;
          }
          D.KON[k] = YOL[k] = q; once = kamera(k, i, 0); kutup(k, once);
        });
      }
      /** Açılıştaki dizilişten yol dizilişine geçiş: gezegen yalnızca görünmezken yer değiştirir. Dönen değer: görünürlük. */
      function yerles(f) {
        var G = {}, ilk = route[0] === 'genis' ? route[1] : '';
        Object.keys(P).forEach(function (k) {
          if (k === ilk || (!ilk && YOL[k])) { D.KON[k] = YOL[k]; G[k] = 1; return; }
          var esik = GEC[k] || 0.46, yolda = !ilk || f > esik;
          if (yolda && YOL[k]) D.KON[k] = YOL[k]; else delete D.KON[k];
          G[k] = !yolda ? 1 - ease((f - esik + 0.12) / 0.12) : YOL[k] ? ease((f - esik) / 0.12) : 0;
        });
        return G;
      }
      var GEC = {};
      /** Kaydırmaya göre kamera: durakta oyalanır, sonra sıradakine uçar. */
      function bakis(u) { var c = bakis2(u); c.f = clamp(u / S, 0, route.length - 1); return c; }
      function bakis2(u) {
        var f = clamp(u / S, 0, route.length - 1), i = Math.min(route.length - 1, Math.floor(f)), w = f - i, fazla = u / S - (route.length - 1);
        if (i === route.length - 1) return kamera(route[i], i, clamp(Math.max(0, fazla), 0, 1));
        if (w === 0) return kamera(route[i], i, 0);
        var k = ease((w - 0.10) / 0.80), a = kamera(route[i], i, w), b = kamera(route[i + 1], i + 1, w - 1); if (k <= 0) return a; if (k >= 1) return b;
        var c = D.arasi(a, b, k); ['dexp', 'sky', 'sunk', 'on', 'dol', 'son'].forEach(function (n) { c[n] = mix(a[n], b[n], k); });
        if (route[i] === 'genis') {
          // güneşten uzaklaşırken varılacak gezegen kadrajdan çıkmaz: kamera başını ona çevirir
          var hv = D.mul(c.R, D.add(D.yer(route[i + 1]), c.p, -1)), sinir = Math.atan(ax * 0.58), fark = Math.atan2(hv[0], -hv[2]);
          if (Math.abs(fark) > sinir) { var dn = (fark - (fark > 0 ? sinir : -sinir)) * ease(k / 0.30), ca = Math.cos(dn), sa = Math.sin(dn), X = c.R[0], Z = c.R[2]; c.R = [D.add(X.map(function (q) { return q * ca; }), Z, sa), c.R[1], D.add(Z.map(function (q) { return q * ca; }), X, -sa)]; }
        }
        // yanından geçerken gezegene çarpmaz: fazla yaklaşırsa dışarı açılır
        [route[i], route[i + 1]].forEach(function (n) {
          if (n === 'genis') return;
          var C = D.yer(n), v = D.add(c.p, C, -1), x = Math.hypot(v[0], v[1], v[2]) / D.YER[n][3], q = Math.sqrt(x * x + 2.6 * (1 - ease((x - 1.2) / 1.8)) * Math.sin(Math.PI * k)) / x;
          c.p = [C[0] + v[0] * q, C[1] + v[1] * q, C[2] + v[2] * q];
        });
        return c;
      }
      var KUTUP = {};
      /** Gezegenin kendi ekseni uzayda sabittir: durakta istenen yüz görünecek biçimde bir kez hesaplanır. */
      function kutup(k, c) {
        if (KUTUP[k] && !c) return KUTUP[k];
        var p = P[k], m = turn(k === 'saturn' ? p.open : p.lat, p.roll), A = [0, 1, 2].map(function (r) { return [m[r], m[3 + r], m[6 + r]]; });
        c = c || D.durak(k, { x: (p.x || 0.8) * 1440, y: (p.y || 0.4) * 900, R: 200, l: p.l, pit: p.pit || 14, rol: p.rol || 0 }, 1440, 900, Math.tan(33 * RAD) * 1.6, Math.tan(33 * RAD));
        return (KUTUP[k] = D.mm(A, D.mm(c.Lo, c.R)));
      }
      /** Gezegeni ekrana indirir: yeri, boyu, kendi eksenine göre ışığı ve duruşu. */
      function pose(k, c) {
        var C = D.yer(k), q = D.izdusum(c, C, D.YER[k][3], W, H, ax, tf); if (!q) return null;
        // geniş açıda ışık kameraya doğru çekilir: gezegenler hilal değil, dolgun görünür
        var g = D.norm(D.add(D.gunes(C), D.norm(D.add(c.p, C, -1)), c.dol));
        var p = P[k], Lo = D.yerel(q.v), LR = D.mm(Lo, c.R), M = D.mm(kutup(k), D.tr(LR));
        return { k: k, x: q.x, y: q.y, R: q.R, z: q.z, l: D.mul(LR, g), nd: D.mul(LR, [0, 1, 0]), lat: p.lat, lon: p.lon, roll: p.roll, eks: M[1],
          M: new Float32Array([M[0][0], M[1][0], M[2][0], M[0][1], M[1][1], M[2][1], M[0][2], M[1][2], M[2][2]]) };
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

      function paint(b, p, a, sc, extra, e) {
        var o = ready(gl, b.prog), u = o.u;
        gl.useProgram(o.p);
        sampler(o, 'A', 1, b.t[0]); sampler(o, 'B', 2, b.t[1]); sampler(o, 'C', 3, b.t[2]); sampler(o, 'noi', 4, noi);
        gl.uniform3f(u.at, a.x, a.y, a.R); gl.uniform2f(u.res2, W, H); gl.uniform2f(u.res, cv.width, cv.height); gl.uniform1f(u.ext, p.ext || 1.02);
        gl.uniform1f(u.px, 1 / (a.R * dpr)); a.spin = a.lon / 360 - ((T * (p.hz || 0)) % 360) / 360; gl.uniform1f(u.spin, a.spin); gl.uniform1f(u.t, T);
        gl.uniform1f(u.vis, b.vis * e); gl.uniform1f(u.expo, (p.expo || 1) * (calm ? 0.55 : 1));
        gl.uniform3f(u.L, a.l[0], a.l[1], a.l[2]); gl.uniformMatrix3fv(u.M, false, a.M || turn(a.lat, a.roll));
        if (u.gk) gl.uniform3f(u.gk, 1.38, 1.22, 1.04);
        if (u.nd) { gl.uniform3fv(u.nd, a.nd || [0, 1, 0]); var se = (a.nd ? 0.34 : 0) * D.gorunur(); gl.uniform3f(u.sek, se, se * 0.52, se * 0.24); }
        gl.uniform4f(u.scr, sc[0], sc[1], sc[2], 0);
        if (u.S) gl.uniform4f(u.S, extra[0], extra[1], extra[2], extra[3]);
        if (u['Q[0]']) lamps(u, a);
        if (u['H[0]']) { if (a.canli && life && alive) living('mark', a, u, e); else { gl.uniform4fv(u['H[0]'], NONE); if (u['Z[0]']) gl.uniform4fv(u['Z[0]'], NONE); } }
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

      var GI = null, YON = 0, GOK = null, gokk = -1;
      /** Samanyolu'nun duruşu (dünya ekseninden galaksi eksenine). Açılışta Kartal kolu çapraz iner; yolculukta kuşak ufuktan sağa doğru yükselir. */
      function gokKur() {
        var t0 = Math.tan(33 * RAD), c = D.genis({ x: GENIS.yatay.x * 1440, y: GENIS.yatay.y * 900, R: GENIS.yatay.R * 900, pit: GENIS.yatay.pit, rol: GENIS.yatay.rol, yon: GENIS.yatay.yon }, 1440, 900, t0 * 1.6, t0);
        var b = basis(20, -5, -40), B3 = [b.x, b.y, [-b.f[0], -b.f[1], -b.f[2]]];
        var eg = 38 * RAD, tepe = -72 * RAD, mer = -85 * RAD, ku = [-Math.sin(eg) * Math.cos(tepe), Math.cos(eg), -Math.sin(eg) * Math.sin(tepe)], yk = Math.atan(Math.tan(eg) * Math.cos(mer - tepe));
        var X = [Math.cos(mer) * Math.cos(yk), Math.sin(yk), Math.sin(mer) * Math.cos(yk)];
        GOK = [D.mm(D.tr(B3), c.R), [X, D.cross(ku, X), ku]]; gokk = -1;
        D.mavi(D.norm(D.mulT(c.R, [(0.60 * 2 - 1) * t0 * 1.6, (1 - 0.145 * 2) * t0, -1])));
      }
      function gokDon(k) {
        if (k === gokk) return; gokk = k;
        var A = k <= 0 ? GOK[0] : k >= 1 ? GOK[1] : D.dondur(GOK[0], GOK[1], k);
        D.gok(new Float32Array([A[0][0], A[1][0], A[2][0], A[0][1], A[1][1], A[2][1], A[0][2], A[1][2], A[2][2]]));
        GI = new Float32Array([A[0][0], A[0][1], A[0][2], A[1][0], A[1][1], A[1][2], A[2][0], A[2][1], A[2][2]]);
      }
      function draw(now, dt) {
        var e = CX.reduced || !dt ? 1 : ease((now - born) / 1800), u = ssy / H, prog = clamp(ssy / scrollMax, 0, 1), wide = W >= 1100;
        var hero = 1 - ease(u / 0.8), end = ease((prog - 0.80) / 0.20) * (scrollMax > H ? 1 : 0), box = Math.min(W, 1200);
        // metin sütunu: [merkez, yarı genişlik, kısma]
        var sc = wide ? [mix(0.5, 0.5 - box * 0.24 / W, hero), mix(box * 0.42, box * 0.31, hero) / W, mix(0.62, 0.72, hero)] : [0.5, 0.8, mix(0.68, 0.70, hero)];

        if (calm && wide) sc = [0.5, 400 / W, 0.74];                // okuma sütunu ortada: arkası iyice kararır
        sc[2] *= sahne.perde;

        tf = Math.tan((W > H ? 33 : 38) * RAD); ax = tf * W / H;
        var GO0 = yerles(clamp(u / S, 0, route.length - 1)), C = bakis(u), ts = Math.sin(T * 0.05), tc = Math.cos(T * 0.041);
        // fare ve zamanla hafif salınım: yakındaki taşlar uzaktakilerden çok oynar
        C.p = D.add(D.add(C.p, C.R[0], C.z * (lx * 0.022 + ts * 0.020)), C.R[1], C.z * (-ly * 0.014 + tc * 0.010));
        var gun = { c: C, sc: sc, W: W, H: H, cw: cv.width, ch: cv.height, dpr: dpr, ax: ax, tf: tf, e: e, calm: calm, level: level, way: way, noi: noi, sonK: C.son,
          expo: (calm ? 0.42 : 1) * e, on: C.on, dexp: C.dexp, sky: C.sky, sunk: C.sunk * (calm ? 0.55 : 1) };
        // durakta yalnızca durağın gezegeni büyük görünür; araya giren öteki devler uçuş sırasında silinir
        var hedef = {}, GO = {}; if (route[Math.floor(C.f)] === 'genis' && C.f % 1 < 0.3) hedef = null; else [Math.floor(C.f), Math.ceil(C.f)].forEach(function (i) { hedef[route[i]] = 1; });
        var gor = gun.gor = function (k) {
          if (GO[k] !== undefined) return GO[k];
          if (GO0[k] < 0.01 || !hedef || hedef[k]) return (GO[k] = GO0[k]);
          var q = D.izdusum(C, D.yer(k), D.YER[k][3], W, H, ax, tf); return (GO[k] = GO0[k] * (q ? 1 - ease((q.R / Math.min(W, H) - 0.085) / 0.04) : 1));
        };
        gokDon(route[0] === 'genis' ? ease((C.f - 0.12) / 0.76) : 1);
        gl.disable(gl.BLEND); D.arka(gun, dt); var gs = gun.gun;

        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        ready(gl, star); gl.useProgram(star.p); gl.bindBuffer(gl.ARRAY_BUFFER, stars);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
        gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
        D.kam(star.u); gl.uniformMatrix3fv(star.u.Gi, false, GI); gl.uniform2f(star.u.inv, 1 / ax, 1 / tf); gl.uniform2f(star.u.en, W / H, 1);
        if (gs) gl.uniform4f(star.u.gun, gs.x / W * 2 - 1, 1 - gs.y / H * 2, gs.R / H * 2, D.gorunur()); else gl.uniform4f(star.u.gun, 9, 9, 0.1, 0);
        gl.uniform2f(star.u.off, -lx * 0.02 + T * 0.0012, u * 0.34); gl.uniform1f(star.u.t, T); gl.uniform1f(star.u.px, dpr);
        gl.uniform4f(star.u.scr, sc[0], sc[1], sc[2], 0);
        gl.uniform1f(star.u.gain, (calm ? 0.55 : 1.35) * e); gl.uniform1f(star.u.s, 0); gl.drawArrays(gl.POINTS, 0, NS);
        gl.uniform1f(star.u.s, 1); gl.drawArrays(gl.POINTS, NS, NM);
        D.yildizCiz(T); D.gunesCiz(T);

        alive = !!dt && !calmDown();
        view = { F: gun.F, X: gun.X, Y: gun.Y, ax: ax, tf: tf, sc: sc, u: u, prog: prog, W: W, H: H, dpr: dpr, e: e, calm: calm, small: small, level: level, rush: Math.abs(sy - ssy) / H, age: (now - born) / 1000 };
        living('begin', view, dt);

        /* gezegenler: uzaktaki önce */
        var fi = clamp(u / S, 0, route.length - 1), kisa = Math.min(W, H);
        var list = Object.keys(P).map(function (k) { return pose(k, C); }).filter(function (a) { return a && a.R > 0.7 && gor(a.k) > 0.01; }).sort(function (a, b) { return b.z - a.z; });
        // sıradaki durakların dokuları önceden iner
        route.forEach(function (k, i) { if (k !== 'genis' && Math.abs(fi - i) < 1.6 && (i === 0 || now - born > 1500)) load(k, rich && (B[k] && B[k].ok) ? 2 : 1); });
        var alan = [];
        if (fi < 1.2 && route[0] === 'genis') alan.push({ r: 3.0, f: YON + 0.25, en: 3.0, boy: 4.4, s: 0.020, h: 0.16, n: 1 });
        route.forEach(function (k, i) { if (k === 'genis' || Math.abs(fi - i) > 0.75) return; var y = D.yer(k), q = D.YER[k][3], ro = Math.hypot(y[0], y[2]); alan.push({ r: ro, f: Math.atan2(y[2], y[0]), en: Math.min(3, q * 34 / ro), boy: q * 30, s: q * 0.13, h: q * 1.5, n: 0.7 }); });
        var tas = level < 3 && D.gorunur() > 0.2;
        if (tas) { alan.forEach(function (a) { D.taslar(a, T, 0, true); }); alan.forEach(function (a) { D.taslar(a, T, 0, false); }); }
        useQuad();
        yer = null;
        list.forEach(function (a) {
          var p = P[a.k], ext = a.R * (p.ext || 1);
          if (a.y + ext < 0 || a.y - ext > H || a.x + ext < 0 || a.x - ext > W) return;
          if (now - born > 300) load(a.k, a.R * dpr > 130 ? 1 : 0);
          var b = B[a.k]; if (!b || !b.ok) return;
          b.vis = dt ? Math.min(1, b.vis + dt * 1.1) : 1;
          var ex = [0, 0, 0, 0], v = ease(b.vis) * e * gor(a.k);
          a.canli = !p.mini && a.R > kisa * 0.10;                    // canlı ayrıntılar yalnızca yakındaki gezegende
          if (a.k === 'earth' && a.R > kisa * 0.2) yer = { x: a.x, y: a.y, R: a.R, v: v };
          if (a.k === 'saturn') {
            // halka düzlemi yatay kalsın diye ekran döndürülür: ışık da aynı açıyla döner
            var n = a.eks, rr = Math.atan2(-n[0], n[1]), cr = Math.cos(rr), sr = Math.sin(rr), o = n[2]; if (Math.abs(o) < 0.035) o = o < 0 ? -0.035 : 0.035;
            var don = function (l) { return [l[0] * cr + l[1] * sr, -l[0] * sr + l[1] * cr, l[2]]; };
            ex = [o, Math.sqrt(1 - o * o), 0, 0];
            saturn(b, p, a, sc, ex, v, don(a.l), rr, don(a.nd)); return;
          }
          var mo = null;
          if (a.k === 'jupiter' && a.R > kisa * 0.2) {
            load('europa', 2);
            // Europa: gezegenin önünden ağır ağır geçer, gölgesi bulutlara düşer
            var th = -0.75 + (fi - route.indexOf('jupiter')) * 0.5 + Math.sin(T * 0.012) * 0.45, d = 1.75, m = [Math.sin(th + 0.95) * d, 0.10 + 0.05 * Math.sin(T * 0.02), Math.cos(th + 0.95) * d];
            ex = [m[0], m[1], m[2], 0.058]; mo = m;
          }
          paint(b, p, a, sc, ex, v); if (a.canli) living('over', a);
          if (mo && B.europa && B.europa.ok) {
            B.europa.vis = b.vis;
            paint(B.europa, { hz: 0.4, ext: 1.05, expo: 0.95 }, { x: a.x + mo[0] * a.R, y: a.y - mo[1] * a.R, R: a.R * 0.058, l: a.l, lat: 0, lon: 30, roll: 0 }, sc, [0, 0, 0, 0], v);
          }
        });
        if (tas) {
          // gezegenin önünde kalan taşlar ikinci kez, üstüne çizilir
          var on = list.filter(function (a) { return a.R > kisa * 0.06; }).pop();
          if (on) alan.forEach(function (a) { D.taslar(a, T, on.z, false); });
        }
        D.pus();
        if (tas) yakin(C, u, e);
        useQuad(); living('front');
      }

      /** Kameranın dibinden geçen iri, odak dışı taşlar (yalnızca girişte). */
      var YK = [[0.95, 0.96, 0.150, 0, 3.6, 0.9], [0.50, 1.02, 0.075, 3, 2.6, 0.8], [0.30, 0.90, 0.030, 5, 1.4, 0.8], [0.72, 0.86, 0.022, 6, 1.0, 0.9], [1.22, 0.84, 0.060, 1, 2.4, 0.9]];
      function yakin(C, u) {
        if (route[0] !== 'genis' || u > 1.1) return;
        var d = [], wide = W > H, L = C.R.map(function (r) { return D.dot(r, D.norm(D.add(D.norm([-C.p[0], 0.5, -C.p[2]]), C.R[2], 0.75))); });
        YK.forEach(function (y, i) {
          var x = y[0] - ((T * (0.0022 + y[2] * 0.028)) % 1.5); if (x < -0.25) x += 1.5;
          var r = y[2] * (wide ? 1 : 0.62), yy = y[1] - u * (0.7 + y[2] * 4) + Math.sin(T * 0.07 + i * 2) * 0.008;
          d.push((x * 2 - 1) * ax, (1 - yy * 2) * tf, -1, r * tf * 2, i * 1.7, y[3], y[4], y[5]);
        });
        D.taslar({ yakin: new Float32Array(d), l: L }, T, 0, false);
      }
      function calmDown() { return level >= LV.length; }
      function saturn(b, p, a, sc, ex, v, l, r, nd) {
        var o = ready(gl, b.prog); gl.useProgram(o.p);
        if (o.u.rot) gl.uniform2f(o.u.rot, Math.cos(r), Math.sin(r));
        var s = { k: a.k, x: a.x, y: a.y, R: a.R, l: l, lat: Math.asin(ex[0]) / RAD, lon: a.lon, roll: 0, nd: nd, canli: a.canli, c: Math.cos(r), s: Math.sin(r), ob: 0.915, open: ex };
        paint(b, p, s, sc, ex, v); if (s.canli) living('over', s);
      }

      /* ---------- Döngü ---------- */
      var sum = 0, seen = 0, prev = 0, avg0 = 0, settled = false;
      function judge(gap) { // gap: iki tarayıcı karesi arası (ms). 90 karelik ortalama yavaşsa bir kademe düş
        if (settled) return;
        if (gap > 400) { seen = sum = 0; return; }             // sekme değişimi gibi kesintiler sayılmaz
        seen++; sum += gap;
        // açılışta belirgin biçimde zorlanan cihaz beklemeden iki kademe iner
        if (seen === 24 && sum / seen > 42 && level < 2 && !avg0) { seen = sum = 0; go(level + 2); return; }
        if (seen < 90) return;
        var avg = sum / seen; seen = sum = 0;
        if (avg < 23) { avg0 = 0; return; }
        // düşük güç kipinde tarayıcı 30 kareye kilitlenir: kademe düşmek işe yaramadıysa geri al ve bırak
        if (avg0 && avg > avg0 * 0.88 && avg < 38) { settled = true; go(level - 1); return; }
        if (level === LV.length - 1 && avg < 45) { settled = true; return; }
        avg0 = avg; go(level + 1);
      }
      function go(n) {
        level = n; try { sessionStorage.setItem(KEY, String(level)); } catch (e) { /* yoksay */ }
        frozen = level >= LV.length; resize();
        if (frozen) still();
      }
      function step(dt) {
        T += dt;
        var k = 1 - Math.exp(-dt * 2.6);
        lx += (mx - lx) * k; ly += (my - ly) * k;
        // kamera kaydırmayı yay gibi izler: yumuşak kalkar, yumuşak durur; hızlı savurmada gezegenlerin arasından akarak yetişir
        var ara = sy - ssy, sinir = S * H * Math.max(1.1, Math.abs(ara) / (S * H) * 1.6);
        hiz = clamp(hiz + (ara * 30 - hiz * 11) * dt, -sinir, sinir); ssy += hiz * dt;
        if (Math.abs(ara) < 0.2 && Math.abs(hiz) < 2) { ssy = sy; hiz = 0; }
      }
      function loop(now) {
        raf = 0;
        if (!CX.pageVisible || lost || frozen || paused) return;
        raf = requestAnimationFrame(loop);
        if (prev) judge(now - prev);
        prev = now;
        var busy = now - active < 1500 || now - born < 3200 || !!(life && life.busy);
        if (now - last < (busy ? 15 : 31)) return;             // etkinken 60, dinlenirken 30 kare/sn
        var dt = Math.min(0.05, (now - last) / 1000); last = now;
        step(dt); draw(now, dt);
      }
      var paused = false;
      function start() { if (!raf && CX.pageVisible && !paused && !lost && !frozen && !CX.reduced) { prev = 0; last = performance.now() - 16; raf = requestAnimationFrame(loop); } }
      function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
      function still() { if ((CX.reduced || frozen) && !lost) { ssy = sy; hiz = 0; draw(performance.now(), 0); } }

      window.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        mx = clamp(e.clientX / W * 2 - 1, -1, 1); my = clamp(e.clientY / H * 2 - 1, -1, 1); active = performance.now();
      }, { passive: true });
      window.addEventListener('scroll', function () { sy = Math.max(0, window.scrollY); active = performance.now(); if (frozen || CX.reduced) requestAnimationFrame(still); }, { passive: true });
      var rt = 0, rw = window.innerWidth;
      window.addEventListener('resize', function () {
        clearTimeout(rt);
        rt = setTimeout(CX.safe('cosmos-resize', function () {
          // telefonda adres çubuğu açılıp kapanınca yalnızca yükseklik oynar: tuval yüksekliği sabit kalır
          if (!(coarse && window.innerWidth === rw)) { rw = window.innerWidth; resize(); }
          measure(); still();
        }), 150);
      });
      document.addEventListener('cx:visibility', function (e) { paused = !e.detail && !document.hidden; e.detail ? start() : stop(); });
      cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; stop(); });
      cv.addEventListener('webglcontextrestored', CX.safe('cosmos-restore', function () { lost = false; setup(); diskYukle(); if (life) life.reset(); resize(); start(); still(); }));

      setup(); gokKur(); resize(); measure(); setInterval(measure, 4000);
      function diskYukle() { D.yukle().catch(function (e) { if (window.console) console.warn('[CX:cosmos] disk', e); }); }
      diskYukle();
      if (CX.cosmosLife && !CX.reduced) {
        life = CX.cosmosLife({ gl: gl, build: build, ready: ready, sampler: sampler, useQuad: useQuad, noise: function () { return noi; }, HEAD: HEAD + DITHER,
          turn: turn, clamp: clamp, mix: mix, ease: ease, norm: norm, open: function () { return alive && !paused && !lost; } });
      }
      born = performance.now(); active = born;
      draw(born, 0);
      cv.classList.add('on');
      if (CX.reduced || frozen) still(); else start();
      CX.cosmos = {
        level: function () { return level; },
        life: function () { return life; },
        sahne: sahne,
        f: function () { return ssy / H / S; }, yerles: yerles, yer: function () { return yer; },
        disk: D, durak: function () { return { route: route, S: S, P: P, G: GENIS, KUTUP: KUTUP, kur: gokKur, yol: YOL, yerles: yerles, bakis: bakis, ax: ax, tf: tf, W: W, H: H }; },
        ready: function () { return Object.keys(B).filter(function (k) { return B[k].ok; }).map(function (k) { return k + B[k].boy; }).concat(D.hazir() ? ['disk'] : []); },
        draw: function (t, s, x, y, dt) { T = t; ssy = sy = s; lx = mx = x || 0; ly = my = y || 0; draw(born + 1e5, dt || 0); },
        bekle: function () { return busyUp || queue.length > 0 || Object.keys(B).some(function (k) { return !B[k].ok; }); },
        stop: function () { frozen = true; stop(); }
      };
    }

    function later() { (window.requestIdleCallback || function (f) { setTimeout(f, 120); })(CX.safe('cosmos', boot), { timeout: 900 }); }
    if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
  });
})();
