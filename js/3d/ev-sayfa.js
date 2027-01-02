/* ==========================================================
   CALLAHAN // ev-sayfa.js — akilli-ev.html
   Sanal Arduino (ev-kart.js) ile 3D evi (ev-sahne.js) birlikte yürütür
   ve sayfadaki düğmeleri bağlar. Telefon ekranı karta yalnızca harf
   yollar; düğmelerin yanık ya da sönük görünmesi de karttan dönen
   durum satırından gelir.
   ========================================================== */
(function () {
  'use strict';
  var CX = window.CX, EV = window.EV;
  if (!CX || !CX.register) return;
  var $ = CX.$, $$ = CX.$$;

  CX.EN_EXTRA = {
    'ev.docTitle': 'Smart Home · 3D Simulation · callahan.exe',
    'ev.desc': '3D simulation of an Arduino smart home project: the real Arduino code runs in your browser. Try the lights, garage door, gas alarm and garden watering.',
    'ev.ad': 'Smart Home', 'ev.alt': '3D Simulation', 'ev.kodac': 'Arduino code', 'ev.ses1': 'Sound on', 'ev.ses0': 'Sound off',
    'ev.sahne': '3D smart home model', 'ev.tuval': 'Drag to rotate the model', 'ev.kam': 'Viewpoint', 'ev.dene': 'Try the house', 'ev.tel': 'Phone app', 'ev.kodaria': 'Arduino code and serial monitor', 'ev.kapat': 'Close',
    'ev.k1': 'Overview', 'ev.k2': 'Garage', 'ev.k3': 'Living room', 'ev.k4': 'Kitchen', 'ev.k5': 'Garden', 'ev.k6': 'Arduino', 'ev.k7': 'Display',
    'ev.yakin': 'Zoom in', 'ev.uzak': 'Zoom out', 'ev.sol': 'Left', 'ev.sag': 'Right', 'ev.geri': 'Back', 'ev.ileri': 'Forward',
    'ev.giris': 'These are the parts of the kit. Press start and each one moves to its place in the house, the wires are laid and the Arduino starts running.',
    'ev.baslat': 'Start the simulation',
    'ev.gel': 'Bring the car home', 'ev.sur': 'Drive it yourself', 'ev.gaz': 'Leak some gas', 'ev.gece': 'Make it night', 'ev.kuru': 'Dry the soil', 'ev.sok': 'Take it apart',
    'ev.yok': 'This browser could not start 3D graphics. Update it or try again on another device.',
    'ev.telad': 'Phone', 'ev.al1': 'Gas leak', 'ev.al2': 'Mute the siren', 'ev.o1': 'Temp.', 'ev.o2': 'Humidity', 'ev.o3': 'Gas', 'ev.o4': 'Soil',
    'ev.t1': 'Lights', 'ev.halka': 'Colour ring', 'ev.oto': 'Turn the garden light on by itself when it gets dark', 'ev.t2': 'Garage and garden', 'ev.kapi0': 'Open the door', 'ev.sula': 'Water the garden',
    'ev.t3': 'Light show', 'ev.s1': 'Turkish March', 'ev.s3': 'Ode to Joy', 'ev.t4': 'LCD game', 'ev.oyun0': 'Start the game', 'ev.serit': 'Change lane', 'ev.ipucu': 'Change lane when an obstacle comes. The space bar works too.',
    'ev.kod1': 'Code', 'ev.kod2': 'Serial monitor', 'ev.kodnot': 'The glowing lines are running on the Arduino right now.', 'ev.kmt': 'Send a command to the board', 'ev.kmtph': 'Command: S, s, K, k, 1, G…', 'ev.gndr': 'Send',
    'ev.h1': 'From kit to smart home',
    'ev.p1': 'We built the house with Robotistan\'s Arduino smart home kit. Its lights were switched from a phone over Bluetooth. It had a system that detected gas leaks and a garage door that a servo motor opened when a car came close.',
    'ev.p2': 'This page rebuilds that house in 3D. The proportions were measured from the photo of the kit and the parts were modelled at their real size. The night light, garden watering, light show and LCD game were added later for the simulation.',
    'ev.h2': 'What does the house react to?',
    'ev.b1': 'Garage door', 'ev.b1p': 'The PIR sensor sees movement in front of the door and the SG90 servo lifts it by 90 degrees. Five seconds after the movement ends the door comes down. The sensor cannot see a car inside, so on the way out the door is opened from the phone.', 'ev.b1d': 'Bring the car home',
    'ev.b2': 'Gas leak', 'ev.b2p': 'When the MQ-2 reading passes 400 the siren sounds, the red LED flashes and a warning appears on the display. The garage door opens as well to let fresh air in. The alarm ends once the reading stays below 250 for three seconds.', 'ev.b2d': 'Leak some gas',
    'ev.b3': 'Phone control', 'ev.b3p': 'Each button on the phone sends a single letter to the HC-06 module: S turns the living room light on, s turns it off, K lifts the door. The board sends its status back twice a second.', 'ev.b3d': 'Turn on the living room light',
    'ev.b4': 'Night light', 'ev.b4p': 'The LDR\'s resistance rises in the dark and the board reads it on an analog input. When the room gets dark the garden light turns on, and when it is bright again it turns off.', 'ev.b4d': 'Turn the room lights off',
    'ev.b5': 'Garden watering', 'ev.b5p': 'When soil moisture drops below 30 percent the relay clicks and the pump in the glass waters the plant. It stops at 60 percent.', 'ev.b5d': 'Dry the soil',
    'ev.b6': 'Fun', 'ev.b6p': 'The buzzer plays three classical tunes while the NeoPixel ring and the room lights follow the notes. There is also a two-lane car game on the LCD, where the car and the obstacles are custom characters defined by the code.', 'ev.b6d': 'Start the light show',
    'ev.h3': 'The house on screen runs real Arduino code',
    'ev.a1': 'The code was written and compiled', 'ev.a1p': 'akilli_ev.ino was compiled for the Arduino UNO: 16 KB, half of the board\'s memory.',
    'ev.a2': 'There is a virtual UNO in the browser', 'ev.a2p': 'avr8js emulates the ATmega328P processor. The compiled code runs inside it instruction by instruction.',
    'ev.a3': 'The pins are decoded', 'ev.a3p': 'Servo pulses, the LCD data bus, NeoPixel bits and the buzzer frequency are read from the pins, just as on a real board.',
    'ev.a4': 'The 3D house follows', 'ev.a4p': 'The car, the gas and the light change the sensor values. Only the code decides what happens next.',
    'ev.p3': 'The code was written for the Arduino IDE and can be uploaded to a real board with the same wiring. It has not been tried on a real board yet. The Servo and LiquidCrystal libraries come with the IDE, and Adafruit NeoPixel is installed from the Library Manager.',
    'ev.indir': 'Download the code (.ino)', 'ev.canli': 'Watch it run',
    'ev.h4': 'Wiring', 'ev.p4': 'All 20 pins of the UNO are in use. That is why the rain sensor and the RFID reader stayed on the table: the RFID reader alone needs five pins.', 'ev.th2': 'Part', 'ev.th3': 'Job',
    'ev.not': 'The inner walls, furniture, plant pot and glass are not in the kit, they were added for the simulation. The code was written for this simulation too. Graphics run on three.js and the processor on avr8js, both under the MIT licence.'
  };
  [
    ["HC-06 Bluetooth", "Talks to the phone. The module's RX pin needs 3.3 V, so D1 goes through a resistor divider."],
    ["HC-SR501 PIR", "Sees movement in front of the garage"],
    ["Buzzer and red LED", "Siren and tunes"],
    ["DHT11", "Temperature and humidity"],
    ["Yellow LEDs", "Living room and kitchen lights"],
    ["2x16 LCD", "4-bit data bus: RS, EN, D4–D7"],
    ["SG90 servo", "Garage door"],
    ["MQ-2", "Flammable gas and smoke"],
    ["LDR", "Ambient light, using the board's internal resistor"],
    ["Soil moisture sensor", "Moisture of the plant pot"],
    ["Relay", "Switches the water pump"],
    ["NeoPixel ring", "12 colour LEDs on a single wire"],
    ["Yellow LED", "Garden light"]
  ].forEach(function (p, i) { CX.EN_EXTRA['ev.pa' + (i + 1)] = p[0]; CX.EN_EXTRA['ev.pg' + (i + 1)] = p[1]; });

  function L(tr, en) { return CX.pick({ tr: tr, en: en }); }

  /* Dokunulan parça: adı ve evdeki işi */
  var PARCA = {
    uno: [['Arduino UNO', 'Evin beyni. Kod bu kartın üzerindeki ATmega328P işlemcisinde çalışır.'], ['Arduino UNO', 'The brain of the house. The code runs on its ATmega328P processor.']],
    hc06: [['HC-06 Bluetooth', 'Telefondan gelen harfleri karta seri porttan iletir.'], ['HC-06 Bluetooth', 'Passes the letters coming from the phone to the board over the serial port.']],
    lcd: [['2x16 LCD ekran', 'Sıcaklık, nem ve uyarıları gösterir. Oyun da burada oynanır.'], ['2x16 LCD', 'Shows temperature, humidity and warnings. The game is played here too.']],
    pir: [['HC-SR501 PIR sensörü', 'Kapının önünde hareket olunca D2 pinini 5 volta çeker.'], ['HC-SR501 PIR sensor', 'Pulls pin D2 high when something moves in front of the door.']],
    buzzer: [['Buzzer', 'Gaz alarmında siren, şovda müzik çalar.'], ['Buzzer', 'Siren for the gas alarm, music for the show.']],
    servo: [['SG90 servo motor', 'Garaj kapısını 0 ile 90 derece arasında döndürür.'], ['SG90 servo motor', 'Turns the garage door between 0 and 90 degrees.']],
    mq2: [['MQ-2 gaz sensörü', 'Yanıcı gaz arttıkça A0 pinindeki gerilim yükselir.'], ['MQ-2 gas sensor', 'The voltage on pin A0 rises with flammable gas.']],
    dht: [['DHT11', 'Sıcaklık ve nemi tek kablodan 40 bitlik veriyle yollar.'], ['DHT11', 'Sends temperature and humidity as 40 bits over a single wire.']],
    halka: [['NeoPixel halka', '12 renkli LED, hepsi tek pinden sürülür.'], ['NeoPixel ring', '12 colour LEDs, all driven from one pin.']],
    ledKirmizi: [['Kırmızı LED', 'Buzzer ile aynı pinde: siren çalınca yanıp söner.'], ['Red LED', 'Shares the buzzer pin, so it flashes with the siren.']],
    ledSalon: [['Salon ışığı', 'D5 pinindeki sarı LED. Yavaşça açılıp kapanır.'], ['Living room light', 'Yellow LED on pin D5. It fades in and out.']],
    ledMutfak: [['Mutfak ışığı', 'D6 pinindeki sarı LED.'], ['Kitchen light', 'Yellow LED on pin D6.']],
    ledBahce: [['Bahçe ışığı', 'A5 pinindeki sarı LED. Gece kendiliğinden yanar.'], ['Garden light', 'Yellow LED on pin A5. It turns on by itself at night.']],
    ldr: [['LDR', 'Işık azaldıkça direnci artar, kart geceyi böyle anlar.'], ['LDR', 'Its resistance rises as light fades. That is how the board knows it is night.']],
    role: [['Röle', 'Küçük bir akımla su pompasının devresini açıp kapatır.'], ['Relay', 'Switches the water pump circuit with a small current.']],
    lm393: [['LM393 kartı', 'Sensör çubuğunun sinyalini karta uygun gerilime çevirir.'], ['LM393 board', 'Turns the probe signal into a voltage the board can read.']],
    catal: [['Toprak nem sensörü', 'Islak toprak akımı daha iyi iletir, değer buradan okunur.'], ['Soil moisture sensor', 'Wet soil conducts better, and that is what it measures.']],
    pompa: [['Su pompası', 'Röle çekince bardaktaki suyu saksıya basar.'], ['Water pump', 'Pumps water from the glass to the pot when the relay closes.']],
    yagmur: [['Yağmur sensörü', 'Kitten çıkar. UNO\'da boş pin kalmadığı için kurulumda yok.'], ['Rain sensor', 'Part of the kit. Not installed because the UNO has no free pin left.']],
    rc522: [['RC522 RFID okuyucu', 'Kitten çıkar. Tek başına beş pin istediği için kurulumda yok.'], ['RC522 RFID reader', 'Part of the kit. Not installed because it needs five pins.']],
    anahtarlik: [['RFID anahtarlık', 'RC522 okuyucunun tanıdığı etiket.'], ['RFID key fob', 'The tag that the RC522 reader recognises.']],
    serit: [['Bağlantı şeridi', '5V ve GND hatlarını bütün parçalara dağıtır.'], ['Header strip', 'Shares 5V and GND with every part.']],
    vida: [['Vidalar', 'Parçaları dekota duvarlara sabitler.'], ['Screws', 'Hold the parts on the foam board walls.']],
    usb: [['USB kablo', 'Kodu bilgisayardan karta yükler.'], ['USB cable', 'Uploads the code from the computer to the board.']],
    jumper: [['Jumper kablolar', 'Parçaları karta bağlar.'], ['Jumper wires', 'Connect the parts to the board.']],
    direnc: [['Dirençler', 'LED\'lerin akımını sınırlar, HC-06 için gerilimi böler.'], ['Resistors', 'Limit the LED current and divide the voltage for the HC-06.']]
  };
  var RENK = [['kapalı', 'off'], ['sıcak beyaz', 'warm white'], ['kırmızı', 'red'], ['mavi', 'blue'], ['yeşil', 'green'], ['mor', 'purple']];

  CX.register('akilli-ev', function () {
    var govde = $('#ev-govde'), sahneEl = $('#ev-sahne'), cv = $('#ev-tuval');
    if (!govde || !cv) return;
    var tel = $('#ev-tel'), basla = $('#ev-basla'), haberEl = $('#ev-haber'), etiket = $('#ev-etiket');
    var kaba = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    var dusuk = kaba || (navigator.hardwareConcurrency || 8) <= 4;
    var zaman = 0, oyunT = -9, kart, S, durum = null, sarki = 0, bagli = false, elle = false, oynandi = false, basladi = false, sokuluyor = false;

    try { kart = EV.Kart(); S = EV.Sahne(cv, kart, { dusuk: dusuk, olay: CX.safe('ev-olay', olay) }); }
    catch (e) { $('#ev-yok').hidden = false; basla.hidden = true; cv.hidden = true; if (window.console) console.warn('[CX:akilli-ev]', e); return; }

    /* ================= HABER: sahnenin altındaki tek satır ================= */
    var haberT = 0, sonHaber = null;
    function haber(tr, en, sure) {
      sonHaber = [tr, en]; haberEl.textContent = L(tr, en); haberEl.classList.add('acik'); clearTimeout(haberT);
      haberT = setTimeout(function () { haberEl.classList.remove('acik'); }, sure || 5200);
    }

    /* ================= SES: buzzer pinindeki gerçek frekans ================= */
    var ses = null, sesAcik = true;
    function sesKur() {
      if (ses || !(window.AudioContext || window.webkitAudioContext)) return;
      try {
        var x = new (window.AudioContext || window.webkitAudioContext)(), o = x.createOscillator(), g = x.createGain(), f = x.createBiquadFilter(), ana = x.createGain();
        o.type = 'square'; f.type = 'bandpass'; f.frequency.value = 2100; f.Q.value = 0.45; g.gain.value = 0; ana.gain.value = sesAcik ? 0.13 : 0;
        o.connect(g); g.connect(f); f.connect(ana); ana.connect(x.destination); o.start();
        // servo mırıltısı ve röle tıkırtısı: aynı ana kazançtan geçer
        var s = x.createOscillator(), sg = x.createGain(), sf = x.createBiquadFilter(); s.type = 'sawtooth'; s.frequency.value = 148; sf.type = 'bandpass'; sf.frequency.value = 900; sf.Q.value = 1.2; sg.gain.value = 0; s.connect(sf); sf.connect(sg); sg.connect(ana); s.start();
        ses = { x: x, o: o, g: g.gain, f: o.frequency, ana: ana.gain, servo: sg.gain, role: false, aci: 0, kayma: null };
      } catch (e) { ses = null; }
    }
    function tik() { var x = ses.x, b = x.createBuffer(1, 900, x.sampleRate), v = b.getChannelData(0), i; for (i = 0; i < 900; i++) v[i] = (Math.random() * 2 - 1) * Math.exp(-i / 90); var n = x.createBufferSource(); n.buffer = b; n.connect(x.destination); var g = x.createGain(); g.gain.value = 0.12; n.disconnect(); n.connect(g); g.connect(x.destination); n.start(); }
    function sesYurut(dt) {
      var C = kart.cikis, s = C.sesler, i; if (!ses) { s.length = 0; return; }
      var x = ses.x, simdi = x.currentTime;
      if (x.state !== 'running' || !sesAcik) { s.length = 0; ses.kayma = null; return; }
      var k = simdi + 0.05 - C.basla / kart.HZ; if (ses.kayma === null || Math.abs(ses.kayma - k) > 0.09) ses.kayma = k;
      for (i = 0; i < s.length; i += 2) { var t = Math.max(simdi, s[i] / kart.HZ + ses.kayma); if (s[i + 1]) { ses.f.setValueAtTime(s[i + 1], t); ses.g.setTargetAtTime(1, t, 0.0012); } else ses.g.setTargetAtTime(0, t, 0.004); }
      s.length = 0;
      var hiz = Math.abs(C.servo - ses.aci) / Math.max(dt, 0.001); ses.aci = C.servo; ses.servo.setTargetAtTime(hiz > 8 ? 0.5 : 0, simdi, 0.03);
      if (C.role !== ses.role) { ses.role = C.role; tik(); }
    }
    function sesSus() { if (ses) { ses.g.cancelScheduledValues(0); ses.g.setTargetAtTime(0, ses.x.currentTime, 0.01); ses.servo.setTargetAtTime(0, ses.x.currentTime, 0.01); ses.kayma = null; } }
    var sesD = $('#ev-ses');
    function sesYaz() { sesD.textContent = sesAcik ? L('Ses açık', 'Sound on') : L('Ses kapalı', 'Sound off'); sesD.setAttribute('aria-pressed', String(sesAcik)); }
    sesD.removeAttribute('data-i18n');
    sesD.addEventListener('click', function () { sesAcik = !sesAcik; if (sesAcik) sesKur(); if (ses) { if (!sesAcik) sesSus(); ses.ana.setTargetAtTime(sesAcik ? 0.13 : 0, ses.x.currentTime, 0.02); if (sesAcik && ses.x.resume) ses.x.resume(); } sesYaz(); });

    /* ================= TELEFON ================= */
    function yolla(s) { if (!S.d.hazir) return; kart.gonder(s); seriYaz(L('Telefon: ', 'Phone: ') + s, 'git'); }
    var bt = $('#ev-bt');
    function btYaz() { bt.textContent = bagli ? L('HC-06 bağlı', 'HC-06 connected') : S.d.hazir ? L('HC-06 aranıyor', 'Looking for HC-06') : 'HC-06'; bt.setAttribute('data-durum', bagli ? 'bagli' : S.d.hazir ? 'ariyor' : 'yok'); }
    function bas(el, v) { el.setAttribute('aria-pressed', String(!!v)); }
    function metin(el, tr, en) { var s = L(tr, en); if (el.textContent !== s) el.textContent = s; }
    var E = {}; ['o1', 'o2', 'o3', 'o4', 'alarm', 'halka', 'oto', 'kapi', 'sula', 'oyun', 'serit', 'ipucu', 'gaz', 'gece', 'araba', 'sur', 'sustur'].forEach(function (k) { E[k] = $('#ev-' + k); });
    ['halka', 'kapi', 'oyun', 'serit', 'ipucu', 'gaz', 'gece', 'araba'].forEach(function (k) { E[k].removeAttribute('data-i18n'); });
    var isikD = $$('[data-isik]'), sarkiD = $$('[data-sarki]'), telD = $$('button, input', tel);
    function telAc(v) { telD.forEach(function (b) { b.disabled = !v; }); }
    function telYaz() {
      var d = durum || { t: 0, n: 0, g: 0, p: 0, b: 8, a: 0, r: 0, o: 0, s: 0 }, b = d.b, alarm = !!(b & 16);
      var olcum = durum && d.n; E.o1.textContent = olcum ? d.t + '°' : '–'; E.o2.textContent = olcum ? L('%' + d.n, d.n + '%') : '–'; E.o3.textContent = durum ? d.g : '–'; E.o4.textContent = durum ? L('%' + d.p, d.p + '%') : '–';
      E.o3.parentNode.classList.toggle('uyari', alarm);
      E.alarm.hidden = !alarm; E.sustur.hidden = !!(b & 128);
      isikD.forEach(function (x) { bas(x, b & { salon: 1, mutfak: 2, bahce: 4 }[x.getAttribute('data-isik')]); });
      E.oto.checked = !!(b & 8);
      bas(E.halka, d.r); metin(E.halka, 'Halka: ' + RENK[d.r][0], 'Ring: ' + RENK[d.r][1]);
      bas(E.kapi, d.a > 0); metin(E.kapi, d.a > 0 ? 'Kapıyı kapat' : 'Kapıyı aç', d.a > 0 ? 'Close the door' : 'Open the door');
      bas(E.sula, b & 32);
      sarkiD.forEach(function (x) { bas(x, (b & 64) && +x.getAttribute('data-sarki') === sarki); if (bagli) x.disabled = alarm || !!d.o; });
      bas(E.oyun, d.o); metin(E.oyun, d.o ? 'Oyundan çık' : 'Oyunu başlat', d.o ? 'Quit the game' : 'Start the game');
      if (bagli) { E.oyun.disabled = alarm; E.serit.disabled = !d.o && zaman - oyunT > 1.5 || alarm; E.sula.disabled = alarm || !!(b & 32); }
      metin(E.serit, d.o === 2 ? 'Yeniden oyna' : 'Şerit değiştir', d.o === 2 ? 'Play again' : 'Change lane');
      if (d.o === 2) metin(E.ipucu, 'Çarptın. Skorun ' + d.s + '.', 'You crashed. Your score is ' + d.s + '.'); else { var bos = kaba ? '' : L(' Boşluk tuşu da çalışır.', ' The space bar works too.'); if (d.o) metin(E.ipucu, 'Skor ' + d.s + '.' + bos, 'Score ' + d.s + '.' + bos); else metin(E.ipucu, 'Engel gelince şerit değiştir.' + bos, 'Change lane when an obstacle comes.' + bos); }
      metin(E.gaz, S.gazAcik ? 'Gazı kes' : 'Gaz kaçır', S.gazAcik ? 'Stop the gas' : 'Leak some gas'); bas(E.gaz, S.gazAcik);
      metin(E.gece, S.d.geceH ? 'Gündüz yap' : 'Gece yap', S.d.geceH ? 'Make it day' : 'Make it night'); bas(E.gece, S.d.geceH);
      var ic = S.araba.z < 2 && S.araba.mod !== 'git' || S.araba.mod === 'gel'; metin(E.araba, ic ? 'Arabayı çıkar' : 'Arabayı eve getir', ic ? 'Drive the car out' : 'Bring the car home'); E.araba.disabled = !!S.araba.mod;
      bas(E.sur, elle);
    }
    isikD.forEach(function (x) { x.addEventListener('click', function () { var k = { salon: 'Ss', mutfak: 'Mm', bahce: 'Bb' }[x.getAttribute('data-isik')]; yolla(x.getAttribute('aria-pressed') === 'true' ? k[1] : k[0]); kodaGit('komut'); }); });
    E.oto.addEventListener('change', function () { yolla(E.oto.checked ? 'O' : durum && durum.b & 4 ? 'B' : 'b'); kodaGit('geceLambasi'); });
    E.halka.addEventListener('click', function () { yolla('R'); kodaGit('halkaRengi'); });
    E.kapi.addEventListener('click', function () { yolla(durum && durum.a > 0 ? 'k' : 'K'); kodaGit('kapiGuncelle'); });
    E.sula.addEventListener('click', function () { yolla('W'); git('bahce'); kodaGit('bahceGuncelle'); });
    E.sustur.addEventListener('click', function () { yolla('A'); });
    function cal(n) { var ayni = durum && durum.b & 64 && sarki === n; if (!ayni) sarki = n; yolla(ayni ? '0' : String(n)); if (!ayni) { git('salon'); haber('Notalar Arduino\'nun D3 pininden geliyor, halka ve ışıklar onlara uyuyor.', 'The notes come from pin D3 of the Arduino, and the ring and lights follow them.'); } kodaGit('partiGuncelle'); }
    sarkiD.forEach(function (x) { x.addEventListener('click', function () { cal(+x.getAttribute('data-sarki')); }); });
    E.oyun.addEventListener('click', function () { var ac = !(durum && durum.o); oyunT = ac ? zaman : -9; yolla(ac ? 'G' : 'g'); if (ac) { surus(false); git('ekran'); E.serit.disabled = false; if (!kaba) E.serit.focus({ preventScroll: true }); } else git('genel'); kodaGit('oyunGuncelle'); });
    E.serit.addEventListener('pointerdown', function (e) { if (e.button) return; yolla('Z'); E.serit.dataset.bas = '1'; });     // oyunda gecikme olmasın
    E.serit.addEventListener('click', function () { if (E.serit.dataset.bas) { delete E.serit.dataset.bas; return; } yolla('Z'); });

    /* ---------- Karttan gelen satırlar ---------- */
    var HABER = [
      [/^> Hos geldin/, 'PIR hareketi gördü, servo kapıyı açıyor.', 'The PIR saw movement and the servo is opening the door.', 'kapiGuncelle'],
      [/^> Kapi kapaniyor/, 'Beş saniyedir hareket yok, kapı iniyor.', 'No movement for five seconds, the door is coming down.', 'kapiGuncelle'],
      [/^> GAZ KACAGI, MQ-2 = (\d+)/, 'MQ-2 eşiği geçti: $1. Siren çalıyor, garaj kapısı havalandırmak için açıldı.', 'The MQ-2 passed its threshold: $1. The siren is on and the garage door opened to let air in.', 'gazGuncelle'],
      [/^> Hava temiz/, 'Hava temizlendi, alarm bitti.', 'The air is clear and the alarm is over.', 'gazGuncelle'],
      [/^> Toprak kuru/, 'Röle çekti, pompa saksıya su veriyor.', 'The relay closed and the pump is watering the plant.', 'bahceGuncelle'],
      [/^> Sulama bitti/, 'Toprak yeterince ıslandı, pompa durdu.', 'The soil is wet enough, so the pump stopped.', 'bahceGuncelle'],
      [/^> LDR: gece/, 'LDR karanlığı gördü, bahçe ışığı kendiliğinden yandı.', 'The LDR noticed the dark and the garden light turned on by itself.', 'geceLambasi'],
      [/^> LDR: gunduz/, 'Hava aydınlandı, bahçe ışığı söndü.', 'It is bright again, so the garden light turned off.', 'geceLambasi']
    ];
    kart.satirda(CX.safe('ev-satir', function (s) {
      if (s.charAt(0) === '#') { var v = s.slice(1).split(',').map(Number); if (v.length === 9) { durum = { t: v[0], n: v[1], g: v[2], p: v[3], b: v[4], a: v[5], r: v[6], o: v[7], s: v[8] }; if (bagli) telYaz(); } seriDurum(s); return; }
      seriYaz(s); var m, i; if ((m = /^> Isik sovu (\w)/.exec(s))) sarki = { T: 1, F: 2, N: 3 }[m[1]] || sarki;
      for (i = 0; i < HABER.length; i++) if ((m = HABER[i][0].exec(s))) { haber(HABER[i][1].replace('$1', m[1]), HABER[i][2].replace('$1', m[1])); kodaGit(HABER[i][3]); }
    }));

    /* ---------- Sahneden gelen olaylar ---------- */
    function olay(ad) {
      if (ad === 'hazir') {
        kart.sifirla(); durum = null; S.d.calisiyor = true; S.d.akis = true;
        btYaz(); setTimeout(function () { if (!S.d.hazir) return; bagli = S.d.bagli = true; telAc(true); btYaz(); telYaz(); yolla('H'); }, 1500);
        $('#ev-dene').hidden = $('#ev-kam').hidden = $('#ev-yakin').hidden = false; git('genel');
        haber('Arduino çalışıyor. Düğmeleri dene, bir parçaya dokunup ne işe yaradığını oku.', 'The Arduino is running. Try the buttons, or tap a part to read what it does.', 9000);
        if (bekleyen) { var b = bekleyen; bekleyen = null; setTimeout(b, 2100); }
      } else if (ad === 'park') telYaz();
      else if (ad === 'cikti') { yolla('k'); telYaz(); }
    }

    /* ================= BAŞLAT / SÖK ================= */
    var bekleyen = null;
    function baslat(sonra) {
      bekleyen = sonra || null; if (sokuluyor) return; basladi = true; sesKur(); if (ses && ses.x.resume) ses.x.resume();
      basla.hidden = true; tel.hidden = false; telAc(false); govde.classList.add('basladi'); S.boyut(); S.kamera('genel'); S.d.kurH = 1; uyan();
      if (CX.reduced) S.d.kur = 0.999;
    }
    $('#ev-baslat').addEventListener('click', function () { baslat(); });
    $('#ev-sok').addEventListener('click', function () {
      sesSus(); surus(false); S.gaz(false); S.d.geceH = 0; S.d.calisiyor = false; S.d.hazir = false; S.d.kurH = 0; S.d.tel = Math.min(S.d.tel, 0.99); bagli = S.d.bagli = false; durum = null; basladi = false; sokuluyor = true; kart.sifirla();
      Object.assign(S.araba, { x: 15.95, z: 22, a: 0, v: 0, mod: '' });
      telAc(false); telYaz(); btYaz(); $('#ev-dene').hidden = $('#ev-kam').hidden = $('#ev-yakin').hidden = true; etiketKapa(); haberEl.classList.remove('acik'); S.kamera('giris');
      setTimeout(function () { sokuluyor = false; basla.hidden = false; }, 2600);
    });
    /** Anlatımdaki "dene" bağlantıları: gerekirse önce evi kurar. */
    function dene(f) { var r = govde.getBoundingClientRect(); window.scrollTo({ top: window.pageYOffset + r.top - 64, behavior: CX.reduced ? 'auto' : 'smooth' }); if (S.d.hazir && bagli) f(); else if (S.d.kurH) bekleyen = f; else baslat(f); }

    /* ================= EVİ DENE ================= */
    var kamD = $$('#ev-kam [data-kam]');
    function git(ad) { takip = false; S.kamera(ad); kamD.forEach(function (b) { bas(b, b.getAttribute('data-kam') === ad); }); etiketKapa(); uyan(); }
    kamD.forEach(function (b) { b.addEventListener('click', function () { git(b.getAttribute('data-kam')); }); });
    var takip = false;
    function araba() {
      var a = S.araba; if (a.mod) return; surus(false);
      if (a.z < 2) {
        if (Math.abs(a.a) > 0.3 || Math.abs(a.x - 15.95) > 1.2) Object.assign(a, { x: 15.95, z: -8.4, a: 0, v: 0 });
        yolla('K'); a.mod = 'git'; git('garaj'); haber('PIR garajın içini görmez. Telefondan K harfi gitti, kapı açılıyor.', 'The PIR cannot see inside the garage. The phone sent the letter K and the door is opening.');
      } else { if (Math.abs(a.a) > 0.5 || a.z < 12 || Math.abs(a.x - 15.95) > 5) Object.assign(a, { x: 15.95, z: 22, a: 0, v: 0 }); a.mod = 'gel'; git('garaj'); }
      kodaGit('kapiGuncelle'); telYaz();
    }
    E.araba.addEventListener('click', araba);
    function surus(v) { if (v === elle) return; elle = v; $('#ev-pad').hidden = !v; S.tus.ileri = S.tus.sag = 0; basili = {}; if (v) { S.araba.mod = ''; git('garaj'); Object.assign(S.kh, { e: 0.62, r: 50 }); takip = true; if (kaba) haber('Oklarla sür, kapıya yaklaşınca PIR seni görür.', 'Drive with the arrows. The PIR sees you when you get near the door.'); else { cv.focus({ preventScroll: true }); haber('Yön tuşlarıyla ya da W, A, S, D ile sür.', 'Drive with the arrow keys or W, A, S, D.'); } } else takip = false; govde.classList.toggle('surus', v); telYaz(); }
    E.sur.addEventListener('click', function () { surus(!elle); });
    function gaz() { var v = !S.gazAcik; S.gaz(v); if (v) { git('mutfak'); haber('Çakmak gaz kaçırıyor. MQ-2 değeri yükseliyor.', 'The lighter is leaking gas. The MQ-2 reading is rising.'); } kodaGit('gazGuncelle'); telYaz(); }
    E.gaz.addEventListener('click', gaz);
    function gece() { S.d.geceH = S.d.geceH ? 0 : 1; kodaGit('geceLambasi'); telYaz(); uyan(); }
    E.gece.addEventListener('click', gece);
    function kurut() { S.d.kuru = 34; git('bahce'); kodaGit('bahceGuncelle'); haber('Toprak kuruyor. Yüzde 30\'un altına inince kart pompayı çalıştıracak.', 'The soil is drying. Below 30 percent the board will start the pump.'); }
    $('#ev-kuru').addEventListener('click', kurut);
    var DENE = { araba: function () { if (S.araba.z < 2) Object.assign(S.araba, { x: 15.95, z: 22, a: 0, v: 0, mod: '' }); araba(); }, gaz: function () { if (!S.gazAcik) gaz(); }, isik: function () { git('salon'); yolla('S'); haber('Telefon S harfini yolladı, kart D5 pinini açtı.', 'The phone sent the letter S and the board turned on pin D5.'); }, gece: function () { git('genel'); if (!S.d.geceH) gece(); }, kuru: kurut, sov: function () { cal(1); }, kod: function () { kodAc(true); } };
    $$('[data-dene]').forEach(function (b) { b.addEventListener('click', function () { dene(DENE[b.getAttribute('data-dene')]); }); });

    /* ---------- Sürüş tuşları ---------- */
    var basili = {}, TUS = { ArrowUp: 'ileri', ArrowDown: 'geri', ArrowLeft: 'sol', ArrowRight: 'sag', KeyW: 'ileri', KeyS: 'geri', KeyA: 'sol', KeyD: 'sag' };
    function tusla(t, v) { if (v) basili[t] = 1; else delete basili[t]; S.tus.ileri = (basili.ileri ? 1 : 0) - (basili.geri ? 1 : 0); S.tus.sag = (basili.sag ? 1 : 0) - (basili.sol ? 1 : 0); var p = $('[data-tus="' + t + '"]'); if (p) p.classList.toggle('bas', !!v); }
    function yazida(e) { return /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'checkbox' || e.target.isContentEditable; }
    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey || yazida(e) || !gorunur) return;
      if (elle && TUS[e.code]) { e.preventDefault(); tusla(TUS[e.code], true); return; }
      if (e.code === 'Space' && durum && durum.o && !/^(BUTTON|A|INPUT)$/.test(e.target.tagName)) { e.preventDefault(); if (!e.repeat) yolla('Z'); return; }
      if (e.target === cv) { var k = { ArrowLeft: [-0.16, 0], ArrowRight: [0.16, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.code]; if (k) { e.preventDefault(); don(k[0], k[1]); } else if (e.key === '+' || e.key === '-') yakinlas(e.key === '+' ? 0.86 : 1.16); }
    });
    document.addEventListener('keyup', function (e) { if (TUS[e.code] && basili[TUS[e.code]]) tusla(TUS[e.code], false); });
    window.addEventListener('blur', function () { Object.keys(basili).forEach(function (t) { tusla(t, false); }); });
    $$('[data-tus]').forEach(function (b) { var t = b.getAttribute('data-tus'); b.addEventListener('pointerdown', function (e) { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) { /* yoksay */ } tusla(t, true); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (o) { b.addEventListener(o, function () { tusla(t, false); }); }); });

    /* ================= KAMERA: sürükle, iki parmakla ya da düğmeyle yakınlaş ================= */
    var parmak = {}, oynadi = 0, ara = 0;
    function don(a, e) { S.kh.a += a; S.kh.e = Math.max(0.06, Math.min(1.45, S.kh.e + e)); uyan(); }
    function yakinlas(k) { S.kh.r = Math.max(16, Math.min(150, S.kh.r * k)); uyan(); }
    function aralik() { var k = Object.keys(parmak); return k.length < 2 ? 0 : Math.hypot(parmak[k[0]][0] - parmak[k[1]][0], parmak[k[0]][1] - parmak[k[1]][1]); }
    cv.addEventListener('pointerdown', function (e) { if (e.button) return; parmak[e.pointerId] = [e.clientX, e.clientY]; oynadi = 0; ara = aralik(); cv.classList.add('tut'); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* yoksay */ } });
    cv.addEventListener('pointermove', function (e) {
      var p = parmak[e.pointerId]; if (!p) { if (e.pointerType === 'mouse') ustunde(e); return; }
      var dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; oynadi += Math.abs(dx) + Math.abs(dy); var y = aralik();
      if (y) { if (ara) yakinlas(ara / y); ara = y; } else if (oynadi > 4) { don(-dx * 0.0062, e.pointerType === 'touch' && !document.fullscreenElement ? 0 : dy * 0.0046); etiketKapa(); }
    });
    function birak(e, iptal) { if (!parmak[e.pointerId]) return; delete parmak[e.pointerId]; ara = 0; cv.classList.remove('tut'); if (!iptal && oynadi < 6 && basladi) { var ad = S.bul(e.clientX, e.clientY); if (PARCA[ad]) etiketAc(ad); else etiketKapa(); } }
    cv.addEventListener('pointerup', function (e) { birak(e, false); }); cv.addEventListener('pointercancel', function (e) { birak(e, true); });
    cv.addEventListener('wheel', function (e) { if (!e.ctrlKey && !document.fullscreenElement) return; e.preventDefault(); yakinlas(Math.exp(e.deltaY * (e.ctrlKey ? 0.006 : 0.0011))); }, { passive: false });
    $$('[data-yakin]').forEach(function (b) { b.addEventListener('click', function () { yakinlas(+b.getAttribute('data-yakin') < 0 ? 0.8 : 1.25); }); });
    var ustT = 0; function ustunde(e) { var t = performance.now(); if (t - ustT < 140 || !basladi) return; ustT = t; cv.classList.toggle('parca', !!PARCA[S.bul(e.clientX, e.clientY)]); }

    var etiketAd = '';
    function etiketYaz() { var p = PARCA[etiketAd]; if (!p) return; p = p[CX.i18n.lang === 'en' ? 1 : 0]; etiket.firstChild.textContent = p[0]; etiket.lastChild.textContent = p[1]; }
    function etiketAc(ad) { etiketAd = ad; etiketYaz(); etiket.hidden = false; etiketKoy(); }
    function etiketKapa() { etiketAd = ''; etiket.hidden = true; }
    function etiketKoy() { var p = S.ekranda(etiketAd), w = sahneEl.clientWidth, h = sahneEl.clientHeight; if (!p || !p[2]) { etiketKapa(); return; } var x = Math.min(w - etiket.offsetWidth - 8, Math.max(8, p[0] + 16)), y = Math.min(h - etiket.offsetHeight - 70, Math.max(50, p[1] - etiket.offsetHeight - 10)); etiket.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)'; }

    /* ================= KOD PANELİ ================= */
    var kodP = $('#ev-kod'), satirlar = $('#ev-satirlar'), sat = [], sonCal = [], yanik = [], islev = {}, kodAcik = false, secili = 1;
    var GIT = [['gazGuncelle', 'Gaz', 'Gas'], ['kapiGuncelle', 'Kapı', 'Door'], ['geceLambasi', 'Gece lambası', 'Night light'], ['bahceGuncelle', 'Sulama', 'Watering'], ['partiGuncelle', 'Işık şovu', 'Light show'], ['oyunGuncelle', 'Oyun', 'Game'], ['komut', 'Bluetooth', 'Bluetooth'], ['loop', 'loop()', 'loop()']];
    function renkle(el, s) { // yorum, metin, sayı ve anahtar sözcükler
      var r = /(\/\/.*$|\/\*.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(void|bool|byte|int|char|long|unsigned|const|static|if|else|for|while|switch|case|break|return|default|true|false|HIGH|LOW|OUTPUT|INPUT|INPUT_PULLUP|PROGMEM)\b|(^\s*#\w+)/g, m, i = 0;
      while ((m = r.exec(s))) { if (m.index > i) el.appendChild(document.createTextNode(s.slice(i, m.index))); el.appendChild(CX.el(m[1] ? 'em' : m[2] ? 'q' : 'b', { text: m[0] })); i = m.index + m[0].length; }
      if (i < s.length) el.appendChild(document.createTextNode(s.slice(i)));
    }
    function kodKur() {
      if (sat.length) return; var f = document.createDocumentFragment(), yorum = false;
      window.EV_KOD.kaynak.replace(/\n$/, '').split('\n').forEach(function (s, i) {
        var d = CX.el('div', null, [CX.el('i', { text: i + 1 })]); if (/^\/\*/.test(s)) yorum = true; if (yorum) d.appendChild(CX.el('em', { text: s })); else renkle(d, s); if (/\*\/\s*$/.test(s)) yorum = false;
        var m = /^(?:void|bool|byte|int) (\w+)\(/.exec(s); if (m) islev[m[1]] = i + 1; sat[i + 1] = d; sonCal[i + 1] = -9; yanik[i + 1] = 0; f.appendChild(d);
      });
      satirlar.appendChild(f);
    }
    function gitYaz() { var g = $('#ev-git'); g.textContent = ''; GIT.forEach(function (k) { g.appendChild(CX.el('button', { type: 'button', text: L(k[1], k[2]), onclick: function () { kodaGit(k[0], true); } })); }); }
    function kodaGit(ad) { if (!kodAcik || secili !== 1 || !islev[ad]) return; var y = sat[islev[ad]].offsetTop - 28; satirlar.scrollTo({ top: y, behavior: CX.reduced ? 'auto' : 'smooth' }); }
    function kodAc(v) { kodAcik = v; kodP.hidden = !v; $('#ev-kodac').setAttribute('aria-expanded', String(v)); if (v) { kodKur(); gitYaz(); kart.izle(function () {}); if (!satirlar.scrollTop) kodaGit('loop'); if (window.innerWidth <= 860) kodP.scrollIntoView({ block: 'end', behavior: CX.reduced ? 'auto' : 'smooth' }); } kodYer(); uyan(); }
    /** Panel sahnenin üstüne açılıyorsa görüntü boş kalan yere kayar. */
    function kodYer() { var o = kodAcik && getComputedStyle(kodP).position === 'absolute' ? kodP.offsetWidth / sahneEl.clientWidth : 0; S.kaydir(-o); S.boyut(); }
    $('#ev-kodac').addEventListener('click', function () { kodAc(!kodAcik); }); $('#ev-kodkapa').addEventListener('click', function () { kodAc(false); $('#ev-kodac').focus(); });
    var sekme = [$('#ev-s1'), $('#ev-s2')];
    function sec(n) { secili = n; sekme.forEach(function (b, i) { var v = i + 1 === n; b.setAttribute('aria-selected', String(v)); b.tabIndex = v ? 0 : -1; $('#ev-p' + (i + 1)).hidden = !v; }); if (n === 2) seri.scrollTop = seri.scrollHeight; }
    sekme.forEach(function (b, i) { b.addEventListener('click', function () { sec(i + 1); }); b.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { sec(2 - i); sekme[1 - i].focus(); } }); });
    /** Saniyede on kez: sürekli dönen satırlar soluk, yeni çalışanlar kırmızı yanar. */
    function kodYak(t) {
      kart.izle(function (n) { if (!sat[n]) return; if (t - sonCal[n] > 0.9) yanik[n] = t; sonCal[n] = t; });
      for (var n = 1; n < sat.length; n++) { var c = t - yanik[n] < 0.35 && yanik[n] ? 'ya' : t - sonCal[n] < 0.5 ? 'ca' : ''; if (sat[n].className !== c) sat[n].className = c; }
    }

    /* ---------- Seri monitör ---------- */
    var seri = $('#ev-seri'), durumP = CX.el('p', { class: 'du' }); seri.appendChild(durumP);
    function altta() { return seri.scrollHeight - seri.scrollTop - seri.clientHeight < 40; }
    function seriYaz(s, c) { var a = altta(); seri.insertBefore(CX.el('p', { text: s, class: c }), durumP); while (seri.childNodes.length > 160) seri.removeChild(seri.firstChild); if (a) seri.scrollTop = seri.scrollHeight; }
    function seriDurum(s) { if (kodAcik && secili === 2) durumP.textContent = s; }
    $('#ev-gonder').addEventListener('submit', function (e) { e.preventDefault(); var k = $('#ev-komut'), v = k.value.replace(/[^\x21-\x7e]/g, ''); if (v && bagli) yolla(v); k.value = ''; });

    /* ================= TAM EKRAN ================= */
    var tam = $('#ev-tam'); if (!govde.requestFullscreen) tam.hidden = true;
    tam.addEventListener('click', function () { if (document.fullscreenElement) document.exitFullscreen(); else govde.requestFullscreen().catch(function () { /* izin yok */ }); });

    /* ================= DÖNGÜ ================= */
    var raf = 0, son = 0, gorunur = false, sahnede = true, kodT = 0, telT = 0, yavas = 0, say = 0, agir = 0, kayip = false, uzayDurdu = false;
    function uzay(dur) { if (uzayDurdu === dur) return; uzayDurdu = dur; document.dispatchEvent(new CustomEvent('cx:visibility', { detail: !dur && !document.hidden })); }
    function uyan() { if (!raf && gorunur && CX.pageVisible && !kayip) { son = 0; raf = requestAnimationFrame(kare); } }
    function uyu() { if (raf) cancelAnimationFrame(raf); raf = 0; sesSus(); }
    function kare(t) {
      raf = requestAnimationFrame(kare); var ham = son ? (t - son) / 1000 : 0.016, dt = Math.min(0.05, ham); son = t; if (dt <= 0) return; zaman += dt;
      if (S.d.hazir) { kart.calis(dt); sesYurut(dt); }
      for (var k = dt; k > 0.0001; k -= 1 / 60) S.adim(Math.min(k, 1 / 60));
      if (!basladi && !CX.reduced && !Object.keys(parmak).length) S.kh.a += Math.cos(zaman * 0.22) * 0.0005;
      if (takip) { S.kh.x += (S.araba.x - S.kh.x) * Math.min(1, dt * 5); S.kh.z += (S.araba.z - 1 - S.kh.z) * Math.min(1, dt * 5); }
      if (sahnede) { S.ciz(dt); if (etiketAd) etiketKoy(); }
      if (kodAcik && secili === 1 && zaman - kodT > 0.1) { kodT = zaman; kodYak(zaman); }
      if (zaman - telT > 0.3) { telT = zaman; if (basladi && bagli) telYaz(); }
      // yavaş cihaz: önce çözünürlük düşer
      if (sahnede && ham < 0.5) { say++; yavas += ham; if (say === 50) { var pr = S.ren.getPixelRatio(); agir = yavas / 50 > 0.03 ? agir + 1 : 0; if (agir > 1 && pr > 1) { agir = 0; S.d.pr = Math.max(1, pr * 0.8); S.boyut(); } say = yavas = 0; } }
    }
    document.addEventListener('cx:visibility', function (e) { if (e.detail) { if (uzayDurdu) { uzayDurdu = false; setTimeout(function () { if (gorunur) uzay(true); }, 0); } uyan(); } else if (document.hidden) uyu(); });
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); kayip = true; uyu(); });
    cv.addEventListener('webglcontextrestored', function () { kayip = false; S.golgeler(); uyan(); });
    if (window.ResizeObserver) new ResizeObserver(function () { kodYer(); if (!raf && gorunur) S.ciz(0.016); }).observe(sahneEl); else window.addEventListener('resize', kodYer);
    function gor() { var r = govde.getBoundingClientRect(), q = sahneEl.getBoundingClientRect(), h = window.innerHeight, g = r.bottom > 90 && r.top < h - 20; sahnede = q.bottom > 70 && q.top < h; if (g === gorunur) return; gorunur = g; uzay(g); if (g) uyan(); else uyu(); }
    window.addEventListener('scroll', gor, { passive: true }); window.addEventListener('resize', gor);
    window.addEventListener('pagehide', uyu);

    /* ================= DİL ================= */
    document.addEventListener('cx:lang', function () { sesYaz(); telYaz(); btYaz(); etiketYaz(); if (kodAcik) gitYaz(); if (sonHaber) haberEl.textContent = L(sonHaber[0], sonHaber[1]); });

    if (cv.clientWidth < cv.clientHeight) S.kh.r = 138;
    sesYaz(); telYaz(); btYaz(); gor(); S.ciz(0.016);
    window.EV.sahne = S; window.EV.kart = kart;
  });
})();
