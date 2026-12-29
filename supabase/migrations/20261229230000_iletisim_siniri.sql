-- İletişim formu: kişi başı günde 1 mesaj sınırı.
-- Ad, e-posta ya da mesaj SAKLANMAZ. Yalnızca o güne özel, geri çevrilemeyen iki özet
-- (IP ve e-posta için HMAC) tutulur; eski günler her yeni gönderimde silinir.
create table public.contact_limits (
  day date not null,
  key text not null,
  primary key (day, key)
);
alter table public.contact_limits enable row level security;
revoke all on public.contact_limits from public, anon, authenticated;

-- Günlük hakkı ayırır. 'ok' | 'limit' (bu kişi bugün yazmış) | 'full' (sitenin günlük toplamı dolmuş)
create function public.contact_claim(p_keys text[], p_total int)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Europe/Istanbul')::date;
begin
  perform pg_catalog.pg_advisory_xact_lock(728110); -- aynı anda gelen iki istek sınırı aşamasın
  delete from public.contact_limits where day < today;
  if exists (select 1 from public.contact_limits where day = today and key = any (p_keys)) then
    return 'limit';
  end if;
  if (select count(*) from public.contact_limits where day = today and key like 'email:%') >= p_total then
    return 'full';
  end if;
  insert into public.contact_limits (day, key) select today, k from unnest(p_keys) as k;
  return 'ok';
end $$;

-- E-posta gönderilemezse hakkı geri verir.
create function public.contact_release(p_keys text[])
returns void
language sql
security definer
set search_path = ''
as $$ delete from public.contact_limits where key = any (p_keys) $$;

revoke all on function public.contact_claim(text[], int) from public, anon, authenticated;
revoke all on function public.contact_release(text[]) from public, anon, authenticated;
grant execute on function public.contact_claim(text[], int) to service_role;
grant execute on function public.contact_release(text[]) to service_role;
