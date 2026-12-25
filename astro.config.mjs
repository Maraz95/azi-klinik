import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tr from './src/i18n/tr.json' with { type: 'json' };
import en from './src/i18n/en.json' with { type: 'json' };

// İki dil dosyasının anahtarları birebir aynı değilse derleme durur.
const anahtarlar = (o, yol = '') =>
  Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === 'object' ? anahtarlar(v, `${yol}${k}.`) : [`${yol}${k}`]);
const a = anahtarlar(tr), b = anahtarlar(en);
const fark = [...a.filter((k) => !b.includes(k)), ...b.filter((k) => !a.includes(k))];
if (fark.length) throw new Error(`Çeviri eksik: ${fark.join(', ')}`);

export default defineConfig({
  site: 'https://azi-klinik.vercel.app',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [sitemap({ filter: (s) => !s.includes('404') })],
});
