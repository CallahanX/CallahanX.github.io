/* ==========================================================================
   ROBOT KOL: yıkım simülasyonunun görüntü ve ses efektleri (window.KolEfekt)
   1. Parcacik: toz, duman, alev ve kıvılcımlar. Her parçanın yolu ekran
      kartında hesaplanır, işlemci yalnızca doğuş anını yazar.
   2. Perde: sahne önce ara tuvale çizilir; parlayan yerlerin çevresi ışıtılır,
      patlamada görüntü dalgalanır, renkler ekrana uygun hale getirilir.
   3. Ses: bütün sesler o anda üretilir, ses dosyası yoktur.
   ========================================================================== */
(function () {
  'use strict';
  const T = window.THREE; if (!T) return;
  const R = Math.random, ara = (a, b) => a + R() * (b - a);

  /* ---------- Gürültü dokusu (duman ve alev biçimi) ---------- */
  function gurultu(n) {
    const v = new Float32Array(n * n), c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n);
    for (let o = 4, g = .55; o <= 64; o *= 2, g *= .55) { const k = new Float32Array(o * o).map(R); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i / n * o, w = j / n * o, a = Math.floor(u), b = Math.floor(w); let s = u - a, t = w - b; s = s * s * (3 - 2 * s); t = t * t * (3 - 2 * t); const A = (b % o) * o, B = ((b + 1) % o) * o, a1 = (a + 1) % o; v[j * n + i] += g * ((k[A + a % o] * (1 - s) + k[A + a1] * s) * (1 - t) + (k[B + a % o] * (1 - s) + k[B + a1] * s) * t); } }
    let e = 9, f = 0; v.forEach((q) => { e = Math.min(e, q); f = Math.max(f, q); }); v.forEach((q, i) => { const w = (q - e) / (f - e) * 255; im.data.set([w, w, w, 255], i * 4); });
    x.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  }

  /* ---------- Parçacıklar ---------- */
  const KARE = () => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  const YOL = 'attribute vec4 aP,aV,aS,aC,aE;uniform float uT;varying vec2 vU;varying vec4 vC;varying vec3 vB;' +
    'vec3 yol(float t){float d=aS.z;float k=d>.001?(1.-exp(-d*t))/d:t;return aP.xyz+aV.xyz*k+vec3(0.,aS.w*t*t*.5/(1.+d*t*.5),0.);}';
  /** tur: 'bulut' (toz, duman, alev) ya da 'kivilcim' (hız yönünde uzayan çizgi) */
  function Parcacik(sahne, max, tur, doku) {
    const g = KARE(), D = {}; this.max = max; this.i = 0; this.g = g; this.D = D; this.alt = max; this.ust = -1; this.t = 0;
    ['aP', 'aV', 'aS', 'aC', 'aE'].forEach((k) => { const a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); D[k] = a; }); D.aP.array.fill(-99);
    const bul = tur === 'bulut', u = this.u = { uT: { value: 0 }, uD: { value: doku }, uG: { value: new T.Vector3(.4, .8, .3) }, uGR: { value: new T.Color(1, 1, 1) }, uOR: { value: new T.Color(.3, .3, .35) }, uY: { value: .5 } };
    const m = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: bul ? T.OneMinusSrcAlphaFactor : T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
      vertexShader: bul ? YOL + 'void main(){float t=uT-aP.w,y=t/aV.w;vU=position.xy;vC=aC;vB=vec3(y,aE.x,aE.y);if(y<0.||y>1.){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 p=yol(t);float s=mix(aS.x,aS.y,1.-pow(1.-y,2.5));float a=aE.z+aE.w*t;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));vec4 q=viewMatrix*vec4(p,1.);q.xy+=r*position.xy*s;gl_Position=projectionMatrix*q;vB.y=p.y+(r*position.xy).y*s;vB.z=aE.y;vC.a*=smoothstep(.25,1.4,-q.z);}'
        : YOL + 'void main(){float t=uT-aP.w,y=t/aV.w;vU=position.xy;vC=aC;vB=vec3(y);if(y<0.||y>1.){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 p=yol(t),p2=yol(t+.016);if(p.y<.02)p.y=.02;vec4 a=viewMatrix*vec4(p,1.),b=viewMatrix*vec4(p2,1.);vec2 d=b.xy-a.xy;float l=length(d);d=l>1e-5?d/l:vec2(0.,1.);vec2 n=vec2(-d.y,d.x);a.xy+=n*position.x*aS.x*(1.-y*.6)+d*position.y*(aS.x+l*aS.y);gl_Position=projectionMatrix*a;}',
      fragmentShader: bul ? 'uniform sampler2D uD;uniform vec3 uG,uGR,uOR;uniform float uT,uY;varying vec2 vU;varying vec4 vC;varying vec3 vB;void main(){float r=length(vU);if(r>1.)discard;float n=texture2D(uD,vU*.32+vC.rg*3.7+vB.z*.13+vB.x*.1).r,n2=texture2D(uD,vU*.7-vC.gb*2.1+vB.z*.71).r;float s=clamp(1.-r*r,0.,1.);float a=smoothstep(.0,.75,s*1.5-(1.-n)*1.05-.1*n2);float y=vB.x;float al=a*vC.a*smoothstep(0.,.06,y)*pow(1.-y,1.35)*smoothstep(-.05,.45,vB.y);vec3 N=normalize(vec3(vU+(n-.5)*1.1,sqrt(s)+.15));vec3 c=vC.rgb*(uOR+uGR*clamp(dot(N,uG)*.55+.45,0.,1.));float h=vB.z*pow(1.-y,2.2);float q=clamp(h*(a*1.15+n2*.5-.25),0.,1.6);vec3 f=vec3(1.9,.62,.13)*q*q*3.2+vec3(1.,.72,.35)*pow(q,5.)*2.6;al*=clamp(1.-h*.55,.12,1.);gl_FragColor=vec4(c*al+f*a*smoothstep(0.,.03,y),al);}'
        : 'varying vec2 vU;varying vec4 vC;varying vec3 vB;void main(){float a=(1.-vU.x*vU.x)*(1.-vU.y*vU.y);float y=vB.x;gl_FragColor=vec4(vC.rgb*a*vC.a*(1.-y*y),1.);}' });
    this.mesh = new T.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = bul ? 5 : 6; g.instanceCount = max; sahne.add(this.mesh);
  }
  /** o: x,y,z, vx,vy,vz, om (ömür), b0,b1 (boy), sur (sürtünme), yc (yerçekimi), c (renk [r,g,b]), a (saydamlık), isi, don */
  Parcacik.prototype.ekle = function (o) {
    const i = this.i, k = i * 4, D = this.D; this.i = (i + 1) % this.max; this.alt = Math.min(this.alt, i); this.ust = Math.max(this.ust, i);
    D.aP.array.set([o.x, o.y, o.z, this.t], k); D.aV.array.set([o.vx || 0, o.vy || 0, o.vz || 0, o.om || 1], k); D.aS.array.set([o.b0, o.b1 || o.b0, o.sur || 0, o.yc || 0], k); D.aC.array.set([o.c[0], o.c[1], o.c[2], o.a === undefined ? 1 : o.a], k); D.aE.array.set([0, o.isi || 0, R() * 6.28, o.don === undefined ? ara(-.5, .5) : o.don], k);
  };
  Parcacik.prototype.guncel = function (t) {
    this.t = this.u.uT.value = t; if (this.ust < 0) return; const a = this.alt, n = this.ust - a + 1; for (const k in this.D) { const d = this.D[k]; d.clearUpdateRanges(); d.addUpdateRange(a * 4, n * 4); d.needsUpdate = true; } this.alt = this.max; this.ust = -1;
  };
  Parcacik.prototype.temizle = function () { const a = this.D.aP; for (let i = 3; i < a.array.length; i += 4) a.array[i] = -999; this.alt = 0; this.ust = this.max - 1; };

  /* ---------- Perde: ışıma, dalga, renk ---------- */
  function Perde(r, kalite) {
    const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), s = new T.Scene(), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const uc = new T.Mesh(g); uc.frustumCulled = false; s.add(uc);
    const VS = 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', mat = (u, f, ek) => new T.ShaderMaterial(Object.assign({ uniforms: u, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false }, ek));
    const KAT = kalite ? 6 : 5, hedef = (w, h, o) => new T.WebGLRenderTarget(w, h, Object.assign({ type: T.HalfFloatType, depthBuffer: false }, o)), ana = hedef(4, 4, { depthBuffer: true, samples: kalite > 1 ? 4 : kalite ? 2 : 0 }), B = []; for (let i = 0; i < KAT; i++) B.push(hedef(4, 4));
    const in1 = mat({ t: { value: null }, p: { value: new T.Vector2() }, e: { value: 0 } }, 'uniform sampler2D t;uniform vec2 p;uniform float e;varying vec2 v;vec3 o(float x,float y){vec3 c=min(texture2D(t,v+vec2(x,y)*p).rgb,vec3(24.));if(e>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(e,e*2.2,l)/(1.+l*.06);}return c;}void main(){vec3 c=o(0.,0.)*.25+(o(-1.,-1.)+o(1.,-1.)+o(-1.,1.)+o(1.,1.))*.125+(o(-2.,0.)+o(2.,0.)+o(0.,-2.)+o(0.,2.))*.0625;gl_FragColor=vec4(c,1.);}');
    const cik = mat({ t: { value: null }, p: { value: new T.Vector2() }, k: { value: 1 } }, 'uniform sampler2D t;uniform vec2 p;uniform float k;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb*4.;c+=(texture2D(t,v+vec2(p.x,0.)).rgb+texture2D(t,v-vec2(p.x,0.)).rgb+texture2D(t,v+vec2(0.,p.y)).rgb+texture2D(t,v-vec2(0.,p.y)).rgb)*2.;c+=texture2D(t,v+p).rgb+texture2D(t,v-p).rgb+texture2D(t,v+vec2(p.x,-p.y)).rgb+texture2D(t,v+vec2(-p.x,p.y)).rgb;gl_FragColor=vec4(c/16.*k,1.);}', { blending: T.AdditiveBlending, transparent: true });
    const son = mat({ t: { value: null }, b: { value: null }, k: { value: .9 }, poz: { value: 1 }, d: { value: new T.Vector4(0, 0, 0, 0) }, o: { value: 1 }, z: { value: 0 }, yak: { value: 0 }, ton: { value: new T.Color(1, 1, 1) } },
      'uniform sampler2D t,b;uniform float k,poz,o,z,yak;uniform vec4 d;uniform vec3 ton;varying vec2 v;' +
      'vec3 aces(vec3 c){const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777);const mat3 B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=A*c;vec3 a=c*(c+.0245786)-.000090537,e=c*(.983729*c+.4329510)+.238081;return clamp(B*(a/e),0.,1.);}' +
      'void main(){vec2 u=v;float w=0.;if(d.w>0.){vec2 q=(v-d.xy)*vec2(o,1.);float l=length(q),f=l-d.z;w=exp(-f*f*420.)*d.w;u-=q/max(l,1e-3)*w*.05*vec2(1./o,1.);}vec2 m=(v-.5);float ca=(dot(m,m)*.0028+w*.006)*(1.+yak*3.);vec3 c=vec3(texture2D(t,u+m*ca).r,texture2D(t,u).g,texture2D(t,u-m*ca).b);c+=texture2D(b,u).rgb*k;c*=poz*ton;c*=1.-dot(m,m)*.62;c=aces(c);' +
      'c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));float n=fract(sin(dot(gl_FragCoord.xy+z*61.,vec2(12.9898,78.233)))*43758.5453);c+=(n-.5)*.018;gl_FragColor=vec4(c,1.);}');
    const ciz = (m, h) => { uc.material = m; r.setRenderTarget(h); r.render(s, cam); };
    this.ana = ana; this.son = son.uniforms; this.esik = 1;
    this.boyut = (w, h) => { ana.setSize(w, h); let a = w, b = h; B.forEach((q) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); q.setSize(a, b); }); son.uniforms.o.value = w / h; };
    this.ciz = (sahne, kam) => {
      r.setRenderTarget(ana); r.clear(); r.render(sahne, kam); const oto = r.autoClear; r.autoClear = false;
      let k = ana; for (let i = 0; i < KAT; i++) { in1.uniforms.t.value = k.texture; in1.uniforms.p.value.set(1 / k.width, 1 / k.height); in1.uniforms.e.value = i ? 0 : this.esik; ciz(in1, B[i]); k = B[i]; }
      for (let i = KAT - 1; i > 0; i--) { cik.uniforms.t.value = B[i].texture; cik.uniforms.p.value.set(1 / B[i].width, 1 / B[i].height); cik.uniforms.k.value = .82; ciz(cik, B[i - 1]); }
      son.uniforms.t.value = ana.texture; son.uniforms.b.value = B[0].texture; son.uniforms.z.value = (son.uniforms.z.value + .137) % 1; ciz(son, null); r.autoClear = oto;
    };
    this.at = () => { ana.dispose(); B.forEach((q) => q.dispose()); [in1, cik, son].forEach((m) => m.dispose()); g.dispose(); };
  }

  /* ---------- Ses ---------- */
  function Ses() {
    let c = null, ana, sik, gur, yanki, son = {}; const S = this, dongu = {}; S.acik = true;
    function kur() {
      if (c) return true; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; c = new AC(); ana = c.createGain(); ana.gain.value = S.acik ? .85 : 0; sik = c.createDynamicsCompressor(); sik.threshold.value = -16; sik.ratio.value = 7; ana.connect(sik); sik.connect(c.destination);
      gur = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = gur.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
      const n = c.sampleRate * 1.9, y = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const q = y.getChannelData(k); let s = 0; for (let i = 0; i < n; i++) { s += ((R() * 2 - 1) - s) * .35; q[i] = s * Math.pow(1 - i / n, 2.6); } } yanki = c.createConvolver(); yanki.buffer = y; const yg = c.createGain(); yg.gain.value = .5; yanki.connect(yg); yg.connect(ana); return true;
    }
    const sinir = (ad, ms) => { const t = performance.now(); if (son[ad] && t - son[ad] < ms) return true; son[ad] = t; return false; };
    function zarf(g, t, tepe, hizli, sure) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, tepe), t + hizli); g.gain.exponentialRampToValueAtTime(.0001, t + sure); }
    function kaynak(tip, f0, f1, tepe, hizli, sure, pan, yan, Q, gecik) {       // gürültü ya da osilatör, süzgeç, zarf
      const t = c.currentTime + (gecik || 0), g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null; let s; zarf(g, t, tepe, hizli, sure);
      if (tip === 'sin' || tip === 'tri' || tip === 'tes') { s = c.createOscillator(); s.type = { sin: 'sine', tri: 'triangle', tes: 'sawtooth' }[tip]; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(Math.max(18, f1), t + sure); s.connect(g); }
      else { s = c.createBufferSource(); s.buffer = gur; s.loop = true; s.playbackRate.value = ara(.8, 1.2); const f = c.createBiquadFilter(); f.type = tip; f.Q.value = Q || .8; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + sure); s.connect(f); f.connect(g); }
      let u = g; if (p) { p.pan.value = Math.max(-.8, Math.min(.8, pan || 0)); g.connect(p); u = p; } u.connect(ana); if (yan) { const y = c.createGain(); y.gain.value = yan; u.connect(y); y.connect(yanki); } s.start(t, R()); s.stop(t + sure + .05);
    }
    S.baslat = () => { if (kur() && c.state === 'suspended') c.resume(); };
    S.ac = (v) => { S.acik = v; if (v) S.baslat(); if (c) ana.gain.setTargetAtTime(v ? .85 : 0, c.currentTime, .05); };
    S.sus = () => { for (const k in dongu) S.dongu(k, 0); if (c) c.suspend(); };
    /** Çarpma. mal: beton, metal, cam, ahsap; g: 0..1 güç */
    S.carp = (mal, g, pan) => {
      if (!c || !S.acik || g < .04 || sinir(mal, mal === 'beton' ? 42 : 60)) return; g = Math.min(1, g);
      if (mal === 'metal') { const f = ara(210, 420) * (1.3 - g * .5); [1, 2.76, 5.4, 8.9].forEach((k, i) => kaynak('sin', f * k, f * k * .99, g * .13 / (i + 1), .002, .5 / (1 + i * .5) + g * .5, pan, .25)); kaynak('bandpass', 1800, 500, g * .3, .002, .12, pan, .1); kaynak('lowpass', 300, 60, g * .5, .003, .25, pan, .1); }
      else if (mal === 'cam') { kaynak('highpass', 3800, 6500, g * .24, .002, .35, pan, .25); for (let i = 0; i < 5; i++) { const f = ara(2600, 7800); kaynak('sin', f, f * .98, g * .05, .002, ara(.08, .3), pan, .3, 1, ara(.01, .28)); } }
      else if (mal === 'ahsap') { kaynak('bandpass', ara(500, 900), 220, g * .6, .002, .11, pan, .12, 2.4); kaynak('bandpass', 1900, 700, g * .25, .002, .06, pan, .05, 1); }
      else { kaynak('lowpass', 900 + g * 900, 70, g * .75, .003, .22 + g * .3, pan, .25); kaynak('bandpass', 1600, 420, g * .22, .004, .3 + g * .3, pan, .15, .7); if (g > .35) kaynak('sin', 88, 30, g * .6, .004, .4, pan, 0); }
    };
    S.moloz = (g, pan) => { if (!c || !S.acik || sinir('moloz', 190)) return; kaynak('lowpass', 620, 90, Math.min(.5, g * .4), .08, 1.1, pan, .4); for (let i = 0; i < 4; i++) kaynak('bandpass', ara(350, 1500), 260, Math.min(.2, g * .16), .003, ara(.05, .14), pan, .15, 1.6, ara(.05, .7)); };
    S.patlama = (g, pan) => { if (!c || !S.acik || sinir('pat', 70)) return; kaynak('sin', 130, 24, 1.1 * g, .004, 1.1, pan, .2); kaynak('lowpass', 3200, 60, 1.1 * g, .003, 1.5, pan, .7); kaynak('bandpass', 900, 130, .55 * g, .01, .8, pan, .5, .6); kaynak('highpass', 2600, 900, .3 * g, .002, .16, pan, .3); };
    S.balyoz = (g) => { if (!c || !S.acik) return; kaynak('sin', 150, 28, g, .003, .55, 0, .2); kaynak('lowpass', 1600, 70, g * .9, .002, .4, 0, .4); [1, 2.7, 4.9].forEach((k, i) => kaynak('sin', 190 * k, 186 * k, g * .12 / (i + 1), .002, .7, 0, .3)); };
    S.hava = (g) => { if (!c || !S.acik || sinir('hava', 120)) return; kaynak('bandpass', 260, 900, g * .3, .09, .34, 0, .05, .9); };
    S.roket = () => { if (!c || !S.acik) return; kaynak('bandpass', 420, 2200, .55, .02, .9, 0, .4, .6); kaynak('lowpass', 900, 120, .6, .01, .5, 0, .3); };
    S.tik = (f) => { if (!c || !S.acik) return; kaynak('tri', f || 620, (f || 620) * .7, .12, .002, .07, 0, 0); };
    S.kur = () => { if (!c || !S.acik) return; for (let i = 0; i < 16; i++) { const f = 320 * Math.pow(1.0595, i * 1.5); kaynak('tri', f, f * 1.02, .035, .004, .12, ara(-.6, .6), .3, 1, i * .055); } };
    /** Sürekli sesler: servo, testere, lazer, miknatis. g = 0 susturur, f hızı/tizliği değiştirir */
    S.dongu = (ad, g, f) => {
      if (!c) return; let q = dongu[ad]; if (!q) { if (!g) return; const k = c.createGain(), s = c.createBiquadFilter(); k.gain.value = 0; s.type = 'lowpass'; const o = [], ek = (tip, fr, kg) => { const a = c.createOscillator(), b = c.createGain(); a.type = tip; a.frequency.value = fr; b.gain.value = kg; a.connect(b); b.connect(s); a.start(); o.push([a, fr]); };
        if (ad === 'servo') { ek('sawtooth', 190, .3); ek('square', 383, .12); ek('sawtooth', 760, .06); s.frequency.value = 2400; } else if (ad === 'testere') { ek('sawtooth', 236, .35); ek('sawtooth', 471, .25); ek('square', 1190, .1); ek('sawtooth', 2370, .08); s.frequency.value = 6000; } else if (ad === 'lazer') { ek('sawtooth', 92, .4); ek('sawtooth', 93.1, .4); ek('sine', 740, .2); ek('sine', 1484, .1); s.frequency.value = 2600; } else { ek('sine', 50, .9); ek('sawtooth', 100, .28); ek('sine', 200, .3); s.frequency.value = 900; }
        const n = c.createBufferSource(); n.buffer = gur; n.loop = true; const nf = c.createBiquadFilter(), ng = c.createGain(); nf.type = 'bandpass'; nf.frequency.value = ad === 'testere' ? 3800 : 1500; ng.gain.value = ad === 'testere' ? .55 : ad === 'lazer' ? .25 : .05; n.connect(nf); nf.connect(ng); ng.connect(s); n.start(); s.connect(k); k.connect(ana); q = dongu[ad] = { k: k, o: o }; }
      q.k.gain.setTargetAtTime(g, c.currentTime, .05); if (f) q.o.forEach((a) => a[0].frequency.setTargetAtTime(a[1] * f, c.currentTime, .06));
    };
  }

  window.KolEfekt = { Parcacik: Parcacik, Perde: Perde, Ses: Ses, gurultu: gurultu };
})();
