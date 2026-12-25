// Şartname denetimi: taşma, dokunma alanı, erişilebilirlik, dil, menü, form, 404.
// Kullanım: npm run build && npm test  (canlı adres için: node scripts/denetle.mjs https://...)
import { chromium } from 'playwright-core';
import AxeBuilder from '@axe-core/playwright';
import sharp from 'sharp';
import fs from 'node:fs';
import { sun } from './sunucu.mjs';

const yerel = process.argv[2] ? null : await sun();
const kok = process.argv[2] ?? yerel.adres;
const ciftler = [['/', '/en'], ['/tedaviler/seffaf-plak', '/en/treatments/clear-aligners'], ['/akilli-klinik', '/en/smart-clinic'], ['/iletisim', '/en/contact']];
const sayfalar = [...ciftler.flat(), '/olmayan-sayfa', '/en/missing'];
const genislikler = [320, 390, 768, 1024, 1440];
const hatalar = [];
let denetim = 0;
const bekle = (kosul, mesaj) => { denetim++; if (!kosul) hatalar.push(mesaj); };
fs.mkdirSync('test-sonuclari', { recursive: true });

const tarayici = await chromium.launch({ channel: 'chrome' });
const ad = (y) => (y === '/' ? 'ana' : y.slice(1).replaceAll('/', '-'));

async function sayfaDenetle(yol) {
  const ctx = await tarayici.newContext({ reducedMotion: 'reduce' });
  const s = await ctx.newPage();
  s.on('pageerror', (e) => hatalar.push(`${yol}: JS hatası ${e.message}`));
  for (const w of genislikler) {
    await s.setViewportSize({ width: w, height: w < 768 ? 844 : 900 });
    const y = await s.goto(kok + yol, { waitUntil: 'load' });
    if (w === 320) bekle(y.status() === (/olmayan|missing/.test(yol) ? 404 : 200), `${yol}: durum ${y.status()}`);
    const o = await s.evaluate(() => {
      const gorunur = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[inert]'); };
      const kucuk = [...document.querySelectorAll('a, button, summary, input, select, textarea, label:has(input)')]
        .filter((e) => gorunur(e) && !e.matches('.atla') && !(e.matches('input') && e.closest('label')))
        .map((e) => [e.textContent.trim().slice(0, 25), e.getBoundingClientRect()]).filter(([, r]) => r.height < 43.5 || r.width < 43.5)
        .map(([t, r]) => `${t} ${Math.round(r.width)}x${Math.round(r.height)}`);
      const h = [...document.querySelectorAll('h1,h2,h3,h4')].filter((e) => gorunur(e)).map((e) => +e.tagName[1]);
      return { tasma: document.documentElement.scrollWidth - innerWidth, kucuk, h, alt: [...document.images].filter((i) => !i.alt).length, dil: document.documentElement.lang, grid: document.querySelector('footer .kap .telif').getBoundingClientRect() };
    });
    if (w === 1440) bekle(o.grid.left === 120 && o.grid.width === 1200, `${yol}: içerik alanı ${o.grid.width}px, soldan ${o.grid.left}px (1200 / 120 olmalı)`);
    bekle(o.tasma <= 0, `${yol} @${w}: yatay taşma ${o.tasma}px`);
    bekle(!o.kucuk.length, `${yol} @${w}: 44px altı ${o.kucuk.join(' | ')}`);
    bekle(o.h.filter((x) => x === 1).length === 1 && o.h.every((x, i) => !i || x <= o.h[i - 1] + 1), `${yol} @${w}: başlık sırası ${o.h}`);
    bekle(!o.alt, `${yol}: alt metni eksik`);
    bekle(o.dil === (yol.startsWith('/en') ? 'en' : 'tr'), `${yol}: lang=${o.dil}`);
    if ([390, 768, 1440].includes(w)) {
      // Lazy görseller ekran görüntüsünde boş kalmasın diye sayfa sonuna kadar inilir.
      await s.evaluate(async () => { document.querySelectorAll('img').forEach((i) => (i.loading = 'eager')); await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); });
      const dosya = `test-sonuclari/${ad(yol)}-${w}.png`;
      await s.screenshot({ path: dosya, fullPage: true });
      if (w === 1440) { // Hesaplanan renk doğru olsa bile ekrana çizilen menü yazısı soluk kalabiliyor; piksele bakılır.
        const r = await s.locator('nav a').nth(1).boundingBox();
        const st = await sharp(dosya).extract({ left: Math.round(r.x), top: 20, width: Math.round(r.width), height: 30 }).stats();
        bekle(st.channels[0].min < 90, `${yol}: menü yazısı ekranda görünmüyor`);
      }
    }
    if (w === 390 || w === 1440) {
      const a = await new AxeBuilder({ page: s }).analyze();
      bekle(!a.violations.length, `${yol} @${w}: axe ${a.violations.map((v) => `${v.id} (${v.nodes[0].target})`).join(', ')}`);
    }
  }
  await ctx.close();
}

async function davranis() {
  const ctx = await tarayici.newContext({ viewport: { width: 390, height: 844 } });
  const s = await ctx.newPage();
  for (const [tr, en] of ciftler) for (const [a, b] of [[tr, en], [en, tr]]) {
    await s.goto(kok + a);
    bekle(new URL(await s.locator('[data-dil].dil').evaluate((e) => e.href)).pathname === b, `${a}: dil düğmesi ${b} adresine gitmiyor`);
  }
  // Hamburger: Enter ile açılır, Tab menüde kalır, Esc ile kapanır.
  await s.goto(kok + '/');
  const ham = s.locator('.ham');
  await ham.focus(); await s.keyboard.press('Enter');
  bekle(await ham.getAttribute('aria-expanded') === 'true', 'menü Enter ile açılmadı');
  await s.waitForTimeout(450); await s.screenshot({ path: 'test-sonuclari/menu-390.png' });
  for (let i = 0; i < 6; i++) { await s.keyboard.press('Tab'); bekle(await s.evaluate(() => !document.activeElement.closest('main, footer')), 'odak menüden kaçtı'); }
  await s.keyboard.press('Escape');
  bekle(await ham.getAttribute('aria-expanded') === 'false' && await ham.evaluate((e) => e === document.activeElement), 'menü Esc ile kapanmadı');
  // Slider ve diş haritası
  await s.locator('.skala button').nth(1).click();
  bekle(await s.locator('#slayt-2').evaluate((e) => e.classList.contains('secili') && !e.inert), 'slider değişmedi');
  await s.locator('.plan input[value=dolgu]').check();
  bekle(await s.locator('[data-p=dolgu]').isVisible() && !(await s.locator('[data-p=implant]').isVisible()), 'diş haritası değişmedi');
  bekle(await s.locator('.plan input').count() === await s.locator('.aciklama dl').count(), 'her tedavinin bilgisi yok');
  // Hızlı randevu: seçimler iletişim formuna taşınır
  await s.locator('.hizli #konu').selectOption('kanal'); await s.locator('.hizli #gun').selectOption('cum'); await s.locator('.hizli #zaman').selectOption('sabah');
  await s.locator('.hizli [type=submit]').click(); await s.waitForURL(/iletisim/);
  bekle((await Promise.all(['konu', 'gun', 'zaman'].map((x) => s.locator('#' + x).inputValue()))).join() === 'kanal,cum,sabah', 'hızlı randevu seçimleri forma taşınmadı');
  // Plak kaydırıcısı: klavyeyle sona gider, düğmeyle baştan oynar
  await s.goto(kok + '/tedaviler/seffaf-plak');
  const k = () => s.locator('[data-asama]').evaluate((e) => +e.style.getPropertyValue('--k'));
  bekle(await k() === 1, 'plak çizimi baştan başlamıyor');
  await s.locator('#asama').focus(); await s.keyboard.press('End');
  bekle(await k() === 0, 'plak kaydırıcısı klavyeyle çalışmıyor');
  await s.locator('[data-asama] button').click(); await s.waitForTimeout(700);
  bekle(await k() > 0.5, 'plak çizimi baştan oynamıyor');
  await s.waitForTimeout(3000); bekle(await k() === 0, 'plak çizimi sona gelmedi');
  // Form: önce boş, sonra doğru
  await s.goto(kok + '/iletisim?konu=implant');
  bekle(await s.locator('#konu').inputValue() === 'implant', 'konu adresten seçilmedi');
  await s.locator('form [type=submit]').click();
  bekle(await s.locator('.hata:visible').count() === 4, `boş formda ${await s.locator('.hata:visible').count()} hata`);
  await s.locator('#ad').fill('Deneme Kullanıcı'); await s.locator('#eposta').fill('yanlis');
  await s.locator('#mesaj').fill('Dişim ağrıyor, randevu istiyorum.'); await s.locator('#onay').check();
  await s.locator('form [type=submit]').click();
  bekle(await s.locator('.hata:visible').count() === 1, 'yanlış e-posta yakalanmadı');
  await s.locator('#eposta').fill('deneme@example.com'); await s.locator('form [type=submit]').click();
  bekle(await s.locator('form [type=submit]').isDisabled(), 'gönderirken buton pasifleşmedi');
  await s.locator('#basari').waitFor({ state: 'visible', timeout: 4000 }).catch(() => hatalar.push('başarı mesajı çıkmadı'));
  await ctx.close();
}
// Pencere masaüstünden mobile daralınca kapalı menü görünmemeli; düğmeyle açılırken geçiş sürmeli.
async function daralma() {
  const ctx = await tarayici.newContext({ viewport: { width: 1440, height: 844 } });
  const s = await ctx.newPage();
  await s.goto(kok + '/');
  const saydamlik = () => s.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(+getComputedStyle(document.getElementById('menu')).opacity)))));
  const boyut = (w) => s.setViewportSize({ width: w, height: 844 });
  await boyut(390); bekle(await saydamlik() === 0, 'daralınca menü yanıp sönüyor');
  await s.locator('.ham').click(); bekle(await saydamlik() < 1, 'menü açılırken geçiş yok');
  await s.waitForTimeout(450); bekle(await saydamlik() === 1, 'menü açılmadı');
  await boyut(1440); await s.waitForTimeout(100);
  await boyut(390); bekle(await saydamlik() === 0, 'menü kullanıldıktan sonra daralınca yanıp sönüyor');
  await ctx.close();
}
await Promise.all([davranis(), daralma(), ...sayfalar.slice(0, 5).map(sayfaDenetle)]);
await Promise.all(sayfalar.slice(5).map(sayfaDenetle));
await tarayici.close(); yerel?.kapat();
console.log(`${denetim} denetim, ${hatalar.length} hata`);
[...new Set(hatalar)].forEach((h) => console.log('✗', h));
process.exit(hatalar.length ? 1 : 0);
