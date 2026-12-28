# GRID simülasyonu

`projects/grid/` klasöründeki `index.html` ve `assets/`, [CallahanX/grid](https://github.com/CallahanX/grid) deposundaki gerçek arayüzün derlenmiş hâlidir. Tek fark: Supabase yerine `supabase-sim.ts` çalışır. Veriler örnektir, sekmenin belleğinde durur, sayfa yenilenince başa döner ve ağa hiçbir istek çıkmaz.

- `data.ts`: örnek araçlar, garajlar, bekleyen sergiler
- `supabase-sim.ts`: sorgular, oy (ELO), moderasyon ve yetki kuralları
- `Layout.tsx`, `demo.css`: üstteki simülasyon çubuğu
- `vite.config.ts`: gerçek koda dokunmadan bu dosyaları yerine koyar

GRID deposu değişince yeniden derlemek için:

```sh
git clone https://github.com/CallahanX/grid ../grid && (cd ../grid && npm ci)
sh projects/grid/kaynak/derle.sh ../grid
```

Derlenen sürüm: GRID `7cab5df` (26 Aralık 2026).
