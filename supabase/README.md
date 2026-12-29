# İletişim formu sunucusu

Sitedeki form, GRID projesinin Supabase hesabındaki `iletisim` fonksiyonuna gönderir.
Fonksiyon mesajı doğrular, kişi başı günde 1 sınırını uygular ve Resend ile e-postaya iletir. Mesaj veritabanına yazılmaz.

- `functions/iletisim/`: canlıdaki fonksiyonun kaynağı. Değişince Supabase'e yeniden yüklenir (JWT doğrulaması kapalı, çünkü formu herkes kullanır).
- `migrations/`: GRID veritabanına eklenen `contact_limits` tablosu ile `contact_claim` ve `contact_release` fonksiyonları.
- Gerekli gizli anahtar: `RESEND_API_KEY` (Supabase > Edge Functions > Secrets).
- Test: `node --test supabase/test/*.test.mjs`

## Yeni alan adı alınınca

`araclar/adres.py` buraya dokunmaz, şunlar ayrıca yapılır:

1. `handler.ts` içindeki `ORIGINS` listesine yeni adresi ekle.
2. Fonksiyonu yeniden yükle.

dogukanozkan.dev için bunlar yapıldı. İsteğe bağlı kalan: alan adını Resend'de doğrulayıp `MAIL_FROM` adresini o alan adına çevirmek. Yapılmazsa da form çalışır, mailler `onboarding@resend.dev` adresinden gelir.
