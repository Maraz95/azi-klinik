// Şartname denetimi: taşma, dokunma alanı, erişilebilirlik, dil, menü, form, 404.
// Kullanım: npm run build && npm test  (canlı adres için: node scripts/denetle.mjs https://...)
import { chromium } from 'playwright-core';
import AxeBuilder from '@axe-core/playwright';
import sharp from 'sharp';
import fs from 'node:fs';
import { sun } from './sunucu.mjs';

const yerel = process.argv[2] ? null : await sun();
const kok = process.argv[2] ?? yerel.adres;
const ciftler = [['/', '/en'], ['/tedaviler/seffaf-plak', '/en/treatments/clear-aligners'], ['/tedaviler/implant', '/en/treatments/dental-implant'], ['/tedaviler/kanal-tedavisi', '/en/treatments/root-canal'], ['/tedaviler/estetik-dolgu', '/en/treatments/tooth-coloured-filling'], ['/akilli-klinik', '/en/smart-clinic'], ['/iletisim', '/en/contact']];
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
    if (w === 390 && yol === '/en/missing') { const k = await s.evaluate(() => document.querySelector('header').textContent + document.querySelector('footer').textContent + document.querySelector('main section:not([hidden])').textContent); bekle(!/[ğış]|Tedavi|Sayfa/.test(k.replaceAll('Azı', '')), '/en/missing: Türkçe metin kalmış'); }
    bekle(!o.alt, `${yol}: alt metni eksik`);
    bekle(o.dil === (yol.startsWith('/en') ? 'en' : 'tr'), `${yol}: lang=${o.dil}`);
    if ([390, 768, 1440].includes(w)) {
      // Lazy görseller ekran görüntüsünde boş kalmasın diye sayfa sonuna kadar inilir.
      await s.evaluate(async () => { document.querySelectorAll('img').forEach((i) => (i.loading = 'eager')); await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); });
      const dosya = `test-sonuclari/${ad(yol)}-${w}.png`;
      await s.screenshot({ path: dosya, fullPage: true });
      if (w === 1440) { // Hesaplanan renk doğru olsa bile ekrana çizilen menü yazısı soluk kalabiliyor; piksele bakılır.
        const r = await s.locator('nav > ul > li > a').nth(1).boundingBox();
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
  // Telefonda tedavi listesi menünün içinde açılır
  await ham.click(); await s.locator('.menu summary').click();
  bekle(await s.locator('.liste a:visible').count() === 4, 'menüde dört tedavi görünmüyor');
  await s.waitForTimeout(450); await s.screenshot({ path: 'test-sonuclari/menu-tedaviler-390.png' }); await s.keyboard.press('Escape');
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
  // Tedavi sayfaları: her aşama seçilince çizimde yalnızca o aşamanın katmanları görünür
  for (const [tr] of ciftler.slice(2, 5)) {
    await s.goto(kok + tr);
    for (const n of ['1', '2', '3', '4']) {
      await s.locator(`[name=asama][value="${n}"]`).check(); await s.waitForTimeout(420);
      const yanlis = await s.locator('.asamalar [data-a]').evaluateAll((e, n) => e.filter((x) => (getComputedStyle(x).opacity === '1') !== x.dataset.a.split(' ').includes(n)).length, n);
      bekle(!yanlis, `${tr}: ${n}. aşama çizime yansımadı`);
      await s.locator('.asamalar .cizim').screenshot({ path: `test-sonuclari/asama-${tr.split('/').pop()}-${n}.png` });
    }
  }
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
// Masaüstü: Tedaviler listesi açılır, Esc ve dışarı tıklama kapatır, ekrandan taşmaz.
async function acilirListe() {
  const ctx = await tarayici.newContext({ viewport: { width: 1440, height: 900 } });
  const s = await ctx.newPage(); await s.goto(kok + '/');
  const acik = () => s.locator('nav details').evaluate((e) => e.open), ozet = s.locator('nav summary');
  await ozet.focus(); await s.keyboard.press('Enter'); bekle(await acik(), 'tedaviler listesi Enter ile açılmadı');
  await s.screenshot({ path: 'test-sonuclari/menu-tedaviler-1440.png' });
  const a = await new AxeBuilder({ page: s }).include('header').analyze(); bekle(!a.violations.length, `açık liste: axe ${a.violations.map((v) => v.id)}`);
  await s.keyboard.press('Escape'); bekle(!(await acik()) && await ozet.evaluate((e) => e === document.activeElement), 'liste Esc ile kapanmadı');
  await ozet.click(); await s.mouse.click(700, 700); bekle(!(await acik()), 'liste dışarı tıklanınca kapanmadı');
  await ozet.click(); await s.locator('.liste a').nth(1).click(); await s.waitForURL(/implant/);
  bekle(await s.locator('.liste a[aria-current=page]').count() === 1, 'açık sayfa listede işaretli değil');
  await ctx.close();
}
// Kaydırma animasyonları: bölüm ekrana gelince içerik tam görünür, hareketi azalt açıkken hiç çalışmaz.
async function kaydirma() {
  const ogeler = 'main .bas, main .adimlar li, main .plan .dis, main .iki li, main .diger li, main tbody tr, main .arac article, main .tablet li';
  await Promise.all(['/', '/tedaviler/seffaf-plak', '/tedaviler/implant', '/akilli-klinik'].flatMap((yol) => [390, 1440].map(async (w) => {
    const ctx = await tarayici.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 } });
    const s = await ctx.newPage(); await s.goto(kok + yol, { waitUntil: 'load' });
    const r = await s.evaluate(async (sec) => {
      const kare = () => new Promise((c) => requestAnimationFrame(() => requestAnimationFrame(c)));
      const e = [...document.querySelectorAll(sec)].filter((x) => x.getBoundingClientRect().width), soluk = new Set(); let gizliydi = 0; await kare();
      gizliydi = e.filter((x) => +getComputedStyle(x).opacity < .5).length;
      for (const x of e) { x.scrollIntoView({ block: 'center', behavior: 'instant' }); await kare(); if (+getComputedStyle(x).opacity < .99) soluk.add(x.getAttribute('class') || x.tagName); }
      return { n: e.length, gizliydi, soluk: [...soluk], tasma: document.documentElement.scrollWidth - innerWidth };
    }, ogeler);
    bekle(!r.soluk.length, `${yol} @${w}: ekranın ortasında soluk kalan ${r.soluk}`); bekle(r.tasma <= 0, `${yol} @${w}: animasyonda taşma`);
    bekle(!r.n || r.gizliydi > 0, `${yol} @${w}: kaydırma animasyonu çalışmıyor`);
    const bagsiz = await s.evaluate(() => ['.dolan', '.vidali', '.one > .foto', '.uygun > .foto', '.arac > .foto'].filter((q) => { const e = document.querySelector('main ' + q); return e && getComputedStyle(e).animationTimeline === 'auto'; }));
    bekle(!bagsiz.length, `${yol} @${w}: kaydırmaya bağlanmayan ${bagsiz}`);
    await s.emulateMedia({ reducedMotion: 'reduce' });
    bekle(await s.evaluate(() => { scrollTo(0, 0); return document.getAnimations().length; }) === 0, `${yol} @${w}: hareketi azalt açıkken animasyon var`);
    await ctx.close();
  })));
}
// İlk ziyaret sahnesi: dört adım sırayla öne çıkar, tarama dişin içini açar, sonuç en sonda gelir.
async function ziyaret() {
  await Promise.all([390, 1440].flatMap((w) => ['no-preference', 'reduce'].map(async (reducedMotion) => {
    const ctx = await tarayici.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, reducedMotion });
    const s = await ctx.newPage(); await s.goto(kok + '/', { waitUntil: 'load' });
    const r = await s.evaluate(async () => {
      const z = document.querySelector('.ziyaret'), o = (q) => [...z.querySelectorAll(q)].map((e) => +getComputedStyle(e).opacity), l = [];
      for (const p of [.05, .4, .65, .97]) { scrollTo({ top: z.getBoundingClientRect().top + scrollY + p * Math.max(z.offsetHeight - innerHeight, 0), behavior: 'instant' }); await new Promise((c) => requestAnimationFrame(() => requestAnimationFrame(c))); l.push({ li: o('li'), sonuc: o('.sonuc')[0], ic: [...z.querySelectorAll('li, h2')].every((e) => +getComputedStyle(e).opacity < .1 || (e.getBoundingClientRect().bottom <= innerHeight && e.getBoundingClientRect().top >= 72)) }); }
      return l;
    });
    if (reducedMotion === 'reduce') bekle(r.every((x) => x.li.every((y) => y === 1)), `ziyaret @${w}: hareket azaltılınca adımlar soluk`);
    else {
      bekle(r.every((x, i) => x.li[i] === 1 && x.li.filter((y) => y === 1).length === 1), `ziyaret @${w}: adım sırası yanlış ${JSON.stringify(r.map((x) => x.li))}`);
      bekle(r[2].sonuc === 0 && r[3].sonuc === 1, `ziyaret @${w}: sonuç zamansız`); bekle(r.every((x) => x.ic), `ziyaret @${w}: yazı ekrandan taşıyor`);
    }
    await ctx.close();
  })));
}
// 404 röntgeni: tarama bitince 404 görünür, düğme yeniden başlatır; hareket azaltılınca durağan ve düğmesizdir.
async function rontgen404() {
  await Promise.all(['/olmayan-sayfa', '/en/missing-page'].flatMap((yol) => ['no-preference', 'reduce'].map(async (reducedMotion) => {
    const ctx = await tarayici.newContext({ viewport: { width: 768, height: 1024 }, reducedMotion });
    const s = await ctx.newPage(); await s.goto(kok + yol, { waitUntil: 'load' });
    const film = s.locator('.film:visible'), ad = `${yol} ${reducedMotion}`;
    const calisan = () => film.evaluate((e) => e.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length);
    bekle(await film.count() === 1, `${ad}: tek röntgen görünmeli`);
    if (reducedMotion === 'reduce') bekle(await calisan() === 0 && !(await film.locator('[data-tara]').isVisible()), `${ad}: hareket azaltılınca tarama durmalı`);
    else {
      await film.evaluate((e) => Promise.all(e.getAnimations({ subtree: true }).map((a) => a.finished)));
      bekle(await calisan() === 0, `${ad}: tarama bitmedi`); await film.locator('[data-tara]').click(); bekle(await calisan() >= 3, `${ad}: yeniden tarama başlamadı`);
      await film.evaluate((e) => e.getAnimations({ subtree: true }).forEach((a) => a.finish()));
    }
    const g = await film.evaluate((e) => ({ clip: getComputedStyle(e.querySelector('.sonra')).clipPath, once: getComputedStyle(e.querySelector('.once')).clipPath, op: getComputedStyle(e.querySelector('.once')).opacity }));
    bekle((g.clip === 'none' || /^inset\((0(px|%)? ?)+\)$/.test(g.clip)) && (g.op === '0' || g.once.includes('100%')), `${ad}: sonunda 404 görünmüyor ${JSON.stringify(g)}`);
    await ctx.close();
  })));
}
// Pencere masaüstünden mobile daralınca kapalı menü görünmemeli; düğmeyle açılırken geçiş sürmeli.
async function daralma() {
  const ctx = await tarayici.newContext({ viewport: { width: 1440, height: 844 } });
  const s = await ctx.newPage();
  await s.goto(kok + '/');
  const saydamlik = () => s.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(+getComputedStyle(document.getElementById('menu')).opacity)))));
  const boyut = (w) => s.setViewportSize({ width: w, height: 844 });
  await boyut(390); bekle(await saydamlik() === 0, 'daralınca menü yanıp sönüyor');
  await s.evaluate(() => { window.gecis = []; document.getElementById('menu').addEventListener('transitionrun', (e) => gecis.push(e.propertyName)); });
  await s.locator('.ham').click(); await s.waitForTimeout(450); bekle(await s.evaluate(() => gecis.includes('opacity')), 'menü açılırken geçiş yok');
  bekle(await saydamlik() === 1, 'menü açılmadı');
  await boyut(1440); await s.waitForTimeout(100);
  await boyut(390); bekle(await saydamlik() === 0, 'menü kullanıldıktan sonra daralınca yanıp sönüyor');
  await ctx.close();
}
await Promise.all([davranis(), daralma(), acilirListe(), kaydirma(), ziyaret(), rontgen404(), ...sayfalar.slice(0, 5).map(sayfaDenetle)]);
for (let i = 5; i < sayfalar.length; i += 6) await Promise.all(sayfalar.slice(i, i + 6).map(sayfaDenetle));
await tarayici.close(); yerel?.kapat();
console.log(`${denetim} denetim, ${hatalar.length} hata`);
[...new Set(hatalar)].forEach((h) => console.log('✗', h));
process.exit(hatalar.length ? 1 : 0);
