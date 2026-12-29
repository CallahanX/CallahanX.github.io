// Çalıştırma: node --test supabase/test/*.test.mjs   (Node 22.18+; ağ ya da gerçek anahtar gerekmez)
import test from 'node:test';
import assert from 'node:assert/strict';
import { handle, ipBlock, sameMailbox, ORIGINS } from '../functions/iletisim/handler.ts';

const ENV = { RESEND_API_KEY: 're_x', SUPABASE_URL: 'https://db.test', SUPABASE_SECRET_KEYS: '{"default":"sb_secret_x"}' };
const GOOD = { name: 'Ayşe Yılmaz', email: 'ayse@example.com', message: 'Merhaba, staj için yazıyorum.', consent: 'v1.1', lang: 'tr' };

/** Bellekte tutulan sınır tablosu + sahte Resend */
function world({ mail = 200, db = 200 } = {}) {
  const used = new Set(); const mails = []; const calls = [];
  const fetcher = async (url, o) => {
    const body = JSON.parse(o.body); calls.push({ url, o, body });
    if (url.endsWith('/contact_claim')) {
      if (db !== 200) return new Response('x', { status: db });
      if (body.p_keys.some((k) => used.has(k))) return Response.json('limit');
      body.p_keys.forEach((k) => used.add(k)); return Response.json('ok');
    }
    if (url.endsWith('/contact_release')) { body.p_keys.forEach((k) => used.delete(k)); return new Response(null, { status: 204 }); }
    if (mail === 200) mails.push(body);
    return Response.json({}, { status: mail });
  };
  const post = (over = {}, head = {}, env = ENV) => handle(new Request('https://f.test/', {
    method: 'POST', headers: { origin: ORIGINS[0], 'cf-connecting-ip': '1.2.3.4', ...head }, body: JSON.stringify({ ...GOOD, ...over })
  }), (n) => env[n], fetcher);
  return { post, mails, calls, used };
}
const err = async (r) => (await r.json()).error;

test('geçerli mesaj e-postaya gider, yanıt adresi gönderen olur', async () => {
  const w = world(); const r = await w.post();
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('access-control-allow-origin'), ORIGINS[0]);
  assert.equal(w.mails[0].reply_to, 'ayse@example.com');
  assert.match(w.mails[0].text, /staj için yazıyorum/);
});
test('aynı gün ikinci mesaj: aynı IP, aynı e-posta, takma adresler', async () => {
  const w = world(); await w.post({ email: 'a.b@gmail.com' });
  let r = await w.post({ email: 'baska@example.com' });
  assert.equal(r.status, 429); assert.equal(await err(r), 'limit');
  for (const email of ['a.b@gmail.com', 'ab+2@gmail.com', 'A.B@googlemail.com']) {
    assert.equal((await w.post({ email }, { 'cf-connecting-ip': '9.9.9.9' })).status, 429, email);
  }
  assert.equal((await w.post({ email: 'c@example.com' }, { 'cf-connecting-ip': '9.9.9.9' })).status, 200);
  assert.equal(w.mails.length, 2);
});
test('sahte x-forwarded-for sınırı aşamaz', async () => {
  const w = world(); await w.post();
  assert.equal((await w.post({ email: 'z@example.com' }, { 'x-forwarded-for': '7.7.7.7' })).status, 429);
});
test('sınır kaydında IP, e-posta ve mesaj açık halde bulunmaz', async () => {
  const w = world(); await w.post();
  const s = [...w.used].join(' ');
  assert.ok(!/1\.2\.3\.4|ayse|example/.test(s)); assert.equal(w.used.size, 2);
});
test('e-posta gönderilemezse hak geri verilir', async () => {
  const w = world({ mail: 500 }); const r = await w.post();
  assert.equal(r.status, 502); assert.equal(w.used.size, 0);
});
test('sınır kontrol edilemiyorsa e-posta gönderilmez', async () => {
  const w = world({ db: 500 }); assert.equal((await w.post()).status, 503); assert.equal(w.mails.length, 0);
});
test('anahtar yoksa hak harcanmaz', async () => {
  const w = world(); const r = await w.post({}, {}, { ...ENV, RESEND_API_KEY: '' });
  assert.equal(await err(r), 'not-configured'); assert.equal(w.used.size, 0);
});
test('başka siteden gelen ve bozuk istekler reddedilir', async () => {
  const w = world();
  assert.equal((await w.post({}, { origin: 'https://kotu.example' })).status, 403);
  for (const bad of [{ name: 'A' }, { name: '<b>x</b>' }, { email: 'x@y' }, { message: 'kısa' }, { message: 'x'.repeat(1001) },
    { message: 'http://a http://b http://c' }, { consent: '' }, { name: { a: 1 } }]) {
    assert.equal((await w.post(bad)).status, 400, JSON.stringify(bad).slice(0, 40));
  }
  assert.equal(w.calls.length, 0);
});
test('tuzak alanı dolduran bot başarılı sanır, hiçbir şey gitmez', async () => {
  const w = world(); assert.equal((await w.post({ fax: '1' })).status, 200); assert.equal(w.calls.length, 0);
});
test('konu satırına satır sonu sokulamaz', async () => {
  const w = world(); await w.post({ name: 'Ayşe\nBcc Kötü' }); assert.ok(!/\n/.test(w.mails[0].subject));
});
test('yeni anahtar Authorization başlığında gönderilmez', async () => {
  const w = world(); await w.post();
  assert.equal(w.calls[0].o.headers.Authorization, undefined); assert.equal(w.calls[0].o.headers.apikey, 'sb_secret_x');
});
test('ipBlock ve sameMailbox', () => {
  assert.equal(ipBlock('2a00:1450:0010:abcd::1'), ipBlock('2a00:1450:10:abcd:ffff:1:2:3'));
  assert.notEqual(ipBlock('2a00:1450:10:abcd::1'), ipBlock('2a00:1450:10:abce::1'));
  assert.equal(ipBlock('::1'), '0:0:0:0'); assert.equal(ipBlock('::ffff:1.2.3.4'), '1.2.3.4');
  assert.equal(sameMailbox('a.b+x@example.com'), 'a.b@example.com');
});
