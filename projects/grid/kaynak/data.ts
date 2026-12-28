// Simülasyonun başlangıç verisi. Araçlar, garajlar, puanlar ve oylar uydurmadır.
// Katalog, bölgeler ve örnek araçlar GRID deposundaki dosyalardan okunur; burada yalnızca ekler durur.
import seed from '../supabase/migrations/20261224000003_seed.sql?raw';
import '../test/fixtures/drawings.js';
// @ts-ignore vite.config.ts bu dosyaya dışa aktarma satırı ekler
import { ARAC } from '../test/fixtures/cars.js';

export type Row = Record<string, any>;
type Car = Row & { sekil: string; fon: string; hex: string };
const draw = window as unknown as { yan: (a: Row, vb?: string) => string; arka: (a: Row, plate?: boolean) => string };

const [placeSql, ...rest] = seed.split('insert into catalog');
export const locations: Row[] = [...placeSql.matchAll(/\('([^']+)', '([^']+)'\)/g)]
  .flatMap(([, district, areas]) => areas.split(',').map((area) => ({ city: 'Ankara', district, area })))
  .map((x, i) => ({ id: i + 1, ...x }));
export const catalog: Row[] = [
  ...[...rest[0].matchAll(/\('([^']+)', '([^']+)', '([^']+)', '([^']+)'\)/g)].flatMap(([, type, brand, series, models]) => models.split(',').map((model) => ({ type, brand, series, model }))),
  ...['Otomobil', 'SUV / Arazi', 'Klasik', 'Hafif Ticari / Panelvan'].map((type) => ({ type, brand: 'Diğer', series: 'Diğer', model: 'Diğer' })),
].map((x, i) => ({ id: i + 1, ...x }));

// Örnek dosyadaki kısa adların katalogdaki karşılığı
const MODEL: Record<string, [string, string]> = { VTI: ['Civic', 'EK / VTI'], '1.6': ['Şahin', '1.6'], '200': ['W123', 'W123'], Mk3: ['Leon', '5F'] };

const car = (marka: string, seri: string, model: string, yil: number, motor: string, renk: string, hex: string, konsept: string, ilce: string, semt: string, garaj: string, look: Row, x: Row = {}): Car =>
  ({ tur: 'Otomobil', marka, seri, model, yil, motor, yakit: 'Benzin', renk, hex, konsept, ilce, semt, garaj, lakap: '', etiket: ['Jant'], setup: {}, hikaye: '', puan: 1000, oy: 0, kazan: 50, onay: 0, gun: 1, ...look, ...x }) as Row as Car;

const EXTRA: Car[] = [
  car('Mazda', 'MX-5', 'NA', 1992, '1.6', 'Kırmızı', '#c3202b', 'JDM / Asya', 'Çankaya', 'Ayrancı', 'pop.up', { sekil: 'coupe', fon: 'agac', basik: 5, kol: 8 }, { lakap: 'Gülen yüz', etiket: ['Coilover', 'Jant'], puan: 1226, oy: 268, kazan: 65, onay: 1, gun: 16, setup: { 'Süspansiyon & Jant': ['Coilover', '15 inç hafif jant'] }, hikaye: 'Yağmur yoksa tavan hep açık.' }),
  car('Subaru', 'Impreza', 'GD / GG', 2004, '2.0 WRX', 'Mavi', '#1c3f94', 'JDM / Asya', 'Yenimahalle', 'Batıkent', 'boxer.06', { sekil: 'sedan', fon: 'aksam', basik: 4, kol: 5, jant: '#c79a3b' }, { lakap: 'Altın ayak', etiket: ['Egzoz', 'Jant', 'Yazılım / Stage'], puan: 1252, oy: 331, kazan: 68, onay: 1, gun: 23, setup: { 'Motor & Yazılım': ['Komple egzoz hattı', 'Stage 1 yazılım'], 'Süspansiyon & Jant': ['17 inç altın jant'] }, hikaye: 'Sesini duyan pencereye çıkıyor.' }),
  car('Renault', 'R9 / R11', 'Broadway', 1995, '1.4', 'Beyaz', '#e6e4dd', 'Stok & Temiz', 'Keçiören', 'Etlik', 'broadway.etlik', { sekil: 'kutu', fon: 'duvar', basik: 1, kol: 9 }, { lakap: 'Emektar', etiket: ['Kaplama / Boya'], puan: 1131, oy: 164, kazan: 54, gun: 14, hikaye: 'İlk sahibinden, bakımları defterinde yazılı.' }),
  car('Peugeot', '206', '206', 2003, '1.6 16V', 'Sarı', '#d9a514', 'Stance / Basık', 'Etimesgut', 'Eryaman', 'aslan206', { sekil: 'hatch', fon: 'garaj', basik: 9, kol: 6 }, { etiket: ['Coilover', 'Jant', 'Bodykit'], puan: 1108, oy: 139, kazan: 49, gun: 8, setup: { 'Dış Görünüm': ['Ön ek ve marşpiyel'] }, hikaye: 'Kasislerle aramız iyi değil.' }),
  car('Audi', 'A3', '8P', 2010, '2.0 TDI', 'Gri', '#6d757c', 'Alman', 'Çankaya', 'Çayyolu', 'a3.quattro', { sekil: 'hatch', fon: 'sehir', basik: 5, kol: 10 }, { yakit: 'Dizel', etiket: ['Yazılım / Stage', 'Jant'], puan: 1169, oy: 207, kazan: 56, onay: 1, gun: 19, setup: { 'Motor & Yazılım': ['Stage 1 yazılım'] }, hikaye: 'Uzun yolun hakkını veriyor.' }),
  car('Honda', 'Civic', 'FC5', 2018, '1.6 i-VTEC', 'Beyaz', '#eef0f1', 'JDM / Asya', 'Sincan', 'Fatih', 'fc5.sincan', { sekil: 'sedan', fon: 'garaj', basik: 6, kol: 5, jant: '#2a2d31' }, { etiket: ['Bodykit', 'Jant'], puan: 1122, oy: 151, kazan: 51, gun: 6, setup: { 'Dış Görünüm': ['Ön lip', 'Bagaj üstü kanat'] }, hikaye: 'Beyaz araba, siyah jant. Klasik formül.' }),
  car('Renault', '12', 'Toros', 1997, '1.4', 'Kırmızı', '#a8322d', 'Klasik', 'Mamak', 'Akdere', 'toros.akdere', { sekil: 'kutu', fon: 'agac', basik: 0, kol: 4 }, { tur: 'Klasik', yakit: 'Benzin + LPG', lakap: 'Köy yolu', etiket: ['Kaplama / Boya'], puan: 1184, oy: 219, kazan: 60, gun: 27, hikaye: 'Dört nesil taşıdı, hâlâ ilk marşta çalışıyor.' }),
  car('Opel', 'Astra', 'G', 2001, '1.6 16V', 'Lacivert', '#22305a', 'Ses Sistemi', 'Pursaklar', 'Saray', 'astra.bas', { sekil: 'hatch', fon: 'aksam', basik: 5, kol: 7 }, { etiket: ['Ses Sistemi', 'Jant'], puan: 1087, oy: 118, kazan: 47, gun: 10, setup: { 'Ses Sistemi': ['Kapı takımı', 'Bagajda tek subwoofer'] }, hikaye: 'Plakadan önce sesi geliyor.' }),
  car('Volkswagen', 'Scirocco', 'Mk3', 2012, '1.4 TSI', 'Yeşil', '#4f8f3a', 'Stance / Basık', 'Çankaya', 'Ümitköy', 'yesil.roc', { sekil: 'coupe', fon: 'duvar', basik: 9, kol: 5 }, { lakap: 'Kurbağa', etiket: ['Air Süspansiyon', 'Kaplama / Boya'], puan: 1203, oy: 242, kazan: 61, onay: 1, gun: 13, setup: { 'Dış Görünüm': ['Mat yeşil kaplama'], 'Süspansiyon & Jant': ['Hava süspansiyonu'] }, hikaye: 'Kaplamayı üç arkadaş bir hafta sonunda yaptık.' }),
];
const PENDING: Car[] = [
  car('Renault', 'Megane', 'Mk4', 2018, '1.5 dCi', 'Beyaz', '#e9ebeb', 'Stok & Temiz', 'Keçiören', 'Etlik', 'megane.etlik', { sekil: 'hatch', fon: 'sehir', basik: 2, kol: 10 }, { yakit: 'Dizel', acik: true, saat: 3, hikaye: 'Plakayı kapatmayı unuttum sanırım.' }),
  car('Fiat', 'Egea', 'Sedan', 2021, '1.4 Fire', 'Mavi', '#2f6ea8', 'Stance / Basık', 'Sincan', 'Fatih', 'egea.sincan', { sekil: 'sedan', fon: 'garaj', basik: 7, kol: 6 }, { lakap: 'Kredisi bitti', saat: 7, setup: { 'Süspansiyon & Jant': ['Kısa yay', '17 inç jant'] } }),
];
const MINE: Car[] = [
  car('BMW', '3 Serisi', 'E30', 1990, '318i', 'Beyaz', '#e9e8e2', 'Alman', 'Yenimahalle', 'Batıkent', 'demo.garaj', { sekil: 'kutu', fon: 'sehir', basik: 5, kol: 8 }, { lakap: 'İlk göz ağrısı', etiket: ['Jant', 'İç Tasarım'], puan: 1148, oy: 172, kazan: 55, gun: 17, setup: { 'Süspansiyon & Jant': ['15 inç jant', 'Spor yay'] }, hikaye: 'Bu sergi demo hesabına ait. Düzenleyebilir, yayından kaldırabilir ya da silebilirsin.' }),
  car('Ford', 'Focus', 'Mk2', 2008, '1.6 Ti-VCT', 'Turuncu', '#d3611c', 'Stance / Basık', 'Yenimahalle', 'Batıkent', 'demo.garaj', { sekil: 'hatch', fon: 'duvar', basik: 6, kol: 5 }, { acik: true, ret: 'Plaka açık', saat: 30 }),
];

const HOUR = 3.6e6;
export const iso = (hoursAgo = 0) => new Date(Date.now() - hoursAgo * HOUR).toISOString();
export const MEMBER = 'uye', MODERATOR = 'moderator';

// Çizimler ilk istendiğinde üretilir. Gerçek sitede bunların yerini kullanıcı fotoğrafları alır.
const art = new Map<string, () => string>();
const made = new Map<string, string>();
const svgUrl = (svg: string) => URL.createObjectURL(new Blob([svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="750" ')], { type: 'image/svg+xml' }));
export function drawingUrl(path: string): string | undefined {
  if (!made.has(path) && art.has(path)) made.set(path, svgUrl(art.get(path)!()));
  return made.get(path);
}

export function initial() {
  const t = { profiles: [] as Row[], exhibits: [] as Row[], exhibit_photos: [] as Row[], votes: [] as Row[], follows: [] as Row[], verification_requests: [] as Row[], reports: [] as Row[], notifications: [] as Row[] };
  const profile = (id: string, username: string, x: Row = {}) => t.profiles.push({ id, username, display_name: '', location_id: null, instagram: null, verified: false, role: 'member', created_at: iso(900), ...x });
  profile(MODERATOR, 'moderator', { display_name: 'Demo Moderatör', role: 'moderator' });
  const place = (c: Car) => locations.find((l) => l.district === c.ilce && l.area === c.semt)!.id;
  let photo = 0;
  const add = (c: Car, status: string) => {
    const [series, model] = MODEL[c.model] && !catalog.some((x) => x.brand === c.marka && x.series === c.seri && x.model === c.model) ? MODEL[c.model] : [c.seri, c.model];
    const row = catalog.find((x) => x.brand === c.marka && x.series === series && x.model === model);
    if (!row) throw new Error(`Katalogda yok: ${c.marka} ${c.seri} ${c.model}`);
    const owner = c.garaj === 'demo.garaj' ? MEMBER : 'g-' + c.garaj;
    if (!t.profiles.some((p) => p.id === owner)) profile(owner, c.garaj, { location_id: place(c), verified: Boolean(c.onay), ...(owner === MEMBER && { display_name: 'Demo Garajı' }) });
    const id = t.exhibits.length + 1, age = c.saat ?? c.gun * 24;
    t.exhibits.push({ id, owner_id: owner, catalog_id: row.id, custom_model: null, concept: c.konsept, location_id: place(c), year: c.yil, engine: c.motor, fuel: c.yakit, color: c.renk, nickname: c.lakap, story: c.hikaye, tags: c.etiket, setup: c.setup, status, reject_reason: c.ret ?? null,
      rating: c.puan, vote_count: c.oy, win_count: Math.round((c.oy * c.kazan) / 100), view_count: c.oy * 3 + id, submitted_at: iso(age), published_at: status === 'approved' ? iso(age) : null, created_at: iso(age) });
    const views: [string, () => string][] = [['Yan', () => draw.yan(c)], ['Arka', () => draw.arka(c, c.acik)], ['Jant / Duruş', () => draw.yan(c, '30 105 165 103')]];
    views.forEach(([angle, fn], position) => {
      const path = `ornek/${id}-${position}`;
      art.set(path, fn);
      t.exhibit_photos.push({ id: ++photo, exhibit_id: id, path, thumb: path, angle, position });
    });
    return id;
  };
  [...(ARAC as Car[]), ...EXTRA].forEach((c) => add(c, 'approved'));
  const own = add(MINE[0], 'approved'), rejected = add(MINE[1], 'rejected');
  PENDING.forEach((c) => add(c, 'pending'));
  t.follows.push({ user_id: MEMBER, exhibit_id: 3, created_at: iso(50) }, { user_id: MEMBER, exhibit_id: 6, created_at: iso(70) });
  t.reports.push({ id: 1, exhibit_id: 14, reporter_id: null, reason: 'Yanlış kategori', note: 'Bu araç bence JDM değil, konsepti kontrol eder misiniz?', open: true, created_at: iso(5) });
  t.verification_requests.push({ id: 1, user_id: 'g-fd6gece', instagram: 'ornek.hesap', code: 'GRID-4821', status: 'pending', updated_at: iso(9) });
  t.notifications.push(
    { id: 1, user_id: MEMBER, body: 'Sergin onaylandı ve yayına girdi.', exhibit_id: own, read: true, created_at: iso(400) },
    { id: 2, user_id: MEMBER, body: 'Sergin reddedildi. Sebep: Plaka açık', exhibit_id: rejected, read: false, created_at: iso(20) });
  return t;
}

/** Sergi açma adımlarını denemek için: plakası açık çizimlerden JPEG dosyaları üretir. */
export async function samplePhotos(): Promise<File[]> {
  const c = car('Volkswagen', 'Golf', 'Mk4', 2003, '1.6', 'Mor', '#5b3b8c', 'Alman', 'Yenimahalle', 'Batıkent', 'demo.garaj', { sekil: 'hatch', fon: 'aksam', basik: 6, kol: 7 });
  return Promise.all([draw.yan(c), draw.arka(c, true), draw.yan(c, '30 105 165 103')].map(async (svg, i) => {
    const img = new Image(), url = svgUrl(svg);
    img.src = url; await img.decode(); URL.revokeObjectURL(url);
    const k = document.createElement('canvas'); k.width = 1200; k.height = 750;
    k.getContext('2d')!.drawImage(img, 0, 0, 1200, 750);
    const blob = await new Promise<Blob>((ok) => k.toBlob((b) => ok(b!), 'image/jpeg', 0.9));
    return new File([blob], `ornek-${i + 1}.jpg`, { type: 'image/jpeg' });
  }));
}
export function sampleForm() {
  const row = catalog.find((x) => x.brand === 'Volkswagen' && x.series === 'Golf' && x.model === 'Mk4')!;
  return { type: row.type, brand: row.brand, series: row.series, catalog_id: row.id, custom_model: '', concept: 'Alman', year: '2003', engine: '1.6', fuel: 'Benzin', color: 'Mor', location_id: locations.find((l) => l.area === 'Batıkent')!.id, tags: ['Coilover', 'Jant'], setup: { 'Süspansiyon & Jant': ['Coilover', '17 inç jant'] }, nickname: 'Patlıcan', story: 'Örnek sergi: onaya gönder, sonra moderatör rolüne geçip yayına al.' };
}
