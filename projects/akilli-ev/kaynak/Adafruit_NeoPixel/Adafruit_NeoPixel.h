/* Yalnızca simülasyon derlemesi için: Adafruit NeoPixel kütüphanesinin bu projede
   kullanılan işlevleriyle aynı arayüz (GRB, 800 kHz, ATmega328P, 16 MHz).
   Gerçek kartta Arduino IDE Kütüphane Yöneticisi'ndeki asıl kütüphane kullanılır. */
#pragma once
#include <Arduino.h>
#define NEO_GRB 0
#define NEO_KHZ800 0
class Adafruit_NeoPixel {
  public:
    Adafruit_NeoPixel(uint16_t n, int16_t pin, uint16_t tur) : adet(n), p(pin) { (void)tur; }
    void begin() { pinMode(p, OUTPUT); digitalWrite(p, LOW); }
    void setPixelColor(uint16_t i, uint8_t r, uint8_t g, uint8_t b) { if (i < adet) { uint8_t *c = veri + i * 3; c[0] = g; c[1] = r; c[2] = b; } }
    void show();
  private:
    uint16_t adet; int16_t p; uint8_t veri[3 * 16];
};
