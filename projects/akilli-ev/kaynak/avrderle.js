/* avr8js'i simülasyon için derler. Kullanım: node avrderle.js <node_modules> <çıktı.js>
   Zamanlayıcı yaması: özgün sürüm her sayaç adımında (timer1'de saniyede 2 milyon kez) bir olay kurar.
   Burada olay yalnızca bir sonraki karşılaştırma ya da taşma anına kurulur; sonuç aynı, yük on kat az. */
const path = require('path'), fs = require('fs');
const [nm, cikti] = process.argv.slice(2).map(p => path.resolve(p));
const esbuild = require(path.join(nm, 'esbuild'));
const A = path.join(nm, 'avr8js/dist/esm'), W = path.join(nm, '@wokwi/elements/dist/esm');
function degis(s, a, b) { if (s.split(a).length !== 2) throw new Error('yama tutmadı: ' + a); return s.replace(a, () => b); }
const yama = {
  name: 'timer', setup(b) {
    b.onLoad({ filter: /peripherals[\\/]timer\.js$/ }, a => {
      let s = fs.readFileSync(a.path, 'utf8');
      s = degis(s, 'cpu.addClockEvent(this.count, this.lastCycle + divider - cpu.cycles);', 'cpu.addClockEvent(this.count, this.lastCycle + divider * this.sonraki() - cpu.cycles);');
      s = degis(s, '    timerUpdated(value, prevValue) {', `    sonraki() {
        const v = this.tcnt, T = this.TOP, m = this.timerMode;
        if (!T || v > T) return 1;
        let d, yon = 1;
        if (m === PWMPhaseCorrect || m === PWMPhaseFrequencyCorrect) { if (this.countingUp) d = T - v; else { d = v; yon = -1; } } else d = T + 1 - v;
        for (const o of [this.ocrA, this.ocrB]) { const x = (o - v) * yon; if (x > 0 && x < d) d = x; }
        return d > 0 ? d : 1;
    }
    guncel() { if (this.divider && !this.updateDivider) this.count(false); }
    yenile() { if (this.divider && !this.updateDivider) this.cpu.updateClockEvent(this.count, this.lastCycle + this.divider - this.cpu.cycles); }
    timerUpdated(value, prevValue) {`);
      for (const k of ['A', 'B']) s = degis(s, `            this.nextOcr${k} = (this.highByteTemp << 8) | value;
            if (this.ocrUpdateMode === OCRUpdateMode.Immediate) {
                this.ocr${k} = this.nextOcr${k};
            }`, `            this.guncel();
            this.nextOcr${k} = (this.highByteTemp << 8) | value;
            if (this.ocrUpdateMode === OCRUpdateMode.Immediate) {
                this.ocr${k} = this.nextOcr${k};
            }
            this.yenile();`);
      s = degis(s, `            this.cpu.data[config.TCCRA] = value;
            this.updateWGMConfig();`, `            this.guncel();
            this.cpu.data[config.TCCRA] = value;
            this.updateWGMConfig();
            this.yenile();`);
      return { contents: s, loader: 'js' };
    });
  }
};
esbuild.build({
  stdin: { resolveDir: nm, contents: `
export { CPU } from ${JSON.stringify(A + '/cpu/cpu.js')};
export { avrInstruction } from ${JSON.stringify(A + '/cpu/instruction.js')};
export { AVRADC, adcConfig } from ${JSON.stringify(A + '/peripherals/adc.js')};
export { AVRIOPort, portBConfig, portCConfig, portDConfig } from ${JSON.stringify(A + '/peripherals/gpio.js')};
export { AVRTimer, timer0Config, timer1Config, timer2Config } from ${JSON.stringify(A + '/peripherals/timer.js')};
export { AVRUSART, usart0Config } from ${JSON.stringify(A + '/peripherals/usart.js')};
export { fontA00 } from ${JSON.stringify(W + '/lcd1602-font-a00.js')};` },
  bundle: true, minify: true, format: 'iife', globalName: 'AVR8', target: 'es2019', legalComments: 'none', plugins: [yama], outfile: cikti,
  banner: { js: `/* Derlenmiş dosya: projects/akilli-ev/kaynak/avrderle.js. Elle değiştirmeyin.
   avr8js 0.21.2, MIT, Copyright (c) 2019-2025 Uri Shaked: ATmega328P işlemcisinin tarayıcıda çalışan benzetimi.
   fontA00: @wokwi/elements 1.9.2, MIT, Copyright (c) 2020 Uri Shaked: HD44780 ekranının yazı tipi. */` }
}).then(() => console.log(fs.statSync(cikti).size, 'bayt'));
