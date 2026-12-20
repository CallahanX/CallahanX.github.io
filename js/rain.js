/* ==========================================================
   CALLAHAN // rain.js — Arka plan kod akışı
   C, Linux ve ağ belirteçlerinden oluşan, düşük opaklıklı dikey
   akış. Yeşil "hacker" paleti yerine kırmızı / cyan / gri tonlar.
   - Yaklaşık 24 fps ile sınırlı (göz yormaz, CPU dostu)
   - Sekme gizlenince (visibilitychange) döngü tamamen durur
   - prefers-reduced-motion açıksa tek kare statik doku çizilir
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX;
  if (!CX || !CX.register) return;

  var TOKENS = [
    'int', 'void', 'char*', 'malloc()', 'free()', '#include', 'struct', 'uint8_t', '0x1F', '&&', '->', '{ }', 'return 0;',
    'sudo', 'chmod 600', 'grep', 'ssh', 'ls -la', 'tail -f', 'systemctl', '/etc/hosts', 'iptables', 'ufw',
    'TCP', 'UDP', 'SYN', 'ACK', 'TLS 1.3', ':443', ':22', '10.0.0.1', '255.255.255.0', 'ARP', 'DNS', 'ICMP', 'nmap', 'tshark',
    '0', '1', '0', '1', 'ff', 'a3', '7e', '::'
  ];
  var COLORS = ['rgba(229,35,58,', 'rgba(34,211,238,', 'rgba(160,166,178,'];

  CX.register('rain', function () {
    var canvas = CX.$('#code-rain');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var W = 0, H = 0, colW = 0, cols = [];
    var FONT = 13;
    var rafId = 0, last = 0, STEP = 1000 / 24;

    // Derinlik: her sütun bir katmanda (uzak = küçük, soluk, yavaş; yakın = büyük, net, hızlı)
    function newDrop(i, initial) {
      var z = 0.45 + Math.random() * 0.55;
      return {
        x: i * colW + 6 + (Math.random() - 0.5) * colW * 0.4,
        y: initial ? Math.random() * H : -Math.random() * H * 0.5,
        z: z,
        size: Math.round(9 + z * 5),
        speed: (0.4 + Math.random() * 0.9) * z,
        color: COLORS[Math.random() < 0.14 ? 0 : (Math.random() < 0.55 ? 1 : 2)],
        alpha: (0.12 + Math.random() * 0.3) * (0.6 + z * 0.6),
        trail: [],
        gap: 0
      };
    }

    function resize() {
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      colW = W < 640 ? 78 : 104;
      var n = Math.ceil(W / colW);
      cols = [];
      for (var i = 0; i < n; i++) cols.push(newDrop(i, true));
      ctx.font = FONT + 'px "JetBrains Mono", ui-monospace, monospace';
      ctx.textBaseline = 'top';
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < cols.length; i++) {
        var d = cols[i];
        d.y += d.speed * 6;
        d.gap -= d.speed * 6;
        if (d.gap <= 0) {
          d.trail.unshift({ t: TOKENS[(Math.random() * TOKENS.length) | 0], y: d.y });
          d.gap = d.size * 1.8;
          if (d.trail.length > 12) d.trail.pop();
        }
        ctx.font = d.size + 'px "JetBrains Mono", ui-monospace, monospace';
        for (var k = d.trail.length - 1; k >= 0; k--) {
          var tk = d.trail[k];
          var f = 1 - k / d.trail.length;
          var a = d.alpha * f * f;              // yumuşak, karesel sönme
          if (a <= 0.01) continue;
          if (k === 0 && d.z > 0.75) {           // yakın katmanın başı hafifçe parlar
            ctx.shadowColor = d.color + '0.8)'; ctx.shadowBlur = 8;
            ctx.fillStyle = d.color + Math.min(a * 2, 0.85).toFixed(3) + ')';
            ctx.fillText(tk.t, d.x, tk.y);
            ctx.shadowBlur = 0;
          } else {
            ctx.fillStyle = d.color + (k === 0 ? Math.min(a * 1.6, 0.7) : a).toFixed(3) + ')';
            ctx.fillText(tk.t, d.x, tk.y);
          }
        }
        var tail = d.trail.length ? d.trail[d.trail.length - 1].y : d.y;
        if (tail > H + 20) cols[i] = newDrop(i, false);
      }
    }

    function loop(now) {
      rafId = 0;
      if (!CX.pageVisible) return;
      if (now - last >= STEP) { last = now; draw(); }
      rafId = requestAnimationFrame(loop);
    }
    function start() { if (!rafId && CX.pageVisible && !CX.reduced) rafId = requestAnimationFrame(loop); }
    function stop() { if (rafId) cancelAnimationFrame(rafId); rafId = 0; }

    var rt = 0;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(CX.safe('rain-resize', function () { resize(); if (CX.reduced) { for (var i = 0; i < 40; i++) draw(); } }), 150); });
    document.addEventListener('cx:visibility', function (e) { e.detail ? start() : stop(); });

    resize();
    if (CX.reduced) { for (var j = 0; j < 40; j++) draw(); return; }
    start();
  });
})();
