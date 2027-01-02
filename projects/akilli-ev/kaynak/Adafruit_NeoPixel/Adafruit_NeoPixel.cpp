#include "Adafruit_NeoPixel.h"
// WS2812 biti 1,25 us (20 çevrim) sürer: 0 için hat 6 çevrim, 1 için 13 çevrim yüksekte kalır.
void Adafruit_NeoPixel::show() {
  volatile uint8_t *port = portOutputRegister(digitalPinToPort(p));
  uint8_t m = digitalPinToBitMask(p), *v = veri, hi, lo, c, bit;
  uint16_t n = adet * 3;
  noInterrupts();
  hi = *port | m; lo = *port & ~m;
  while (n--) {
    c = *v++; bit = 8;
    asm volatile(
      "1: st %a[port], %[hi]  \n\t"   // 2: yüksek
      "   nop                 \n\t"
      "   nop                 \n\t"
      "   sbrs %[c], 7        \n\t"   // bit 1 ise sonraki satırı atla
      "   st %a[port], %[lo]  \n\t"   // bit 0: erken indir
      "   lsl %[c]            \n\t"
      "   nop                 \n\t"
      "   nop                 \n\t"
      "   nop                 \n\t"
      "   nop                 \n\t"
      "   st %a[port], %[lo]  \n\t"   // bit 1: geç indir
      "   nop                 \n\t"
      "   dec %[bit]          \n\t"
      "   brne 1b             \n\t"
      : [c] "+r" (c), [bit] "+r" (bit)
      : [port] "e" (port), [hi] "r" (hi), [lo] "r" (lo));
  }
  interrupts();
  delayMicroseconds(60);
}
