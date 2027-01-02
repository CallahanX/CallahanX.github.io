#!/usr/bin/env python3
"""akilli_ev.ino kodunu derler ve js/3d/ev-kod.js dosyasını üretir.
Gerekenler (Ubuntu): apt install gcc-avr avr-libc arduino-core-avr
Kullanım: python3 projects/akilli-ev/kaynak/derle.py <kütüphane klasörü>
Kütüphane klasöründe Arduino'nun Servo ve LiquidCrystal kütüphaneleri bulunmalı (bkz. README.md)."""
import base64, json, pathlib, re, subprocess, sys, tempfile

KOK = pathlib.Path(__file__).resolve().parents[3]
INO = KOK / 'projects/akilli-ev/akilli_ev/akilli_ev.ino'
AVR = pathlib.Path('/usr/share/arduino/hardware/arduino/avr')
LIB = pathlib.Path(sys.argv[1])
KUT = {'Servo': ([LIB / 'Servo'], list((LIB / 'Servo').glob('*.cpp'))),
       'LC': ([LIB / 'LiquidCrystal'], list((LIB / 'LiquidCrystal').glob('*.cpp'))),
       'NEO': ([INO.parent.parent / 'kaynak/Adafruit_NeoPixel'], list((INO.parent.parent / 'kaynak/Adafruit_NeoPixel').glob('*.cpp')))}
tmp = pathlib.Path(tempfile.mkdtemp())
src = INO.read_text('utf8')

# Arduino IDE'nin yaptığını yapar: Arduino.h ve işlev bildirimleri başa eklenir
bildirim = re.findall(r'^((?:void|bool|byte|int)\s+\w+\([^;{]*\))\s*\{', src, re.M)
ilk = re.search(r'^Servo kapi;', src, re.M).start()
satir = src[:ilk].count('\n') + 1
cpp = '#include <Arduino.h>\n#line 1 "akilli_ev.ino"\n' + src[:ilk] + '#line 1 "bildirim"\n' + ''.join(b + ';\n' for b in bildirim) + f'#line {satir} "akilli_ev.ino"\n' + src[ilk:]
(tmp / 'akilli_ev.cpp').write_text(cpp, 'utf8')

inc = [AVR / 'cores/arduino', AVR / 'variants/standard'] + [d for ds, _ in KUT.values() for d in ds]
bay = ['-mmcu=atmega328p', '-DF_CPU=16000000L', '-DARDUINO=10819', '-DARDUINO_AVR_UNO', '-DARDUINO_ARCH_AVR', '-Os', '-g', '-w',
       '-ffunction-sections', '-fdata-sections'] + [f'-I{i}' for i in inc]
nesne = []


def derle(f):
    o = tmp / (f.name + '.o')
    cxx = f.suffix == '.cpp'
    std = ['-std=gnu++11', '-fno-exceptions', '-fno-threadsafe-statics', '-fpermissive'] if cxx else ['-std=gnu11'] if f.suffix == '.c' else ['-x', 'assembler-with-cpp']
    subprocess.run(['avr-g++' if cxx else 'avr-gcc', *bay, *std, '-c', str(f), '-o', str(o)], check=True)
    nesne.append(str(o))


for f in [tmp / 'akilli_ev.cpp', *[c for _, cs in KUT.values() for c in cs], *sorted((AVR / 'cores/arduino').glob('*.c*')), *(AVR / 'cores/arduino').glob('*.S')]:
    derle(f)
elf = tmp / 'ev.elf'
subprocess.run(['avr-gcc', '-mmcu=atmega328p', '-Os', '-Wl,--gc-sections', '-o', str(elf), *nesne, '-lm'], check=True)
subprocess.run(['avr-objcopy', '-O', 'binary', '-R', '.eeprom', str(elf), str(tmp / 'ev.bin')], check=True)
b = (tmp / 'ev.bin').read_bytes()
print(subprocess.run(['avr-size', str(elf)], capture_output=True, text=True).stdout)

# Hangi makine komutu kodun hangi satırından geliyor: simülasyonda çalışan satırı göstermek için
dis = subprocess.run(['avr-objdump', '-d', str(elf)], capture_output=True, text=True).stdout
adres = re.findall(r'^\s*([0-9a-f]+):\t', dis, re.M)
yer = subprocess.run(['avr-addr2line', '-e', str(elf)], input='\n'.join('0x' + a for a in adres), capture_output=True, text=True).stdout.split('\n')
harita, onceki = [], -1
for a, y in zip(adres, yer):
    m = re.match(r'.*akilli_ev\.ino:(\d+)', y)
    n = int(m.group(1)) if m else 0
    if n != onceki: harita += [int(a, 16) >> 1, n]; onceki = n
# fark kodlaması: dosya küçülür
fark, pa, pn = [], 0, 0
for i in range(0, len(harita), 2):
    fark += [harita[i] - pa, harita[i + 1] - pn]; pa, pn = harita[i], harita[i + 1]

(KOK / 'js/3d').mkdir(exist_ok=True)
(KOK / 'js/3d/ev-kod.js').write_text(
    '/* Bu dosya üretilir: projects/akilli-ev/kaynak/derle.py. Elle değiştirmeyin.\n'
    '   kaynak: projects/akilli-ev/akilli_ev/akilli_ev.ino · rom: derlenmiş hali (ATmega328P) · harita: komut adresi ve satır farkları\n'
    '   Derlenmiş kodun içinde Arduino çekirdeği, Servo ve LiquidCrystal kütüphaneleri vardır (LGPL 2.1). */\n'
    'window.EV_KOD = ' + json.dumps({'kaynak': src, 'rom': base64.b64encode(b).decode(), 'harita': fark}, ensure_ascii=False, separators=(',', ':')) + ';\n', 'utf8')
print(len(b), 'bayt program,', len(harita) // 2, 'satır aralığı', (KOK / 'js/3d/ev-kod.js').stat().st_size, 'bayt js')
subprocess.run(['cp', str(elf), str(tmp / 'ev.bin'), '/tmp/ev/'], check=False)
