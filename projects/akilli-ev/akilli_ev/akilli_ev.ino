/* ============================================================
   AKILLI EV · Arduino UNO R3
   Telefondan (HC-06 Bluetooth) ışık, garaj kapısı ve eğlence;
   kendiliğinden gaz alarmı, gece lambası ve bahçe sulaması.

   Sitedeki 3D simülasyon bu kodun derlenmiş halini çalıştırır.
   Gereken kütüphaneler: Servo ve LiquidCrystal (Arduino IDE ile
   gelir), Adafruit NeoPixel (Kütüphane Yöneticisi'nden kurulur).
   ============================================================ */
#include <Servo.h>
#include <LiquidCrystal.h>
#include <Adafruit_NeoPixel.h>
#include <avr/sleep.h>

// ---------- Bağlantılar (kartın 20 pininin hepsi dolu) ----------
// D0 ve D1: HC-06 Bluetooth. Kod yüklerken bu iki kablo sökülür.
const byte PIR_PIN    = 2;    // HC-SR501 hareket sensörü
const byte BUZZER_PIN = 3;    // buzzer ve kırmızı uyarı LED'i
const byte DHT_PIN    = 4;    // DHT11 sıcaklık ve nem
const byte SALON_PIN  = 5;    // sarı LED
const byte MUTFAK_PIN = 6;    // sarı LED
const byte SERVO_PIN  = 9;    // SG90, garaj kapısı
const byte GAZ_PIN    = A0;   // MQ-2
const byte LDR_PIN    = A1;   // LDR, kartın iç direnciyle
const byte TOPRAK_PIN = A2;   // toprak nem sensörü
const byte ROLE_PIN   = A3;   // röle, su pompası
const byte HALKA_PIN  = A4;   // NeoPixel halka
const byte BAHCE_PIN  = A5;   // sarı LED
LiquidCrystal lcd(7, 8, 10, 11, 12, 13);

// ---------- Ayarlar ----------
const int  GAZ_ALARM  = 400;  // bu değerin üstü kaçak sayılır
const int  GAZ_TEMIZ  = 250;  // bu değerin altında alarm biter
const int  KARANLIK   = 600;  // LDR bu değeri geçince gece
const int  KURU       = 30;   // toprak nemi yüzde
const int  ISLAK      = 60;
const byte KAPALI     = 0;    // servo açıları
const byte ACIK       = 90;
const unsigned int KAPI_SURESI = 5000;  // hareket bitince bekleme
const byte LED_SAYISI = 12;

Servo kapi;
Adafruit_NeoPixel halka(LED_SAYISI, HALKA_PIN, NEO_GRB + NEO_KHZ800);

// ---------- Durum ----------
bool salon, mutfak, bahce, bahceOto = true;
byte salonSeviye, mutfakSeviye;
byte aci = KAPALI, hedefAci = KAPALI;
bool kapiElle;                       // telefondan açıldıysa açık kalır
unsigned long sonHareket;
int  gaz, toprak = 100, isik;
bool alarm, sessiz, sulama;
int  sicaklik, nem;
byte halkaRenk;                      // 0 kapalı, 1..5 hazır renkler
bool parti;
unsigned long simdi;

// ============================================================
//  EKRAN: 16x2 LCD. Yalnızca değişen satır yeniden yazılır.
// ============================================================
char eski[2][17];
unsigned long haberBitis;

void yaz(byte satir, const char *metin) {
  char yeni[17];
  byte i = 0;
  while (i < 16 && metin[i]) { yeni[i] = metin[i]; i++; }
  while (i < 16) yeni[i++] = ' ';
  yeni[16] = 0;
  if (!memcmp(yeni, eski[satir], 16)) return;
  memcpy(eski[satir], yeni, 17);
  lcd.setCursor(0, satir);
  for (i = 0; i < 16; i++) lcd.write((uint8_t)yeni[i]);
}

// Kısa haber: iki buçuk saniye ekranda kalır, seri porta da yazılır
void haber(const __FlashStringHelper *ust, const __FlashStringHelper *alt) {
  char s[17];
  strncpy_P(s, (PGM_P)ust, 17); yaz(0, s);
  strncpy_P(s, (PGM_P)alt, 17); yaz(1, s);
  haberBitis = simdi + 2500;
  Serial.print(F("> ")); Serial.print(ust);
  Serial.print(' ');     Serial.println(alt);
}

void ekranGuncelle() {
  static unsigned long son;
  if (simdi - son < 250 || simdi < haberBitis) return;
  son = simdi;
  char s[20];
  if (alarm) {
    yaz(0, "!! GAZ KACAGI !!");
    sprintf_P(s, PSTR("Deger %d"), gaz);       yaz(1, s);
  } else if ((simdi / 4000) % 2) {
    sprintf_P(s, PSTR("Garaj %s"), aci == KAPALI ? "kapali" : "acik");
    yaz(0, s);
    sprintf_P(s, PSTR("Salon%d Mutf%d Bh%d"), salon, mutfak, bahce);
    yaz(1, s);
  } else {
    sprintf_P(s, PSTR("%d%cC  Nem %%%d"), sicaklik, 223, nem);  yaz(0, s);
    sprintf_P(s, PSTR("Gaz %d Topr%%%d"), gaz, toprak);          yaz(1, s);
  }
}

// ============================================================
//  IŞIKLAR: telefondan açılır, yavaşça yanıp söner.
// ============================================================
void isiklariGuncelle() {
  static unsigned long son;
  if (simdi - son < 4) return;
  son = simdi;
  if (salonSeviye  != (salon  ? 255 : 0)) analogWrite(SALON_PIN,  salonSeviye  += salon  ? 3 : -3);
  if (mutfakSeviye != (mutfak ? 255 : 0)) analogWrite(MUTFAK_PIN, mutfakSeviye += mutfak ? 3 : -3);
}

// Gece lambası: hava kararınca bahçe ışığı kendiliğinden yanar
void geceLambasi() {
  static unsigned long son;
  if (simdi - son < 200) return;
  son = simdi;
  isik = analogRead(LDR_PIN);               // karanlıkta değer büyür
  if (bahceOto) {
    if (!bahce && isik > KARANLIK)       { bahce = true;  Serial.println(F("> LDR: gece, bahce isigi acik")); }
    if (bahce  && isik < KARANLIK - 150) { bahce = false; Serial.println(F("> LDR: gunduz, bahce isigi kapali")); }
  }
  digitalWrite(BAHCE_PIN, bahce);
}

// ============================================================
//  GARAJ KAPISI: araç yaklaşınca PIR görür, servo kapıyı açar.
// ============================================================
void kapiAc()    { hedefAci = ACIK; }
void kapiKapat() { hedefAci = KAPALI; kapiElle = false; }

void kapiGuncelle() {
  static unsigned long son;
  static bool onceki;
  bool hareket = digitalRead(PIR_PIN);

  if (hareket) sonHareket = simdi;
  if (hareket && !onceki && hedefAci == KAPALI) {
    haber(F("Hos geldin"), F("Kapi aciliyor"));
    kapiAc();
  }
  onceki = hareket;

  // Hareket bitti, telefondan açık tutulmuyor, gaz yok: kapat
  if (hedefAci == ACIK && !kapiElle && !alarm && simdi - sonHareket > KAPI_SURESI) {
    Serial.println(F("> Kapi kapaniyor"));
    kapiKapat();
  }

  // Servo bir anda fırlamasın: 12 milisaniyede bir derece
  if (aci != hedefAci && simdi - son >= 12) {
    son = simdi;
    aci += hedefAci > aci ? 1 : -1;
    kapi.write(aci);
  }
}

// ============================================================
//  GAZ: MQ-2 eşiği geçince siren çalar, kapı havalandırır.
// ============================================================
void gazGuncelle() {
  static unsigned long son, temizden;
  if (simdi - son < 100) return;
  son = simdi;
  gaz = (gaz * 3 + analogRead(GAZ_PIN)) / 4;   // ani sıçramaları yumuşat

  if (!alarm && gaz > GAZ_ALARM) {
    alarm = true;
    sessiz = false;
    partiKapat();
    if (sulama) sulamaBitir();
    kapiAc();
    Serial.print(F("> GAZ KACAGI, MQ-2 = ")); Serial.println(gaz);
  }
  if (gaz > GAZ_TEMIZ) temizden = simdi;
  if (alarm && simdi - temizden > 3000) {
    alarm = false;
    noTone(BUZZER_PIN);
    halkaRengi();
    sonHareket = simdi;                        // kapı birazdan kapanır
    haber(F("Hava temiz"), F("Alarm bitti"));
  }
  if (alarm) {
    bool tik = (simdi / 250) % 2;
    halkaBoya(tik ? 255 : 30, 0, 0);
    if (!sessiz) tone(BUZZER_PIN, tik ? 2200 : 1600);
  }
}

// ============================================================
//  BAHÇE: toprak kuruyunca röle çeker, pompa su verir.
// ============================================================
unsigned long sulamaBasi;
void sulamaBasla() {
  sulama = true; sulamaBasi = simdi;
  digitalWrite(ROLE_PIN, LOW);                 // röle kartı LOW ile çeker
  haber(F("Toprak kuru"), F("Bahce sulaniyor"));
}
void sulamaBitir() {
  sulama = false;
  digitalWrite(ROLE_PIN, HIGH);
  Serial.println(F("> Sulama bitti"));
}
void bahceGuncelle() {
  static unsigned long son;
  if (simdi - son < 300) return;
  son = simdi;
  // Sensör kuruyken 1023'e yaklaşır, ıslakken düşer: yüzdeye çevir
  toprak = constrain(map(analogRead(TOPRAK_PIN), 1000, 300, 0, 100), 0, 100);
  if (!sulama && !alarm && toprak < KURU) sulamaBasla();
  if (sulama && (toprak > ISLAK || simdi - sulamaBasi > 12000)) sulamaBitir();
}

// ============================================================
//  DHT11: 40 bit veriyi darbe genişliğinden okur.
// ============================================================
void iklimGuncelle() {
  static unsigned long son;
  if (simdi - son < 2500) return;
  son = simdi;
  byte veri[5] = {0, 0, 0, 0, 0};
  pinMode(DHT_PIN, OUTPUT);
  digitalWrite(DHT_PIN, LOW);
  delay(19);                                   // "konuş" işareti
  pinMode(DHT_PIN, INPUT_PULLUP);
  if (!pulseIn(DHT_PIN, HIGH, 1000)) return;   // sensörün cevabı
  for (byte i = 0; i < 40; i++) {
    unsigned long sure = pulseIn(DHT_PIN, HIGH, 1000);
    if (!sure) return;
    veri[i / 8] <<= 1;
    if (sure > 45) veri[i / 8] |= 1;           // uzun darbe 1, kısa 0
  }
  if ((byte)(veri[0] + veri[1] + veri[2] + veri[3]) != veri[4]) return;
  nem = veri[0];
  sicaklik = veri[2];
}

// ============================================================
//  EĞLENCE 1: ışık şovu. Buzzer çalar, halka notalara uyar.
// ============================================================
#define N_C4 262
#define N_D4 294
#define N_E4 330
#define N_F4 349
#define N_G4 392
#define N_GS4 415
#define N_A4 440
#define N_B4 494
#define N_C5 523
#define N_D5 587
#define N_DS5 622
#define N_E5 659
#define N_F5 698
#define N_FS5 740
#define N_G5 784
#define N_GS5 831
#define N_A5 880
#define N_B5 988
#define N_C6 1047

// Her nota: frekans, süre (onaltılık). 0 frekans sus demektir.
const unsigned int TURK_MARSI[] PROGMEM = {    // Mozart
  N_B4,1, N_A4,1, N_GS4,1, N_A4,1, N_C5,2, 0,2,
  N_D5,1, N_C5,1, N_B4,1, N_C5,1, N_E5,2, 0,2,
  N_F5,1, N_E5,1, N_DS5,1, N_E5,1, N_B5,1, N_A5,1, N_GS5,1, N_A5,1,
  N_B5,1, N_A5,1, N_GS5,1, N_A5,1, N_C6,4,
  N_A5,2, N_C6,2, N_B5,2, N_A5,2, N_G5,2, N_A5,2,
  N_B5,2, N_A5,2, N_G5,2, N_A5,2,
  N_B5,2, N_A5,2, N_G5,2, N_FS5,2, N_E5,4, 0,4, 0,0 };
const unsigned int ELISE[] PROGMEM = {         // Beethoven
  N_E5,2, N_DS5,2, N_E5,2, N_DS5,2, N_E5,2, N_B4,2, N_D5,2, N_C5,2, N_A4,4, 0,2,
  N_C4,2, N_E4,2, N_A4,2, N_B4,4, 0,2, N_E4,2, N_GS4,2, N_B4,2, N_C5,4, 0,2,
  N_E4,2, N_E5,2, N_DS5,2, N_E5,2, N_DS5,2, N_E5,2, N_B4,2, N_D5,2, N_C5,2, N_A4,4, 0,2,
  N_C4,2, N_E4,2, N_A4,2, N_B4,4, 0,2, N_E4,2, N_C5,2, N_B4,2, N_A4,6, 0,4, 0,0 };
const unsigned int NESE[] PROGMEM = {          // Beethoven, 9. Senfoni
  N_E4,4, N_E4,4, N_F4,4, N_G4,4, N_G4,4, N_F4,4, N_E4,4, N_D4,4,
  N_C4,4, N_C4,4, N_D4,4, N_E4,4, N_E4,6, N_D4,2, N_D4,8,
  N_E4,4, N_E4,4, N_F4,4, N_G4,4, N_G4,4, N_F4,4, N_E4,4, N_D4,4,
  N_C4,4, N_C4,4, N_D4,4, N_E4,4, N_D4,6, N_C4,2, N_C4,8, 0,4, 0,0 };
const unsigned int *const SARKI[] = { TURK_MARSI, ELISE, NESE };
const byte TEMPO[] = { 115, 78, 105 };         // bir onaltılık, milisaniye

byte sarki, adim;
int  nota;
unsigned long notaBitis;

void halkaBoya(byte r, byte g, byte b) {
  for (byte i = 0; i < LED_SAYISI; i++) halka.setPixelColor(i, r, g, b);
  halka.show();
}
void halkaRengi() {
  switch (halkaRenk) {
    case 1: halkaBoya(255, 150, 60); break;    // sıcak beyaz
    case 2: halkaBoya(255, 20, 30);  break;    // kırmızı
    case 3: halkaBoya(20, 60, 255);  break;    // mavi
    case 4: halkaBoya(20, 220, 60);  break;    // yeşil
    case 5: halkaBoya(170, 20, 255); break;    // mor
    default: halkaBoya(0, 0, 0);
  }
}
// Renk çemberi: 0..255 arası sayıyı renge çevirir
void halkaCark(byte i, byte t, byte guc) {
  byte r, g, b;
  if (t < 85)       { r = 255 - t * 3; g = t * 3; b = 0; }
  else if (t < 170) { t -= 85;  r = 0; g = 255 - t * 3; b = t * 3; }
  else              { t -= 170; r = t * 3; g = 0; b = 255 - t * 3; }
  halka.setPixelColor(i, (r * guc) >> 8, (g * guc) >> 8, (b * guc) >> 8);
}
void partiBaslat(byte s) {
  parti = true; sarki = s; nota = 0; notaBitis = simdi;
  haber(F("Isik sovu"), s == 0 ? F("Turk Marsi") : s == 1 ? F("Fur Elise") : F("Neseye Ovgu"));
}
void partiKapat() {
  if (!parti) return;
  parti = false;
  noTone(BUZZER_PIN);
  halkaRengi();
  salonSeviye = mutfakSeviye = 0;              // ışıklar eski haline döner
  analogWrite(SALON_PIN, 0); analogWrite(MUTFAK_PIN, 0);
}
void partiGuncelle() {
  if (!parti) return;
  static unsigned long son;
  if ((long)(simdi - notaBitis) >= 0) {
    unsigned int f = pgm_read_word(SARKI[sarki] + nota);
    unsigned int s = pgm_read_word(SARKI[sarki] + nota + 1);
    if (!s) { nota = 0; return; }              // şarkı bitti, başa dön
    unsigned int ms = s * TEMPO[sarki];
    if (f) { tone(BUZZER_PIN, f, ms - ms / 8); adim++; } else noTone(BUZZER_PIN);
    notaBitis += ms;
    nota += 2;
    analogWrite(SALON_PIN,  adim & 1 ? 255 : 0);
    analogWrite(MUTFAK_PIN, adim & 1 ? 0 : 255);
  }
  if (simdi - son < 30) return;
  son = simdi;
  for (byte i = 0; i < LED_SAYISI; i++) {
    byte uzak = (i + LED_SAYISI - adim % LED_SAYISI) % LED_SAYISI;
    halkaCark(i, i * 21 + adim * 30, uzak < 4 ? 255 - uzak * 50 : 40);
  }
  halka.show();
}

// ============================================================
//  EĞLENCE 2: LCD oyunu. Araba iki şeritte engellerden kaçar.
// ============================================================
byte ARABA[8] = { B00000, B01100, B11110, B11111, B11111, B01010, B00000, B00000 };
byte ENGEL[8] = { B00000, B00100, B01110, B01110, B11111, B11111, B00000, B00000 };
byte oyun;                                     // 0 kapalı, 1 sürüyor, 2 bitti
byte serit;
unsigned int yol[2];                           // her bit bir hücre
int  skor, rekor;
unsigned long oyunAdim;

void oyunCiz() {
  char s[17];
  for (byte r = 0; r < 2; r++) {
    for (byte i = 0; i < 16; i++) s[i] = bitRead(yol[r], 15 - i) ? 2 : ' ';
    if (serit == r) s[1] = 1;
    s[16] = 0;
    yaz(r, s);
  }
}
void oyunBasla() {
  partiKapat();
  oyun = 1; serit = 1; skor = 0; yol[0] = yol[1] = 0;
  randomSeed(micros());
  Serial.println(F("> Oyun basladi"));
}
void oyunBitir() { oyun = 0; haberBitis = 0; Serial.println(F("> Oyun kapandi")); }
void oyunTus() {
  if (oyun == 2) { oyunBasla(); return; }
  serit ^= 1;
  tone(BUZZER_PIN, 900, 25);
  oyunCiz();
}
void oyunGuncelle() {
  if (oyun != 1) return;
  if (simdi - oyunAdim < (unsigned long)max(110, 300 - skor * 6)) return;
  oyunAdim = simdi;
  yol[0] <<= 1; yol[1] <<= 1;
  // Son üç hücre boşsa yeni engel gelebilir: her zaman geçecek yer kalır
  if (!((yol[0] | yol[1]) & B1110) && random(10) < 6) yol[random(2)] |= 1;
  if (bitRead(yol[serit], 14)) {
    oyun = 2;
    if (skor > rekor) rekor = skor;
    tone(BUZZER_PIN, 180, 400);
    char s[17];
    sprintf_P(s, PSTR("Carptin! Skor %d"), skor);  yaz(0, s);
    sprintf_P(s, PSTR("Rekor %d"), rekor);         yaz(1, s);
    Serial.print(F("> Oyun bitti, skor ")); Serial.println(skor);
    return;
  }
  if (bitRead(yol[serit ^ 1], 14)) { skor++; tone(BUZZER_PIN, 1400, 15); }
  oyunCiz();
}

// ============================================================
//  BLUETOOTH: telefondan gelen her harf bir komuttur.
// ============================================================
void komut(char c) {
  switch (c) {
    case 'H': haber(F("Telefon"), F("baglandi"));           break;
    case 'S': salon  = true;                                break;
    case 's': salon  = false;                               break;
    case 'M': mutfak = true;                                break;
    case 'm': mutfak = false;                               break;
    case 'B': bahce = true;  bahceOto = false;              break;
    case 'b': bahce = false; bahceOto = false;              break;
    case 'O': bahceOto = true;                              break;
    case 'K': kapiElle = true; kapiAc();                    break;
    case 'k': kapiKapat();                                  break;
    case 'R': halkaRenk = (halkaRenk + 1) % 6; if (!parti && !alarm) halkaRengi(); break;
    case 'W': if (!sulama && !alarm) sulamaBasla();         break;
    case 'A': sessiz = true; noTone(BUZZER_PIN);            break;
    case '1': case '2': case '3': if (!alarm && !oyun) partiBaslat(c - '1'); break;
    case '0': partiKapat();                                 break;
    case 'G': if (!alarm) oyunBasla();                      break;
    case 'g': if (oyun) oyunBitir();                        break;
    case 'Z': if (oyun) oyunTus();                          break;
  }
}
void telefonuDinle() {
  while (Serial.available()) komut(Serial.read());
}

// Telefon ekranı için durum satırı: saniyede iki kez
void durumGonder() {
  static unsigned long son;
  if (simdi - son < 500) return;
  son = simdi;
  char s[48];
  byte bayrak = salon | mutfak << 1 | bahce << 2 | bahceOto << 3 | alarm << 4 | sulama << 5 | parti << 6 | sessiz << 7;
  sprintf_P(s, PSTR("#%d,%d,%d,%d,%u,%d,%d,%d,%d"), sicaklik, nem, gaz, toprak, bayrak, aci, halkaRenk, oyun, skor);
  Serial.println(s);
}

// ============================================================
void setup() {
  Serial.begin(9600);                          // HC-06 varsayılan hızı
  pinMode(PIR_PIN, INPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(SALON_PIN, OUTPUT);
  pinMode(MUTFAK_PIN, OUTPUT);
  pinMode(BAHCE_PIN, OUTPUT);
  pinMode(LDR_PIN, INPUT_PULLUP);
  digitalWrite(ROLE_PIN, HIGH);                // röle bırakık başlasın
  pinMode(ROLE_PIN, OUTPUT);
  kapi.attach(SERVO_PIN, 544, 2400);
  kapi.write(KAPALI);
  halka.begin();
  halka.show();
  lcd.begin(16, 2);
  lcd.createChar(1, ARABA);
  lcd.createChar(2, ENGEL);
  lcd.clear();
  simdi = millis();
  haber(F("Akilli Ev"), F("hazir"));
  set_sleep_mode(SLEEP_MODE_IDLE);
}

void loop() {
  simdi = millis();
  telefonuDinle();
  gazGuncelle();
  kapiGuncelle();
  geceLambasi();
  bahceGuncelle();
  if (oyun && !alarm) {
    oyunGuncelle();
  } else {
    iklimGuncelle();
    partiGuncelle();
    if (!parti) isiklariGuncelle();
    ekranGuncelle();
  }
  durumGonder();
  sleep_mode();        // iş bitti: sonraki kesmeye kadar işlemci uyur
}
