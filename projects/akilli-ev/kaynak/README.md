# Akıllı Ev: kaynak ve derleme

`akilli-ev.html` sayfasındaki ev, `akilli_ev/akilli_ev.ino` kodunun derlenmiş halini çalıştırır.
Davranışın tamamı bu koddadır; JavaScript yalnızca sensörleri besler ve pinleri okur.

| Dosya | İşi |
| --- | --- |
| `akilli_ev/akilli_ev.ino` | Arduino UNO kodu (elle yazılır) |
| `js/3d/ev-kod.js` | Derlenmiş program, kaynak metni ve satır haritası (`derle.py` üretir) |
| `js/3d/ev-avr.js` | avr8js işlemci benzeticisi ve LCD yazı tipi (`avrderle.js` üretir) |
| `js/3d/ev-kart.js` | Sanal kart: servo darbesi, LCD veri yolu, NeoPixel, DHT11, buzzer, seri port |
| `js/3d/ev-parca.js` | Kitteki parçaların 3D modelleri (ölçüler milimetre) |
| `js/3d/ev-sahne.js` | Ev, kablolar, araba, gaz, su, ışık ve kamera |
| `js/3d/ev-sayfa.js` | Sayfadaki düğmeler, telefon ekranı, kod paneli, ses, İngilizce metinler |
| `js/3d/three.js` | three.js r188, tek dosya (Robot Kol sayfasıyla ortak) |

## Arduino kodu değişince

```sh
sudo apt install gcc-avr avr-libc arduino-core-avr
mkdir /tmp/kut && cd /tmp/kut && npm pack servo.ino@0.1.0 liquidcrystal.ino@0.1.0
# paketleri Servo/ ve LiquidCrystal/ klasörlerine aç, sonra depo kökünde:
python3 projects/akilli-ev/kaynak/derle.py /tmp/kut
```

## Benzetici değişince

```sh
mkdir /tmp/avr && cd /tmp/avr && npm i avr8js@0.21.2 @wokwi/elements@1.9.2 esbuild
node <depo>/projects/akilli-ev/kaynak/avrderle.js node_modules <depo>/js/3d/ev-avr.js
```

Zamanlayıcı yaması `avrderle.js` içinde anlatılır: sonuç aynı, işlem yükü düşüktür.

## Gerçek kartta

Kodu Arduino IDE ile aç, Kütüphane Yöneticisi'nden **Adafruit NeoPixel** kur ve yükle. Yüklerken HC-06'nın
D0 ve D1 kabloları sökülür. Bu klasördeki `Adafruit_NeoPixel` yalnızca simülasyon derlemesi içindir: aynı
işlevleri sunan kısa bir sürümdür, gerçek kartta özgün kütüphane kullanılır. Kod gerçek kartta henüz denenmedi.

## Lisanslar

- three.js, avr8js ve @wokwi/elements (`fontA00`): MIT.
- Arduino AVR çekirdeği, Servo ve LiquidCrystal: LGPL 2.1 ya da sonrası. Derlenmiş program bunları içerir;
  kaynak kod ve derleme adımları burada olduğu için program yeniden bağlanabilir.
