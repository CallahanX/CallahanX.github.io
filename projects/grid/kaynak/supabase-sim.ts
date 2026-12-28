// @supabase/supabase-js yerine geçen simülasyon. Bütün veri sekmenin belleğindedir; hiçbir istek ağa çıkmaz.
// Kurallar GRID deposundaki supabase/migrations dosyalarının karşılığıdır. Orada bir kural değişirse burası da değişmeli.
import { normalize } from '../src/lib/text.ts';
import { catalog, drawingUrl, initial, iso, locations, MEMBER, MODERATOR, type Row } from './data.ts';

const t: Record<string, Row[]> & ReturnType<typeof initial> = { ...initial(), catalog, locations } as never;
const nextId = (rows: Row[]) => rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;
const fail = (message: string, code = 'P0001'): never => { throw { message, code }; };
const by = (rows: Row[], id: unknown) => rows.find((r) => r.id === id);

// ---------- oturum ----------
type Session = { user: { id: string; email: string } } | null;
let session: Session = null;
const listeners = new Set<(e: string, s: Session) => void>();
const uid = () => session?.user.id ?? null;
const me = () => uid() ?? fail('Bunun için giriş yapmalısın.');
const isMod = () => by(t.profiles, uid())?.role === 'moderator';
const mustMod = () => { if (!isMod()) fail('Bu işlem yalnızca moderatörlere açık.'); };
export type Role = 'guest' | 'member' | 'moderator';
export const role = (): Role => (!session ? 'guest' : isMod() ? 'moderator' : 'member');
export function setRole(r: Role) {
  const id = r === 'member' ? MEMBER : MODERATOR;
  if (r !== 'guest' && !by(t.profiles, id)) t.profiles.push({ id, username: 'garaj.yeni', display_name: '', location_id: null, instagram: null, verified: false, role: 'member', created_at: iso() });
  session = r === 'guest' ? null : { user: { id, email: `${id}@demo.invalid` } };
  listeners.forEach((f) => f(session ? 'SIGNED_IN' : 'SIGNED_OUT', session));
}
export const waiting = () => t.exhibits.filter((e) => e.status === 'pending').length;

// ---------- görünümler ----------
const approved = () => t.exhibits.filter((e) => e.status === 'approved');
const photosOf = (id: number) => t.exhibit_photos.filter((p) => p.exhibit_id === id).sort((a, b) => a.position - b.position);
function cards(): Row[] {
  const rows: Row[] = approved().sort((a, b) => b.rating - a.rating || b.vote_count - a.vote_count || a.id - b.id).map((e) => {
    const { id: _c, ...c } = by(catalog, e.catalog_id)!, { id: _l, ...l } = by(locations, e.location_id)!, p = by(t.profiles, e.owner_id)!;
    return { ...e, ...c, ...l, username: p.username, display_name: p.display_name, instagram: p.instagram, verified: p.verified, cover: photosOf(e.id)[0]?.thumb ?? null,
      search_text: normalize([e.year, c.brand, c.series, c.model, e.custom_model, e.engine, e.nickname, l.district, l.area, p.username, p.display_name].filter(Boolean).join(' ')) };
  });
  const keys: Record<string, (r: Row) => unknown> = { city: (r) => r.city, district: (r) => r.district, area: (r) => r.location_id, concept: (r) => r.concept, model: (r) => r.catalog_id };
  for (const [k, key] of Object.entries(keys)) {
    const seen = new Map<unknown, number>();
    for (const r of rows) { const n = (seen.get(key(r)) ?? 0) + 1; seen.set(key(r), n); r['rank_' + k] = n; }
    for (const r of rows) r['total_' + k] = seen.get(key(r));
  }
  return rows;
}
function facets(): Row[] {
  const m = new Map<string, Row>();
  for (const { type, brand, series, model, concept, city, district, area } of cards()) {
    const x = { type, brand, series, model, concept, city, district, area }, k = JSON.stringify(x), old = m.get(k);
    if (old) old.n++; else m.set(k, { ...x, n: 1 });
  }
  return [...m.values()];
}
/** Tablo okuma: satır güvenliği kuralları ve ilişkili kayıtlar dahil. */
function read(table: string): Row[] {
  const u = uid(), mod = isMod();
  switch (table) {
    case 'exhibit_cards': return cards();
    case 'exhibit_facets': return facets();
    case 'exhibits': return t.exhibits.filter((e) => e.status === 'approved' || e.owner_id === u || mod)
      .map((e) => ({ ...e, catalog: by(catalog, e.catalog_id), locations: by(locations, e.location_id), exhibit_photos: photosOf(e.id), profiles: by(t.profiles, e.owner_id) }));
    case 'exhibit_photos': { const open = new Set(read('exhibits').map((e) => e.id)); return t.exhibit_photos.filter((p) => open.has(p.exhibit_id)); }
    case 'profiles': return t.profiles.map((p) => ({ ...p, locations: by(locations, p.location_id) ?? null }));
    case 'votes': return t.votes.filter((v) => v.voter_id === u || mod);
    case 'follows': case 'notifications': return t[table].filter((r) => r.user_id === u);
    case 'verification_requests': return t.verification_requests.filter((r) => r.user_id === u || mod).map((r) => ({ ...r, profiles: by(t.profiles, r.user_id) }));
    case 'reports': return mod ? t.reports : [];
    default: return t[table] ?? [];
  }
}

// ---------- sorgu kurucu: uygulamanın kullandığı kadarı ----------
type Result = { data: any; error: any; count: number | null };
class Query implements PromiseLike<Result> {
  private tests: ((r: Row) => boolean)[] = [];
  private orders: [string, boolean][] = [];
  private from = 0; private to = Infinity; private one = false; private head = false;
  private write: { kind: 'insert' | 'update' | 'delete'; row?: Row } | null = null;
  constructor(private table: string) {}
  select(_cols?: string, o?: { head?: boolean }) { this.head = Boolean(o?.head); return this; }
  eq(k: string, v: unknown) { this.tests.push((r) => r[k] === v); return this; }
  in(k: string, v: unknown[]) { this.tests.push((r) => v.includes(r[k])); return this; }
  contains(k: string, v: unknown[]) { this.tests.push((r) => v.every((x) => r[k].includes(x))); return this; }
  ilike(k: string, pattern: string) { const w = pattern.slice(1, -1).replace(/\\(.)/g, '$1').toLowerCase(); this.tests.push((r) => String(r[k]).toLowerCase().includes(w)); return this; }
  order(k: string, o?: { ascending?: boolean }) { this.orders.push([k, o?.ascending !== false]); return this; }
  range(a: number, b: number) { this.from = a; this.to = b + 1; return this; }
  limit(n: number) { this.to = n; return this; }
  maybeSingle() { this.one = true; return this; }
  insert(row: Row) { this.write = { kind: 'insert', row }; return this; }
  update(row: Row) { this.write = { kind: 'update', row }; return this; }
  delete() { this.write = { kind: 'delete' }; return this; }
  private run(): Result {
    if (this.write?.kind === 'insert') { me(); t[this.table].push({ created_at: iso(), ...this.write.row }); return { data: null, error: null, count: null }; }
    const rows = read(this.table).filter((r) => this.tests.every((f) => f(r)));
    if (this.write) {
      me();
      const hit = t[this.table].filter((r) => this.tests.every((f) => f(r)));
      if (this.write.kind === 'delete') t[this.table] = t[this.table].filter((r) => !hit.includes(r)) as never;
      else for (const r of hit) { if (this.table === 'profiles') checkProfile(r, this.write.row!); Object.assign(r, this.write.row); }
      return { data: null, error: null, count: null };
    }
    rows.sort((a, b) => { for (const [k, up] of this.orders) { const d = a[k] < b[k] ? -1 : a[k] > b[k] ? 1 : 0; if (d) return up ? d : -d; } return 0; });
    const page = structuredClone(rows.slice(this.from, this.to));
    return { data: this.head ? null : this.one ? page[0] ?? null : page, error: null, count: rows.length };
  }
  then<A, B>(ok?: ((r: Result) => A | PromiseLike<A>) | null, no?: ((e: unknown) => B | PromiseLike<B>) | null) { return attempt(() => this.run()).then(ok, no); }
}
/** Küçük bir gecikme, gerçek ağdaki yüklenme hissini verir. */
const attempt = async (fn: () => Result): Promise<Result> => {
  await new Promise((r) => setTimeout(r, 60 + Math.random() * 90));
  try { return fn(); } catch (error) { return { data: null, error, count: null }; }
};
function checkProfile(old: Row, x: Row) {
  if (!/^[a-z0-9][a-z0-9._]{2,23}$/.test(x.username) || (x.instagram && !/^[A-Za-z0-9._]{1,30}$/.test(x.instagram))) fail('', '23514');
  if (t.profiles.some((p) => p !== old && p.username === x.username)) fail('', '23505');
  if (!isMod()) for (const k of ['username', 'display_name']) if (x[k] !== old[k] && /^(grid|admin|yonetici|resmi)|moderator/.test(normalize(x[k]).replace(/[^a-z0-9]/g, ''))) fail('Bu ad GRID ekibine ayrıldı. Başka bir ad seç.');
  if (x.instagram !== old.instagram) { old.verified = false; t.verification_requests = t.verification_requests.filter((r) => r.user_id !== old.id); }
}

// ---------- işlevler ----------
const notify = (user_id: string, body: string, exhibit_id: number | null = null) => t.notifications.push({ id: nextId(t.notifications), user_id, body, exhibit_id, read: false, created_at: iso() });
const recent = (rows: Row[], ms: number) => rows.filter((r) => Date.now() - Date.parse(r.created_at) < ms);
const DAY = 864e5;
const elo = (w: Row, l: Row) => Math.round(24 * (1 - 1 / (1 + 10 ** ((l.rating - w.rating) / 400))));
const score = (w: Row, l: Row, d: number) => { w.rating += d; l.rating -= d; w.vote_count++; w.win_count++; l.vote_count++; };
const pairKey = (a: number, b: number) => `${Math.min(a, b)}-${Math.max(a, b)}`;
const pick = <T,>(x: T[]): T => x[Math.floor(Math.random() * x.length)];

/** Örnek ziyaretçilerin bu eşleşmeye önceden verdiği oylar: puan farkına uygun, her seferinde aynı. */
function share(a: Row, b: Row): [number, number] {
  const [x, y] = a.id < b.id ? [a, b] : [b, a], n = 18 + ((x.id * 37 + y.id * 101) % 60), tilt = ((x.id * 13 + y.id * 7) % 21) - 10;
  const real = t.votes.filter((v) => !v.suspicious && pairKey(v.winner_id, v.loser_id) === pairKey(a.id, b.id));
  const seeded = Math.round(n * Math.min(0.92, Math.max(0.08, 1 / (1 + 10 ** ((y.start - x.start) / 400)) + tilt / 100)));
  const won = (id: number) => real.filter((v) => v.winner_id === id).length;
  const base: Record<number, number> = { [x.id]: seeded, [y.id]: n - seeded };
  return [base[a.id] + won(a.id), base[b.id] + won(b.id)];
}
t.exhibits.forEach((e) => { e.start = e.rating; });

function match(seen: string[]): Row[] {
  const u = uid(), all = approved().filter((e) => e.owner_id !== u).map((e) => ({ ...e, district: by(locations, e.location_id)!.district }) as Row);
  const done = new Set([...seen, ...t.votes.filter((v) => u && v.voter_id === u).map((v) => pairKey(v.winner_id, v.loser_id))]);
  const pairs = all.flatMap((a) => all.filter((b) => b.id !== a.id && !done.has(pairKey(a.id, b.id))).map((b) => [a, b]));
  const model = (a: Row, b: Row) => a.catalog_id === b.catalog_id && a.custom_model === b.custom_model, near = (a: Row, b: Row) => a.district === b.district;
  const pools: [string, (a: Row, b: Row) => boolean][] = [
    ['Aynı model, aynı ilçe', (a, b) => model(a, b) && near(a, b)], ['Aynı model', model], ['Aynı konsept, aynı ilçe', (a, b) => a.concept === b.concept && near(a, b)],
    ['Aynı konsept', (a, b) => a.concept === b.concept], ['Aynı ilçe, yakın puan', (a, b) => near(a, b) && Math.abs(a.rating - b.rating) < 130], ['Şehir geneli', () => true]];
  for (const [pool, ok] of pools) { const fit = pairs.filter(([a, b]) => ok(a, b)); if (fit.length) { const [a, b] = pick(fit); return [{ a_id: a.id, b_id: b.id, pool }]; } }
  return [];
}
/** Simülasyon düğmesi: örnek ziyaretçiler n düelloda oy verir, puanlar aynı ELO kuralıyla değişir. */
export function simulateVotes(n: number): number {
  let ok = 0;
  for (let i = 0; i < n; i++) {
    const list = approved(), a = pick(list), b = pick(list.filter((x) => x !== a));
    if (!a || !b) break;
    const p = 0.25 + 0.5 / (1 + 10 ** ((b.rating - a.rating) / 400)), [w, l] = Math.random() < p ? [a, b] : [b, a];
    score(w, l, elo(w, l)); ok++;
  }
  crowd += ok;
  return ok;
}
let crowd = 0;

const RPC: Record<string, (a: any) => unknown> = {
  my_role: () => by(t.profiles, uid())?.role ?? null,
  next_duel: ({ p_seen }) => match(p_seen ?? []),
  duel_share: ({ p_a, p_b }) => { const a = by(t.exhibits, p_a), b = by(t.exhibits, p_b); if (!a || !b) return []; const [a_votes, b_votes] = share(a, b); return [{ a_votes, b_votes }]; },
  cast_vote({ p_winner, p_loser }) {
    const u = me(), mine = t.votes.filter((v) => v.voter_id === u);
    if (recent(mine, 6e4).length >= 30 || recent(mine, DAY).length >= 600) fail('Çok hızlı oy veriyorsun. Biraz ara ver.');
    const w = approved().find((e) => e.id === p_winner), l = approved().find((e) => e.id === p_loser);
    if (!w || !l || w === l) return fail('Bu eşleşme artık yayında değil.');
    if ([w.owner_id, l.owner_id].includes(u)) fail('Kendi aracının olduğu düelloda oy veremezsin.');
    if (mine.some((v) => pairKey(v.winner_id, v.loser_id) === pairKey(p_winner, p_loser))) fail('Bu eşleşmeye zaten oy verdin.');
    const net = (id: number) => recent(mine, 30 * DAY).reduce((s, v) => s + (v.winner_id === id ? v.delta : v.loser_id === id ? -v.delta : 0), 0);
    let d = elo(w, l);
    const odd = net(w.id) + d > 60 || net(l.id) - d < -60 || recent(mine, DAY).filter((v) => v.winner_id === w.id).length >= 9;
    if (odd) d = 0;
    t.votes.push({ id: nextId(t.votes), voter_id: u, winner_id: w.id, loser_id: l.id, delta: d, suspicious: odd, created_at: iso() });
    if (!odd) score(w, l, d);
    const [a, b] = share(w, l);
    return { percent: Math.round((100 * a) / (a + b)), total: a + b, delta: d, winner_rating: w.rating, loser_rating: l.rating };
  },
  add_view({ p_id }) { const e = approved().find((x) => x.id === p_id); if (e) e.view_count++; },
  report_exhibit({ p_id, p_reason, p_note }) {
    if (!approved().some((e) => e.id === p_id)) fail('Bu sergi yayında değil.');
    const old = uid() && t.reports.find((r) => r.open && r.exhibit_id === p_id && r.reporter_id === uid());
    if (old) Object.assign(old, { reason: p_reason, note: p_note });
    else t.reports.push({ id: nextId(t.reports), exhibit_id: p_id, reporter_id: uid(), reason: p_reason, note: p_note ?? '', open: true, created_at: iso() });
  },
  submit_exhibit({ p, p_photos, p_id }) {
    const u = me();
    if (!p.declared) fail('Plaka ve sahiplik beyanını onaylamalısın.');
    if (p_photos.length < 3 || p_photos.length > 5) fail('3 ile 5 arasında fotoğraf eklemelisin.');
    const { declared: _d, ...x } = p, clean = { ...x, custom_model: x.custom_model?.trim() || null, engine: x.engine.trim(), color: x.color.trim(), nickname: x.nickname.trim(), story: x.story.trim(), status: 'pending', reject_reason: null, submitted_at: iso() };
    let e = p_id ? t.exhibits.find((r) => r.id === p_id && r.owner_id === u && r.status !== 'hidden') : undefined;
    if (p_id && !e) fail('Bu sergiyi düzenleyemezsin.');
    if (!e) {
      if (t.exhibits.filter((r) => r.owner_id === u && r.status === 'pending').length >= 5) fail('Onay bekleyen 5 sergin var. Önce onların sonucunu bekle.');
      e = { id: nextId(t.exhibits), owner_id: u, rating: 1000, start: 1000, vote_count: 0, win_count: 0, view_count: 0, published_at: null, created_at: iso() } as Row;
      t.exhibits.push(e);
    }
    Object.assign(e, clean);
    const id = e.id;
    t.exhibit_photos = t.exhibit_photos.filter((f) => f.exhibit_id !== id);
    p_photos.forEach((f: Row, position: number) => t.exhibit_photos.push({ id: nextId(t.exhibit_photos), exhibit_id: id, path: f.path, thumb: f.thumb, angle: f.angle, position }));
    t.profiles.filter((m) => m.role === 'moderator' && m.id !== u).forEach((m) => notify(m.id, 'Onay bekleyen yeni sergi var.', id));
    return id;
  },
  withdraw_exhibit({ p_id }) { const e = t.exhibits.find((r) => r.id === p_id && r.owner_id === me() && r.status !== 'hidden'); if (!e) return fail('Bu sergiyi yayından kaldıramazsın.'); e.status = 'withdrawn'; },
  delete_exhibit({ p_id }) {
    if (!t.exhibits.some((r) => r.id === p_id && r.owner_id === me())) fail('Bu sergiyi silemezsin.');
    const paths = photosOf(p_id).flatMap((p) => [p.path, p.thumb]);
    t.exhibits = t.exhibits.filter((r) => r.id !== p_id);
    for (const k of ['exhibit_photos', 'follows', 'reports', 'notifications'] as const) t[k] = t[k].filter((r) => r.exhibit_id !== p_id);
    t.votes = t.votes.filter((v) => v.winner_id !== p_id && v.loser_id !== p_id);
    return paths;
  },
  delete_my_account() {
    const u = me();
    for (const v of t.votes.filter((x) => x.voter_id === u && !x.suspicious)) {
      const w = by(t.exhibits, v.winner_id), l = by(t.exhibits, v.loser_id);
      if (w) { w.rating -= v.delta; w.vote_count--; w.win_count--; }
      if (l) { l.rating += v.delta; l.vote_count--; }
    }
    t.votes = t.votes.filter((v) => v.voter_id !== u);
    for (const k of ['follows', 'notifications', 'verification_requests'] as const) t[k] = t[k].filter((r) => r.user_id !== u);
    t.profiles = t.profiles.filter((p) => p.id !== u);
  },
  start_verification() {
    const p = by(t.profiles, me())!, old = t.verification_requests.find((r) => r.user_id === p.id);
    if (!p.instagram) fail('Önce profiline Instagram adını ekle.');
    if (old && !['draft', 'rejected'].includes(old.status)) return old.code;
    const code = old?.status === 'draft' ? old.code : 'GRID-' + (1000 + Math.floor(Math.random() * 9000));
    if (old) Object.assign(old, { code, instagram: p.instagram, status: 'draft', updated_at: iso() });
    else t.verification_requests.push({ id: nextId(t.verification_requests), user_id: p.id, instagram: p.instagram, code, status: 'draft', updated_at: iso() });
    return code;
  },
  send_verification() { const r = t.verification_requests.find((x) => x.user_id === me() && x.status === 'draft'); if (!r) return fail('Önce kod almalısın.'); r.status = 'pending'; r.updated_at = iso(); },
  review_exhibit({ p_id, p_approve, p_reason, p_seen }) {
    mustMod();
    const e = t.exhibits.find((r) => r.id === p_id && r.status === 'pending');
    if (!e) return fail('Bu sergi artık onay beklemiyor.');
    if (!p_approve && !p_reason?.trim()) fail('Ret sebebi seçmelisin.');
    if (p_seen !== e.submitted_at) fail('Sahibi bu sergiyi az önce değiştirdi. Yeni hâlini incele.');
    Object.assign(e, p_approve ? { status: 'approved', reject_reason: null, published_at: e.published_at ?? iso() } : { status: 'rejected', reject_reason: p_reason });
    notify(e.owner_id, p_approve ? 'Sergin onaylandı ve yayına girdi.' : 'Sergin reddedildi. Sebep: ' + p_reason, e.id);
  },
  review_verification({ p_id, p_approve }) {
    mustMod();
    const r = t.verification_requests.find((x) => x.id === p_id && x.status === 'pending');
    if (!r) return fail('Bu talep artık beklemiyor.');
    r.status = p_approve ? 'approved' : 'rejected'; by(t.profiles, r.user_id)!.verified = p_approve;
    notify(r.user_id, p_approve ? 'Onaylı Garaj rozetin tanımlandı.' : 'Instagram doğrulaman onaylanmadı. Kodun biyografinde olduğundan emin olup yeniden dene.');
  },
  set_exhibit_hidden({ p_id, p_hidden, p_reason = 'Kurallara aykırı içerik' }) {
    mustMod();
    const e = t.exhibits.find((r) => r.id === p_id && r.status === (p_hidden ? 'approved' : 'hidden'));
    if (!e) return fail('Serginin durumu değişmiş, sayfayı yenile.');
    Object.assign(e, { status: p_hidden ? 'hidden' : 'approved', reject_reason: p_hidden ? p_reason : null });
    if (p_hidden) t.reports.forEach((r) => { if (r.exhibit_id === p_id) r.open = false; });
    notify(e.owner_id, p_hidden ? 'Sergin yayından kaldırıldı. Sebep: ' + p_reason : 'Sergin yeniden yayında.', e.id);
  },
  close_report({ p_id }) { mustMod(); const r = by(t.reports, p_id); if (r) r.open = false; },
  admin_stats() {
    mustMod();
    const list = cards(), top = (key: (r: Row) => string, n = 6) => { const m = new Map<string, number>(); list.forEach((r) => m.set(key(r), (m.get(key(r)) ?? 0) + 1)); return [...m].map(([name, k]) => ({ name, n: k })).sort((a, b) => b.n - a.n).slice(0, n); };
    return { approved: list.length, pending: waiting(), members: t.profiles.length, votes: Math.round(t.exhibits.reduce((s, e) => s + e.vote_count, 0) / 2), votes_today: crowd + recent(t.votes, DAY).length, suspicious: t.votes.filter((v) => v.suspicious).length,
      districts: top((r) => r.district), areas: top((r) => `${r.area} (${r.district})`), concepts: top((r) => r.concept, 7) };
  },
};

// ---------- fotoğraf deposu ----------
const files: Record<string, Map<string, string>> = { photos: new Map(), 'hidden-photos': new Map() };
t.exhibit_photos.forEach((p) => files.photos.set(p.path, ''));
const urlOf = (bucket: string, path: string) => files[bucket].get(path) || drawingUrl(path) || '';
const done = <T,>(data: T) => Promise.resolve({ data, error: null as any });
const bucket = (name: string) => ({
  getPublicUrl: (path: string) => ({ data: { publicUrl: urlOf('photos', path) } }),
  upload: (path: string, body: Blob, _o?: object) => attempt(() => { files[name].set(path, URL.createObjectURL(body)); return { data: { path }, error: null, count: null }; }),
  remove: (paths: string[]) => { for (const p of paths) { const u = files[name].get(p); if (u) URL.revokeObjectURL(u); files[name].delete(p); } return done(null); },
  list: (dir: string, _o?: object) => done([...files[name].keys()].filter((k) => k.startsWith(dir + '/')).map((k) => ({ name: k.slice(dir.length + 1) }))),
  createSignedUrls: (paths: string[], _s: number) => done(paths.map((path) => (files[name].has(path) ? { path, signedUrl: urlOf(name, path), error: null } : { path, signedUrl: '', error: 'yok' }))),
  move: (from: string, to: string, o: { destinationBucket: string }) => { const u = files[name].get(from); if (u !== undefined) { files[name].delete(from); files[o.destinationBucket].set(to, u); } return done(null); },
});

export const CODE = '123456';
export const createClient = (..._: unknown[]) => ({
  from: (table: string) => new Query(table),
  rpc: (name: string, args: object = {}) => attempt(() => ({ data: structuredClone(RPC[name](args)) ?? null, error: null, count: null })),
  storage: { from: bucket },
  auth: {
    getSession: () => done({ session }),
    onAuthStateChange: (f: (e: string, s: Session) => void) => { listeners.add(f); return { data: { subscription: { unsubscribe: () => void listeners.delete(f) } } }; },
    signInWithOtp: (_: object) => attempt(() => ({ data: {}, error: null, count: null })),
    verifyOtp: ({ token }: { token: string }) => attempt(() => { if (token !== CODE) fail('', 'otp_expired'); setRole('member'); return { data: {}, error: null, count: null }; }),
    signInWithOAuth: (_: object) => done({}),
    signOut: (_?: object) => { setRole('guest'); return done(null); },
  },
});
