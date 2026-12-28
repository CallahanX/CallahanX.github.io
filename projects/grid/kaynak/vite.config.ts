// GRID uygulamasını değiştirmeden simülasyon olarak derler: arka uç ve sayfa düzeni derleme sırasında değişir.
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

const simulation: Plugin = {
  name: 'grid-simulasyon', enforce: 'pre',
  resolveId(source, importer) {
    if (source === '@supabase/supabase-js') return here('./supabase-sim.ts');
    if (source === './components/Layout.tsx' && importer?.endsWith('/src/main.tsx')) return here('./Layout.tsx');
  },
  transform(code, id) {
    if (id.endsWith('/test/fixtures/cars.js')) return code + '\nexport { ARAC };';
    if (!/\/(src|demo)\/.*\.tsx?$/.test(id)) return;
    // Portföy ile gerçek GRID aynı adreste (callahanx.github.io) durur ve tarayıcı deposunu paylaşır.
    // Anahtarlar ayrılmazsa buradaki örnek oylar gerçek siteye taşınırdı. Depo da sekmeyle birlikte silinir.
    let out = code.replace(/(['`])grid-(bekleyen-oylar|sergi-taslagi|gorunum|don|gorulen-)/g, '$1gridsim-$2').replace(/\blocalStorage\b/g, 'sessionStorage');
    if (id.endsWith('/src/main.tsx')) {
      out = out.replace(/^if \('serviceWorker'.*$/m, '');
      if (out.includes('serviceWorker')) this.error('Service worker kaydı kaldırılamadı.');
      out = "for (const k of Object.keys(sessionStorage)) if (k.startsWith('gridsim-')) sessionStorage.removeItem(k);\n" + out;
    }
    return out;
  },
};

export default defineConfig({
  root: here('.'), base: './', publicDir: false,
  plugins: [simulation, react()],
  define: {
    'import.meta.env.VITE_SUPABASE_URL': '"http://simulasyon.invalid"', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': '"simulasyon"', 'import.meta.env.VITE_GOOGLE_LOGIN': '"0"',
    'import.meta.env.VITE_LEGAL_OWNER': '"Bu bir simülasyondur, veri toplanmaz"', 'import.meta.env.VITE_LEGAL_EMAIL': '"(simülasyonda iletişim adresi yok)"',
  },
  build: { outDir: here('./dist'), emptyOutDir: true },
});
