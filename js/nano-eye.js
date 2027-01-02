/* ==========================================================
   CALLAHAN // nano-eye.js — CAL'ın nano plakalardan kurulu gözü
   Küçük bir WebGL tuvali: dönen çelik halka, altıgen nano
   plakalarla kaplı küre ve plakaların açılıp kapanmasıyla oluşan
   mercek. Kırpma, göz bebeği ve ruh hâli plakaların hareketidir.
   js/sensor.js her karede çizdirir. WebGL 2 yoksa null döner ve
   index.html içindeki SVG göz olduğu gibi çalışır.
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX) return;

  /** Nano yüzeylerin ortak ışığı: gözdeki ve sürüdeki metal aynı ortamı yansıtır (r.y yukarı) */
  CX.nanoEnv = [
    'vec3 ortam(vec3 r){',
    '  float h=r.y*.5+.5;vec3 c=mix(vec3(.006,.007,.011),vec3(.060,.072,.095),smoothstep(.3,1.,h));',
    '  float k=max(dot(r,normalize(vec3(-.42,.78,.46))),0.);c+=vec3(.95,1.,1.1)*pow(k,7.)*.55+vec3(1.5,1.55,1.65)*smoothstep(.90,.985,k);',
    '  c+=vec3(.014,.13,.18)*pow(max(dot(r,normalize(vec3(.95,-.12,.10))),0.),6.);',
    '  c+=vec3(.20,.013,.027)*pow(max(dot(r,normalize(vec3(-.80,-.58,.05))),0.),6.);return c;}'
  ].join('\n');

  var VS = '#version 300 es\nin vec2 a;uniform float uE;out vec2 vP;void main(){vP=a*uE;gl_Position=vec4(a,0,1);}';
  var FS = ['#version 300 es', 'precision highp float;',
    'in vec2 vP;out vec4 o;',
    'uniform vec2 uG;uniform float uE,uT,uPx,uOpen,uBuild,uPitch,uPulse,uWave,uShake;uniform vec3 uCore,uSeam;',
    CX.nanoEnv,
    'float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}',
    'vec2 h2(vec2 p){return vec2(h1(p+3.7),h1(p*1.7+11.3));}',
    /* altıgen ızgara: xy hücre içi konum, zw hücre kimliği (kenardan kenara 1) */
    'vec4 hx(vec2 p){const vec2 s=vec2(1.,1.7320508);vec4 c=floor(vec4(p,p-vec2(.5,.8660254))/s.xyxy)+.5;vec4 h=vec4(p-c.xy*s,p-(c.zw+.5)*s);return dot(h.xy,h.xy)<dot(h.zw,h.zw)?vec4(h.xy,c.xy):vec4(h.zw,c.zw+.5);}',
    'float hd(vec2 p){p=abs(p);return max(dot(p,vec2(.5,.8660254)),p.x)*2.;}',
    'vec3 metal(vec3 n,float ton){vec3 r=reflect(vec3(0,0,-1),n);return ortam(r)*mix(vec3(.50,.56,.66),vec3(.86,.9,1.),ton)+vec3(.006,.007,.010)*(.5+ton);}',
    'void main(){',
    '  vec2 p=vP;float r=length(p),px=2.*uE/uPx;vec3 c=vec3(0);float al=0.;vec3 ek=vec3(0);',
    '  const float R=.765;',
    /* ---- çelik halka ---- */
    '  {float a=atan(p.y,p.x)+uT*.10,t=(r-.872)/.072;',
    '   float n=18.,u=a/6.2831853*n,id=floor(u),f=fract(u)-.5;float isik=step(mod(id,6.),.5);',
    '   float kap=smoothstep(1.,1.-px/.072*1.5,abs(t))*smoothstep(.5,.5-px*n/6.28/.87*1.5-.012,abs(f));',
    '   float var=smoothstep(0.,.14,uBuild*1.2-.25-.6*h1(vec2(id+40.,2.)));kap*=var;',
    '   vec2 d=p/max(r,1e-4);float eg=t*.95;float yan=smoothstep(.36,.5,abs(f))*sign(f);vec3 N=normalize(vec3(d*eg+vec2(-d.y,d.x)*yan*.7,.75));',
    '   vec3 m=metal(N,.35+.5*h1(vec2(id,7.)));float ic=smoothstep(.34,.2,abs(t))*smoothstep(.40,.30,abs(f));',
    '   m=mix(m,uSeam*(.75+.3*sin(uT*2.+id)),ic*isik);m*=mix(1.,.12,smoothstep(.12,.05,abs(t+.38))*(1.-isik));',
    '   c=mix(c,m,kap);al=max(al,kap);',
    '   float yar=smoothstep(.010+px*.8,.0,abs(r-.783))*smoothstep(.25,.7,uBuild);ek+=uSeam*yar*(.20+.16*sin(atan(p.y,p.x)*2.-uT*1.4));}',
    /* ---- küre ---- */
    '  if(r<R){',
    '   vec3 n=vec3(p/R,0.);n.z=sqrt(max(1.-dot(n.xy,n.xy),0.));',
    '   vec3 f=vec3(sin(uG.x)*cos(uG.y),sin(uG.y),cos(uG.x)*cos(uG.y)),s=normalize(cross(vec3(0,1,0),f)),u=cross(f,s);',
    '   vec3 q=vec3(dot(n,s),dot(n,u),dot(n,f));float th=acos(clamp(q.z,-1.,1.));vec2 m=q.xy/max(length(q.xy),1e-4)*th;',
    '   float kenar=smoothstep(R,R-px*1.5,r);',
    '   float tit=uShake*step(.55,h1(vec2(floor(uT*22.),floor(m.y*9.))));m.x+=tit*.09;',
    '   vec4 g=hx(m/uPitch);vec2 id=g.zw*vec2(1.,1.7320508)*uPitch;float tc=length(id),rn=h1(g.zw*7.1+2.);',
    '   float aa=px/R/uPitch/max(n.z,.22)*1.6;',
    '   float esik=uOpen+(rn-.5)*uPitch*.7;float k=smoothstep(esik-uPitch*.35,esik+uPitch*.75,tc);',
    '   float kur=smoothstep(0.,.16,uBuild*1.45-.18-.55*tc/1.6-.35*rn);float yeni=kur*(1.-smoothstep(.16,.5,uBuild*1.45-.18-.55*tc/1.6-.35*rn));k*=kur;',
    '   float d=hd(g.xy),pl=smoothstep(.93*k+aa*.5,.93*k-aa*.5,d)*step(.02,k);',
    /* mercek boşluğu */
    '   vec3 ic;{vec2 l=m/max(uOpen,.02);vec2 q2=l-uG*.34;float e=length(q2),a=atan(q2.y,q2.x);float le=length(l);',
    '    ic=vec3(.004,.005,.009)+ortam(reflect(vec3(0,0,-1),n))*.05;',
    '    float ince=smoothstep(90.,200.,uPx);',
    '    vec4 b=hx(rot2D(a,e)*mix(5.5,8.,ince));float bn=h1(b.zw+5.),bd=hd(b.xy);',
    '    float dal=.5+.5*sin(e*13.-uT*(2.2+uWave*5.)+bn*3.);float ir=smoothstep(.98,.72,e)*smoothstep(.26,.44,e);',
    '    ic+=uCore*ir*smoothstep(1.,.62,bd)*(.03+.62*dal*dal*(.25+.75*bn));',
    '    ic+=uSeam*smoothstep(.030+aa*.4,.0,abs(e-.82))*(.50+.42*sin(a*3.+uT*1.3))*1.1;',
    '    float nb=1.+.10*sin(uT*2.1);ic+=uCore*(1.25*exp(-pow(e/(.26*nb),2.)*2.2)+.7*smoothstep(.055+aa*.4,.0,abs(e-.32)));',
    '    ic+=vec3(1.,.93,.9)*smoothstep(.13*nb+aa*.5,.13*nb-aa*.7,e)*1.6;',
    '    ic*=smoothstep(0.,.35,uBuild);',
    '    float cam=smoothstep(.30,.0,length((l-vec2(-.42,.46))*vec2(1.,1.55))-.06);ic+=vec3(.5,.58,.7)*cam*.16;',
    '    ic+=vec3(.1,.5,.65)*pow(smoothstep(.62,1.05,le),3.)*.18;ic*=1.-.75*smoothstep(.8,1.02,le);}',
    /* plaka */
    '   vec3 qc=tc<1e-4?vec3(0,0,1):vec3(id/tc*sin(tc),cos(tc));vec2 eg=(h2(g.zw)-.5)*.42;',
    '   float dg=sin(tc*8.-uT*1.9+rn*1.3);eg*=1.+.5*dg;',
    '   vec2 b2=g.xy/max(length(g.xy),1e-4)*smoothstep(.60,.95,d/max(k,.05))*.85;',
    '   vec3 N=normalize((qc.x+eg.x+b2.x)*s+(qc.y+eg.y+b2.y)*u+qc.z*f);N=normalize(mix(N,n,.25));',
    '   vec3 P=metal(N,rn*rn);P*=.55+.45*smoothstep(0.,.55,n.z);',
    '   float agiz=smoothstep(uPitch*2.1,.0,tc-uOpen);P+=uCore*agiz*.05*step(.05,uOpen);',
    '   float yay=exp(-pow((tc-uPulse*2.3)*4.5,2.))*step(.001,uPulse)*(1.-uPulse);',
    '   float akim=pow(max(0.,sin(tc*3.6-uT*(1.1+uWave*3.)+2.)),9.);',
    '   P+=uSeam*(yay*.13+akim*.015+uWave*.06*pow(max(dg,0.),2.))+uSeam*yeni*.42;',
    '   vec3 dk=uSeam*(.16+.55*akim+1.6*yay+uWave*.5*max(dg,0.))*smoothstep(uOpen+uPitch*.2,uOpen+uPitch,tc)*kur*(.35+.65*n.z);',
    '   float mer=smoothstep(uOpen+uPitch*.9,uOpen+uPitch*.1,th)*step(.02,uOpen);',
    '   vec3 S=mix(mix(vec3(.004,.005,.008)+dk,ic,mer),P,pl);S*=.35+.65*smoothstep(R,R-.10,r);',
    '   float dolu=smoothstep(.0,.55,uBuild)*.96;float as=max(pl,max(dolu,0.))*kenar;',
    '   c=mix(c,S,as);al=max(al,as);ek*=1.-as;',
    '  }else if(r<.80){float z=smoothstep(.1,.7,uBuild);al=max(al,z*.96);}',
    '  ek+=uSeam*.030*exp(-max(r-.94,0.)*13.)*step(.94,r)*smoothstep(.5,1.,uBuild)*smoothstep(uE,uE*.8,r);',
    '  c=max(c*1.25,0.);c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);c=pow(c,vec3(.4545));ek=pow(ek,vec3(.6))*.8;',
    '  o=vec4(c*al+ek,al);',
    '}'].join('\n').replace('void main(){', 'vec2 rot2D(float a,float e){a+=uT*.16;return vec2(cos(a),sin(a))*e;}\nvoid main(){');

  /** Ruh hâline göre çekirdek ve derz renkleri (doğrusal ışık) */
  var RENK = {
    scan: [[1.0, .055, .10], [.03, .62, .80]], lock: [[1.0, .05, .09], [.03, .62, .80]], listen: [[1.0, .07, .11], [.05, .95, 1.15]],
    analyze: [[1.0, .42, .05], [.95, .42, .06]], respond: [[1.0, .09, .13], [.05, 1.0, 1.25]], unknown: [[1.1, .03, .05], [1.0, .05, .09]],
    dark: [[.75, .015, .035], [.38, .012, .03]]
  };
  var DALGA = { analyze: 1, respond: .8, listen: .25 };

  CX.nanoEye = function (wrap) {
    var cv = document.createElement('canvas'), gl = null, E = 1.34;
    cv.className = 'nano-goz'; cv.setAttribute('aria-hidden', 'true');
    try { gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false }); } catch (e) { gl = null; }
    if (!gl) return null;
    var U = {}, lost = false;
    function setup() {
      var pr = gl.createProgram();
      [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (d) { var s = gl.createShader(d[0]); gl.shaderSource(s, d[1]); gl.compileShader(s); gl.attachShader(pr, s); });
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { if (window.console) console.warn('[CX:nano-eye]', gl.getProgramInfoLog(pr), gl.getShaderInfoLog(gl.getAttachedShaders(pr)[1])); return false; }
      gl.useProgram(pr);
      ['uG', 'uE', 'uT', 'uPx', 'uOpen', 'uBuild', 'uPitch', 'uPulse', 'uWave', 'uShake', 'uCore', 'uSeam'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var l = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
      return true;
    }
    if (!setup()) return null;
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; });
    cv.addEventListener('webglcontextrestored', function () { lost = !setup(); });
    wrap.insertBefore(cv, wrap.firstChild);
    wrap.classList.add('nano');

    var core = RENK.scan[0].slice(), seam = RENK.scan[1].slice(), wave = 0, open = .6, blinkAt = 0, blinkLen = 0, pulseAt = -1e4, size = 0;
    return {
      build: 1,
      blink: function (slow) { blinkAt = performance.now(); blinkLen = slow ? 420 : 300; },
      pulse: function () { pulseAt = performance.now(); },
      /** s: { now, size (css px), gx, gy (-1..1), pupil, state, dark } */
      render: function (s) {
        if (lost || !s.size) return;
        var lite = CX.kalite && CX.kalite() > 2, dpr = lite ? 1 : Math.min(window.devicePixelRatio || 1, 2), px = Math.round(s.size * E * dpr);
        if (px !== size) { size = px; cv.width = cv.height = px; }
        var hedef = RENK[s.dark ? 'dark' : s.state] || RENK.scan, k = CX.reduced ? 1 : .1, i;
        for (i = 0; i < 3; i++) { core[i] += (hedef[0][i] - core[i]) * k; seam[i] += (hedef[1][i] - seam[i]) * k; }
        wave += ((DALGA[s.state] || 0) - wave) * k;
        open += (.60 * (.55 + .45 * s.pupil) - open) * (CX.reduced ? 1 : .25);
        var b = (s.now - blinkAt) / blinkLen, kap = b >= 0 && b < 1 ? 1 - Math.pow(Math.sin(Math.PI * Math.min(1, b * 1.02)), .55) : 1, pu = (s.now - pulseAt) / 700;
        gl.viewport(0, 0, px, px); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(U.uE, E); gl.uniform1f(U.uT, CX.reduced ? 3 : (s.now / 1000) % 3600); gl.uniform1f(U.uPx, px);
        gl.uniform2f(U.uG, s.gx * .52, -s.gy * .52); gl.uniform1f(U.uOpen, open * kap - (1 - kap) * .3); gl.uniform1f(U.uBuild, this.build);
        gl.uniform1f(U.uPitch, s.size > 200 ? .085 : s.size > 90 ? .125 : .185); gl.uniform1f(U.uPulse, pu > 0 && pu < 1 ? pu : 0);
        gl.uniform1f(U.uWave, CX.reduced ? 0 : wave); gl.uniform1f(U.uShake, s.state === 'unknown' && !CX.reduced ? 1 : 0);
        gl.uniform3fv(U.uCore, core); gl.uniform3fv(U.uSeam, seam);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
  };
})();
