// İletişim formu sunucusu: doğrular, günlük sınırı uygular, mesajı Resend ile e-postaya iletir.
// Mesaj hiçbir yere kaydedilmez. Node ile test edilebilsin diye Deno'ya özgü şey burada kullanılmaz.

export const ORIGINS = ['https://dogukanozkan.dev', 'https://www.dogukanozkan.dev', 'https://callahanx.github.io'];
export const MAIL_TO = 'dknozkn@gmail.com';
const MAIL_FROM = 'Portföy formu <onboarding@resend.dev>'; // alan adı Resend'de doğrulanınca değişir
const DAILY_TOTAL = 40; // sitenin tamamı için günlük tavan (Resend ücretsiz planı: günde 100)
const MAX_BODY = 12000;
const LIMITS = { name: [2, 60], email: [6, 120], message: [10, 1000] };
const EMAIL_RE = /^[a-z0-9._%+-]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}$/;
const NAME_RE = /^[\p{L}\p{M}' .-]+$/u;

export type Env = (name: string) => string | undefined;

function secretKey(env: Env): string {
  try {
    const k = JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}').default;
    if (k) return k;
  } catch { /* eski anahtara düş */ }
  return env('SUPABASE_SERVICE_ROLE_KEY') || '';
}

/** IPv6'da bir ev ya da telefon bütün bir /64 bloğunu kullanır; adres değiştirerek sınır aşılmasın. */
export function ipBlock(ip: string): string {
  const v4 = ip.match(/^(?:::ffff:)?(\d+\.\d+\.\d+\.\d+)$/i);
  if (v4) return v4[1];
  if (!ip.includes(':')) return ip;
  const [head, tail] = ip.toLowerCase().split('::');
  const h = head ? head.split(':') : [];
  const t = tail ? tail.split(':') : [];
  const full = tail === undefined ? h : [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t];
  return full.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':');
}

/** ad+etiket@ ve gmail noktaları aynı kutuya gider: aynı kişi say. */
export function sameMailbox(email: string): string {
  let [user, host] = email.split('@');
  user = user.split('+')[0];
  if (host === 'googlemail.com') host = 'gmail.com';
  if (host === 'gmail.com') user = user.replace(/\./g, '');
  return user + '@' + host;
}

async function hmac(secret: string, text: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, '0')).join('');
}

function clean(v: unknown, multiline = false): string {
  // deno-lint-ignore no-control-regex
  let s = (typeof v === 'string' ? v : '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ');
  if (!multiline) s = s.replace(/\s+/g, ' ');
  return s.trim();
}
function within(s: string, [min, max]: number[]) { return s.length >= min && s.length <= max; }

export async function handle(req: Request, env: Env, fetcher: typeof fetch = fetch): Promise<Response> {
  const origin = req.headers.get('origin') || '';
  const allowed = ORIGINS.includes(origin);
  const reply = (status: number, body: unknown) => new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      Vary: 'Origin',
      ...(allowed ? {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'content-type',
        'Access-Control-Max-Age': '86400',
      } : {}),
    },
  });

  if (!allowed) return reply(403, { error: 'origin' });
  if (req.method === 'OPTIONS') return reply(204, null);
  if (req.method !== 'POST') return reply(405, { error: 'method' });

  let b: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY) return reply(413, { error: 'invalid' });
    b = JSON.parse(raw);
    if (!b || typeof b !== 'object') throw new Error('body');
  } catch { return reply(400, { error: 'invalid' }); }

  if (b.fax) return reply(200, { ok: true }); // tuzak alanı: bot başardığını sansın

  const name = clean(b.name);
  const email = clean(b.email).toLowerCase();
  const message = clean(b.message, true);
  if (!within(name, LIMITS.name) || !NAME_RE.test(name)
    || !within(email, LIMITS.email) || !EMAIL_RE.test(email) || email.includes('..')
    || !within(message, LIMITS.message) || (message.match(/https?:\/\/|www\./gi) || []).length > 2
    || !clean(b.consent)) return reply(400, { error: 'invalid' });

  const resendKey = env('RESEND_API_KEY');
  const dbKey = secretKey(env);
  const dbUrl = env('SUPABASE_URL');
  if (!resendKey || !dbKey || !dbUrl) return reply(503, { error: 'not-configured' });

  // cf-connecting-ip'yi Cloudflare yazar, istemci değiştiremez; x-forwarded-for yalnızca yedek.
  const ip = req.headers.get('cf-connecting-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
  const keys = ['email:' + await hmac(dbKey, day + '|email|' + sameMailbox(email))];
  if (ip) keys.push('ip:' + await hmac(dbKey, day + '|ip|' + ipBlock(ip)));

  const rpc = (fn: string, args: unknown) => fetcher(dbUrl + '/rest/v1/rpc/' + fn, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: dbKey,
      ...(dbKey.startsWith('sb_') ? {} : { Authorization: 'Bearer ' + dbKey }), // yeni anahtarlar JWT değil
    },
    body: JSON.stringify(args),
  });

  try {
    const r = await rpc('contact_claim', { p_keys: keys, p_total: DAILY_TOTAL });
    if (!r.ok) throw new Error('contact_claim HTTP ' + r.status);
    const claim = await r.json();
    if (claim !== 'ok') return reply(429, { error: claim === 'full' ? 'full' : 'limit' });
  } catch (e) {
    console.error('sınır kontrolü başarısız:', (e as Error).message);
    return reply(503, { error: 'unavailable' });
  }

  try {
    const r = await fetcher('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + resendKey },
      body: JSON.stringify({
        from: MAIL_FROM,
        to: [MAIL_TO],
        reply_to: email,
        subject: 'Portföy mesajı: ' + name,
        text: message + '\n\n--\nAd: ' + name + '\nE-posta: ' + email
          + '\nDil: ' + (b.lang === 'en' ? 'en' : 'tr')
          + '\nKVKK açık rıza: ' + clean(b.consent).slice(0, 80) + ' · ' + new Date().toISOString()
          + '\n\nYanıtla dersen cevabın doğrudan bu kişiye gider.',
      }),
    });
    if (!r.ok) throw new Error('Resend HTTP ' + r.status);
  } catch (e) {
    console.error('e-posta gönderilemedi:', (e as Error).message);
    await rpc('contact_release', { p_keys: keys }).catch(() => {});
    return reply(502, { error: 'send' });
  }
  return reply(200, { ok: true });
}
