/* ==========================================================
   CALLAHAN // ev-kart.js — Akıllı Ev: Arduino UNO ve ona bağlı parçalar
   projects/akilli-ev/akilli_ev/akilli_ev.ino kodunun derlenmiş halini
   tarayıcıda çalıştırır (avr8js). Evin hiçbir davranışı burada yazılı
   değildir: kart girişleri okur, pinleri sürer; bu dosya yalnızca
   pinlerdeki gerçek işaretleri çözer (servo darbesi, LCD veri yolu,
   NeoPixel bitleri, buzzer frekansı, DHT11 hattı, seri port).
   ========================================================== */
(function () {
  'use strict';
  var EV = window.EV = window.EV || {}, HZ = 16e6, US = 16;

  EV.Kart = function () {
    var A = window.AVR8, ham = atob(window.EV_KOD.rom), prog = new Uint16Array(0x4000), i;
    var b8 = new Uint8Array(prog.buffer);
    for (i = 0; i < ham.length; i++) b8[i] = ham.charCodeAt(i);

    var giris = { pir: false, gaz: 110, ldr: 200, toprak: 420, sicaklik: 24, nem: 45 };
    var cikis = { servo: 0, role: false, halka: new Uint8Array(36), halkaNo: 0, salon: 0, mutfak: 0, bahce: 0, L: 0, sesler: [], ses: 0,
      lcd: { ddram: new Uint8Array(80).fill(32), cgram: new Uint8Array(64), acik: false, no: 0 }, tx: 0, rx: 0 };
    var iz = new Uint8Array(0x4000);          // son okumadan beri çalışan komutlar
    var cpu, uart, pD, pB, pC, adc, kuyruk = [], uyku = false, satir = '', dinle = [], mesgul = 0;

    /* ---- Harita: komut adresi → kaynak satırı ---- */
    var satirNo = new Uint16Array(0x4000), h = window.EV_KOD.harita, a0 = 0, n0 = 0, son = 0;
    for (i = 0; i < h.length; i += 2) { a0 += h[i]; for (; son < a0; son++) satirNo[son] = n0; n0 += h[i + 1]; }

    /* ---- Darbe ölçerler ---- */
    var olc = { D5: [0, 0, 0], D6: [0, 0, 0], C5: [0, 0, 0], B5: [0, 0, 0] };   // [durum, son değişim, yüksekte geçen]
    function duzey(o, v) { var t = cpu.cycles; if (o[0]) o[2] += t - o[1]; o[1] = t; o[0] = v; }
    function oran(o, sure) { duzey(o, o[0]); var r = o[2] / sure; o[2] = 0; return r > 1 ? 1 : r; }

    var servoBas = 0, buzBas = 0, buzF = 0, buzA = 0, buzSon = 0, pixBas = 0, pixSon = 0, pixBit = 0, pixBay = 0, tampon = new Uint8Array(64);

    /* ---- HD44780: 4 bitlik veri yolu, EN düşerken okunur ---- */
    var dort = false, ust = -1, adres = 0, cg = false;
    function lcdYaz(rs, q) {
      if (!dort) { lcdBayt(rs, q << 4); if (q === 2) dort = true; return; }
      if (ust < 0) { ust = q; return; }
      var v = ust << 4 | q; ust = -1; lcdBayt(rs, v);
    }
    function lcdBayt(rs, v) {
      var L = cikis.lcd; L.no++;
      if (rs) { if (cg) { L.cgram[adres & 63] = v; adres = adres + 1 & 63; } else { L.ddram[(adres & 64 ? 40 : 0) + (adres & 63) % 40] = v; adres = adres + 1 & 127; } return; }
      if (v & 128) { adres = v & 127; cg = false; }
      else if (v & 64) { adres = v & 63; cg = true; }
      else if (v & 32) { if (v & 16) dort = false; }
      else if (v & 8) L.acik = !!(v & 4);
      else if (v & 2) { adres = 0; cg = false; }
      else if (v & 1) { L.ddram.fill(32); adres = 0; cg = false; }
    }

    /* ---- DHT11: kart hattı 18 ms aşağı çekip bırakınca 40 bit yollar ---- */
    var dhtBas = 0, dhtAsagi = false;
    function dhtYolla() {
      var g = giris, v = [Math.round(g.nem), 0, Math.round(g.sicaklik), 0], t = 30 * US;
      v.push(v[0] + v[1] + v[2] + v[3] & 255);
      function kur(deger, sure) { cpu.addClockEvent(function () { pD.setPin(4, deger); }, t); t += sure * US; }
      kur(0, 80); kur(1, 80);
      v.forEach(function (b) { for (var k = 7; k >= 0; k--) { kur(0, 50); kur(1, b >> k & 1 ? 70 : 26); } });
      kur(0, 50); kur(1, 1);
    }

    function dPort(v, e) {
      var d = v ^ e, t = cpu.cycles;
      if (d & 8) {                                                     // D3 buzzer
        if (v & 8) {
          var p = t - buzBas, f = HZ / p; buzBas = t;
          if (p < HZ / 60) {                                           // halka boyanırken kesmeler gecikir: tek bozuk periyot sayılmaz
            if (Math.abs(f - buzF) > buzF * 0.012 && Math.abs(f - buzA) < f * 0.012) { buzF = f; cikis.sesler.push(t - p, f); }
            buzA = f; buzSon = t;
          }
        }
      }
      if (d & 32) duzey(olc.D5, v & 32 ? 1 : 0);
      if (d & 64) duzey(olc.D6, v & 64 ? 1 : 0);
      var cik = cpu.data[A.portDConfig.DDR] & 16;                      // D4 DHT11
      if (cik && !(v & 16)) { if (!dhtAsagi) { dhtAsagi = true; dhtBas = t; } }
      else if (!cik && dhtAsagi) { dhtAsagi = false; if (t - dhtBas > 15000 * US) dhtYolla(); }
    }
    function bPort(v, e) {
      var d = v ^ e;
      if (d & 2) { if (v & 2) servoBas = cpu.cycles; else { var us = (cpu.cycles - servoBas) / US; if (us > 400 && us < 2600) cikis.servo = Math.max(0, Math.min(180, (us - 544) / (2400 - 544) * 180)); } }
      if (d & 1 && !(v & 1)) lcdYaz(cpu.data[A.portDConfig.PORT] >> 7 & 1, v >> 2 & 15);
      if (d & 32) duzey(olc.B5, v & 32 ? 1 : 0);
    }
    function cPort(v, e) {
      var d = v ^ e, t = cpu.cycles;
      if (d & 16) {                                                    // A4 NeoPixel
        if (v & 16) { if (t - pixSon > 40 * US) { pixBay = pixBit = 0; } pixBas = t; }
        else {
          tampon[pixBay] = tampon[pixBay] << 1 | (t - pixBas > 9 ? 1 : 0); pixSon = t;
          if (++pixBit === 8) { pixBit = 0; if (++pixBay === 36) { for (var k = 0; k < 36; k += 3) { cikis.halka[k] = tampon[k + 1]; cikis.halka[k + 1] = tampon[k]; cikis.halka[k + 2] = tampon[k + 2]; } cikis.halkaNo++; pixBay = 0; } }
        }
      }
      if (d & 32) duzey(olc.C5, v & 32 ? 1 : 0);
      if (d & 8) cikis.role = !(v & 8);                                // röle LOW ile çeker
    }

    function kur() {
      cpu = new A.CPU(prog, 0x800);
      pD = new A.AVRIOPort(cpu, A.portDConfig); pB = new A.AVRIOPort(cpu, A.portBConfig); pC = new A.AVRIOPort(cpu, A.portCConfig);
      new A.AVRTimer(cpu, A.timer0Config); new A.AVRTimer(cpu, A.timer1Config); new A.AVRTimer(cpu, A.timer2Config);
      adc = new A.AVRADC(cpu, A.adcConfig);
      uart = new A.AVRUSART(cpu, A.usart0Config, HZ);
      pD.addListener(dPort); pB.addListener(bPort); pC.addListener(cPort);
      pD.setPin(4, true); pD.setPin(0, true);
      uart.onByteTransmit = function (b) {
        cikis.tx = cpu.cycles;
        if (b === 10) { var s = satir; satir = ''; dinle.forEach(function (f) { f(s); }); } else if (b !== 13) satir += String.fromCharCode(b);
      };
      uart.onRxComplete = function () { cikis.rx = cpu.cycles; };
      uyku = false; kuyruk = []; satir = ''; dort = cg = false; ust = -1; adres = 0; dhtAsagi = false; buzF = 0; buzBas = buzSon = servoBas = 0;
      cikis.lcd.ddram.fill(32); cikis.lcd.acik = false; cikis.lcd.no++; cikis.halka.fill(0); cikis.halkaNo++; cikis.role = false; cikis.sesler.length = 0; cikis.ses = 0;
      Object.keys(olc).forEach(function (k) { olc[k][0] = olc[k][1] = olc[k][2] = 0; });
    }
    kur();

    /** Kartı verilen süre (saniye) kadar çalıştırır. Kod uykudayken zaman atlanır, işlemci boşuna dönmez. */
    function calis(sn) {
      var bas = cpu.cycles, hedef = bas + Math.round(sn * HZ), g = giris, v = adc.channelValues, ins = A.avrInstruction, n = 0, e;
      v[0] = g.gaz * 5 / 1024 + 0.002; v[1] = g.ldr * 5 / 1024 + 0.002; v[2] = g.toprak * 5 / 1024 + 0.002;
      pD.setPin(2, !!g.pir);
      cikis.basla = bas;
      while (cpu.cycles < hedef) {
        if (uyku) {
          while (cpu.nextInterrupt < 0) {
            e = cpu.nextClockEvent;
            if (!e || e.cycles > hedef) { cpu.cycles = hedef; break; }
            if (e.cycles > cpu.cycles) cpu.cycles = e.cycles;
            cpu.tick();
            if (!cpu.interruptsEnabled) { uyku = false; break; }       // tick kesmeyi çalıştırdı
          }
          if (cpu.cycles >= hedef && cpu.nextInterrupt < 0 && uyku) break;
          uyku = false;
          cpu.tick();
          continue;
        }
        if (kuyruk.length && !uart.rxBusy && !(cpu.data[0xc0] & 128)) uart.writeByte(kuyruk.shift());
        if (prog[cpu.pc] === 0x9588 && cpu.data[0x53] & 1) { cpu.pc++; cpu.cycles++; uyku = true; continue; }
        iz[cpu.pc] = 1;
        ins(cpu); cpu.tick(); n++;
      }
      var s = cpu.cycles - bas;
      cikis.salon = oran(olc.D5, s); cikis.mutfak = oran(olc.D6, s); cikis.bahce = oran(olc.C5, s); cikis.L = oran(olc.B5, s);
      if (buzF && cpu.cycles - buzSon > HZ / 90) { cikis.sesler.push(buzSon, 0); buzF = 0; }
      cikis.ses = buzF; cikis.son = cpu.cycles; mesgul = n / (sn * HZ);
    }

    return {
      giris: giris, cikis: cikis, calis: calis, sifirla: kur, HZ: HZ,
      get yuk() { return mesgul; },
      get saat() { return cpu.cycles / HZ; },
      gonder: function (s) { for (var k = 0; k < s.length; k++) kuyruk.push(s.charCodeAt(k)); },
      satirda: function (f) { dinle.push(f); },
      /** Son çağrıdan beri çalışan kaynak satırları (ev-sayfa.js kod panelinde yakar). */
      izle: function (f) { for (var k = 0; k < 0x4000; k++) if (iz[k]) { iz[k] = 0; if (satirNo[k]) f(satirNo[k]); } },
      metin: function (r) { var s = '', d = cikis.lcd.ddram; for (var k = 0; k < 16; k++) s += String.fromCharCode(d[r * 40 + k]); return s; }
    };
  };
})();
