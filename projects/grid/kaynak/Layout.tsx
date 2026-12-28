// Gerçek sayfa düzenini sarar ve üstüne simülasyon çubuğunu ekler.
import { Fragment, useCallback, useEffect, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useApp } from '../src/app.tsx';
import { Layout as AppLayout } from '../src/components/Layout.tsx';
import { sampleForm, samplePhotos } from './data.ts';
import { CODE, role, setRole, simulateVotes, waiting, type Role } from './supabase-sim.ts';
import './demo.css';

const ROLES: [Role, string][] = [['guest', 'Ziyaretçi'], ['member', 'Araç sahibi'], ['moderator', 'Moderatör']];

export function Layout({ children }: { children: ReactNode }) {
  const { session, toast, reloadLookups } = useApp();
  const { pathname } = useLocation();
  const go = useNavigate();
  const [turn, setTurn] = useState(0);
  const now = role();
  const refresh = () => { reloadLookups(); setTurn((x) => x + 1); };
  const fileInput = () => document.querySelector<HTMLInputElement>('.wizard input[type=file]');
  const [photoStep, setPhotoStep] = useState(false);
  // Sergi açma adımı uygulamanın kendi durumunda tutulur; fotoğraf adımı dosya alanından anlaşılır.
  const look = useCallback(() => setPhotoStep(Boolean(fileInput())), []);
  useEffect(() => {
    const o = new MutationObserver(look), main = document.getElementById('icerik');
    if (main) o.observe(main, { childList: true, subtree: true });
    look();
    return () => o.disconnect();
  }, [look]);

  function change(r: Role) {
    setRole(r); reloadLookups();
    go(r === 'moderator' ? '/yonetim' : r === 'member' ? '/garajim' : '/');
  }
  function vote() { const n = simulateVotes(50); refresh(); toast(`${n} örnek oy işlendi, puanlar ve sıralama güncellendi.`); }
  function fill() {
    try { localStorage.setItem('grid-sergi-taslagi', JSON.stringify(sampleForm())); } catch { /* saklanamadı */ }
    setTurn((x) => x + 1);
  }
  async function photos() {
    const input = fileInput();
    if (!input) return;
    const d = new DataTransfer();
    (await samplePhotos()).forEach((f) => d.items.add(f));
    input.files = d.files; input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  const n = waiting();
  const hint: ReactNode =
    pathname === '/giris' ? <>Gerçek e-posta gerekmez, hiçbir şey gönderilmez. Uydurma bir adres yaz, giriş kodu: <b>{CODE}</b></>
    : pathname === '/sergi-ac' && now !== 'guest' ? (photoStep
      ? <>Kendi fotoğrafın yoksa plakası açık örnekleri kullan. <button onClick={photos}>Örnek fotoğraf ekle</button></>
      : <>Formu elle doldurabilir ya da hazır bir araçla deneyebilirsin. <button onClick={fill}>Örnekle doldur</button></>)
    : now === 'moderator' ? <>{n > 0 ? `${n} sergi onay bekliyor. Onayla ya da reddet, sahibine bildirim gider.` : 'Bekleyen sergi yok. Araç sahibi olarak yeni bir sergi gönderebilirsin.'}</>
    : now === 'member' ? <>Sergi aç, sonra Moderatör rolüne geçip onayla: araç vitrine ve düellolara girer.</>
    : <>Kafa Kafaya’da oy ver. Sergi açmak için Araç sahibi rolüne geç.</>;

  return (
    <>
      <section className="sim" aria-label="Simülasyon kontrolleri"><div className="wrap">
        <b className="sim-tag">Simülasyon</b>
        <div className="sim-roles" role="group" aria-label="Rol seç">{ROLES.map(([r, t]) => <button key={r} aria-pressed={now === r} onClick={() => change(r)}>{t}</button>)}</div>
        <div className="sim-tools"><button onClick={vote}>+50 oy simüle et</button><button onClick={() => { location.hash = '#/'; location.reload(); }}>Sıfırla</button></div>
        <p>{hint}</p>
      </div></section>
      <AppLayout><Fragment key={`${turn}-${session?.user.id ?? ''}`}>{children}</Fragment></AppLayout>
    </>
  );
}
